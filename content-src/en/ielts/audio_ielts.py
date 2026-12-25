#!/usr/bin/env python3
"""Audios largos del simulacro IELTS: voces Kokoro (UK/US) por hablante, unidas con pausas, cada frase comprobada con Whisper.
Uso: python3 content-src/en/ielts/audio_ielts.py MODELOS_DIR [--only e1-l1 ...]   → public/audio/en/ielts/<id>.mp3
Cada frase se genera, se oye con Whisper (letters/edits de gen_audio.py) y, si no coincide, se reintenta con otra velocidad."""
import glob, importlib.util, json, os, re, subprocess, sys, tempfile
import numpy as np, sherpa_onnx, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
spec = importlib.util.spec_from_file_location('gen_audio', f'{ROOT}/scripts/audio/gen_audio.py'); ga = importlib.util.module_from_spec(spec); spec.loader.exec_module(ga)
import importlib
EXAM = sys.argv[sys.argv.index('--exam') + 1] if '--exam' in sys.argv else 'e1'
L = importlib.import_module(f'{EXAM}_listening')

models = sys.argv[1]
only = sys.argv[sys.argv.index('--only') + 1:] if '--only' in sys.argv else None
if only and '--exam' in sys.argv: only = [o for o in only if o != EXAM and o != '--exam']
OUT = f'{ROOT}/public/audio/en/ielts'; os.makedirs(OUT, exist_ok=True)
d = glob.glob(f'{models}/kokoro-multi-lang-*')[0]
tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
    model=f'{d}/model.onnx', voices=f'{d}/voices.bin', tokens=f'{d}/tokens.txt', data_dir=f'{d}/espeak-ng-data', dict_dir=f'{d}/dict',
    lexicon=f'{d}/lexicon-us-en.txt,{d}/lexicon-zh.txt', lang='en-us'), num_threads=2)))
ad = glob.glob(f'{models}/sherpa-onnx-whisper-*')[0]; n = os.path.basename(ad).rsplit('whisper-', 1)[1]
rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f'{ad}/{n}-encoder.int8.onnx', decoder=f'{ad}/{n}-decoder.int8.onnx', tokens=f'{ad}/{n}-tokens.txt', language='en', task='transcribe', num_threads=2)

def hear(x, sr):
    s = rec.create_stream(); s.accept_waveform(sr, np.array(x, np.float32)); rec.decode_stream(s); return s.result.text

SPELL = re.compile(r'^(?:[A-Z], )+[A-Z]\.?$')
def check(text, x, sr):
    """True si Whisper oye lo mismo; las frases con letras deletreadas solo se comprueban en las palabras normales"""
    if SPELL.match(text.strip()): return True
    want = ga.letters(text, 'en'); got = ga.letters(hear(np.concatenate([np.zeros(int(.4 * sr), np.float32), x, np.zeros(int(.5 * sr), np.float32)]), sr), 'en')
    return ga.edits(want, got) <= max(1, len(want) // 20), ga.edits(want, got), len(want)

def sentences(t): return [s for s in re.split(r'(?<=[.!?])\s+', t) if s.strip()]

def render(key, turns):
    mp3 = f'{OUT}/{key}.mp3'
    sr = None; parts = []; bad = []
    prev = None
    for who, text in turns:
        sid = L.VOICES[who]
        for sent in sentences(text):
            ok = False
            for speed in (1.0, 0.95, 1.05, 0.9):
                a = tts.generate(ga.speak(sent, 'en'), sid=sid, speed=speed)
                x = np.array(a.samples, np.float32); sr = a.sample_rate
                r = check(sent, x, sr)
                if r is True or r[0]: ok = True; break
            if not ok: bad.append((sent, r))
            parts.append(np.zeros(int((0.95 if prev not in (None, who) else 0.45) * sr), np.float32)); parts.append(x); prev = who
    parts.append(np.zeros(int(1.0 * sr), np.float32))
    audio = np.concatenate(parts)
    with tempfile.TemporaryDirectory() as tmp:
        sf.write(f'{tmp}/a.wav', audio, sr)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tmp}/a.wav', '-ac', '1', '-ar', '22050', '-b:a', '48k', mp3], check=True)
    print(f'{key}: {len(audio) / sr / 60:.1f} min, {len(bad)} frases sin comprobar', flush=True)
    for s, r in bad: print('   ?', s[:90], r)
    return bad

report = {}
for key, turns in [(f'{EXAM}-l1', L.P1_TURNS), (f'{EXAM}-l2', L.P2_TURNS), (f'{EXAM}-l3', L.P3_TURNS), (f'{EXAM}-l4', L.P4_TURNS)]:
    if only and key not in only: continue
    report[key] = [s for s, _ in render(key, turns)]
json.dump(report, open(f'{HERE}/audio_report_{EXAM}.json', 'w'), indent=1)
