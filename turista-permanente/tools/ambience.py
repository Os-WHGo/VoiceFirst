"""Original background ambience for Turista Permanente (no samples, nothing to license).
Kinds: viento (alpine wind with slow gusts), pueblo (wind + soft distant crowd murmur for village/bars),
noche (low wind + very soft crickets-free hush for mystery).
usage: ambience.py <seconds> <out.wav> [kind] [seed]"""
import sys, numpy as np, wave
SR = 48000
dur = float(sys.argv[1]); out = sys.argv[2]
kind = sys.argv[3] if len(sys.argv) > 3 else "viento"
rng = np.random.default_rng(int(sys.argv[4]) if len(sys.argv) > 4 else 7)
n = int(dur * SR)
def onepole(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0
    # vectorised IIR via scipy-free trick: process in chunks with lfilter fallback
    try:
        from scipy.signal import lfilter
        return lfilter([1 - a], [1, -a], x)
    except Exception:
        for i, v in enumerate(x):
            s = (1 - a) * v + a * s; y[i] = s
        return y
def lfo(rate, depth, phase):
    t = np.arange(n) / SR
    slow = np.interp(t, np.linspace(0, dur, max(4, int(dur * rate))), rng.uniform(0, 1, max(4, int(dur * rate))))
    slow = onepole(slow, 0.3)
    return 1 - depth + depth * slow
def wind(ch_seed):
    w = rng.standard_normal(n)
    body = onepole(onepole(w, 380), 380)              # low rumble
    hiss = onepole(w, 2400) - onepole(w, 700)         # airy whistle band
    g = lfo(0.25, 0.75, ch_seed)
    return body * 3.0 * g + hiss * 0.6 * g ** 2
L, R = wind(0), wind(1)
if kind == "pueblo":
    m = rng.standard_normal(n)
    murmur = onepole(m, 900) - onepole(m, 250)
    murmur *= lfo(1.5, 0.5, 2)
    L = 0.6 * L + murmur * 1.6; R = 0.6 * R + np.roll(murmur, 900) * 1.6
elif kind == "noche":
    L, R = L * 0.7, R * 0.7
x = np.stack([L, R], 1)
x /= np.max(np.abs(x)) + 1e-9
fade = int(1.5 * SR); env = np.ones(n); env[:fade] = np.linspace(0, 1, fade); env[-fade:] = np.linspace(1, 0, fade)
x = (x * env[:, None] * 0.5 * 32767).astype(np.int16)
with wave.open(out, "wb") as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(x.tobytes())
print("ambience", kind, f"{dur:.1f}s ->", out)
