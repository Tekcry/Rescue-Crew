"""Turns real helicopter recordings into seamless loops for js/heli-data.js.
usage: heli.py CLIPS_DIR OUT.js [PREVIEW.wav]     CLIPS_DIR holds the ESC-50 clips named below (see README for credits)"""
import sys, subprocess, base64, json, os, tempfile
import numpy as np
SR = 44100
def load(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR); g = 1 / (1 + (lo / np.maximum(f, 1e-6)) ** 6) / (1 + (f / hi) ** 6); return np.fft.irfft(np.fft.rfft(x) * g, len(x))
def beat(x):  # length of one blade beat in samples, from how the loudness repeats
    e = np.abs(band(x, 30, 900)); k = 220; e = e[:len(e) // k * k].reshape(-1, k).mean(1); e -= e.mean(); a = np.fft.irfft(np.abs(np.fft.rfft(e, 2 * len(e))) ** 2)[:len(e)]; a /= a[0]
    lo, hi = int(.055 * SR / k), int(.11 * SR / k); i = lo + a[lo:hi].argmax(); m = 20; j0 = int(i * m * .97); j = j0 + a[j0:int(i * m * 1.03)].argmax(); return j / m * k, a[i]
def loop(x, beats, fade=.12):  # cut a whole number of beats where the end sounds most like the start
    T, s = beat(x); n = int(T * beats); f = int(fade * SR); best = (-9, 0, n)
    for a in range(f, max(f + 1, len(x) - n - f - int(T)), int(T / 3)):
        w = x[a - f:a + f]; lo = int(-T * .2)
        for d in range(lo, -lo, 40):
            b = a + n + d
            if b + f > len(x): break
            v = x[b - f:b + f]; c = (w * v).sum() / np.sqrt((w * w).sum() * (v * v).sum()); best = max(best, (c, a, n + d))
    c, a, n = best; y = x[a:a + n].copy(); r = np.linspace(0, 1, f); y[-f:] = y[-f:] * np.sqrt(1 - r) + x[a - f:a] * np.sqrt(r); return y, s, c
def fit(y, n): return np.interp(np.arange(n) * len(y) / n, np.arange(len(y) + 1), np.append(y, y[0]))
def flat(y, T):  # even out slow swells so a loop does not pulse each time round
    k = int(T * 4); p = np.concatenate([y[-k:], y, y[:k]]); e = np.sqrt(np.convolve(p * p, np.ones(k) / k, 'same'))[k:-k]; return y * (e.mean() / np.maximum(e, 1e-4)) ** .8
P = 3528  # every loop is stretched to exactly 12.5 beats a second, so the layers lock together
PARTS = {'air': ('1-172649-D-40.wav', 44, (260, 12000), .12), 'chop': ('4-175000-A-40.wav', 41, (70, 1500), .16), 'thump': ('4-175000-B-40.wav', 38, (28, 150), .2)}
if __name__ == '__main__':
    src, out = sys.argv[1:3]; D = {'lead': .1, 'len': {}, 'audio': {}}; ys = {}
    for k, (f, beats, (lo, hi), rms) in PARTS.items():
        x = load(os.path.join(src, f)); x = np.trim_zeros(x); T, s = beat(x); beats = min(beats, int((len(x) / T) - 5)); y, s, c = loop(band(x, lo, hi), beats); y = flat(fit(y, P * beats), P); e = np.abs(band(y, 30, 900)).reshape(beats, P).mean(0); y = np.roll(y, -int(np.convolve(np.tile(e, 3), np.ones(300) / 300, 'same')[P:2 * P].argmax())); y *= rms / np.sqrt((y * y).mean()); y = np.tanh(y * 1.1) / 1.1
        print(f'{k}: beat {SR / T:.2f} Hz strength {s:.2f}, {beats} beats, seam match {c:.2f}, peak {abs(y).max():.2f}'); ys[k] = y
        g = int(.1 * SR); t = tempfile.NamedTemporaryFile(suffix='.mp3', delete=False).name; z = np.concatenate([y[-g:], y, y[:g * 3]]).astype(np.float32)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k' if k == 'air' else '64k', t], input=z.tobytes(), check=True); D['audio'][k] = base64.b64encode(open(t, 'rb').read()).decode(); D['len'][k] = len(y) / SR; os.remove(t)
    open(out, 'w').write('// Made by tools/heli.py from real recordings. Do not edit.\nglobalThis.HELI_DATA = ' + json.dumps(D) + ';\n'); print(os.path.getsize(out) // 1024, 'KB')
