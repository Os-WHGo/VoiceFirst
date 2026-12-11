"""Foley de las pilas 3D a partir de events.json (core/render/events.mjs).
uso: foley3d.py <events.json> <out.wav> <offset_s> <total_s>
Aluminio = tick metálico corto; acrílico = tok de plástico; nogal = golpe de madera; cada décima losa (latón) = nota pentatónica ascendente;
el disco rojo = golpe grave + campana. Todo procedural salvo las notas (muestras VSCO 2 CE, CC0)."""
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
sys.path.insert(0, '/root/lemo-opuscar')
from core.audio import sampler as S
SR = 48000; rng = np.random.default_rng(5); S.seed(5)
ev = json.load(open(sys.argv[1]))['ev']; off = float(sys.argv[3]); N = int(float(sys.argv[4]) * SR)
out = np.zeros((N, 2))
def bp(x, a, b): return sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def tv(d): return np.arange(int(d * SR)) / SR
def put(x, t, g=1., pan=0.):
    s = int((t + off) * SR)
    if s < 0 or s >= N: return
    x = np.asarray(x, float)
    if x.ndim == 1: x = np.stack([x * (1 - max(0, pan)), x * (1 + min(0, pan))], 1)
    if S.SR != SR and x is not None: pass
    e = min(N, s + len(x)); out[s:e] += x[:e - s] * g
def tick_alu(v=1.):
    t = tv(.07); p = .92 + rng.random() * .16
    tr = hp(rng.standard_normal(len(t)), 3000) * np.exp(-t / .0012)
    return (tr * .7 + sum(a * np.sin(2 * np.pi * f * p * t + rng.random() * 6) * np.exp(-t / k) for f, a, k in [(3150, .5, .02), (5230, .35, .014), (7480, .25, .009), (1870, .2, .012)])) * v
def tok_acr(v=1.):
    t = tv(.06); p = .9 + rng.random() * .2
    return (bp(rng.standard_normal(len(t)), 900, 5000) * np.exp(-t / .0018) * .6 + sum(a * np.sin(2 * np.pi * f * p * t) * np.exp(-t / k) for f, a, k in [(1450, .6, .012), (2650, .35, .008), (520, .3, .015)])) * v
def knock_wood(v=1.):
    t = tv(.09); p = .9 + rng.random() * .2
    return (bp(rng.standard_normal(len(t)), 300, 2500) * np.exp(-t / .003) * .6 + sum(a * np.sin(2 * np.pi * f * p * t) * np.exp(-t / k) for f, a, k in [(420, .7, .03), (980, .4, .018), (210, .4, .04)])) * v
def punch(v=1.):
    t = tv(.9)
    b = np.sin(2 * np.pi * np.cumsum(70 * (1 + 1.2 * np.exp(-t / .025))) / SR) * np.exp(-t / .24)
    return (b + bp(rng.standard_normal(len(t)), 90, 400) * np.exp(-t / .045) * .7) * v
def note(name, pitch, dur, vel, t, g, pan=0.):
    I = S.load(name); x = S.hit(I, pitch, vel, dur) if I.kind == 'hit' else S.note(I, pitch, dur, vel)
    if S.SR != SR:
        import soxr; x = soxr.resample(x, S.SR, SR)
    put(x, t, g, pan)
PENTA = {'alu': ['D5', 'E5', 'F#5', 'A5'], 'acr': ['A5', 'B5', 'D6', 'E6', 'F#6', 'A6', 'B6', 'D7', 'E7', 'F#7'], 'wal': ['D4', 'E4', 'F#4', 'A4']}
SOUND = {'alu': tick_alu, 'acr': tok_acr, 'wal': knock_wood}
for e in ev:
    t, ty = e['t'], e['type']
    if ty == 'riffle':
        n, d = e['n'], e['d']; g = .55 / np.sqrt(max(1., n / max(d, .05) / 12))
        for k in range(n): put(SOUND[e['mat']](.9), t + d * ((k + 1) / n) ** .85, g * (.75 + .25 * rng.random()), rng.uniform(-.3, .3))
    elif ty == 'first': put(tick_alu(1.), t, .7)
    elif ty == 'brass':
        h = int(e['h']) - 1; sc = PENTA[e['mat']]
        note({'alu': 'glockenspiel', 'acr': 'glockenspiel', 'wal': 'marimba'}[e['mat']], sc[h % len(sc)], .6, .45, t, .3, .2)
    elif ty == 'puck':
        put(punch(1.1), t, .9); note('timpani', 'D3', 2.2, .9, t, .7); note('tubular_bells', 'D5', 3.0, .7, t, .45, .1)
        for k in range(4): put(knock_wood(.5 / (k + 1)), t + .07 + k * .055, .4)
pk = np.abs(out).max(); out = out / pk * .9 if pk > 0 else out
sf.write(sys.argv[2], out.astype(np.float32), SR); print('foley', sys.argv[2], round(pk, 3))
