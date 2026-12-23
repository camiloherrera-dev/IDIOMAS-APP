import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** imitación mínima de la Web Speech API */
class FakeUtterance {
  text: string;
  lang = '';
  rate = 1;
  pitch = 1;
  volume = 1;
  voice: { name: string; lang: string } | null = null;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}

function fakeSynth(opts: { voices: { name: string; lang: string; localService?: boolean }[]; blocked?: boolean }) {
  const listeners: Record<string, (() => void)[]> = {};
  const synth = {
    speaking: false,
    pending: false,
    spoken: [] as FakeUtterance[],
    cancels: 0,
    voices: opts.voices,
    getVoices: () => synth.voices,
    addEventListener: (ev: string, fn: () => void) => (listeners[ev] ??= []).push(fn),
    emit: (ev: string) => listeners[ev]?.forEach((fn) => fn()),
    cancel: () => {
      synth.cancels++;
      synth.speaking = false;
    },
    speak: (u: FakeUtterance) => {
      synth.spoken.push(u);
      if (opts.blocked) return; // iOS sin gesto: no pasa nada
      synth.speaking = true;
      setTimeout(() => u.onstart?.(), 10);
      setTimeout(() => {
        synth.speaking = false;
        u.onend?.();
      }, 50);
    },
  };
  return synth;
}

async function load(synth: ReturnType<typeof fakeSynth>) {
  vi.resetModules();
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  return import('./index');
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('voz', () => {
  it('elige una voz de mandarín y descarta la cantonesa', async () => {
    const synth = fakeSynth({
      voices: [
        { name: 'Sin-ji', lang: 'zh-HK' },
        { name: 'Tingting', lang: 'zh-CN', localService: true },
        { name: 'Samantha', lang: 'en-US' },
      ],
    });
    const audio = await load(synth);
    expect(audio.pickVoice('zh-CN')?.name).toBe('Tingting');
    expect(audio.hasVoiceFor('pt-BR')).toBe(false);
  });

  it('habla, avisa que empezó y que terminó', async () => {
    const synth = fakeSynth({ voices: [{ name: 'Tingting', lang: 'zh-CN' }] });
    const audio = await load(synth);
    const onStart = vi.fn();
    const onEnd = vi.fn();
    audio.speak('你好', 'zh-CN', { onStart, onEnd });
    await vi.advanceTimersByTimeAsync(100);
    expect(synth.spoken.map((u) => u.text)).toEqual(['你好']);
    expect(synth.spoken[0].voice?.name).toBe('Tingting');
    expect(onStart).toHaveBeenCalledOnce();
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it('si había algo sonando, cancela y espera un instante antes de hablar', async () => {
    const synth = fakeSynth({ voices: [{ name: 'Tingting', lang: 'zh-CN' }] });
    const audio = await load(synth);
    audio.speak('一', 'zh-CN');
    await vi.advanceTimersByTimeAsync(20);
    expect(synth.speaking).toBe(true);
    audio.speak('二', 'zh-CN');
    expect(synth.cancels).toBe(1);
    await vi.advanceTimersByTimeAsync(40);
    expect(synth.spoken.map((u) => u.text)).toEqual(['一']); // todavía no
    await vi.advanceTimersByTimeAsync(100);
    expect(synth.spoken.map((u) => u.text)).toEqual(['一', '二']);
  });

  it('espera a que carguen las voces (Chrome)', async () => {
    const synth = fakeSynth({ voices: [] });
    const audio = await load(synth);
    audio.speak('你好', 'zh-CN');
    await vi.advanceTimersByTimeAsync(5);
    expect(synth.spoken).toHaveLength(0);
    synth.voices = [{ name: 'Google 普通话（中国大陆）', lang: 'zh-CN' }];
    synth.emit('voiceschanged');
    await vi.advanceTimersByTimeAsync(5);
    expect(synth.spoken[0].voice?.name).toContain('Google');
  });

  it('avisa cuando el navegador no deja sonar (iOS sin gesto)', async () => {
    const synth = fakeSynth({ voices: [{ name: 'Tingting', lang: 'zh-CN' }], blocked: true });
    const audio = await load(synth);
    const onBlocked = vi.fn();
    const onEnd = vi.fn();
    audio.speak('你好', 'zh-CN', { onBlocked, onEnd });
    await vi.advanceTimersByTimeAsync(3000);
    expect(onBlocked).toHaveBeenCalledOnce();
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it('el primer toque desbloquea la voz una sola vez', async () => {
    const synth = fakeSynth({ voices: [{ name: 'Tingting', lang: 'zh-CN' }] });
    const audio = await load(synth);
    audio.unlockSpeechOnFirstGesture();
    window.dispatchEvent(new Event('pointerdown'));
    window.dispatchEvent(new Event('keydown'));
    expect(synth.spoken).toHaveLength(1);
    expect(synth.spoken[0].volume).toBe(0);
  });
});

/** imitación mínima de <audio> */
class FakeAudio {
  static instances: FakeAudio[] = [];
  src = '';
  muted = false;
  paused = true;
  playbackRate = 1;
  played: string[] = [];
  onplaying: (() => void) | null = null;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  rejectWith: string | null = null;
  constructor() {
    FakeAudio.instances.push(this);
  }
  play() {
    if (this.rejectWith) return Promise.reject({ name: this.rejectWith });
    this.played.push(this.src);
    setTimeout(() => this.onplaying?.(), 5);
    setTimeout(() => this.onended?.(), 30);
    return Promise.resolve();
  }
  pause() {}
}

async function loadClips(manifest: Record<string, string> | null, locale = 'zh-CN') {
  FakeAudio.instances = [];
  const synth = fakeSynth({ voices: [{ name: 'Tingting', lang: 'zh-CN' }] });
  vi.stubGlobal('Audio', FakeAudio);
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: manifest !== null, json: async () => manifest })),
  );
  const audio = await load(synth);
  await audio.preloadAudio(locale);
  return { audio, synth };
}

describe('audio pregrabado', () => {
  it('reproduce el MP3 si el texto está en la lista y ajusta la velocidad', async () => {
    const { audio, synth } = await loadClips({ 谢谢: 'abc1234567' });
    const onStart = vi.fn();
    const onEnd = vi.fn();
    audio.speak('谢谢', 'zh-CN', { rate: 0.45, onStart, onEnd });
    await vi.advanceTimersByTimeAsync(100);
    const el = FakeAudio.instances[0];
    expect(el.played).toEqual(['/audio/zh/abc1234567.mp3']);
    expect(el.playbackRate).toBeCloseTo(0.5);
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(synth.spoken).toHaveLength(0);
  });

  it('ignora espacios y corchetes de las frases marcadas al buscar el audio', async () => {
    const { audio } = await loadClips({ '今天比昨天冷。': 'abc1234569' });
    expect(audio.clipUrl('今天 [比] 昨天 冷。', 'zh-CN')).toBe('/audio/zh/abc1234569.mp3');
  });

  it('si la lista de audios aún se está bajando, la espera antes de usar la voz del navegador', async () => {
    FakeAudio.instances = [];
    const synth = fakeSynth({ voices: [{ name: 'Tingting', lang: 'zh-CN' }] });
    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise((res) => setTimeout(() => res({ ok: true, json: async () => ({ 雪: 'abc0000003' }) }), 400))),
    );
    const audio = await load(synth);
    audio.speak('雪', 'zh-CN');
    // la lista tarda 400 ms y el MP3 otros 400: se espera a tenerlo en memoria antes de sonar
    await vi.advanceTimersByTimeAsync(1000);
    expect(FakeAudio.instances[0]?.played).toEqual(['/audio/zh/abc0000003.mp3']);
    expect(synth.spoken).toHaveLength(0);
  });

  it('un diálogo baja todos sus audios de entrada y no usa la voz del navegador entre turnos', async () => {
    const { audio, synth } = await loadClips({
      '你好|p1.15': 'aaa0000001',
      '你好吗|p0.85': 'aaa0000002',
      他们说什么: 'aaa0000003',
    });
    const fetched = vi.mocked(fetch);
    fetched.mockClear();
    const onEnd = vi.fn();
    audio.speakSequence([{ text: '你好', pitch: 1.15 }, { text: '你好吗', pitch: 0.85 }, { text: '他们说什么' }], 'zh-CN', {
      onEnd,
    });
    // antes de que suene nada ya se pidieron los tres
    expect(fetched.mock.calls.map((c) => String(c[0]))).toEqual([
      '/audio/zh/aaa0000001.mp3',
      '/audio/zh/aaa0000002.mp3',
      '/audio/zh/aaa0000003.mp3',
    ]);
    await vi.advanceTimersByTimeAsync(300);
    expect(FakeAudio.instances[0].played).toHaveLength(3);
    expect(onEnd).toHaveBeenCalledOnce();
    expect(synth.spoken).toHaveLength(0);
  });

  it('si a un diálogo le falta el audio de un turno, lo grabado suena grabado y solo ese turno usa la voz', async () => {
    const { audio, synth } = await loadClips({ '你好|p1.15': 'aaa0000001', 他们说什么: 'aaa0000003' });
    const onEnd = vi.fn();
    const onStart = vi.fn();
    audio.speakSequence([{ text: '你好', pitch: 1.15 }, { text: '你好吗', pitch: 0.85 }, { text: '他们说什么' }], 'zh-CN', {
      onEnd,
      onStart,
    });
    await vi.advanceTimersByTimeAsync(2000);
    expect(FakeAudio.instances[0].played).toEqual(['/audio/zh/aaa0000001.mp3', '/audio/zh/aaa0000003.mp3']);
    expect(synth.spoken.map((u) => u.text)).toEqual(['你好吗']);
    expect(onStart).toHaveBeenCalledOnce();
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it('cortar un diálogo a medias avisa el final una sola vez y no sigue con el resto', async () => {
    const { audio, synth } = await loadClips({ '你好|p1.15': 'aaa0000001', 他们说什么: 'aaa0000003' });
    const onEnd = vi.fn();
    audio.speakSequence([{ text: '你好', pitch: 1.15 }, { text: '你好吗', pitch: 0.85 }, { text: '他们说什么' }], 'zh-CN', {
      onEnd,
    });
    await vi.advanceTimersByTimeAsync(10);
    audio.stopSpeaking();
    await vi.advanceTimersByTimeAsync(2000);
    expect(onEnd).toHaveBeenCalledOnce();
    expect(synth.spoken).toHaveLength(0);
    expect(FakeAudio.instances[0].played).toHaveLength(1);
  });

  it('el primer toque estrena el reproductor con un silencio (Safari deja sonar solo después)', async () => {
    const { audio } = await loadClips({ 谢谢: 'abc1234567' });
    audio.unlockSpeechOnFirstGesture();
    window.dispatchEvent(new Event('pointerdown'));
    const el = FakeAudio.instances[0];
    expect(el.played[0]).toMatch(/^data:audio\/wav/);
    audio.speak('谢谢', 'zh-CN');
    await vi.advanceTimersByTimeAsync(100);
    expect(el.played[1]).toBe('/audio/zh/abc1234567.mp3');
    expect((el as unknown as { muted: boolean }).muted).toBe(false);
  });

  it('un carácter con varias lecturas suena con la que se enseña; si no hay audio de esa lectura, el general', async () => {
    const { audio } = await loadClips({ 还: 'abc0000001', '还|rhuán': 'abc0000002' });
    expect(audio.clipUrl('还', 'zh-CN', 1, 'huán')).toBe('/audio/zh/abc0000002.mp3');
    expect(audio.clipUrl('还', 'zh-CN', 1, 'hái')).toBe('/audio/zh/abc0000001.mp3');
    expect(audio.clipUrl('还', 'zh-CN')).toBe('/audio/zh/abc0000001.mp3');
  });

  it('en alemán los espacios importan: solo se quitan los corchetes y los espacios repetidos', async () => {
    const { audio } = await loadClips({ 'Ich rufe dich an.': 'abc1234570', 'der Tisch': 'abc1234571' }, 'de-DE');
    expect(audio.clipKey('Ich [rufe] dich  [an].', 'de-DE')).toBe('Ich rufe dich an.');
    expect(audio.clipUrl('Ich [rufe] dich [an].', 'de-DE')).toBe('/audio/de/abc1234570.mp3');
    expect(audio.clipUrl('der Tisch', 'de-DE')).toBe('/audio/de/abc1234571.mp3');
    expect(audio.clipUrl('derTisch', 'de-DE')).toBeUndefined();
  });

  it('un idioma sin audio pregrabado no pide la lista', async () => {
    const { audio } = await loadClips({ Hola: 'abc1234572' }, 'es-CO');
    expect(fetch).not.toHaveBeenCalled();
    expect(audio.hasClip('Hola', 'es-CO')).toBe(false);
  });

  it('con el audio ya precargado suena desde memoria (blob), sin volver a la red', async () => {
    const { audio } = await loadClips({ 谢谢: 'abc1234567' });
    let n = 0;
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => `blob:mem-${++n}`, revokeObjectURL: () => {} }));
    const fetchMock = vi.fn(async () => ({ ok: true, blob: async () => new Blob(['x']) }));
    vi.stubGlobal('fetch', fetchMock);
    await audio.prefetchAudio(['谢谢', '没有音频'], 'zh-CN');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    audio.speak('谢谢', 'zh-CN');
    await vi.advanceTimersByTimeAsync(100);
    expect(FakeAudio.instances[0].played).toEqual(['blob:mem-1']);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(audio.hasClip('谢谢', 'zh-CN')).toBe(true);
    expect(audio.hasClip('没有音频', 'zh-CN')).toBe(false);
  });

  it('si el texto no está pregrabado, usa la voz del navegador', async () => {
    const { audio, synth } = await loadClips({ 谢谢: 'abc1234567' });
    audio.speak('再见', 'zh-CN');
    await vi.advanceTimersByTimeAsync(200);
    expect(synth.spoken.map((u) => u.text)).toEqual(['再见']);
    expect(FakeAudio.instances[0]?.played ?? []).toHaveLength(0);
  });

  it('si no hay lista de audios, todo sigue con la voz del navegador', async () => {
    const { audio, synth } = await loadClips(null);
    audio.speak('谢谢', 'zh-CN');
    await vi.advanceTimersByTimeAsync(200);
    expect(synth.spoken.map((u) => u.text)).toEqual(['谢谢']);
  });

  it('si el MP3 falla al cargar, cae a la voz del navegador', async () => {
    const { audio, synth } = await loadClips({ 谢谢: 'abc1234567' });
    audio.speak('谢谢', 'zh-CN');
    FakeAudio.instances[0].onerror?.();
    await vi.advanceTimersByTimeAsync(200);
    expect(synth.spoken.map((u) => u.text)).toEqual(['谢谢']);
  });

  it('avisa si el navegador bloquea el audio (iOS sin gesto)', async () => {
    const { audio } = await loadClips({ 谢谢: 'abc1234567' });
    // el elemento se crea en la primera llamada; se prepara el rechazo antes de reproducir
    const orig = FakeAudio.prototype.play;
    FakeAudio.prototype.play = function (this: FakeAudio) {
      this.rejectWith = 'NotAllowedError';
      return orig.call(this);
    };
    const onBlocked = vi.fn();
    const onEnd = vi.fn();
    audio.speak('谢谢', 'zh-CN', { onBlocked, onEnd });
    await vi.advanceTimersByTimeAsync(50);
    FakeAudio.prototype.play = orig;
    expect(onBlocked).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('un diálogo suena con los audios de cada voz, en orden', async () => {
    const { audio, synth } = await loadClips({ 你好: 'a000000001', '你好|p1.15': 'a000000002', 在哪儿: 'a000000003' });
    const onEnd = vi.fn();
    audio.speakSequence(
      [
        { text: '你好', pitch: 1.15 },
        { text: '你好', pitch: 0.85 },
      ],
      'zh-CN',
      { onEnd },
    );
    await vi.advanceTimersByTimeAsync(600);
    // la voz grave (0.85) no existe en la lista: solo ese turno lo lee la voz del navegador
    expect(FakeAudio.instances[0].played).toEqual(['/audio/zh/a000000002.mp3']);
    expect(synth.spoken).toHaveLength(1);
    FakeAudio.instances[0].played = [];

    audio.speakSequence(
      [
        { text: '你好', pitch: 1.15 },
        { text: '你好', pitch: 1 },
        { text: '在哪儿', pitch: 1 },
      ],
      'zh-CN',
      { onEnd },
    );
    await vi.advanceTimersByTimeAsync(300);
    expect(FakeAudio.instances[0].played).toEqual([
      '/audio/zh/a000000002.mp3',
      '/audio/zh/a000000001.mp3',
      '/audio/zh/a000000003.mp3',
    ]);
  });

  it('otro audio interrumpe al anterior y este avisa que terminó', async () => {
    const { audio } = await loadClips({ 谢谢: 'abc1234567', 再见: 'abc1234568' });
    const first = vi.fn();
    audio.speak('谢谢', 'zh-CN', { onEnd: first });
    await vi.advanceTimersByTimeAsync(10);
    audio.speak('再见', 'zh-CN');
    expect(first).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(100);
    expect(first).toHaveBeenCalledTimes(1);
  });
});
