#!/usr/bin/env python3
"""Makes js/space/control-data.js: the lines in js/space/control.js, spoken. The control centre comes over a clean ground link; the crew speak inside their helmets.

    python3 tools/control.py VOICE.onnx

VOICE.onnx is Piper's en-us-libritts-high (see tools/radio.py), trained on LibriTTS, CC BY 4.0. Needs piper-tts, numpy and ffmpeg.
"""
import base64, json, os, re, subprocess, sys, tempfile, wave
import numpy as np
try:
    from piper_tts import PiperVoice, SynthesisConfig
except Exception:
    from piper import PiperVoice, SynthesisConfig
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
MARK, SR = .1, 22050
VOICES = {'C': ('C', 404), 'A0': ('A', 260), 'A1': ('A', 900)}
LINES = json.loads(re.search(r'/\*\[\*/(\{.*?\})/\*\]\*/', open(os.path.join(ROOT, 'js/space/control.js'), encoding='utf-8').read(), re.S).group(1))
voice = PiperVoice.load(sys.argv[1]); rng = np.random.default_rng(5)

def speak(text, spk, pace):
    x = np.concatenate([c.audio_float_array for c in voice.synthesize(text, SynthesisConfig(speaker_id=spk, length_scale=pace, noise_scale=.6, noise_w_scale=.7))]); sr = voice.config.sample_rate
    e = np.convolve(np.abs(x), np.ones(400) / 400, 'same'); on = np.where(e > e.max() * .035)[0]; x = x[max(0, on[0] - 400):on[-1] + 1600]; n = int(len(x) * SR / sr); return np.interp(np.arange(n) * sr / SR, np.arange(len(x)), x)

def spoken(text):
    """What the voice is given: a list of sentences with no marks in them but apostrophes and the full stop or question mark at the end. The screen keeps the rest."""
    return [re.sub(r"[^\w\s']", '', re.sub(r'[-\u2013\u2014]', ' ', p)).strip() + ('?' if p.endswith('?') else '.') for p in re.split(r'(?<=[.!?])\s+', text.strip())]

def say(text, spk, pace):
    """One sentence at a time, with nothing inside it for the voice to stumble over, and a breath between them: left to itself it runs straight on past a full stop and stalls at a comma."""
    parts = spoken(text); a = []
    for i, p in enumerate(parts):
        if i: a.append(np.zeros(int(SR * rng.uniform(.25, .4))))
        a.append(speak(p, spk, pace))
    return np.concatenate(a)

def shape(x, curve):
    n = len(x); f = np.fft.rfftfreq(n * 2, 1 / SR); return np.fft.irfft(np.fft.rfft(x, n * 2) * curve(np.maximum(f, 1)), n * 2)[:n]

def level(y, k): y = y / (np.abs(y).max() + 1e-9); return y / (np.sqrt(np.convolve(y * y, np.ones(900) / 900, 'same')) + .06) ** k

def hiss(n, lo, hi): return shape(rng.normal(0, 1, n), lambda f: 1 / (1 + (lo / f) ** 4) / (1 + (f / hi) ** 6))

def ground(x):
    """A headset in a quiet room, over a good link."""
    y = shape(x, lambda f: 1 / (1 + (240 / f) ** 6) / (1 + (f / 4200) ** 8) * (1 + .5 * np.exp(-((f - 2400) / 900) ** 2))); y = np.tanh(level(y, .4) * .9); y = np.concatenate([np.zeros(int(SR * .05)), y / np.abs(y).max() * .62, np.zeros(int(SR * .06))]); h = hiss(len(y), 700, 4000); y += h / np.abs(h).max() * .012
    t = np.arange(int(SR * .055)) / SR; y[:len(t)] += np.sin(6.2832 * 1750 * t) * np.hanning(len(t)) * .05; return y

def helmet(x):
    """Inside a closed helmet: boxy, no top, the voice coming back off the glass, a breath before it, and the suit's fan behind."""
    y = shape(x, lambda f: 1 / (1 + (260 / f) ** 4) / (1 + (f / 2500) ** 6) * (1 + 1.5 * np.exp(-((f - 620) / 210) ** 2) + .8 * np.exp(-((f - 1450) / 260) ** 2)))
    for ms, g in ((2.6, .42), (4.1, -.3), (6.7, .22), (9.8, .14)): k = int(SR * ms / 1000); z = np.zeros_like(y); z[k:] = y[:-k]; y = y + z * g
    y = np.tanh(level(y, .5) * 1.25); y = y / np.abs(y).max() * .62; n = int(SR * .34); b = hiss(n, 420, 1900) * np.hanning(n) ** 1.3; b = b / np.abs(b).max() * .15; y = np.concatenate([np.zeros(int(SR * .04)), b, np.zeros(int(SR * .05)), y, np.zeros(int(SR * .1))]); fan = hiss(len(y), 160, 700); y += fan / np.abs(fan).max() * .028
    for at in (0, len(y) - int(SR * .025)): c = rng.normal(0, 1, int(SR * .018)) * np.exp(-np.arange(int(SR * .018)) / (SR * .004)); y[at:at + len(c)] += c * .07
    return y

out = {}
for name, (kind, spk) in VOICES.items():
    a = [np.zeros(int(SR * .5))]; a[0][int(SR * MARK)] = .98; t = .5; at = {}
    for k, text in LINES[kind].items():
        x = say(text, spk, .95 if kind == 'C' else .92); y = ground(x) if kind == 'C' else helmet(x); y = np.clip(y * (.125 / np.sqrt(np.mean(y ** 2))), -.88, .88); at[k] = [round(t, 3), round(len(y) / SR, 3)]; gap = np.zeros(int(SR * .06)); a += [y, gap]; t += (len(y) + len(gap)) / SR
    with tempfile.TemporaryDirectory() as d:
        w = wave.open(d + '/a.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.concatenate(a) * 32767).astype('<i2').tobytes()); w.close(); subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', d + '/a.wav', '-ac', '1', '-ar', str(SR), '-b:a', '24k', d + '/a.mp3'], check=True); raw = open(d + '/a.mp3', 'rb').read()
    out[name] = {'at': at, 'audio': base64.b64encode(raw).decode()}; print(name, round(t), 's', len(raw) // 1000, 'KB', flush=True)
open(os.path.join(ROOT, 'js/space/control-data.js'), 'w', encoding='utf-8', newline='\n').write('// Made by tools/control.py. Do not edit. Voices: LibriTTS (CC BY 4.0), http://www.openslr.org/60/, spoken by Piper.\nglobalThis.CONTROL_DATA=' + json.dumps({'mark': MARK, 'words': LINES, 'spoken': {s: {k: spoken(t) for k, t in l.items()} for s, l in LINES.items()}, 'voices': out}, separators=(',', ':')) + ';\n')
