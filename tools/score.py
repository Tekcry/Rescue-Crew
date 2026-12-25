"""Writes and renders the Storm winch score to js/score-data.js.

Original music. Played by Versilian Studios' VSCO 2 Community Edition orchestra (CC0, github.com/sgossner/VSCO-2-CE)
and the hi-hat from their VCSL (CC0, github.com/sgossner/VCSL).

  python3 -I tools/score.py <VSCO folder> <VCSL folder> <work folder> <out.js>      needs numpy and ffmpeg
"""
import sys, os, re, glob, wave, json, base64, subprocess
import numpy as np
VS, VC, WORK, OUT = sys.argv[1:5]
SR, BPM, BARS = 44100, 138, 24
S16 = 60 / BPM / 4; BAR = S16 * 16; N = int(round(BAR * BARS * SR)); rng = np.random.default_rng(7)
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}

# ---------- Samples ----------
def read(p):
    w = wave.open(p); n, ch, sw = w.getnframes(), w.getnchannels(), w.getsampwidth(); r = np.frombuffer(w.readframes(n), np.uint8).reshape(-1, sw)
    if sw == 3: v = (r[:, 0].astype(np.int32) | r[:, 1].astype(np.int32) << 8 | r[:, 2].astype(np.int32) << 16); v = np.where(v >= 1 << 23, v - (1 << 24), v) / 8388608
    else: v = r.copy().view('<i2')[:, 0] / 32768
    v = v.reshape(-1, ch); v = np.repeat(v, 2, 1) if ch == 1 else v[:, :2]
    if w.getframerate() != SR: t = np.arange(0, len(v), w.getframerate() / SR); v = np.stack([np.interp(t, np.arange(len(v)), v[:, c]) for c in (0, 1)], 1)
    return v.astype(np.float64)
def level(v, win=2205):
    e = np.convolve((v ** 2).mean(1), np.ones(win) / win, 'valid') if len(v) > win else np.array([(v ** 2).mean()]); return np.sqrt(e.max()) + 1e-9
def trim(v, th):
    a = np.abs(v).max(1); i = int(np.argmax(a > a.max() * th)); return v[max(0, i - 60):]
def pitch(v, m):  # how far, in semitones, the recording is from note m
    x = v[int(.06 * SR):int(.06 * SR) + 24000].mean(1)
    if len(x) < 6000: x = v.mean(1)
    x = x * np.hanning(len(x)); f = np.fft.rfft(x, 1 << 18); ac = np.fft.irfft(np.abs(f) ** 2); T = SR / (440 * 2 ** ((m - 69) / 12)); a, b = int(T / 2 ** (.9 / 12)), int(T * 2 ** (.9 / 12)) + 2; k = a + int(np.argmax(ac[a:b]))
    d = .5 * (ac[k - 1] - ac[k + 1]) / (ac[k - 1] - 2 * ac[k] + ac[k + 1] + 1e-12); return 12 * np.log2(T / (k + d)), ac[k] / ac[0]
class Inst:
    def __init__(self, folder, rx, shift=24, th=.06):
        self.s = {}; self.rr = 0; cents = []
        for p in sorted(glob.glob(os.path.join(glob.escape(VS), folder, '*.wav'))):
            m = re.search(rx, os.path.basename(p))
            if not m: continue
            n = NOTE[m[1][0]] + (1 if '#' in m[1] else 0) + int(m[2]) * 12 + shift; self.s.setdefault(n, {}).setdefault(int(m[3]), []).append(p)
        assert self.s, folder; self.c = {}; self.th = th; self.name = folder
    def get(self, m, vel):
        n = min(self.s, key=lambda k: (abs(k - m), k)); ly = sorted(self.s[n]); l = ly[min(len(ly) - 1, int(vel * len(ly)))]; ps = self.s[n][l]; self.rr += 1; p = ps[self.rr % len(ps)]
        if p not in self.c:
            v = trim(read(p), self.th); v = v / level(v); o, q = pitch(v, n); e = np.convolve(np.abs(v[:SR]).max(1), np.ones(400) / 400, 'same'); w = e[:int((.25 if q > 0 and len(v) > SR else .16) * SR)]; late = np.argmax(w > .85 * w.max()) / SR; cut = max(0, late - .06) * .7; v = v[int(cut * SR):]; self.c[p] = (v, o if q > .3 and abs(o) < .7 else 0, q, max(0, late - cut - .008))
        v, o, _, late = self.c[p]; r = 2 ** ((m - n - o) / 12); return v, r, late / r
def play(bus, inst, step, m, ln, vel=.8, gain=1., pan=0., loose=.004, rel=.09, soft=0.):
    v, r, late = inst.get(m, vel); t = step * S16 + rng.normal(0, loose) - late; dur = ln * S16 + late  # start early enough that the note speaks on the beat
    k = min(int((dur + rel) * SR), int((len(v) - 2) / r)); i = np.arange(k) * r; j = i.astype(int); f = (i - j)[:, None]; y = v[j] * (1 - f) + v[j + 1] * f
    e = np.ones(k); q = min(int(rel * SR), k); e[k - q:] *= np.cos(np.linspace(0, np.pi / 2, q)) ** 2
    if soft: a = min(int(soft * SR), k); e[:a] *= np.linspace(0, 1, a) ** 1.3
    put(bus, y * e[:, None], t, gain * (.35 + .65 * vel), pan)
def put(bus, y, t, g, pan=0.):
    i = int((t + (.15 if len(bus) != N else 0)) * SR) % len(bus); y = y * g * np.array([min(1, 1 - pan), min(1, 1 + pan)]); n = len(bus)
    while len(y): c = min(len(y), n - i); bus[i:i + c] += y[:c]; y = y[c:]; i = 0  # tails wrap round, so the loop has no seam
class Drum:
    def __init__(self, pats, decay=None, root=VS, hp=0):
        ps = [p for q in pats for p in sorted(glob.glob(os.path.join(glob.escape(root), q)))]; assert ps, pats; self.v = []; self.i = 0
        for p in ps:
            v = trim(read(p), .12)[:int(SR * 3)]; v = v / np.abs(v).max()
            if decay: v = v[:int(SR * decay * 6)]; v = v * np.exp(-np.maximum(0, np.arange(len(v)) / SR - .02) / decay)[:, None]
            if hp: v = filt(v, hp, None)
            self.v.append(v)
    def __call__(self, bus, step, g, pan=0., tune=0.):
        self.i += 1; v = self.v[self.i % len(self.v)]
        if tune: i = np.arange(0, len(v) - 2, 2 ** (tune / 12)); v = np.stack([np.interp(i, np.arange(len(v)), v[:, c]) for c in (0, 1)], 1)
        put(bus, v, step * S16 + abs(rng.normal(0, .0015)), g, pan)

# ---------- Mixing ----------
def filt(v, lo=None, hi=None, order=2):
    f = np.fft.rfft(v, axis=0); w = np.fft.rfftfreq(len(v), 1 / SR) + 1e-6; h = np.ones_like(w)
    if lo: h /= np.sqrt(1 + (lo / w) ** (2 * order))
    if hi: h /= np.sqrt(1 + (w / hi) ** (2 * order))
    return np.fft.irfft(f * h[:, None], len(v), axis=0)
def bell(v, fr, db, q=1.):
    f = np.fft.rfft(v, axis=0); w = np.fft.rfftfreq(len(v), 1 / SR) + 1e-6; return np.fft.irfft(f * (10 ** (db / 20 * np.exp(-(np.log2(w / fr) * q) ** 2)))[:, None], len(v), axis=0)
def hall(v, wet, secs=1.9, pre=.022, dark=5200):
    n = len(v); k = int(SR * secs); t = np.arange(k) / SR; r = np.random.default_rng(3).normal(size=(k, 2)) * np.exp(-t * 6.9 / secs)[:, None] * np.minimum(1, t / .012)[:, None]
    ir = np.zeros((n, 2)); p = int(pre * SR); ir[p:p + min(k, n - p)] = r[:n - p]
    for d, g in ((.011, .5), (.017, .42), (.027, .34), (.041, .25)): ir[int(d * SR), 0] += g * 9; ir[int(d * 1.13 * SR), 1] += g * 9
    ir = filt(ir, 160, dark); ir /= np.sqrt((ir ** 2).sum(0)); return v + wet * np.fft.irfft(np.fft.rfft(v, axis=0) * np.fft.rfft(ir, axis=0), n, axis=0)
def drive(v, a): return np.tanh(v * a) / a
def rms(v): return np.sqrt((v ** 2).mean())
def db(x): return 10 ** (x / 20)
def new(n=N): return np.zeros((n, 2))

# ---------- The players ----------
R = r'_([A-G]#?)(\d)_v(\d)'
vln, vla, vc = Inst('Strings/Violin Section/Spic', R), Inst('Strings/Viola Section/spic', R), Inst('Strings/Cello Section/spic', R)
cb = Inst('Strings/Solo Contrabass/Spic', R)
vlnL, vlaL, vcL = Inst('Strings/Violin Section/susVib', R, th=.02), Inst('Strings/Viola Section/susvib', R, th=.02), Inst('Strings/Cello Section/susvib', R, th=.02)
hnL, hnS, tbL, tbS = Inst('Brass/F Horn/sus', R, th=.05), Inst('Brass/F Horn/stac', R), Inst('Brass/Tenor Trombone/sus', R, th=.05), Inst('Brass/Tenor Trombone/stac', R)
tpL, tpS, tuS = Inst('Brass/Trumpet/sus', R, th=.05), Inst('Brass/Trumpet/stac', R), Inst('Brass/Tuba/stac', R)
P = 'VSCO 1 Percussion/'
kick = Drum(['Percussion/BDrumNewhit_v6*.wav', 'Percussion/BDrumNewhit_v7*.wav'], .11); thud = Drum([P + 'drums/bass/bdrum_muted_ff*.wav'], .16); big = Drum([P + 'drums/bass/bdrum_ff_1.wav', P + 'drums/bass/bdrum_fff_1.wav'], .5)
snare = Drum(['Percussion/Snare2-HitSN_v7*.wav', 'Percussion/Snare2-HitSN_v9*.wav'], .13); crack = Drum([P + 'drums/snare/drum3_marching/snare3_f_*.wav', P + 'drums/snare/drum3_marching/snare3_rimshot_f_1.wav'], .1); ghost = Drum(['Percussion/Snare2-HitSN_v3*.wav'], .06)
tom = Drum([P + 'drums/tenor/tenor_lower/tenor_ff_*.wav'], .3); war = Drum([P + 'drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_f*.wav'], .45); stick = Drum([P + 'drums/snare/drum1/snare1_click*.wav'], .05)
hat = Drum(['Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitC_v3*.wav', 'Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitC_v2*.wav'], .05, VC, 500); hatO = Drum(['Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitLoose*.wav'], .14, VC, 500)
crash = Drum([P + 'varMetal/Cymbals/clash/crash_hit_ff_loose.wav'], .9, hp=200); timp = Drum(['Percussion/Timpani/Timpani2_Hit_v4*.wav'], .7)

# ---------- The music: D minor, 24 bars, in phrases of eight ----------
# root for the bass, then the chord in close position
C = {'Dm': (38, [62, 65, 69]), 'Bb': (34, [62, 65, 70]), 'C': (36, [60, 64, 67]), 'F': (41, [60, 65, 69]), 'Gm': (43, [62, 67, 70]), 'Gm-': (31, [62, 67, 70]), 'A': (33, [61, 64, 69]), 'Am': (33, [60, 64, 69])}
FORM = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'F', 'Gm', 'A', 'Dm', 'Dm', 'Bb', 'C', 'Gm', 'Bb', 'C', 'A', 'Bb', 'C', 'Dm', 'Dm', 'Gm', 'F', 'Bb', 'A']
FIFTH = {k: 7 for k in C}
# string engine: 0 root, 1 third, 2 fifth, 3 octave. Leans 3+3+4+3+3
FIG = [[0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 1, 0, 0, 3, 2, 1], [0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 3, 2, 2, 1, 1, 0]]; LEAN = {0, 3, 6, 10, 13}
# bass riff: step, semitones from the root, length
RIFF = [[(0, 0, 2), (3, 0, 1), (6, 0, 2), (8, 12, 1), (10, 0, 1), (11, 0, 1), (14, 10, 1), (15, 12, 1)], [(0, 0, 2), (3, 0, 1), (6, 0, 2), (8, 0, 1), (10, 12, 2), (12, 10, 1), (13, 7, 1), (14, 0, 2)]]
KICK = [[0, 6, 10], [0, 3, 10, 11]]
STAB = {0: [0, 3], 2: [0, 3, 6], 3: [10, 13], 4: [0, 3], 6: [0, 3, 6], 7: [0, 3, 6, 10, 13]}
TUNE = [(0, 62, 10), (10, 65, 2), (12, 67, 4), (16, 69, 12), (28, 67, 2), (30, 65, 2), (32, 70, 6), (38, 69, 2), (40, 65, 8), (48, 67, 10), (58, 64, 2), (60, 60, 4), (64, 62, 10), (74, 65, 2), (76, 69, 4), (80, 72, 12), (92, 70, 2), (94, 69, 2), (96, 70, 6), (102, 69, 2), (104, 67, 8), (112, 69, 8), (120, 64, 4), (124, 69, 4),
        (128, 74, 10), (138, 72, 2), (140, 69, 4), (144, 69, 8), (152, 65, 4), (156, 67, 4), (160, 70, 6), (166, 72, 2), (168, 74, 8), (176, 72, 10), (186, 70, 2), (188, 67, 4), (192, 70, 6), (198, 69, 2), (200, 67, 8), (208, 70, 6), (214, 72, 2), (216, 74, 8), (224, 76, 12), (236, 72, 4), (240, 73, 8), (248, 69, 8),
        (256, 74, 16), (272, 76, 8), (280, 72, 8), (288, 77, 12), (300, 76, 2), (302, 74, 2), (304, 69, 16), (320, 70, 8), (328, 74, 8), (336, 72, 8), (344, 69, 8), (352, 70, 6), (358, 69, 2), (360, 65, 8), (368, 64, 8), (376, 69, 4), (380, 73, 4)]
# violins above the tune, slower, moving against it
SKY = [(0, 74, 16), (16, 77, 16), (32, 77, 16), (48, 76, 16), (64, 74, 16), (80, 77, 8), (88, 81, 8), (96, 79, 16), (112, 76, 8), (120, 73, 8), (128, 77, 16), (144, 81, 16), (160, 82, 8), (168, 77, 8), (176, 79, 16), (192, 79, 16), (208, 82, 8), (216, 77, 8), (224, 79, 8), (232, 84, 8), (240, 81, 16),
       (256, 82, 16), (272, 79, 8), (280, 84, 8), (288, 86, 16), (304, 81, 16), (320, 82, 16), (336, 81, 16), (352, 77, 8), (360, 82, 8), (368, 81, 16)]

def bed():
    s = new()
    for b, c in enumerate(FORM):
        r, ch = C[c]; w = b * 16
        play(s, vcL, w, r + 12 if r < 40 else r, 16.6, .3, .8, -.1, .01, .45, .12); play(s, vlaL, w, ch[0], 16.6, .3, .6, .15, .01, .45, .16); play(s, vlaL, w, ch[1], 16.6, .3, .55, .25, .01, .45, .16); play(s, vlnL, w, ch[2], 16.6, .3, .5, -.3, .01, .45, .2)
    return hall(filt(s, 60, 6500), .5)
def engine():
    s, b_, d = new(), new(), new()
    for b, c in enumerate(FORM):
        r = C[c][0]
        for i, o, l in RIFF[b % 2]:
            m = r + o; v = .95 if i in (0, 6, 10) else .7; play(b_, cb, b * 16 + i, m if m > 27 else m + 12, l * .9, v, .9, 0, .003, .06); play(s, vc, b * 16 + i, m + 12 if m + 12 < 60 else m, l * .9, v, .55, .12, .004, .08)
        for i in range(0, 16, 2): hat(d, b * 16 + i, .34 if i % 4 == 0 else .2, .25)
        for i in (3, 7, 13): hat(d, b * 16 + i, .1, .25)
        thud(d, b * 16, .62); thud(d, b * 16 + 10, .4); stick(d, b * 16 + 4, .22, -.2); stick(d, b * 16 + 12, .26, -.2)
    sub = new(); t0 = 0
    for b, c in enumerate(FORM):  # a plain low sine doubling the bass, for weight
        r = C[c][0]; r = r if r > 32 else r + 12
        for i, o, l in RIFF[b % 2]:
            k = int((l * S16 + .05) * SR); t = np.arange(k) / SR; m = r + (0 if o >= 10 else o); y = np.sin(2 * np.pi * 440 * 2 ** ((m - 69) / 12) * t) * np.minimum(1, t / .006) * np.minimum(1, (k / SR - t) / .05); put(sub, np.repeat(y[:, None], 2, 1), (b * 16 + i) * S16, .5)
    low = drive(filt(b_, 35, 3200) / rms(b_) * .12, 2.4) * 1. + sub * .16
    low = bell(low, 135, -4)
    return low + hall(filt(s, 90, 6000) / rms(s) * .045, .3) + hall(d, .12, 1.) * .42
def strings():
    s, h = new(), new()
    for b, c in enumerate(FORM):
        ch = C[c][1]; r = ch[0]; root = C[c][0] % 12; lo = next(m for m in range(50, 62) if m % 12 == root); tri = [m for m in range(lo, lo + 13) if m % 12 in {x % 12 for x in ch}]; tone = [lo] + [m for m in tri if m != lo][:2] + [lo + 12]
        for i in range(16):
            m = tone[FIG[b % 2][i]]; v = .95 if i in LEAN else .42 + .1 * (i % 2 == 0)
            play(s, vla, b * 16 + i, m, .85, v, 1, .22, .004, .07); play(s, vln, b * 16 + i, m + 12, .85, v, .75, -.28, .005, .07)
            if i in LEAN: play(s, vc, b * 16 + i, m - 12 if m - 12 >= 36 else m, 1.2, v, .8, .1, .004, .09)
    return hall(filt(s, 110, 9000), .38)
def drums():
    s, w = new(), new()
    for b in range(BARS):
        o = b * 16; fill = b % 8 == 7
        for i in KICK[b % 2]: kick(s, o + i, .95 if i == 0 else .75); thud(s, o + i, .5)
        for i in (4, 12): snare(s, o + i, .7); crack(s, o + i, .42, .05)
        for i in (7, 9, 15): ghost(s, o + i, .16 if i != 15 else .22)
        for i in range(16):
            if i == 14 and b % 2: hatO(s, o + i, .3, .25)
            elif i % 2 == 0: hat(s, o + i, .4 if i % 4 == 0 else .26, .25)
            else: hat(s, o + i, .11, .25)
        if b % 4 == 0: war(w, o, .9); war(w, o + 3, .5)
        if b % 4 == 2: war(w, o, .7)
        if fill:
            for n, i in enumerate((8, 9, 10, 11, 12, 13, 14, 15)): tom(w, o + i, .4 + n * .05, .3 - n * .08, 4 - n * .7)
        if b % 8 == 0: crash(w, o, .3, -.2)
    dr = drive(hall(s, .1, .8), 1.5); br = new()
    for b, c in enumerate(FORM):
        for i in STAB.get(b % 8, []):
            r, ch = C[c]; v = .9 if i in (0, 10) else .75; g = 1. if i in (0, 10) else .8
            play(br, tbS, b * 16 + i, ch[0] - 12, 1.3, v, g, .2); play(br, tbS, b * 16 + i, ch[2] - 12, 1.3, v, g, .3); play(br, tuS, b * 16 + i, r if r > 33 else r + 12, 1.3, v, g, .05); play(br, hnS, b * 16 + i, ch[1], 1.3, v, g * .8, -.25)
    return dr * .5 + hall(w, .5) * .34 + hall(filt(br, 60, 5200), .45) / rms(br) * .032
def tune():
    s, t = new(), new()
    for i, m, l in TUNE:
        v = .85 if l > 3 else .7; play(s, hnL, i, m, l * .97, v, 1, -.2, .006, .12); play(s, hnL, i, m, l * .97, .6, .55, .12, .012, .14); play(s, tbL, i, m - 12, l * .97, .7, .8, .22, .006, .12); play(s, vcL, i, m - 12 if m > 66 else m, l * .98, .8, .5, .08, .01, .15, .03)
    for b, c in enumerate(FORM):
        if b % 2 == 0: timp(t, b * 16, .7, .1, (C[c][0] % 12 - 2 + 6) % 12 - 6)
    return hall(filt(s, 80, 6500), .5) / rms(s) * .062 + hall(t, .4) * .17
def high():
    s, t = new(), new()
    for i, m, l in SKY: play(s, vlnL, i, m, l * .99, .85, 1, -.25, .008, .2, .04); play(s, vlaL, i, m - 12, l * .99, .8, .8, .25, .008, .2, .04)
    for i, m, l in TUNE:
        if l >= 6: play(t, tpL, i, m, l * .95, .55, 1, .15, .006, .12)
    for b, c in enumerate(FORM):
        if b % 8 == 7:
            for i in (0, 3, 6, 10, 13): play(t, tpS, b * 16 + i, C[c][1][2], 1.3, .8, .9, .1)
        war(s, b * 16 + 6, .5 * 6); 
    return hall(filt(s, 90, 9000), .5) / rms(s) * .05 + hall(filt(t, 200, 6000), .5) / rms(t) * .026
def shot(kind):
    n = int(5 * SR); s, w = new(n), new(n)
    if kind == 'hit':
        big(w, 0, 1); war(w, 0, .8); crash(w, 0, .28)
        for m in (38, 50, 57): play(s, tbS, 0, m, 1.6, .95, 1)
        for m in (62, 65): play(s, hnS, 0, m, 1.6, .95, .8)
        return hall(filt(s, 50, 5000), .5) / level(s) * .13 + hall(w, .5) * .3
    if kind == 'win':  # up through the tune's own opening, home on D major
        for i, ch, l in ((0, [46, 58, 62, 65, 70], 3), (3, [48, 60, 64, 67, 72], 3), (6, [50, 57, 62, 66, 69, 74], 18)):
            for m in ch:
                a = (hnL, tbL)[m < 60]; play(s, a, i, m, l * .97, .85, 1, -.15 if m >= 60 else .2, .004, .5 if l > 3 else .08); play(s, vlnL if m > 66 else vcL, i, m, l * .97, .8, .5, 0, .006, .5)
        for i in (0, 3, 6): big(w, i, .7); snare(w, i, .3)
        crash(w, 6, .4); timp(w, 6, .8)
    else:
        for i, ch, l in ((0, [46, 53, 62], 7), (8, [45, 52, 60], 7), (16, [38, 50, 57, 62], 14)):
            for m in ch: play(s, vcL if m < 58 else vlaL, i, m, l, .4, 1, 0, .008, .5, .05); play(s, hnL, i, m, l, .2, .35, 0, .008, .5, .05)
        big(w, 16, .4)
    return hall(filt(s, 60, 6500), .6) / level(s) * .15 + hall(w, .5) * .25

JOBS = {'bed': bed, 'engine': engine, 'strings': strings, 'drums': drums, 'tune': tune, 'high': high, 'hit': lambda: shot('hit'), 'win': lambda: shot('win'), 'lose': lambda: shot('lose')}
if __name__ == '__main__':
    k = sys.argv[5] if len(sys.argv) > 5 else None
    if k:  # render one part
        rng = np.random.default_rng(sum(map(ord, k))); v = JOBS[k]()
        for i in [vln, vla, vc, cb, vlnL, vlaL, vcL, hnL, hnS, tbL, tbS, tpL, tpS, tuS]:
            if i.c: q = [x[1] for x in i.c.values()]; print(k, i.name, 'samples', len(q), 'tuning fixed by up to %.0f cents' % (100 * max(map(abs, q))), 'pitch certainty low on', sum(x[2] < .3 for x in i.c.values()))
        np.save(os.path.join(WORK, k + '.npy'), v.astype(np.float32)); sys.exit()
    ps = [subprocess.Popen([sys.executable, '-I', __file__, VS, VC, WORK, OUT, j]) for j in JOBS]; assert not any([p.wait() for p in ps])
    v = {j: np.load(os.path.join(WORK, j + '.npy')).astype(np.float64) for j in JOBS}
    if '--raw' in os.environ.get('SCORE', ''): sys.exit()
    TRIM = {'bed': (-25, 1), 'strings': (-23.5, 1)}  # loudness of the two parts that have none set above
    for j, (d, _) in TRIM.items(): v[j] *= db(d) / rms(v[j])
    lead = .25; pre = int(lead * SR); audio = {}
    for j in JOBS:
        y = np.concatenate([v[j][-pre:], v[j], v[j][:pre]]) if len(v[j]) == N else np.concatenate([np.zeros((pre, 2)), v[j]])
        if len(v[j]) != N: y[-SR:] *= np.linspace(1, 0, SR)[:, None]
        np.save(os.path.join(WORK, j + '.npy'), v[j].astype(np.float32)); pk = np.abs(y).max(); assert pk < 1.4, (j, pk)
        o = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', '-f', 'mp3', '-'], input=(np.clip(y * .7, -1, 1) * 32767).astype('<i2').tobytes(), capture_output=True, check=True).stdout; audio[j] = base64.b64encode(o).decode()
        print(j, 'rms %.1f dB, peak %.2f, %d KB' % (20 * np.log10(rms(v[j])), pk, len(o) // 1024))
    open(OUT, 'w').write('// Rendered by tools/score.py. Do not edit.\nglobalThis.SCORE_DATA = ' + json.dumps({'lead': lead, 'length': N / SR, 'bar': N / SR / BARS, 'audio': audio}) + ';\n')
