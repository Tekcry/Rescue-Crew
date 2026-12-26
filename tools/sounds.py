"""Cuts real, public domain recordings into js/sound-data.js: one long file holding every sound, and a table of where each one is.
usage: sounds.py ESC_DIR LIB_DIR OUT.js     ESC_DIR holds ESC-50 clips, LIB_DIR files from free-sfx-library named PACK__file (see README for credits)"""
import sys, subprocess, base64, json, os, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
SR = 44100
E, L, OUT = sys.argv[1:4]
def load(p):
    q = os.path.join(E, p + '.wav') if p[1] == '-' else os.path.join(L, p)
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', q, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def band(x, lo=0, hi=0):
    f = np.fft.rfftfreq(len(x), 1 / SR); g = np.ones(len(f))
    if lo: g /= 1 + (lo / np.maximum(f, 1e-6)) ** 6
    if hi: g /= 1 + (f / hi) ** 6
    return np.fft.irfft(np.fft.rfft(x) * g, len(x))
def level(x, k=2205): return np.sqrt(np.convolve(x * x, np.ones(k) / k, 'same').max())
def shot(p, a=None, b=None, fade=.06, lo=0, hi=0, up=.002, back=False):
    x = load(p); x = band(x, lo, hi) if lo or hi else x; a = int((a or 0) * SR); x = x[a:int(b * SR) if b else None]
    if back: x = x[::-1]
    e = np.sqrt(np.convolve(x * x, np.ones(441) / 441, 'same')); on = np.where(e > e.max() * .025)[0]; x = x[max(0, on[0] - 60):on[-1] + 400].copy()
    n = min(len(x), int(fade * SR)); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; n = max(8, int(up * SR)); x[:n] *= np.linspace(0, 1, n); x *= .25 / level(x); m = abs(x).max(); return np.tanh(x / .8) * .8 if m > .8 else x
def loop(p, lo=0, hi=0, fade=.6, even=.5):  # end folded into the start, slow swells evened out so it does not pulse
    x = load(p); x = band(x, lo, hi) if lo or hi else x; e = np.sqrt(np.convolve(x * x, np.ones(441) / 441, 'same')); on = np.where(e > e.max() * .01)[0]; x = x[on[0] + 500:on[-1] - 500]
    k = int(.5 * SR); e = np.sqrt(np.convolve(np.pad(x * x, k, 'reflect'), np.ones(k) / k, 'same'))[k:-k]; x = x * (e.mean() / np.maximum(e, e.mean() * .15)) ** even
    f = int(fade * SR); r = np.linspace(0, np.pi / 2, f); y = x[:-f].copy(); y[:f] = x[:f] * np.sin(r) + x[-f:] * np.cos(r); y *= .12 / np.sqrt((y * y).mean()); return np.tanh(y / .75) * .75
W, WM, B, S1, S2, KI, KR, RT = '40-cc0-water-splash-slime-sfx__', '100-CC0-wood-metal-SFX__', '75-cc0-breaking-falling-hit-sfx__bfh1_', '100-CC0-SFX__', '100-cc0-sfx-2__sfx100v2_', 'kenney_impactsounds__', 'kenney_rpgaudio__', 'BB_Retail_Therapy_Sample_Pack__'
many = lambda f, ks, **o: [(f % k, o) for k in ks]
SHOTS = {
    'plank': many(KI + 'impactPlank_medium_%03d.ogg', range(5), b=.32), 'split': many(WM + 'wood_breaking_%02d.ogg', (1, 2)) + many(B + 'wood_breaking_%02d.ogg', (1, 3, 4)) + many(WM + 'wood_cracking_%02d.ogg', (2, 4)),
    'timber': many(WM + 'wood_falling_%02d.ogg', (1, 3, 5)) + many(B + 'wood_falling_%02d.ogg', (1,)), 'rubble': many(B + 'falling_%02d.ogg', (1, 4, 5)) + many(B + 'rock_breaking_%02d.ogg', (1,)) + many(B + 'rock_falling_%02d.ogg', (3,)), 'grit': many(B + 'rock_falling_%02d.ogg', (2, 5, 8)),
    'thunder': [('4-156993-A-19', dict(a=.4, fade=1.2)), ('5-156999-A-19', dict(a=.6, fade=1.2)), ('4-161519-A-19', dict(a=.9, fade=1.4))], 'boom': [('2-117616-A-48', dict(b=.95, fade=.5)), ('5-156999-C-19', dict(a=.1, b=2.2, fade=1.3))],
    'glass': [('3-203374-A-39', {}), ('3-203375-A-39', {}), ('3-203371-A-39', {}), ('2-173607-A-39', dict(b=1.6, fade=.4))], 'open': many(KR + 'doorOpen_%d.ogg', (1, 2)), 'close': many(KR + 'doorClose_%d.ogg', (2, 3, 4)), 'slam': [(S1 + 'slam_03.ogg', {}), (WM + 'wood_slam_04.ogg', {}), (S1 + 'slam_02.ogg', {})],
    'latch': [(KR + 'metalLatch.ogg', {}), (WM + 'lock_open_01.ogg', {}), ('80-CC0-RPG-SFX__lock_01.ogg', {})], 'clip': [(KR + 'metalClick.ogg', {}), ('80-CC0-RPG-SFX__chain_01.ogg', {}), ('80-CC0-RPG-SFX__chain_02.ogg', {})], 'tool': many(WM + 'tools_%02d.ogg', (1, 3, 5)),
    'steel': many(KI + 'impactBell_heavy_%03d.ogg', (0, 1, 2)) + [(WM + 'metal_slam_01.ogg', {}), (RT + 'Metal_Clank_1.wav', dict(b=1.2, fade=.4)), (B + 'metal_falling_01.ogg', {})], 'ring': many(KI + 'impactMetal_heavy_%03d.ogg', (0, 1, 3)), 'sheet': [(WM + 'metal_falling_01.ogg', {}), (B + 'metal_falling_02.ogg', {})],
    'body': many(KI + 'impactPunch_heavy_%03d.ogg', (0, 1, 3), b=.4), 'deep': many(KI + 'impactSoft_heavy_%03d.ogg', (0, 2), b=.4), 'cloth': many(KR + 'cloth%d.ogg', (1, 2, 3, 4)), 'strap': many(KR + 'clothBelt%s.ogg', ('', '2')) + [(RT + 'Course_Fabric_1.wav', dict(b=1.2, fade=.3))],
    'splash': many(W + 'splash_%02d.ogg', (2, 4, 8, 11)) + [('3-164593-A-15', {}), ('3-164594-A-15', {})], 'wave': [('4-182613-B-11', dict(a=.4, b=3.4, up=.18, fade=1.8)), ('2-125966-A-11', dict(a=2.6, b=5, up=.12, fade=1.4))],
    'air': [(S2 + 'air_01.ogg', dict(b=1.6, fade=.7)), (S2 + 'air_02.ogg', {})], 'puff': [(S2 + 'air_03.ogg', {})], 'suck': [(S2 + 'air_01.ogg', dict(b=1.3, back=True, hi=2600, fade=.05, up=.3))],
    'cough': [('4-155650-B-24', dict(b=.8)), ('5-204604-A-24', {}), ('4-154443-A-24', {}), ('5-209719-A-24', {}), ('2-87412-A-24', dict(b=1.15))], 'bark': [('2-118964-A-0', dict(b=1.05)), ('3-163459-A-0', dict(b=.8))], 'in': [('2-54962-A-23', dict(b=1.7, fade=.5, up=.12))], 'out': [('2-54961-A-23', dict(b=2.2, fade=.7, up=.12))],
    'creak': many(KR + 'creak%d.ogg', (1, 2)) + [('1-51805-D-33', dict(b=.9, fade=.2)), ('5-191497-A-33', dict(b=1, fade=.3))], 'groan': [('3-103401-A-33', dict(b=2, fade=.4, hi=4000)), ('3-103401-B-33', dict(a=.5, b=2.3, fade=.5, up=.1, hi=4000))],
    'step': many(KI + 'footstep_concrete_%03d.ogg', range(5)), 'board': many(KI + 'footstep_wood_%03d.ogg', range(4)), 'wet': many(S2 + 'footstep_wet_%02d.ogg', (1, 2, 3))}
LOOPS = {'wind': ('5-179496-A-16', {}), 'gale': ('5-117773-A-16', dict(lo=45, even=.7)), 'rain': ('1-26222-A-10', dict(lo=250)), 'pelt': ('4-166661-A-10', dict(lo=120)), 'sea': ('4-182613-A-11', dict(lo=60, even=.2)), 'roar': ('5-186924-A-12', dict(lo=35)), 'crackle': ('3-158476-A-12', dict(lo=300, even=.2)), 'embers': ('4-182368-A-12', dict(lo=250, even=.2)),
    'jet': (W + 'loop_water_02.ogg', dict(lo=180)), 'run': (S2 + 'loop_water_01.ogg', dict(lo=80)), 'drip': ('3-166326-A-15', dict(even=0)), 'motor': (S2 + 'loop_machine_04.ogg', {}), 'truck': ('3-128160-A-44', dict(even=.6))}
if __name__ == '__main__':
    with ThreadPoolExecutor(8) as ex: made = {k: list(ex.map(lambda q: shot(q[0], **q[1]), v)) for k, v in SHOTS.items()}; loops = dict(zip(LOOPS, ex.map(lambda q: loop(q[0], **q[1]), LOOPS.values())))
    gap = np.zeros(int(.06 * SR)); mark = np.zeros(int(.3 * SR)); mark[int(.1 * SR):int(.1 * SR) + 6] = .95; out = [mark]; at = len(mark); D = {'mark': .1, 'shots': {}, 'loops': {}}  # the tick at .1 s shows where the decoder put the start
    for k, v in made.items():
        D['shots'][k] = []
        for y in v: D['shots'][k].append([round(at / SR, 4), round(len(y) / SR, 4)]); out += [y, gap]; at += len(y) + len(gap)
    f = int(.08 * SR)
    for k, y in loops.items(): D['loops'][k] = [round((at + f) / SR, 5), round(len(y) / SR, 5)]; y = np.concatenate([y[-f:], y, y[:f]]); out += [y, gap]; at += len(y) + len(gap)
    x = np.concatenate(out)
    with tempfile.TemporaryDirectory() as t:
        p = os.path.join(t, 'a.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '72k', p], input=x.astype(np.float32).tobytes(), check=True); D['audio'] = base64.b64encode(open(p, 'rb').read()).decode()
    open(OUT, 'w').write('// Made by tools/sounds.py from real, public domain recordings. Do not edit.\nglobalThis.SOUND_DATA = ' + json.dumps(D) + ';\n'); np.save('/dev/shm/sounds.npy', x.astype(np.float32)) if len(sys.argv) > 4 else 0
    print(f'{len(x) / SR:.0f} s, {os.path.getsize(OUT) / 1e6:.2f} MB, shots {sum(map(len, made.values()))} in {sum(len(y) for v in made.values() for y in v) / SR:.0f} s, loops {sum(map(len, loops.values())) / SR:.0f} s')
    for k, v in made.items(): print(k, [round(len(y) / SR, 2) for y in v], end=' | ')
