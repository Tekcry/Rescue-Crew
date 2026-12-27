"""Checks the scores the game plays, from the data files alone: every layer decodes, the loop is a whole number of bars, layers
are the same length and start together, the loop comes round without a click, nothing clips, and each level is about as loud in
every score, so switching score mid-rescue does not jump.

  python3 -I tools/score_check.py [repo folder]        needs numpy and ffmpeg; exits 1 if a check fails
"""
import sys, os, re, json, base64, subprocess
import numpy as np
ROOT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SR = 44100; bad = []
VOL = 1.1 * .5  # the loudest the game plays it: Music: medium, into the master gain
def flag(ok, msg):
    if not ok: bad.append(msg); print('   FAIL ' + msg)
def decode(b):
    p = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=sample_rate,channels,start_time:format=bit_rate', '-of', 'json', '-'], input=b, capture_output=True); i = json.loads(p.stdout)
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], input=b, capture_output=True, check=True).stdout, '<f4').reshape(-1, 2).astype(np.float64)
    s = i['streams'][0]; return x, int(s['sample_rate']), int(s['channels']), float(s.get('start_time', 0)), int(i['format'].get('bit_rate', 0)) // 1000
def lufs(x):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128=peak=true', '-f', 'null', '-'], input=x.astype('<f4').tobytes(), capture_output=True).stderr.decode().split('Summary:')[-1]
    return float(re.search(r'I:\s+(-?[\d.]+) LUFS', o)[1]), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', o)[1])
def scores():
    """The scores as the game sees them: name -> lead, length, bar, mix, audio (base64)."""
    out = {}; a = open(os.path.join(ROOT, 'js/score-data.js')).read(); d = json.loads(a[a.index('{'):a.rindex('}') + 1])
    m = re.search(r'const ORIGINAL = (\{.*?\});', open(os.path.join(ROOT, 'js/music.js')).read()); out['original'] = dict(d, mix=json.loads(re.sub(r'(\w+):', r'"\1":', m[1]).replace('[.', '[0.').replace(' .', ' 0.')), file='js/score-data.js')
    c = open(os.path.join(ROOT, 'js/score-clock.js')).read(); A = json.loads(re.search(r'const A = (\{.*?\}), S = ', c, re.S)[1])
    for n, mix in re.findall(r'S\.(\w+) = \{ \.\.\.A, mix: (\{.*?\}) \};', c): out[n] = dict(A, mix=json.loads(mix), file='js/score-clock.js')
    return out
S = scores(); cache = {}; loud = {}
for name, D in S.items():
    lead, length, bar = D['lead'], D['length'], D['bar']; bars = length / bar; ls = int(round(lead * SR)); n = int(round(length * SR)); print('\n== %s (%s, %.2f MB): loop %.3f s = %.4f bars of %.4f s (%.1f bpm)' % (name, D['file'], os.path.getsize(os.path.join(ROOT, D['file'])) / 1e6, length, bars, bar, 240 / bar))
    flag(abs(bars - round(bars)) < 1e-6, name + ': loop is not a whole number of bars'); flag(abs(length * SR - n) < 1e-6, name + ': loop is not a whole number of samples')
    flag(set(D['mix']) <= set(D['audio']) and all(len(v) == 5 for v in D['mix'].values()), name + ': mix names a layer that is not there, or not five levels'); flag({'hit', 'win', 'lose'} <= set(D['audio']), name + ': a one-shot is missing')
    buf = {}
    for k, b64 in D['audio'].items():
        if id(b64) not in cache: cache[id(b64)] = decode(base64.b64decode(b64))
        buf[k] = cache[id(b64)]
    lens = {k: len(buf[k][0]) for k in D['mix']}; rates = {buf[k][1] for k in D['mix']}; starts = {round(buf[k][3], 6) for k in D['mix']}
    flag(len(set(lens.values())) == 1, name + ': layers differ in length ' + str(lens)); flag(rates == {SR}, name + ': layers not all at 44.1 kHz ' + str(rates)); flag(len(starts) == 1, name + ': layers start at different times ' + str(starts)); flag(min(lens.values()) >= ls + n + 64, name + ': layers end before the loop does')
    print('   layers: %d samples each, %s Hz, decoder start %s s; loop runs sample %d to %d' % (min(lens.values()), rates, starts, ls, ls + n))
    for k in D['audio']:
        x, sr, ch, t0, kb = buf[k]; pk = np.abs(x).max(); flag(pk < .999, '%s %s: clips (peak %.3f)' % (name, k, pk)); row = '   %-8s %s %3d kbit/s, %5.1f s, peak %.2f' % (k, 'mono  ' if ch == 1 else 'stereo', kb, len(x) / SR, pk)
        if k in D['mix']:
            # the seam: the player jumps from the last sample of the loop to its first. Had the sound simply carried on it would have
            # reached sample [end]; the click is how far [start] is from that, set against the steps this layer takes all the time.
            m = x.mean(1); dif = np.abs(np.diff(m[ls:ls + n])); jump = abs(m[ls] - m[ls + n]); step = abs(m[ls] - m[ls + n - 1]); top = np.percentile(dif, 99.9); w = 4096; lp = lambda v: np.fft.irfft(np.fft.rfft(v * np.hanning(len(v))) * (np.fft.rfftfreq(len(v), 1 / SR) < 2000)); a, z = lp(m[ls - w:ls + w]), lp(m[ls + n - w:ls + n + w]); err = 20 * np.log10(np.sqrt(((a - z) ** 2).mean()) / (np.sqrt((a ** 2).mean()) + 1e-9) + 1e-9)
            row += ' | seam: off by %.4f, step across it %.4f (ordinary steps: 99.9%% under %.4f, largest %.4f); below 2 kHz the two sides match to %.0f dB' % (jump, step, top, dif.max(), err)
            flag(max(jump, step) <= top, '%s %s: a click at the loop seam' % (name, k)); flag(err < -12, '%s %s: the loop does not come round onto itself' % (name, k))  # the two sides are the same sound packed twice, so this is the packing's own noise
        print(row)
    loud[name] = []
    for lv in range(5):
        y = sum(buf[k][0][ls:ls + n] * D['mix'][k][lv] for k in D['mix']); I, tp = lufs(np.concatenate([y, y])); loud[name].append(I); pk = np.abs(y).max() * VOL
        flag(pk < 1, '%s level %d: the mix clips at Music: medium (peak %.2f)' % (name, lv, pk)); print('   level %d: %6.1f LUFS, peak of the mix %.2f (%.2f at the loudest music setting)' % (lv, I, np.abs(y).max(), pk))
    for k in ('hit', 'win', 'lose'): I, tp = lufs(np.concatenate([buf[k][0], np.zeros((SR, 2))])); loud[name].append(I); print('   %-5s: %6.1f LUFS' % (k, I))
print('\n== loudness against the original, LU (levels 0-4, then hit, win, lose)')
for name in S:
    if name == 'original': continue
    d = [a - b for a, b in zip(loud[name], loud['original'])]; print('   %-6s %s' % (name, ' '.join('%+.1f' % v for v in d))); flag(max(map(abs, d[:5])) <= 1.5, name + ': a level is more than 1.5 LU from the original'); flag(max(map(abs, d[5:])) <= 3, name + ': a one-shot is more than 3 LU from the original')
print('\n' + ('FAILED: ' + '; '.join(bad) if bad else 'all right')); sys.exit(1 if bad else 0)
