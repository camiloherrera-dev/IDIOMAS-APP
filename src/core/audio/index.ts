/**
 * TTS con Web Speech API.
 *
 * Detalles de los navegadores que se cuidan aquí:
 * - iOS solo deja hablar después de un gesto del usuario. Con el primer toque o tecla se
 *   "desbloquea" la voz con un enunciado vacío; desde ahí la app puede hablar sola
 *   (por ejemplo, las tarjetas de escuchar al aparecer).
 * - Safari y Chrome a veces ignoran un `speak()` que llega justo después de `cancel()`:
 *   si había algo sonando, se espera un instante antes de hablar.
 * - Chrome carga las voces de forma asíncrona: se esperan (hasta 1 s) antes de elegir una.
 * - Chrome puede no avisar el final si el enunciado se recolecta: se guarda una referencia.
 * - Si el navegador bloquea el audio, `onBlocked` avisa para mostrar "toca para escuchar".
 *
 * Audio pregrabado: para los idiomas con `public/audio/<idioma>/manifest.json` (chino, alemán, portugués e inglés; el francés todavía no) se
 * reproduce el MP3 de una voz neuronal; lo que no está pregrabado, o falla al cargar, cae a la voz
 * del navegador como siempre.
 */

let voicesCache: SpeechSynthesisVoice[] = [];

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof speechSynthesis === 'undefined') return [];
  const v = speechSynthesis.getVoices();
  if (v.length) voicesCache = v;
  return voicesCache;
}

export const ttsSupported = () => typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';

let voicesReady: Promise<void> | null = null;
/** espera a que el navegador cargue sus voces (Chrome las da tarde) */
export function whenVoicesReady(timeoutMs = 1000): Promise<void> {
  if (!ttsSupported() || loadVoices().length) return Promise.resolve();
  voicesReady ??= new Promise<void>((resolve) => {
    const done = () => {
      loadVoices();
      resolve();
    };
    speechSynthesis.addEventListener?.('voiceschanged', done, { once: true });
    setTimeout(done, timeoutMs);
  });
  return voicesReady;
}

if (typeof speechSynthesis !== 'undefined') {
  loadVoices();
  speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
}

let unlocked = false;
/** con el primer toque o tecla, desbloquea la voz en iOS (un enunciado vacío y mudo) */
export function unlockSpeechOnFirstGesture() {
  if (typeof window === 'undefined' || unlocked) return;
  const unlock = () => {
    if (unlocked) return;
    unlocked = true;
    const lang = document.documentElement.dataset.lang;
    if (lang) void preloadAudio(lang);
    unlockClips();
    if (ttsSupported()) {
      try {
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        speechSynthesis.speak(u);
      } catch {
        /* sin voz: nada que desbloquear */
      }
    }
    for (const ev of ['pointerdown', 'touchend', 'keydown'] as const) window.removeEventListener(ev, unlock, true);
  };
  for (const ev of ['pointerdown', 'touchend', 'keydown'] as const) window.addEventListener(ev, unlock, { capture: true });
}

const QUALITY = /(premium|enhanced|mejorada|neural|natural|google)/i;

export function pickVoice(locale: string): SpeechSynthesisVoice | undefined {
  const voices = loadVoices();
  const norm = (s: string) => s.replace('_', '-').toLowerCase();
  const target = norm(locale);
  const lang = target.split('-')[0];
  const exact = voices.filter((v) => norm(v.lang) === target);
  const sameLang = voices.filter((v) => norm(v.lang).startsWith(`${lang}-`) || norm(v.lang) === lang);
  // para chino mandarín no sirve una voz cantonesa (zh-HK)
  const pool = (exact.length ? exact : sameLang).filter(
    (v) => !(lang === 'zh' && /hk|yue|cantonese/i.test(`${v.lang} ${v.name}`)),
  );
  return pool.find((v) => QUALITY.test(v.name)) ?? pool.find((v) => v.localService) ?? pool[0];
}

export function hasVoiceFor(locale: string): boolean {
  return Boolean(pickVoice(locale));
}

export interface SpeakOptions {
  rate?: number;
  /** termina, falla o el navegador no la deja sonar */
  onEnd?: () => void;
  /** empezó a sonar */
  onStart?: () => void;
  /** no arrancó en 2,5 s: casi siempre, el navegador exige un toque (iOS) */
  onBlocked?: () => void;
  /** lectura de la palabra (p. ej. «huán» para 还): en caracteres con varias lecturas suena la que se enseña */
  reading?: string;
}

/** enunciados vivos: evita que Chrome los recolecte antes de terminar (y no avise el final) */
const live = new Set<SpeechSynthesisUtterance>();
let generation = 0;
/** cuándo se canceló la voz por última vez: Chrome y Safari se tragan un speak() pegado a un cancel() */
let lastCancel = -Infinity;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
function cancelSpeech() {
  if (!ttsSupported()) return;
  if (speechSynthesis.speaking || speechSynthesis.pending) lastCancel = now();
  speechSynthesis.cancel();
}

function play(utterances: SpeechSynthesisUtterance[], opts: SpeakOptions) {
  // primero el turno y luego el corte: quien estaba sonando avisa su final sabiendo que ya lo relevaron
  const my = ++generation;
  stopClips();
  let started = false;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    utterances.forEach((u) => live.delete(u));
    opts.onEnd?.();
  };
  const first = utterances[0];
  const last = utterances[utterances.length - 1];
  first.onstart = () => {
    started = true;
    opts.onStart?.();
  };
  last.onend = finish;
  utterances.forEach((u) => {
    u.onerror = (e) => {
      // "interrupted"/"canceled": otra frase la reemplazó; no es un error del usuario
      if (e.error === 'not-allowed' && !started) opts.onBlocked?.();
      finish();
    };
  });

  const go = () => {
    if (my !== generation) return; // llegó otra petición mientras tanto
    utterances.forEach((u) => {
      live.add(u);
      speechSynthesis.speak(u);
    });
    setTimeout(() => {
      // algunos navegadores no emiten onstart: si está sonando, también vale
      if (my === generation && !started && !finished && !speechSynthesis.speaking) {
        opts.onBlocked?.();
        speechSynthesis.cancel();
        finish();
      }
    }, 2500);
  };

  const busy = speechSynthesis.speaking || speechSynthesis.pending;
  if (busy) cancelSpeech();
  void whenVoicesReady().then(() => {
    const voice = pickVoice(utterances[0].lang);
    try {
      if (voice) utterances.forEach((u) => (u.voice = voice));
    } catch {
      /* voz no asignable: el navegador elige una por el idioma */
    }
    const since = now() - lastCancel;
    if (busy || since < 120) setTimeout(go, busy ? 80 : 120 - since);
    else go();
  });
}

// ---------- audio pregrabado (voz neuronal) ----------

/** velocidad con la que se generaron los MP3; el ajuste del usuario se aplica como playbackRate relativo */
const CLIP_BASE_RATE = 0.9;
const manifests = new Map<string, Record<string, string> | null>();
const loading = new Map<string, Promise<void>>();
/** audios de los niveles que llegaron con permiso (la lista de la app solo trae los del nivel abierto) */
const extra = new Map<string, Record<string, string>>();
let clipEl: HTMLAudioElement | null = null;
/** termina (avisando con onEnd) lo que esté sonando con audio pregrabado */
let cancelClips: (() => void) | null = null;

/** un WAV mudo de 0,05 s: sirve para «estrenar» el reproductor dentro de un toque */
const SILENCE = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YSADAAA' + 'A'.repeat(1067) + '==';

/**
 * Safari (Mac e iPhone) solo deja sonar sin toque a un <audio> que ya sonó una vez dentro de un toque. Con el
 * primer toque se reproduce un silencio en el reproductor de los audios pregrabados: desde ahí las tarjetas
 * de escucha suenan solas al aparecer.
 */
function unlockClips() {
  if (typeof Audio === 'undefined') return;
  const el = (clipEl ??= new Audio());
  if (el.src && !el.paused) return; // ya está sonando algo de verdad
  try {
    el.muted = true;
    el.src = SILENCE;
    void el
      .play()
      .then(() => {
        if (el.src === SILENCE) el.pause();
      })
      .catch(() => {})
      .finally(() => {
        if (el.src === SILENCE) el.muted = false;
      });
  } catch {
    /* sin audio: nada que estrenar */
  }
}

function stopClips() {
  const c = cancelClips;
  cancelClips = null;
  c?.();
  clipEl?.pause();
}

const langOf = (locale: string) => locale.toLowerCase().split(/[-_]/)[0];
/** idiomas con audio pregrabado en public/audio/<idioma>/ (los demás usan siempre la voz del navegador) */
const PRERECORDED = new Set(['zh', 'de', 'pt', 'en', 'fr']);

/**
 * la clave con la que el generador guardó el texto. En chino los espacios y corchetes de las frases marcadas
 * no se leen (scripts/audio/gen_zh.py); en los demás idiomas los espacios importan: solo se quitan los
 * corchetes y se juntan los espacios repetidos (scripts/audio/gen_audio.py).
 */
export function clipKey(text: string, locale: string): string {
  if (langOf(locale) === 'zh') return text.replace(/[\s[\]]+/g, '');
  return text.replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim();
}
const audioBase = () => `${(import.meta.env?.BASE_URL as string | undefined) ?? '/'}audio`;
/**
 * de dónde salen los MP3. Por defecto, de la propia app (public/audio). Con VITE_AUDIO_BASE (p. ej. el bucket
 * de Cloudflare R2: https://pub-xxxx.r2.dev/audio) salen de ahí y la compilación no los incluye; las listas
 * (manifest.json) siguen yendo con la app. El bucket necesita CORS para los orígenes de la app.
 */
const clipBase = () => (import.meta.env?.VITE_AUDIO_BASE as string | undefined)?.replace(/\/+$/, '') || audioBase();

export function addAudio(lang: string, list: Record<string, string>) {
  extra.set(lang, list);
  if (manifests.has(lang)) manifests.set(lang, { ...manifests.get(lang), ...list });
}

/** baja (una vez) la lista de audios pregrabados del idioma; sin ella se usa la voz del navegador */
export function preloadAudio(locale: string): Promise<void> {
  const lang = langOf(locale);
  if (!PRERECORDED.has(lang) || typeof fetch === 'undefined' || typeof Audio === 'undefined') return Promise.resolve();
  let p = loading.get(lang);
  if (!p) {
    p = fetch(`${audioBase()}/${lang}/manifest.json`)
      .then((r) => (r.ok ? (r.json() as Promise<Record<string, string>>) : null))
      .catch(() => null)
      .then((m) => {
        const own = m && typeof m === 'object' ? m : null;
        const more = extra.get(lang);
        manifests.set(lang, more ? { ...own, ...more } : own);
      });
    loading.set(lang, p);
  }
  return p;
}

// Los audios se bajan con fetch y se reproducen desde memoria (blob). Si se le diera la URL al <audio>,
// el navegador la pide por rangos (respuesta 206), el service worker no la guarda y cada reproducción
// vuelve a esperar a la red: eso se sentía como un desfase al repasar.
const blobs = new Map<string, string>(); // URL del MP3 → URL del blob, en orden de uso (el más viejo primero)
const pending = new Map<string, Promise<void>>();
const MAX_BLOBS = 150;
/** lo máximo que se espera a que un audio termine de bajar antes de dárselo al navegador por su URL */
const CLIP_WAIT = 4000;
const canBlob = () => typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function';

/** baja un MP3 a memoria (y de paso a la caché sin conexión) para que suene sin esperar */
function fetchClip(url: string): Promise<void> {
  if (!canBlob() || blobs.has(url)) return Promise.resolve();
  let p = pending.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.blob() : null))
      .then((b) => {
        if (!b) return;
        blobs.set(url, URL.createObjectURL(b));
        while (blobs.size > MAX_BLOBS) {
          const [old, obj] = blobs.entries().next().value as [string, string];
          blobs.delete(old);
          URL.revokeObjectURL(obj);
        }
      })
      .catch(() => {})
      .finally(() => pending.delete(url));
    pending.set(url, p);
  }
  return p;
}

/** el audio listo para el <audio>: el blob si ya está en memoria (y lo marca como recién usado), si no la URL */
function playable(url: string): string {
  const obj = blobs.get(url);
  if (!obj) {
    void fetchClip(url);
    return url;
  }
  blobs.delete(url);
  blobs.set(url, obj);
  return obj;
}

/** un texto que se leerá en voz alta; con `reading`, el audio de esa lectura (caracteres con varias) */
export type ClipRef = string | { text: string; reading?: string };

/** los audios que puede necesitar un texto: el normal y los de los hablantes de los diálogos */
function clipUrlsFor(ref: ClipRef, locale: string): string[] {
  const { text, reading } = typeof ref === 'string' ? { text: ref, reading: undefined } : ref;
  return [clipUrl(text, locale, 1, reading), clipUrl(text, locale, 1.15), clipUrl(text, locale, 0.85)].filter(
    (u): u is string => u !== undefined,
  );
}
const uniqueUrls = (refs: (ClipRef | undefined)[], locale: string) => [
  ...new Set(refs.flatMap((r) => (r ? clipUrlsFor(r, locale) : []))),
];

/** prepara en memoria los audios de lo que viene ya (p. ej. las próximas tarjetas) para que suenen al instante */
export async function prefetchAudio(refs: (ClipRef | undefined)[], locale: string): Promise<void> {
  await preloadAudio(locale);
  await Promise.all(uniqueUrls(refs, locale).map(fetchClip));
}

// Descarga adelantada de lo que se usará más tarde (la lección siguiente, el repaso del día): solo la deja en la
// caché del teléfono, de a pocos y con prioridad baja, para no competir con lo que suena ahora.
const WARM_PARALLEL = 6;
/** tope por pedido: una lección larga ronda los 100 audios (alrededor de 1 MB) */
const WARM_MAX = 160;
const warmed = new Set<string>();
let warmQueue: string[] = [];
let warming = 0;

function pumpWarm() {
  while (warming < WARM_PARALLEL && warmQueue.length > 0) {
    const url = warmQueue.shift()!;
    if (warmed.has(url) || blobs.has(url)) continue;
    warmed.add(url);
    warming++;
    void fetch(url, { priority: 'low' })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        await r.arrayBuffer();
      })
      .catch(() => warmed.delete(url))
      .finally(() => {
        warming--;
        pumpWarm();
      });
  }
}

/** deja descargados estos audios sin cargarlos en memoria. No hace nada sin red o con el ahorro de datos activado. */
export async function warmAudio(refs: (ClipRef | undefined)[], locale: string): Promise<void> {
  if (typeof fetch === 'undefined' || typeof navigator === 'undefined' || navigator.onLine === false) return;
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  await preloadAudio(locale);
  const urls = uniqueUrls(refs, locale).slice(0, WARM_MAX);
  // lo último que se pide va primero
  warmQueue = [...urls, ...warmQueue.filter((u) => !urls.includes(u))].slice(0, WARM_MAX * 2);
  pumpWarm();
}

/** ¿hay audio pregrabado para este texto? (sirve aunque el navegador no tenga voz para el idioma) */
export const hasClip = (text: string, locale: string) => clipUrl(text, locale) !== undefined;

/**
 * URL del audio pregrabado para un texto (y tono, para las voces de los diálogos), si existe.
 * Con `reading`, primero busca el audio de esa lectura (`还|rhuán`): los caracteres con varias lecturas tienen uno por cada una.
 */
export function clipUrl(text: string, locale: string, pitch = 1, reading?: string): string | undefined {
  const lang = langOf(locale);
  const clean = clipKey(text, locale);
  const m = manifests.get(lang);
  const id =
    (reading && pitch === 1 ? m?.[`${clean}|r${reading.trim()}`] : undefined) ?? m?.[pitch === 1 ? clean : `${clean}|p${pitch}`];
  return id ? `${clipBase()}/${lang}/${id}.mp3` : undefined;
}

/** reproduce varios audios seguidos; si uno no carga, `fallback` lee todo con la voz del navegador */
function playClips(urls: string[], rate: number, opts: SpeakOptions, fallback: () => void) {
  const my = ++generation;
  stopClips();
  cancelSpeech();
  const el = (clipEl ??= new Audio());
  let i = 0;
  let started = false;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    cancelClips = null;
    el.onended = el.onerror = el.onplaying = null;
    opts.onEnd?.();
  };
  cancelClips = finish;
  const bail = () => {
    if (done || my !== generation) return;
    done = true;
    cancelClips = null;
    el.onended = el.onerror = el.onplaying = null;
    el.pause();
    if (ttsSupported()) fallback();
    else opts.onEnd?.();
  };
  // todo el diálogo se baja ya, a la vez: así entre un turno y el siguiente no se espera a la red
  urls.forEach((u) => void fetchClip(u));
  const next = () => {
    if (my !== generation) return;
    if (!blobs.has(urls[i]) && canBlob()) {
      // todavía bajando: se espera (poco) a tenerlo en memoria en vez de pedirlo otra vez por streaming
      const at = i;
      let waited = false;
      const go = () => {
        if (waited || done || my !== generation || at !== i) return;
        waited = true;
        start();
      };
      void fetchClip(urls[i]).then(go);
      setTimeout(go, CLIP_WAIT);
      return;
    }
    start();
  };
  const start = () => {
    if (my !== generation) return;
    el.muted = false;
    el.src = playable(urls[i]);
    el.playbackRate = Math.min(2, Math.max(0.5, rate / CLIP_BASE_RATE));
    el.play().catch((e: unknown) => {
      if (my !== generation) return;
      if ((e as { name?: string })?.name === 'NotAllowedError' && !started) {
        opts.onBlocked?.();
        finish();
      } else bail();
    });
  };
  el.onplaying = () => {
    if (!started) {
      started = true;
      opts.onStart?.();
    }
  };
  el.onerror = bail;
  el.onended = () => {
    if (my !== generation) return;
    if (++i < urls.length) next();
    else finish();
  };
  next();
}

/**
 * Si la lista de audios del idioma todavía se está bajando (al abrir la app o la primera tarjeta), la espera un
 * momento antes de decidir: si no, esa primera palabra sonaba con la voz del navegador aunque tuviera audio.
 */
const MANIFEST_WAIT = 1500;
function whenManifest(locale: string, then: () => void): void {
  const lang = langOf(locale);
  const p = preloadAudio(locale);
  if (manifests.has(lang) || !PRERECORDED.has(lang)) return then();
  const my = generation;
  let done = false;
  const go = () => {
    if (done || my !== generation) return;
    done = true;
    then();
  };
  void p.then(go);
  setTimeout(go, MANIFEST_WAIT);
}

export function speak(text: string, locale: string, opts: SpeakOptions = {}): void {
  whenManifest(locale, () => speakNow(text, locale, opts));
}

function speakNow(text: string, locale: string, { rate = 0.9, ...opts }: SpeakOptions): void {
  const url = clipUrl(text, locale, 1, opts.reading);
  const tts = () => {
    if (!ttsSupported() || !text.trim()) {
      opts.onEnd?.();
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = locale;
    u.rate = rate;
    play([u], opts);
  };
  if (url) playClips([url], rate, opts, tts);
  else tts();
}

export interface SpeechPart {
  text: string;
  /** 1 = normal; más bajo suena más grave */
  pitch?: number;
}

/** lee varias partes seguidas (p. ej. los turnos de un diálogo, alternando el tono de voz) */
export function speakSequence(parts: SpeechPart[], locale: string, opts: SpeakOptions = {}): void {
  whenManifest(locale, () => speakSequenceNow(parts, locale, opts));
}

function speakSequenceNow(parts: SpeechPart[], locale: string, { rate = 0.9, ...opts }: SpeakOptions): void {
  const tts = () => {
    if (!ttsSupported() || parts.length === 0) {
      opts.onEnd?.();
      return;
    }
    const us = parts.map((part) => {
      const u = new SpeechSynthesisUtterance(part.text);
      u.lang = locale;
      u.rate = rate;
      u.pitch = part.pitch ?? 1;
      return u;
    });
    play(us, opts);
  };
  const urls = parts.map((part) => clipUrl(part.text, locale, part.pitch ?? 1));
  if (parts.length === 0 || !urls.some(Boolean)) return tts();
  if (urls.every(Boolean)) return playClips(urls as string[], rate, opts, tts);

  // A medias (falta el audio de algún turno): lo grabado suena grabado y solo lo que falta lo lee la voz del
  // navegador. Antes, con un solo turno sin audio, todo el diálogo sonaba con la voz robótica.
  urls.forEach((u) => u && void fetchClip(u));
  const steps: { urls?: string[]; part?: SpeechPart }[] = [];
  parts.forEach((part, i) => {
    const u = urls[i];
    const last = steps[steps.length - 1];
    if (u && last?.urls) last.urls.push(u);
    else steps.push(u ? { urls: [u] } : { part });
  });
  let n = 0;
  let begun = false;
  let mine = generation;
  const ended = () => opts.onEnd?.();
  const stepOpts = (): SpeakOptions => ({
    onStart: () => {
      if (!begun) {
        begun = true;
        opts.onStart?.();
      }
    },
    onBlocked: () => opts.onBlocked?.(),
    onEnd: () => {
      // otro audio tomó el relevo (o se cortó): la cadena termina aquí
      if (generation !== mine || ++n >= steps.length) ended();
      else run();
    },
  });
  const speakPart = (part: SpeechPart, o: SpeakOptions) => {
    if (!ttsSupported() || !part.text.trim()) return o.onEnd?.();
    const u = new SpeechSynthesisUtterance(part.text);
    u.lang = locale;
    u.rate = rate;
    u.pitch = part.pitch ?? 1;
    play([u], o);
  };
  const run = () => {
    const step = steps[n];
    const o = stepOpts();
    if (step.urls) playClips(step.urls, rate, o, () => o.onEnd?.());
    else speakPart(step.part as SpeechPart, o);
    mine = generation;
  };
  run();
}

export function stopSpeaking(): void {
  generation++;
  stopClips();
  cancelSpeech();
}

// ---------- sonidos de feedback (sintetizados, sin archivos) ----------

let ctx: AudioContext | null = null;

function audioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, duration: number, gain = 0.08, type: OscillatorType = 'sine') {
  const c = audioCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = c.currentTime + start;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export function playCorrect() {
  tone(660, 0, 0.12);
  tone(990, 0.08, 0.18);
}

export function playWrong() {
  tone(220, 0, 0.22, 0.07, 'triangle');
}

/** golpe seco de un sello de madera sobre el papel */
export function playStamp() {
  tone(92, 0, 0.16, 0.22, 'sine');
  tone(180, 0, 0.07, 0.1, 'triangle');
  tone(1400, 0, 0.03, 0.025, 'square');
}

export function playComplete() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.22, 0.07));
}

/** URL de un MP3 suelto de public/audio (p. ej. los audios largos del simulacro del IELTS), con el mismo origen que el resto */
export const audioFileUrl = (path: string) => `${clipBase()}/${path.replace(/^\/+/, '')}`;
