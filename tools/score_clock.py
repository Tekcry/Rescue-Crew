"""Writes and renders the "Clock" score to js/score-clock.js: two scores, "drive" and "clock", from one set of layers.

Original music, all orchestra, one tempo: B minor at 118 beats a minute. A ticking clock and a soft heartbeat, a bass that holds
B and moves to F sharp for the last four bars, and a three-note chord whose voices take turns stepping up a bar at a time. The
loop is twenty bars; its last four sit on the dominant, so it falls back to B minor as it comes round. The two scores differ
only in when the spiccato sixteenths come in (their MIX tables, at the foot of this file).
Played by Versilian Studios' VSCO 2 Community Edition orchestra (CC0, github.com/sgossner/VSCO-2-CE).

  python3 -I tools/score_clock.py <VSCO folder> <VCSL folder> <work folder> <out.js>      needs numpy and ffmpeg
"""
import sys, os, re, glob, wave, json, base64, subprocess
import numpy as np
VS, VC, WORK, OUT = sys.argv[1:5]
SR, BPM, BARS, LEAD, RUNUP = 44100, 118, 20, .25, .15
S16 = 60 / BPM / 4; BAR = S16 * 16; N = int(round(BAR * BARS * SR)); rng = np.random.default_rng(7)
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def hv(v, a=.07): return float(np.clip(v * (1 + rng.normal(0, a)), .02, 1.))  # a human hand never hits twice the same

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
def offset(x, f0):
    """Semitones between a stretch of sound and the note at f0, read from its strongest low partial; and how sure (0..1)."""
    if len(x) < 6000: return 0., 0.
    F = np.abs(np.fft.rfft(x * np.hanning(len(x)), 1 << 18)); best = None
    for h in (1, 2, 3):
        if h * f0 * 1.06 > SR / 2: break
        a, b = [int(h * f0 * 2 ** (c / 12) * (1 << 18) / SR) for c in (-.9, .9)]; k = a + int(F[a:b + 1].argmax()); l0, l1, l2 = np.log(F[k - 1:k + 2] + 1e-12); d = .5 * (l0 - l2) / (l0 - 2 * l1 + l2 - 1e-12)
        if best is None or F[k] > best[0]: best = (F[k], 12 * np.log2((k + d) * SR / (1 << 18) / (h * f0)))
    return best[1], float(best[0] / (F.max() + 1e-12))
def pitch(v, m, held):
    """How far the recording is from note m. Held notes are read half second by half second: some takes drift while they sound,
    and a take that wanders more than 30 cents is reported as unusable (None) so another can be chosen."""
    x = v.mean(1); f0 = 440 * 2 ** ((m - 69) / 12)
    if not held: o, q = offset(x[int(.06 * SR):int(.06 * SR) + 40000], f0); return o if q > .3 and abs(o) < .7 else 0.
    w = [offset(x[int(a * SR):int((a + .5) * SR)], f0)[0] for a in (.1, .6, 1.1)]
    return None if max(w) - min(w) > .3 else float(np.median(w))
class Inst:
    def __init__(self, folder, rx=r'_([A-G]#?)(\d)_v(\d)', shift=24, th=.06, key=None, keep=30., held=False, top=1.):
        self.s = {}; self.rr = 0; self.c = {}; self.th = th; self.name = folder; self.keep = keep; self.held = held; self.top = top
        for p in sorted(glob.glob(os.path.join(glob.escape(VS), folder, '*.wav'))):
            m = re.search(rx, os.path.basename(p))
            if not m: continue
            n, l = key(m) if key else (NOTE[m[1][0]] + (1 if '#' in m[1] else 0) + int(m[2]) * 12 + shift, int(m[3]))
            self.s.setdefault(n, {}).setdefault(l, []).append(p)
        assert self.s, folder
    def load(self, p, n):
        if p not in self.c:
            v = trim(read(p), self.th)[:int(self.keep * SR)]; v = v / level(v); o = pitch(v, n, self.held); e = np.convolve(np.abs(v[:SR]).max(1), np.ones(400) / 400, 'same'); w = e[:int((.25 if len(v) > SR else .16) * SR)]; late = np.argmax(w > .85 * w.max()) / SR; cut = max(0, late - .06) * .7; self.c[p] = (v[int(cut * SR):], o, max(0, late - cut - .008))
        return self.c[p]
    def get(self, m, vel, sh=0):
        ks = sorted(self.s, key=lambda k: (abs(k - m), k)); n = ks[min(sh, len(ks) - 1)]; n = n if abs(n - m) <= 4 else ks[0]; ly = sorted(self.s[n]); want = min(len(ly) - 1, int(min(vel, self.top) * len(ly))); self.rr += 1
        for l in sorted(ly, key=lambda l: abs(ly.index(l) - want)):  # the layer asked for, or the nearest one whose take holds its pitch
            ps = self.s[n][l]; v, o, late = self.load(ps[self.rr % len(ps)], n)
            if o is not None: break
        r = 2 ** ((m - n - (o or 0)) / 12); return v, r, late / r
def put(bus, y, t, g, pan=0.):
    y = y * (g * np.array([min(1, 1 - pan), min(1, 1 + pan)])); n = len(bus)
    if n != N:  # a one-shot: straight through, after its run-up
        i = int((t + RUNUP) * SR)
        if i < 0: y = y[-i:]; i = 0
        c = min(len(y), n - i)
        if c > 0: bus[i:i + c] += y[:c]
        return
    i = int(round(t * SR)) % n
    while len(y): c = min(len(y), n - i); bus[i:i + c] += y[:c]; y = y[c:]; i = 0  # tails wrap round, so the loop has no seam
def play(bus, ins, step, m, ln, vel=.8, gain=1., pan=0., loose=.004, rel=.09, soft=0., cents=0., sh=0, swell=None, dt=0., curve=1.):
    """One note. step and ln in sixteenths; swell=(a, b) moves the level across the note; soft is a fade-in in seconds."""
    vel = min(.999, max(.01, vel)); v, r, late = ins.get(m, vel, sh); r *= 2 ** (cents / 1200); t = step * S16 + rng.normal(0, loose) + dt - late; dur = ln * S16 + late  # start early enough that the note speaks on the beat
    k = min(int((dur + rel) * SR), int((len(v) - 2) / r))
    if k < 8: return
    i = np.arange(k) * r; j = i.astype(int); f = (i - j)[:, None]; y = v[j] * (1 - f) + v[j + 1] * f
    e = np.ones(k); q = min(int(rel * SR), k); e[k - q:] *= np.cos(np.linspace(0, np.pi / 2, q)) ** 2
    if soft: a = min(int(soft * SR), k); e[:a] *= np.linspace(0, 1, a) ** 1.3
    if swell: e *= swell[0] + (swell[1] - swell[0]) * np.linspace(0, 1, k) ** curve
    put(bus, y * e[:, None], t, gain * (.35 + .65 * vel), pan)
def sect(bus, ins, step, m, ln, vel=.8, gain=1., pan=0., n=3, width=.14, loose=.007, **kw):
    """A desk of n players on one note: neighbouring recordings, a few cents and milliseconds apart."""
    for p in range(n): play(bus, ins, step, m, ln, hv(vel, .04), gain / n ** .5, pan + (p - (n - 1) / 2) * width, loose, sh=p % 3, cents=rng.normal(0, 4) if n > 1 else 0, dt=rng.uniform(0, .012), **kw)
class Drum:
    def __init__(self, pats, decay=None, root=None, hp=0, secs=3.):
        ps = [p for q in pats for p in sorted(glob.glob(os.path.join(glob.escape(root or VS), q)))]; assert ps, pats; self.v = []; self.i = 0
        for p in ps:
            v = trim(read(p), .12)[:int(SR * secs)]; v = v / np.abs(v).max()
            if decay: v = v[:int(SR * decay * 6)]; v = v * np.exp(-np.maximum(0, np.arange(len(v)) / SR - .02) / decay)[:, None]
            if hp: v = filt(v, hp, None)
            q = min(len(v), 400); v[-q:] *= np.linspace(1, 0, q)[:, None]; self.v.append(v)
    def __call__(self, bus, step, g, pan=0., tune=0., loose=.0025, exact=False):
        self.i += 1; v = self.v[self.i % len(self.v)]; tune = tune + (0 if exact else rng.normal(0, .12))
        i = np.arange(0, len(v) - 2, 2 ** (tune / 12)); j = i.astype(int); f = (i - j)[:, None]; put(bus, v[j] * (1 - f) + v[j + 1] * f, step * S16 + abs(rng.normal(0, loose)), g * (1 + rng.normal(0, .05)), pan)
def roll(bus, drum, a, b, v0, v1, per=1., pan=0., curve=1.6, **kw):  # a roll from step a to b, growing or dying
    n = max(2, int(round((b - a) / per)))
    for i in range(n): drum(bus, a + i * per, (v0 + (v1 - v0) * (i / (n - 1)) ** curve) * (1.12 if i % 2 == 0 else .9), pan, **kw)
_sw = {}
def swell(bus, step, g=.5, secs=2.6, kind='susp_hit_softmall_roll2_cresc.wav'):
    """A suspended cymbal roll that grows into the given step."""
    if kind not in _sw: v = read(VS + '/VSCO 1 Percussion/varMetal/Cymbals/susp/' + kind); _sw[kind] = (v, int(np.argmax(np.convolve(np.abs(v).max(1), np.ones(2000) / 2000, 'same'))))
    v, pk = _sw[kind]; a = max(0, pk - int(secs * SR)); z = min(len(v), pk + int(1.2 * SR)); y = v[a:z].copy(); y /= np.abs(y).max(); n = pk - a; y[:n] *= (np.linspace(0, 1, n) ** .8)[:, None]; y[n:] *= np.exp(-np.arange(len(y) - n) / SR / .35)[:, None]
    put(bus, y, step * S16 - n / SR, g)
TIMP = {1: 41.47, 2: 46.70, 3: 49.52, 4: 52.46, 5: 54.60}  # the kettledrums' own notes, measured from the recordings
class Timp:
    def __init__(self): self.d = {k: Drum(['Percussion/Timpani/Timpani%d_Hit_v4*.wav' % k, 'Percussion/Timpani/Timpani%d_Hit_v3*.wav' % k], 1.1, secs=5.) for k in TIMP}
    def __call__(self, bus, step, m, g, pan=.15):
        m = 41 + (m - 41) % 12; m = m if m <= 56 else m - 12; k = min(TIMP, key=lambda k: abs(TIMP[k] - m)); self.d[k](bus, step, g, pan, m - TIMP[k], exact=True)

# ---------- Mixing ----------
def filt(v, lo=None, hi=None, order=2):
    f = np.fft.rfft(v, axis=0); w = np.fft.rfftfreq(len(v), 1 / SR) + 1e-6; h = np.ones_like(w)
    if lo: h /= np.sqrt(1 + (lo / w) ** (2 * order))
    if hi: h /= np.sqrt(1 + (w / hi) ** (2 * order))
    return np.fft.irfft(f * h[:, None], len(v), axis=0)
def bell(v, fr, db_, q=1.):
    f = np.fft.rfft(v, axis=0); w = np.fft.rfftfreq(len(v), 1 / SR) + 1e-6; return np.fft.irfft(f * (10 ** (db_ / 20 * np.exp(-(np.log2(w / fr) * q) ** 2)))[:, None], len(v), axis=0)
def shelf(v, fr, db_, slope=2.):
    f = np.fft.rfft(v, axis=0); w = np.fft.rfftfreq(len(v), 1 / SR) + 1e-6; return np.fft.irfft(f * (10 ** (db_ / 20 / (1 + np.exp(-slope * np.log2(w / fr)))))[:, None], len(v), axis=0)
def hall(v, wet, secs=1.9, pre=.022, dark=5200):
    n = len(v); k = int(SR * secs); t = np.arange(k) / SR; r = np.random.default_rng(3).normal(size=(k, 2)) * np.exp(-t * 6.9 / secs)[:, None] * np.minimum(1, t / .012)[:, None]
    ir = np.zeros((n, 2)); p = int(pre * SR); ir[p:p + min(k, n - p)] = r[:n - p]
    for d, g in ((.011, .5), (.017, .42), (.027, .34), (.041, .25)): ir[int(d * SR), 0] += g * 9; ir[int(d * 1.13 * SR), 1] += g * 9
    ir = filt(ir, 160, dark); ir /= np.sqrt((ir ** 2).sum(0)); return v + wet * np.fft.irfft(np.fft.rfft(v, axis=0) * np.fft.rfft(ir, axis=0), n, axis=0)
def drive(v, a): return np.tanh(v * a) / a
def rms(v): return np.sqrt((v ** 2).mean()) + 1e-12
def db(x): return 10 ** (x / 20)
def new(n=N): return np.zeros((n, 2))
def tone(v): return shelf(bell(bell(filt(v, 42, 15500, 3), 110, -1., .8), 4200, 1.5, 1.2), 5200, 2.)  # the same finish on every layer; the game adds the dip for voices itself

# ---------- The players ----------
vln, vla, vc, cb = Inst('Strings/Violin Section/Spic'), Inst('Strings/Viola Section/spic'), Inst('Strings/Cello Section/spic'), Inst('Strings/Solo Contrabass/Spic')
vlnL, vlaL, vcL, cbL = Inst('Strings/Violin Section/susVib', th=.02, held=True), Inst('Strings/Viola Section/susvib', th=.02, held=True), Inst('Strings/Cello Section/susvib', th=.02, held=True), Inst('Strings/Solo Contrabass/SusVib', th=.03, held=True)
hnL, hnS, tbL, tbS = Inst('Brass/F Horn/sus', th=.05, held=True), Inst('Brass/F Horn/stac'), Inst('Brass/Tenor Trombone/sus', th=.05, held=True), Inst('Brass/Tenor Trombone/stac')
tpL, tpS, tuS, tuL = Inst('Brass/Trumpet/sus', th=.05, held=True), Inst('Brass/Trumpet/stac'), Inst('Brass/Tuba/stac'), Inst('Brass/Tuba/sus', th=.05, held=True, top=.6)  # the loudest tuba takes scoop up to the note
piano = Inst('Keys/Upright Piano', r'dyn(\d)_rr1_(\d+)', th=.05, key=lambda m: (21 + 2 * int(m[2]), int(m[1])), keep=7.)
P = 'VSCO 1 Percussion/'
thud = Drum([P + 'drums/bass/bdrum_muted_ff*.wav'], .16); big = Drum([P + 'drums/bass/bdrum_ff_1.wav', P + 'drums/bass/bdrum_fff_1.wav', P + 'drums/bass/bdrum_fff_2.wav'], .5); soft = Drum([P + 'drums/bass/bdrum_muted_mp_*.wav', P + 'drums/bass/bdrum_muted_mf_1.wav'], .14)
tom = Drum([P + 'drums/tenor/tenor_lower/tenor_ff_*.wav'], .3); war = Drum([P + 'drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_f*.wav'], .45); stick = Drum([P + 'drums/snare/drum1/snare1_click*.wav'], .05)
taiko = Drum([P + 'drums/other/ethnic/giant/sticks/EthnicLargeSticks_hit_f*.wav'], .28)
crash = Drum([P + 'varMetal/Cymbals/clash/crash_hit_ff_loose.wav', P + 'varMetal/Cymbals/clash/crash_hit_fff_loose.wav'], 1.1, hp=200, secs=6.); splash = Drum([P + 'varMetal/Cymbals/susp/susp_hit_hardmall_f.wav', P + 'varMetal/Cymbals/susp/susp_hit_softmall_ff.wav'], .9, hp=250, secs=5.)
timp = Timp(); troll = lambda q: (lambda bus, s, g, pan: timp(bus, s, q, g))

# ---------- The music ----------
st = lambda b, k=0: b * 16 + k
# the ladder: one voice of the chord steps up each bar; the last four bars are F sharp major, which pulls back to the start
LAD = [[66, 71, 74], [67, 71, 74], [67, 71, 76], [67, 73, 76], [69, 74, 76], [69, 74, 78], [71, 76, 78], [71, 76, 79], [73, 76, 81], [73, 78, 81], [74, 79, 81], [74, 79, 83],
       [76, 79, 83], [76, 81, 83], [76, 81, 85], [78, 81, 85], [78, 82, 85], [78, 82, 85], [78, 82, 85], [78, 82, 85]]
assert len(LAD) == BARS and not any(y - x == 1 for c in LAD for x, y in zip(c, c[1:]))  # tight, but never a semitone grind
ped = lambda b: 42 if b % BARS >= 16 else 35  # the bass: B, then F sharp
HOME = ((35, vcL, .2), (47, vcL, .15), (54, vlaL, .25), (59, vlaL, .2), (63, vlaL, .1), (66, vlnL, -.2), (71, vlnL, -.25), (75, vlnL, -.3), (78, vlnL, -.2), (83, vlnL, -.3))  # B major, the arrival

def bed():
    """The search: the clock, the heart, a far-off low piano, a held fifth and cellos stirring. Alone at level 0, underneath ever after."""
    p, o, k_, w, tk = new(), new(), new(), new(), new()
    for b in range(BARS):
        pd = ped(b)
        for k in range(0, 16, 2): stick(tk, st(b, k), hv(.6 * (1. if k % 4 == 0 else .62), .05), -.3 if k % 4 == 0 else .3, 0 if k % 4 == 0 else -4)  # tick on the beat, tock between
        soft(w, st(b), hv(.85)); soft(w, st(b, 3), hv(.55)); soft(w, st(b, 8), hv(.6)); soft(w, st(b, 11), hv(.4))  # lub-dub
        play(k_, piano, st(b), pd - 12 if pd - 12 >= 23 else pd, 15, .45, 1., .05, .004, .4); play(k_, piano, st(b), pd, 15, .4, .5, -.1, .006, .4)
        if b % 2: play(k_, piano, st(b, 10), pd, 5, .3, .4, .1, .006, .3)
        if b % 2 == 0: lo, hi = (66, 73) if b >= 16 else (59, 71); play(p, vlnL, st(b), hi, 32.5, .25, .5, -.3, .02, .8, .8, swell=(.45, 1.)); play(p, vlaL, st(b), lo, 32.5, .25, .5, .25, .02, .8, .8, swell=(.45, 1.))
        for k in range(0, 16, 2): play(o, vc, st(b, k), pd + 12, 1.6, hv(.34 + (.1 if k == 0 else 0), .08), .9, .14, .006, .08)
    return hall(filt(p, 90, 8500), .5, 2.3) / rms(p) * .022 + hall(filt(o, 60, 9000), .34) / rms(o) * .02 + filt(k_, 28, 5000) / rms(k_) * .05 + drive(hall(w, .42, 2.2), 1.1) / rms(w) * .034 + hall(filt(tk, 300, 9000), .24, 1.2) / rms(tk) * .03
def low():
    """The bass, with no synthesiser in it: double basses plucking nothing, bowing everything; cellos; low piano in octaves."""
    b_, k_, s_, o = new(), new(), new(), new()
    for b in range(BARS):
        pd = ped(b); f = .85
        for k in range(0, 16, 2):
            v = hv((.6 + .35 * np.sin(np.pi * k / 16)) * f + (.1 if k == 0 else 0), .05); play(b_, cb, st(b, k), pd, 1.7, v, 1., 0, .003, .07)
            play(o, vc, st(b, k), pd + 12, 1.6, hv((.55 + .4 * np.sin(np.pi * k / 16)) * f + (.12 if k == 0 else 0), .06), .9, .14, .005, .08, cents=rng.normal(0, 4))
        play(s_, cbL, st(b), pd, 16.2, f, 1., 0, .01, .2, .05, swell=(.65, 1.), curve=1.5); play(s_, vcL, st(b), pd + 12, 16.2, f, .8, .1, .01, .2, .05, swell=(.65, 1.), curve=1.5)
        for k in (0, 8): v = hv(f * (.95 if k == 0 else .8), .05); play(k_, piano, st(b, k), pd - 12 if pd - 12 >= 23 else pd, 2.2, v, .9, .06, .003, .15); play(k_, piano, st(b, k), pd, 2.2, v * .9, .7, -.06, .003, .15)
    lo = drive(filt(b_, 38, 3200) / rms(b_) * .1, 2.2) + filt(k_, 28, 5000) / rms(k_) * .085 + filt(s_, 38, 2500) / rms(s_) * .08
    return bell(lo, 135, -2) / rms(lo) * .075 + hall(filt(o, 60, 9000), .34) / rms(o) * .03
def chord():
    """The ladder chord, bowed again each bar and leaning into the next."""
    p = new()
    for b in range(BARS):
        l, m, h = LAD[b]; f = .8
        for x, q, pn, g in ((vlaL, l, .25, 1.), (vlnL, m, -.15, .9), (vlnL, h, -.32, .9), (vlaL, h - 12, .18, .7)): sect(p, x, st(b), q, 16.2, f, g, pn, 2, rel=.25, soft=.06, swell=(.62, 1.), curve=1.6)
        play(p, vcL, st(b), l - 12, 16.2, f, .9, .12, .01, .25, .06, swell=(.62, 1.), curve=1.6)
    return hall(filt(p, 90, 8500), .5, 2.3) / rms(p) * .062
def motor():
    """Violas in spiccato sixteenths, rocking between two notes of the chord."""
    o = new()
    for b in range(BARS):
        l, m, h = LAD[b]
        for k in range(16): play(o, vla, st(b, k), ((l, m)[k % 2] if (k // 4) % 2 == 0 else (m, l)[k % 2]) - 12, .85, hv((.92 if k % 4 == 0 else .5 + .1 * (k % 2 == 0)) * .88, .06), 1., .24, .005, .07, cents=rng.normal(0, 4))
    return hall(filt(o, 60, 9000), .34) / rms(o) * .05
def motorhi():
    """Violins take the sixteenths up an octave, second violins fill the middle, cellos drive the bass note."""
    o = new()
    for b in range(BARS):
        l, m, h = LAD[b]; pd = ped(b)
        for k in range(16):
            v = hv((.92 if k % 4 == 0 else .5 + .1 * (k % 2 == 0)) * .95, .06)
            play(o, vln, st(b, k), (m, h)[k % 2], .85, v, .8, -.28, .006, .07, cents=rng.normal(0, 4)); play(o, vc, st(b, k), pd + 24 if k == 12 else pd + 12, .85, v, .7, .1, .005, .07)
            play(o, vln, st(b, k), (l, m)[k % 2] if (k // 4) % 2 == 0 else (m, l)[k % 2], .85, v * .85, .5, -.12, .006, .07, sh=1, cents=rng.normal(0, 4))
    return hall(filt(o, 60, 9000), .34) / rms(o) * .055
def brass():
    """Horns inside the chord, trombones and tuba on the bass note, all swelling into the bar line; a two-note horn call every other bar."""
    h, l = new(), new()
    for b in range(BARS):
        lo, m, hi = LAD[b]; pd = ped(b); f = .8
        sect(h, hnL, st(b), m - 12, 16, f, 1., -.3, 2, rel=.15, swell=(.6, 1.), curve=1.8); sect(h, hnL, st(b), lo - 12, 16, f, .9, -.2, 2, rel=.15, swell=(.6, 1.), curve=1.8)
        for q, pn in ((pd + 12, .3), (pd + 19, .22)): play(l, tbL, st(b), q, 16, f, .7, pn, .008, .15, swell=(.5, 1.), curve=1.8)
        play(l, tuL, st(b), pd if pd >= 29 else pd + 12, 16, f, .9, .08, .008, .15, swell=(.5, 1.), curve=1.8)
        if b % 2:
            for k, q in ((10, lo - 12), (12, m - 12)): play(h, hnS, st(b, k), q, 1.6, .85, 1.1, -.25, .004, .07)
            play(h, hnS, st(b + 1), LAD[(b + 1) % BARS][2] - 12, 1.6, .92, 1.2, -.25, .004, .07)
    return hall(filt(h, 75, 6200), .45, 2.3) / rms(h) * .052 + hall(filt(l, 40, 5200), .38, 2.1) / rms(l) * .036
def full():
    """The last person: trumpets on top of the chord, the call in octaves every bar, low brass punching with the heartbeat."""
    h, t, l = new(), new(), new()
    for b in range(BARS):
        lo, m, hi = LAD[b]; pd = ped(b); f = .92
        sect(t, tpL, st(b), m if m <= 82 else m - 12, 16, f, 1., .12, 2, rel=.15, swell=(.55, 1.), curve=1.8)
        if b >= 16: play(t, tpL, st(b), 76, 16, f, .8, .05, .006, .15, swell=(.5, 1.), curve=1.8)  # the seventh: it has to resolve
        if b >= 18: play(h, hnL, st(b), 67, 16, f, .8, -.15, .006, .15, swell=(.5, 1.))  # and the ninth underneath
        nx = LAD[(b + 1) % BARS]
        for k, q in ((10, lo - 12), (12, m - 12)): play(t, tpS, st(b, k), q + 12, 1.6, .9, .9, .12, .004, .07); (b % 2 == 0) and play(h, hnS, st(b, k), q, 1.6, .9, 1.1, -.25, .004, .07)
        play(t, tpS, st(b + 1), nx[2] - 12, 1.6, .97, 1., .12, .004, .07); (b % 2 == 0) and play(h, hnS, st(b + 1), nx[2] - 12, 1.6, .97, 1.2, -.25, .004, .07)
        for k in ((0, 11) if b % 2 == 0 else (0, 3, 11)): v = hv(.95, .03); play(l, tbS, st(b, k), pd + 12, 1.4, v, 1.1, .28); play(l, tbS, st(b, k), pd + 19, 1.4, v, 1., .32); play(l, tuS, st(b, k), max(pd, 34), 1.4, v, 1.3, .06)
    return hall(filt(t, 160, 8000), .42, 2.2) / rms(t) * .04 + hall(filt(h, 75, 6200), .45, 2.3) / rms(h) * .022 + hall(filt(l, 40, 5200), .38, 2.1) / rms(l) * .03
def perc():
    """No kit. Kettledrums on the bass note, a muffled bass drum under the heartbeat, a few big hits, rolls and cymbal swells."""
    w, c = new(), new()
    for b in range(BARS):
        pd = ped(b)
        for k in (0, 8): thud(w, st(b, k), hv(.6))
        for k in ((0, 8, 11) if b < 16 else (0, 4, 8, 11, 12)): timp(w, st(b, k), pd, hv(.8 if k == 0 else .6))
        war(w, st(b), hv(.65), 0); (b % 2 == 0) and big(w, st(b), hv(.7))
        if b % 2: [taiko(w, st(b, k), hv(.45 + .07 * j), .35 - .2 * j) for j, k in enumerate((13, 14, 15))]
        if b in (0, 8, 16): crash(c, st(b), .55 if b == 0 else .4, -.15 if b else .1)
    roll(w, troll(42), st(19, 8), st(20), .15, .8, .5, curve=1.5); roll(w, tom, st(19, 12), st(20), .35, .8, 1, -.2, tune=3)
    for b, g in ((0, .55), (8, .35), (16, .45)): swell(c, st(b), g)
    return drive(hall(w, .42, 2.2), 1.1) / rms(w) * .034 + hall(c, .32, 2.1) / rms(c) * .014
def shot(kind):
    if kind == 'hit':  # a step up: one blow on F sharp, the note both halves of the loop share
        n = int(4.5 * SR); s, w = new(n), new(n); big(w, 0, 1.); war(w, 0, .8); crash(w, 0, .28); timp(w, 0, 42, .8)
        for x, m, pn in ((tuS, 42, .05), (tbS, 42, .28), (tbS, 54, .3), (hnS, 66, -.25), (hnS, 54, -.3)): play(s, x, 0, m, 1.6, .95, 1., pn)
        return hall(filt(s, 50, 5000), .5) / level(s) * .11 + hall(w, .5) * .26
    if kind == 'win':  # the held breath, the clock alone over a growing roll; then home, in the major at last
        n = int(9.5 * SR); p, o, k_, w, c, tk, h = new(n), new(n), new(n), new(n), new(n), new(n), new(n); e = 16
        for k in range(0, 16, 2): stick(tk, k, 1. if k % 4 == 0 else .6, -.3 if k % 4 == 0 else .3, 0 if k % 4 == 0 else -4)
        roll(w, troll(42), 0, 16, .12, .85, .5, curve=1.6); roll(w, tom, 12, 16, .45, .9, 1, -.2, tune=3); swell(c, e, .7, 1.9)
        for m, x, pn in HOME: sect(p, x, e, m, 26, .95, 1., pn, 2, rel=1.3)
        for x, q, pn in ((vc, 47, .14), (vla, 59, .24), (vln, 71, -.28), (vln, 83, -.2)): play(o, x, e, q, 2, .98, 1.1, pn)
        play(p, cbL, e, 35, 26, .95, 1.3, 0, .004, 1.2); play(k_, piano, e, 23, 26, .98, 1.2, 0, .003, 1.2); play(k_, piano, e, 35, 26, .98, 1., 0, .003, 1.2)
        for x, m, pn, q in ((tuL, 35, .08, 1), (tbL, 47, .3, 2), (tbL, 54, .2, 2), (tbL, 59, .25, 1), (hnL, 59, -.3, 2), (hnL, 63, -.25, 2), (hnL, 66, -.3, 2), (tpL, 71, .1, 2), (tpL, 75, .12, 2), (tpL, 78, .08, 1)): sect(h, x, e, m, 26, .97, 1., pn, q, rel=1.2)
        for x, m in ((tbS, 47), (tbS, 54), (hnS, 59), (hnS, 66), (tpS, 71), (tpS, 78), (tuS, 35)): play(h, x, e, m, 1.6, .98, 1., 0)
        war(w, e, 1.); big(w, e, 1.2); crash(c, e, 1., 0); splash(c, e, .6, .25); timp(w, e, 47, 1.); roll(w, troll(47), e + .8, e + 22, .5, .05, .75, curve=.6)
        return hall(filt(p, 60, 8500), .5, 2.3) / level(p) * .1 + hall(filt(o, 60, 9000), .34) / level(o) * .05 + filt(k_, 28, 5000) / level(k_) * .06 + hall(filt(h, 60, 7000), .45, 2.3) / level(h) * .13 + drive(hall(w, .42, 2.2), 1.1) * .16 + hall(c, .32, 2.1) * .12 + hall(filt(tk, 300, 9000), .24, 1.2) * .1
    n = int(6 * SR); s, w = new(n), new(n)  # lost: three low chords sinking to B minor
    for i, ch, l in ((0, [43, 50, 59], 7), (8, [42, 49, 57], 7), (16, [35, 47, 54, 59, 62], 16)):
        for m in ch: play(s, vcL if m < 58 else vlaL, i, m, l, .4, 1, 0, .008, .5, .05); play(s, hnL, i, m if m >= 43 else m + 12, l, .2, .35, 0, .008, .5, .05)
    big(w, 16, .4)
    return hall(filt(s, 60, 6500), .6) / level(s) * .15 + hall(w, .5) * .25

JOBS = {'bed': bed, 'low': low, 'chord': chord, 'motor': motor, 'motorhi': motorhi, 'brass': brass, 'full': full, 'perc': perc, 'hit': lambda: shot('hit'), 'win': lambda: shot('win'), 'lose': lambda: shot('lose')}
# how each layer is packed: channels and kbit/s. The bass is in the middle anyway; everything else keeps its stereo.
PACK = {'bed': (2, 64), 'low': (1, 48), 'chord': (2, 80), 'motor': (2, 80), 'motorhi': (2, 80), 'brass': (2, 80), 'full': (2, 64), 'perc': (2, 64), 'hit': (2, 64), 'win': (2, 96), 'lose': (2, 56)}
# how loud each layer is at levels 0 to 4. Level 0 is the search (stage 1 of the piece), 1 the approach (stage 2), 2 the swimmer
# going out (between 2 and 3), 3 carrying someone (stage 3), 4 the last person (stage 4).
# trims in dB per level, set so each level is about as loud as the same level of the original score (tools/score_check.py
# measures it), and so switching score mid-rescue does not jump; and trims for the one-shots, for the same reason
GAIN = {'drive': [-5.4, -4.0, -2.5, -2.9, -3.1], 'clock': [-5.4, -3.4, -1.9, -2.2, -3.1]}; SHOT = {'hit': -1.7, 'win': -2.9, 'lose': -.8}
SAME = {'bed': [1, .72, .58, .5, .5], 'low': [0, .9, 1, 1, 1], 'chord': [0, .85, .9, 1, 1], 'brass': [0, 0, .45, .9, 1], 'full': [0, 0, 0, 0, 1], 'perc': [0, 0, .3, .6, 1]}
MIX = {'drive': dict(SAME, motor=[0, .75, 1, 1, 1], motorhi=[0, 0, 0, .8, 1]),  # the sixteenths carry it from the approach on
       'clock': dict(SAME, motor=[0, 0, .65, 1, 1], motorhi=[0, 0, 0, 0, 1])}   # the sixteenths wait for the swimmer
if __name__ == '__main__':
    k = sys.argv[5] if len(sys.argv) > 5 else None
    if k and k != 'pack':  # render one part
        rng = np.random.default_rng(sum(map(ord, k)) + 11); v = JOBS[k](); np.save(os.path.join(WORK, k + '.npy'), tone(v).astype(np.float32)); sys.exit()
    if not k:
        js = list(JOBS)
        for i in range(0, len(js), 2): ps = [subprocess.Popen([sys.executable, '-I', __file__, VS, VC, WORK, OUT, j]) for j in js[i:i + 2]]; assert not any([p.wait() for p in ps])  # two at a time
    v = {j: np.load(os.path.join(WORK, j + '.npy')).astype(np.float64) * db(SHOT.get(j, 0)) for j in JOBS}; pre = int(LEAD * SR); audio = {}; lags = set()
    for j in JOBS:
        loop = len(v[j]) == N; y = np.concatenate([v[j][-pre:], v[j], v[j][:pre]]) if loop else np.concatenate([np.zeros((pre, 2)), v[j]])
        if not loop: y[-SR:] *= np.linspace(1, 0, SR)[:, None]
        ch, kb = PACK[j]; pk = np.abs(y).max(); assert pk < .98, (j, pk); y = y.mean(1, keepdims=True) if ch == 1 else y
        o = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '%dk' % kb, '-ar', str(SR), '-ac', str(ch), '-f', 'mp3', '-'], input=(y * 32767).astype('<i2').tobytes(), capture_output=True, check=True).stdout
        # where the packed layer sits against what went in: every layer must come back the same number of samples late
        z = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], input=o, capture_output=True, check=True).stdout, '<f4').astype(np.float64); a = y.mean(1); i = int(np.abs(a).argmax()); i = min(max(i, 8192), len(a) - 8192); c = [float(a[i - 4096:i + 4096] @ z[i - 4096 + d:i + 4096 + d]) for d in range(-2400, 2400)]; lag = int(np.argmax(c)) - 2400; lags.add(lag)
        audio[j] = base64.b64encode(o).decode(); print('%-8s rms %6.1f dB, peak %.2f, %s %d kbit/s, %d KB, comes back %d samples late' % (j, 20 * np.log10(rms(v[j])), pk, 'mono' if ch == 1 else 'stereo', kb, len(o) // 1024, lag))
    assert len(lags) == 1, lags; mix = {s: {l: [round(a * db(g), 3) for a, g in zip(m[l], GAIN[s])] for l in m} for s, m in MIX.items()}
    head = {'lead': LEAD, 'length': N / SR, 'bar': N / SR / BARS}
    open(OUT, 'w').write('// Rendered by tools/score_clock.py. Do not edit. Two scores that share one set of layers.\n{ const A = ' + json.dumps(dict(head, audio=audio)) + ', S = globalThis.SCORES ??= {};\n'
                         + ''.join('S.%s = { ...A, mix: %s };\n' % (s, json.dumps(mix[s])) for s in mix) + '}\n')
    print('%s: %.2f MB, loop %.3f s = %d bars of %.4f s' % (OUT, os.path.getsize(OUT) / 1e6, N / SR, BARS, N / SR / BARS))
