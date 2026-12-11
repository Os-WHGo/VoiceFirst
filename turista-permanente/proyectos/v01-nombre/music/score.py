"""Original bed for Turista Permanente: upbeat acoustic travel groove, D major, 112 BPM.
Synthesised (Karplus-Strong strings + modal kalimba + noise drums), so nothing to license.
usage: score.py <timing.json> <out.wav>"""
import json, sys
import numpy as np
sys.path.insert(0, "/root/lemo-opuscar")
from core.audio import pluck as P
from core.audio.sfx import SR, add, noise, hp, bp, lp, env_exp, t_, limit

timing = json.load(open(sys.argv[1])); out = sys.argv[2]
segs = timing["segments"]; total = timing["total_duration"]
Ls = {s["id"]: s["start"] for s in segs}
bpm = 112; beat = 60 / bpm; bar = 4 * beat
N = int((total + 2) * SR)
L = np.zeros(N); R = np.zeros(N)
def put(x, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N: return
    x = x[: N - i] * gain
    L[i:i + len(x)] += x * np.sqrt((1 - pan) / 2) * 1.414
    R[i:i + len(x)] += x * np.sqrt((1 + pan) / 2) * 1.414

chords = [("D", ["D3", "A3", "D4", "F#4", "A4"], "D2"),
          ("A", ["E3", "A3", "C#4", "E4", "A4"], "A1"),
          ("Bm", ["F#3", "B3", "D4", "F#4", "B4"], "B1"),
          ("G", ["G2", "B2", "D3", "G3", "B3", "G4"], "G1")]
# sections (seconds): intro guitar only, groove from line 2, hook from the numbers, breakdown on line 10, out on line 11
t_groove = Ls[2] - beat; t_hook = Ls[6] - beat; t_break = Ls[10] - 0.3; t_out = Ls[11] - beat
end = total - 1.0

def kick():
    d = .35; tt = t_(d); f = 52 + 70 * np.exp(-tt / .03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .11)
def snap():
    d = .22; return hp(noise(d), 1400) * env_exp(d, .045) * .6 + bp(noise(d), 180, 260) * env_exp(d, .03) * .4
def shaker(v):
    d = .09; return hp(noise(d), 6000) * env_exp(d, .02) * v

hook = ["F#5", "A5", "B5", "A5", "F#5", "E5", "D5", "E5"]   # one bar of eighths, played every other bar
t = 0.0; k = 0
while t < end:
    name, pit, root = chords[k % 4]
    full = t >= t_groove and not (t_break <= t < t_out)
    # guitar: D . D U . U D U  (eighths)
    pattern = [(0, 0, .85), (2, 0, .6), (3, 1, .45), (5, 1, .5), (6, 0, .6), (7, 1, .45)]
    for e, up, v in pattern:
        tt = t + e * beat / 2
        if tt >= end: break
        put(P.strum("acoustic_guitar", pit, beat * .9, vel=v * (1 if full or t < t_groove else .8), spread=.012, up=bool(up)), tt, .5, -.25)
    if full:
        for b in range(4):
            tb = t + b * beat
            if tb >= end: break
            if b in (0, 2): put(hp(kick(), 45), tb, .22)
            if b in (1, 3): put(snap(), tb, .22, .1)
            for h in (0, .5): put(shaker(.5 if h else .35), tb + h * beat, .08, .35)
        put(P.pluck("upright_bass_pizz", root, beat * 1.6, vel=.9), t, .16)
        put(P.pluck("upright_bass_pizz", root, beat * 1.2, vel=.7), t + 2.5 * beat, .13)
        if t >= t_hook and k % 2 == 0:
            for i, n in enumerate(hook):
                put(P.pluck("kalimba", n, beat * .6, vel=.65), t + i * beat / 2, .3, .3)
    t += bar; k += 1
# last chord rings out
put(P.strum("acoustic_guitar", chords[0][1], 2.5, vel=.8, spread=.03), end, .55, -.2)
put(P.pluck("upright_bass_pizz", "D2", 2.0, vel=.9), end, .16)
st = np.stack([L, R], 1)
st = hp(st.T, 40).T
st = st / (np.abs(st).max() + 1e-9) * .8
fade = int(1.5 * SR); st[-fade:] *= np.linspace(1, 0, fade)[:, None]
import soundfile as sf
sf.write(out, st.astype(np.float32), SR)
print(f"{out}  {len(st)/SR:.1f}s  groove {t_groove:.1f}s hook {t_hook:.1f}s break {t_break:.1f}s out {t_out:.1f}s")
