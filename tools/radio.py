#!/usr/bin/env python3
"""Makes js/radio-data.js: every line in js/radio.js spoken by four voices, through a radio.

    python3 tools/radio.py VOICE.onnx

VOICE.onnx is Piper's en-us-libritts-high (https://github.com/rhasspy/piper/releases/tag/v0.0.2), trained on LibriTTS, CC BY 4.0. Needs piper-tts, numpy and ffmpeg.
"""
import base64, json, os, re, subprocess, sys, tempfile, wave
import numpy as np
try:
    from piper_tts import PiperVoice, SynthesisConfig
except Exception:
    from piper import PiperVoice, SynthesisConfig
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SPEAKERS, MARK, SR, LOUD = [260, 700, 900, 512], .1, 16000, .15
lines = json.loads(re.search(r'/\*\[\*/(\{.*?\})/\*\]\*/', open(os.path.join(ROOT, 'js/radio.js'), encoding='utf-8').read(), re.S).group(1))
voice = PiperVoice.load(sys.argv[1]); rng = np.random.default_rng(3)

def speak(text, spk):
    x = np.concatenate([c.audio_float_array for c in voice.synthesize(text, SynthesisConfig(speaker_id=spk, length_scale=.88, noise_scale=.55, noise_w_scale=.65))]); sr = voice.config.sample_rate
    e = np.convolve(np.abs(x), np.ones(400) / 400, 'same'); on = np.where(e > e.max() * .04)[0]; x = x[max(0, on[0] - 300):on[-1] + 900]
    n = int(len(x) * SR / sr); return np.interp(np.arange(n) * sr / SR, np.arange(len(x)), x)

def spoken(text):
    """What the voice is given, as in tools/control.py: a list of sentences with no marks in them but apostrophes and the full stop or question mark at the end."""
    return [re.sub(r"[^\w\s']", '', re.sub(r'[-\u2013\u2014]', ' ', p)).strip() + ('?' if p.endswith('?') else '.') for p in re.split(r'(?<=[.!?])\s+', text.strip())]

def say(text, spk):
    """One sentence at a time with a breath between them: left to itself the voice runs on past a full stop and stalls at a comma."""
    a = []
    for i, p in enumerate(spoken(text)):
        if i: a.append(np.zeros(int(SR * rng.uniform(.25, .4))))
        a.append(speak(p, spk))
    return np.concatenate(a)

def radio(x):
    """Narrow band, squashed level, a little grit; a click as the key goes down and another as it comes up."""
    n = len(x); f = np.fft.rfftfreq(n * 2, 1 / SR); g = 1 / (1 + (330 / np.maximum(f, 1)) ** 6) / (1 + (f / 3100) ** 8) * (1 + .9 * np.exp(-((f - 1700) / 700) ** 2)); y = np.fft.irfft(np.fft.rfft(x, n * 2) * g)[:n]; y /= np.abs(y).max() + 1e-9
    y = y / (np.sqrt(np.convolve(y * y, np.ones(700) / 700, 'same')) + .05) ** .55; y = np.tanh(y / np.abs(y).max() * 2.2) * .62; y = np.concatenate([np.zeros(int(SR * .07)), y, np.zeros(int(SR * .07))])
    h = rng.normal(0, 1, len(y)); H = np.fft.rfft(h); f = np.fft.rfftfreq(len(h), 1 / SR); h = np.fft.irfft(H / (1 + (500 / np.maximum(f, 1)) ** 4) / (1 + (f / 3400) ** 6), len(h)); y += h / np.abs(h).max() * .04
    for at in (0, len(y) - int(SR * .025)): c = rng.normal(0, 1, int(SR * .02)) * np.exp(-np.arange(int(SR * .02)) / (SR * .004)); y[at:at + len(c)] += c * .1
    e = np.sqrt(np.convolve(y * y, np.ones(800) / 800, 'same')); return y * (LOUD / np.sqrt(np.mean(y[e > e.max() * .1] ** 2))) # as loud while somebody is speaking, however long the breath in the middle

out = []
for spk in SPEAKERS:
    a = [np.zeros(int(SR * .5))]; a[0][int(SR * MARK)] = .98; t = .5; at = {}
    for k, text in lines.items():
        y = np.clip(radio(say(text, spk)), -.85, .85); at[k] = [round(t, 3), round(len(y) / SR, 3)]; gap = np.zeros(int(SR * .06)); a += [y, gap]; t += (len(y) + len(gap)) / SR
    with tempfile.TemporaryDirectory() as d:
        w = wave.open(d + '/a.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.concatenate(a) * 32767).astype('<i2').tobytes()); w.close()
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', d + '/a.wav', '-ac', '1', '-ar', str(SR), '-b:a', '20k', d + '/a.mp3'], check=True); raw = open(d + '/a.mp3', 'rb').read()
    out.append({'at': at, 'audio': base64.b64encode(raw).decode()}); print(spk, round(t), 's', len(raw) // 1000, 'KB', flush=True)
open(os.path.join(ROOT, 'js/radio-data.js'), 'w', encoding='utf-8', newline='\n').write('// Made by tools/radio.py. Do not edit. Voices: LibriTTS (CC BY 4.0), http://www.openslr.org/60/, spoken by Piper.\nglobalThis.RADIO_DATA=' + json.dumps({'mark': MARK, 'voices': out}, separators=(',', ':')) + ';\n')
