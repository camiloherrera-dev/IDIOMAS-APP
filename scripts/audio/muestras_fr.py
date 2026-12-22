"""Muestras de voces de francés para elegir a oído (no es el generador del curso).

Cada subcomando genera las mismas 10 frases con un motor y deja <voz>_<n>.mp3 (64 kbps) y <motor>.json (voces,
licencias y notas) en la carpeta de salida. Lo usa .github/workflows/muestras-voces-fr.yml.

  python3 muestras_fr.py pocket  OUT              Kyutai Pocket TTS (french_24l) con voces CML-TTS de kyutai/tts-voices
  python3 muestras_fr.py sherpa  OUT MODELOS      Piper (gilles, siwis) y Kokoro ff_siwis vía sherpa-onnx<2
  python3 muestras_fr.py piper   OUT MODELOS      Piper mls_1840 con el paquete piper-tts (no está en sherpa-onnx)
  python3 muestras_fr.py magpie  OUT              NVIDIA Magpie TTS Multilingual 357M en CPU (NeMo)
  python3 muestras_fr.py leeme   CARPETA [WHISPER]  LEEME.txt con voces, licencias, frases y transcripción de Whisper
"""
import glob, json, os, subprocess, sys, tempfile, time

FRASES = [
    "Bonjour, je m'appelle Camille. Je suis étudiante à Lyon.",
    "Il est huit heures et demie, le train part dans dix minutes.",
    "Les enfants ont six ans et dix ans. Nous avons vingt-six euros.",
    "Les amis arrivent ce soir. Ils ont un grand appartement.",
    "Le héros est arrivé hier avec les haricots.",
    "Est-ce que tu peux répéter plus lentement, s'il te plaît ?",
    "Mes fils ont acheté des fils rouges.",
    "Quand j'étais petit, je passais mes vacances à la mer.",
    "Si j'avais le temps, je partirais au Québec l'année prochaine.",
    "Ça, c'est vraiment génial !",
]


def to_mp3(samples, sr, path):
    import numpy as np, soundfile as sf
    a = np.asarray(samples, dtype='float32').reshape(-1)
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        sf.write(t.name, a, sr)
        subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', t.name, '-ac', '1', '-codec:a', 'libmp3lame',
                        '-b:a', '64k', path], check=True)


def guardar_info(out, motor, voces):
    with open(f'{out}/{motor}.json', 'w') as f:
        json.dump(voces, f, ensure_ascii=False, indent=1)


def generar(out, voz, fn, sr):
    t0 = time.time(); dur = 0.0
    for i, frase in enumerate(FRASES, 1):
        a = fn(frase)
        if len(a) == 0: sys.exit(f'{voz}: audio vacío para «{frase}»')
        dur += len(a) / sr
        to_mp3(a, sr, f'{out}/{voz}_{i:02d}.mp3')
    print(f'{voz}: {dur:.1f} s de audio en {time.time() - t0:.1f} s', flush=True)
    return round(time.time() - t0, 1)


# ---------------------------------------------------------------- Pocket TTS
def f0_mediana(path):
    """Tono medio aproximado (Hz) por autocorrelación, para saber si la voz de referencia es de hombre o de mujer."""
    import numpy as np, soundfile as sf
    a, sr = sf.read(path, dtype='float32', always_2d=True)
    a = a.mean(axis=1)
    n = int(0.04 * sr); f0s = []
    for s in range(0, len(a) - n, n // 2):
        fr = a[s:s + n] - a[s:s + n].mean()
        if np.sqrt((fr ** 2).mean()) < 0.02: continue
        ac = np.correlate(fr, fr, 'full')[n - 1:]
        lo, hi = int(sr / 350), int(sr / 70)
        k = lo + int(np.argmax(ac[lo:hi]))
        if ac[k] > 0.4 * ac[0]: f0s.append(sr / k)
    return float(np.median(f0s)) if f0s else 0.0


def pocket(out):
    import torch
    from huggingface_hub import list_repo_files, hf_hub_download
    from pocket_tts import TTSModel
    torch.set_num_threads(min(4, os.cpu_count() or 2))
    files = list_repo_files('kyutai/tts-voices')
    tops = sorted({f.split('/')[0] for f in files if '/' in f})
    print('Carpetas de kyutai/tts-voices:', tops)
    for f in files:
        if f.lower().endswith(('.md', '.txt', 'license')): print('  doc:', f)
    cml = [f for f in files if 'cml' in f.lower() and f.lower().endswith(('.wav', '.mp3', '.flac'))]
    print(f'{len(cml)} audios de CML-TTS:'); [print('  ', f) for f in cml]
    fr = [f for f in cml if '/fr' in f.lower() or 'fren' in f.lower() or '_fr' in f.lower()] or cml
    if not fr: sys.exit('No hay voces de CML-TTS en kyutai/tts-voices')
    for f in files:  # licencia y descripción de la carpeta, si las hay
        if f.lower().startswith(fr[0].split('/')[0].lower()) and f.lower().endswith(('.md', '.txt')):
            print(open(hf_hub_download('kyutai/tts-voices', f)).read()[:3000])
    refs = []
    for f in fr[:40]:
        p = hf_hub_download('kyutai/tts-voices', f)
        refs.append((f0_mediana(p), f, p))
        print(f'  F0 {refs[-1][0]:6.1f} Hz  {f}')
    refs = [r for r in refs if r[0] > 0]
    refs.sort()
    hombre, mujer = refs[0], refs[-1]
    print('Elegidas:', mujer[1], '(mujer)', hombre[1], '(hombre)')
    model = TTSModel.load_model(language='french_24l')
    voces = []
    if not getattr(model, 'has_voice_cloning', True):
        # kyutai/pocket-tts (pesos con clonación) es de acceso restringido: sin HF_TOKEN solo hay voces precalculadas.
        print('SIN CLONACIÓN DE VOZ: no se pueden usar las voces CML-TTS; se usan voces precalculadas con licencia CC0')
        try:
            from huggingface_hub import list_repo_files as lrf
            print([f for f in lrf('kyutai/pocket-tts-without-voice-cloning') if 'french' in f])
        except Exception as e: print(e)
        for nombre, desc in (('estelle', 'mujer francesa; kyutai/tts-voices/unmute-prod-website/developpeuse-3.wav, grabación propia de Kyutai, CC0'),
                             ('marius', 'hombre; kyutai/tts-voices/voice-donations/Selfie.wav, CC0 (donante probablemente anglófono)'),
                             ('javert', 'hombre; kyutai/tts-voices/voice-donations/Butter.wav, CC0 (donante probablemente anglófono)')):
            try:
                st = model.get_state_for_audio_prompt(nombre)
            except Exception as e:
                print('No se pudo cargar', nombre, e); continue
            voz = f'pocket_{nombre}'
            seg = generar(out, voz, lambda t: model.generate_audio(st, t).numpy(), model.sample_rate)
            voces.append(dict(voz=voz, motor='Kyutai Pocket TTS french_24l (voz precalculada, sin clonación)',
                              referencia=desc, f0=0, segundos=seg, licencia='pesos CC BY 4.0 (Kyutai); voz CC0'))
        if not voces: sys.exit('Pocket TTS: ninguna voz disponible')
        guardar_info(out, 'pocket', voces)
        return
    for etiqueta, (f0, f, p) in (('mujer', mujer), ('hombre', hombre)):
        st = model.get_state_for_audio_prompt(p)
        voz = f'pocket_{etiqueta}'
        seg = generar(out, voz, lambda t: model.generate_audio(st, t).numpy(), model.sample_rate)
        voces.append(dict(voz=voz, motor='Kyutai Pocket TTS french_24l', referencia=f'kyutai/tts-voices/{f}',
                          f0=round(f0), segundos=seg,
                          licencia='pesos CC BY 4.0 (Kyutai); voz de referencia de CML-TTS, CC BY 4.0: atribución'))
    guardar_info(out, 'pocket', voces)


# ---------------------------------------------------------------- sherpa-onnx
def sherpa(out, models):
    import sherpa_onnx
    th = min(4, os.cpu_count() or 2)
    voces = []
    for name, lic in (('gilles-low', 'CC0 (dominio público)'), ('siwis-medium', 'CC BY 4.0: atribución')):
        d = glob.glob(f'{models}/vits-piper-fr_FR-{name}')[0]
        tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
            vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=glob.glob(f'{d}/*.onnx')[0], tokens=f'{d}/tokens.txt',
                                                       data_dir=f'{d}/espeak-ng-data'), num_threads=th)))
        voz = 'piper_' + name.replace('-', '_')
        seg = generar(out, voz, lambda t: tts.generate(t, sid=0, speed=1.0).samples, tts.sample_rate)
        voces.append(dict(voz=voz, motor=f'Piper fr_FR-{name} (sherpa-onnx)', segundos=seg, licencia=lic))
    d = glob.glob(f'{models}/kokoro-multi-lang-*')[0]
    tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
        kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=f'{d}/model.onnx', voices=f'{d}/voices.bin', tokens=f'{d}/tokens.txt',
                                                       data_dir=f'{d}/espeak-ng-data', dict_dir=f'{d}/dict',
                                                       lexicon=f'{d}/lexicon-us-en.txt,{d}/lexicon-zh.txt', lang='fr'),
        num_threads=th)))
    seg = generar(out, 'kokoro_ff_siwis', lambda t: tts.generate(t, sid=30, speed=1.0).samples, tts.sample_rate)
    voces.append(dict(voz='kokoro_ff_siwis', motor='Kokoro kokoro-multi-lang-v1_0, ff_siwis (sid 30)', segundos=seg,
                      licencia='pesos Apache-2.0; voz entrenada con SIWIS (CC BY 4.0)'))
    guardar_info(out, 'sherpa', voces)


# ---------------------------------------------------------------- piper-tts (mls_1840)
def piper(out, models):
    from piper import PiperVoice
    import numpy as np
    v = PiperVoice.load(glob.glob(f'{models}/*mls*.onnx')[0])
    sr = v.config.sample_rate

    def fn(t):
        return np.concatenate([c.audio_float_array for c in v.synthesize(t)])
    seg = generar(out, 'piper_mls_medium', fn, sr)
    guardar_info(out, 'piper', [dict(voz='piper_mls_medium', motor='Piper fr_FR-mls-medium, hablante 0 (piper-tts; mls_1840 ya no está en rhasspy/piper-voices)', segundos=seg,
                                     licencia='CC BY 4.0: atribución (Multilingual LibriSpeech)')])


# ---------------------------------------------------------------- Magpie
def magpie(out):
    import torch
    from nemo.collections.tts.models import MagpieTTSModel
    torch.set_num_threads(os.cpu_count() or 2)
    t0 = time.time()
    m = MagpieTTSModel.from_pretrained('nvidia/magpie_tts_multilingual_357m', map_location='cpu').eval()
    print(f'Modelo cargado en {time.time() - t0:.0f} s', flush=True)
    sr = getattr(m, 'sample_rate', None) or getattr(getattr(m, 'cfg', None), 'sample_rate', 22050)
    voces = []
    for nombre, idx in (('sofia', 1), ('jason', 3)):
        def fn(t):
            with torch.no_grad():
                a, n = m.do_tts(t, language='fr', apply_TN=False, speaker_index=idx)
            return a[0, :int(n[0])].float().cpu().numpy()
        voz = f'magpie_{nombre}'
        seg = generar(out, voz, fn, sr)
        voces.append(dict(voz=voz, motor=f'NVIDIA Magpie TTS Multilingual 357M, hablante {idx} (CPU)', segundos=seg,
                          licencia='NVIDIA Open Model License: permite uso comercial (revisar condiciones)'))
    guardar_info(out, 'magpie', voces)


# ---------------------------------------------------------------- LEEME + Whisper
def leeme(carpeta, whisper=None):
    voces = []
    for j in sorted(glob.glob(f'{carpeta}/*.json')):
        voces += json.load(open(j))
    trans = {}
    if whisper:
        import sherpa_onnx, numpy as np
        rec = sherpa_onnx.OfflineRecognizer.from_whisper(
            encoder=f'{whisper}/small-encoder.int8.onnx', decoder=f'{whisper}/small-decoder.int8.onnx',
            tokens=f'{whisper}/small-tokens.txt', language='fr', task='transcribe', num_threads=4)
        for mp3 in sorted(glob.glob(f'{carpeta}/*.mp3')):
            r = subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-i', mp3, '-ac', '1', '-ar', '16000',
                                '-acodec', 'pcm_f32le', '-f', 'f32le', 'pipe:1'], capture_output=True)
            if r.returncode:
                print(mp3, r.returncode, r.stderr.decode()[-500:]); trans[os.path.basename(mp3)] = '(no se pudo decodificar)'; continue
            pcm = r.stdout
            s = rec.create_stream(); s.accept_waveform(16000, np.frombuffer(pcm, dtype='float32'))
            rec.decode_stream(s); trans[os.path.basename(mp3)] = s.result.text.strip()
    L = ['MUESTRAS DE VOCES DE FRANCÉS PARA HANKO', '',
         'Las mismas 10 frases con cada voz. Archivo: <voz>_<número de frase>.mp3 (MP3 mono, 64 kbps).',
         'No es asesoría legal: revisar la licencia de cada modelo y voz antes de vender la app.', '', 'VOCES', '']
    for v in voces:
        L.append(f"- {v['voz']}: {v['motor']}")
        L.append(f"    Licencia: {v['licencia']}")
        if v.get('referencia'): L.append(f"    Voz de referencia: {v['referencia']}" + (f" (tono medio ~{v['f0']} Hz)" if v.get('f0') else ''))
        L.append(f"    Tiempo de generación de las 10 frases en el runner (CPU): {v['segundos']} s")
    L += ['', 'FRASES', '']
    L += [f'{i:02d}. {f}' for i, f in enumerate(FRASES, 1)]
    if trans:
        L += ['', 'LO QUE ENTIENDE WHISPER SMALL (aproximado; los homófonos y la puntuación no cuentan como error)', '']
        for v in voces:
            L.append(v['voz'])
            for i in range(1, 11):
                k = '%s_%02d.mp3' % (v['voz'], i)
                L.append(f"  {i:02d}. {trans.get(k, '(sin audio)')}")
    open(f'{carpeta}/LEEME.txt', 'w').write('\n'.join(L) + '\n')
    print('\n'.join(L))


if __name__ == '__main__':
    cmd, *args = sys.argv[1:]
    if cmd != 'leeme': os.makedirs(args[0], exist_ok=True)
    {'pocket': pocket, 'sherpa': sherpa, 'piper': piper, 'magpie': magpie, 'leeme': leeme}[cmd](*args)
