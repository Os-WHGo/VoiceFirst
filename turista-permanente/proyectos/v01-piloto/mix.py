"""v01 piloto · mezcla: narración + música (filtrada «de época» en el noticiero) + proyector + viento y silbidos
en la doble exposición + aire y góndola en el mapa 3D + los efectos del cierre (de la mezcla anterior). Salida −14 LUFS."""
import numpy as np, subprocess, os
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
SR = 48000; END = 67.185; N = int(END * SR)
A = os.path.expanduser('~/claude-video/v01-nombre/audio')
HERE = os.path.dirname(os.path.abspath(__file__))
def load(p):
    sr, x = wavfile.read(p); x = x.astype(np.float32) / (32768 if x.dtype == np.int16 else 1)
    if x.ndim == 1: x = np.stack([x, x], 1)
    out = np.zeros((N, 2), np.float32); n = min(N, len(x)); out[:n] = x[:n]; return out
def env(points):                                   # [(t, v)] lineal
    t = np.arange(N) / SR; ts, vs = zip(*points); return np.interp(t, ts, vs).astype(np.float32)[:, None]
def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x, axis=0)
def lp(x, f, order=2): return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, f, order=2): return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x, axis=0)
rng = np.random.default_rng(7)
def place(buf, snd, t, g=1.):
    i = max(0, int(t * SR)); n = min(len(snd), N - i)
    if n > 0: buf[i:i + n] += snd[:n] * g

voice = load(f'{A}/narration_pad.wav')
music = load(f'{A}/score.wav')
NEWS = [(4.6, 16.4), (27.5, 40.7)]; DEXS = [(16.4, 27.5), (40.7, 42.3)]; M3D = [(0, 4.6), (42.3, 55.5)]
def mask(spans, fade=.25):
    pts = [(0, 0)]
    for a, b in spans: pts += [(a - fade, 0), (a + fade, 1), (b - fade, 1), (b + fade, 0)]
    pts += [(END, 0)]; pts = sorted(pts); return env(pts)
mN, mD, mM = mask(NEWS), mask(DEXS), mask(M3D)
# música: en el noticiero suena por un altavoz viejo (banda estrecha + saturación + wow)
old = np.tanh(bp(music, 350, 3200) * 2.2) * .55
t = np.arange(N) / SR; wow = 1 + .004 * np.sin(2 * np.pi * .8 * t)
idx = np.clip((np.cumsum(wow) - 1).astype(int), 0, N - 1); old = old[idx]
mus = music * (1 - mN) + old * mN
mus *= (1 - .35 * mD)                              # la doble exposición respira: música más baja
# proyector: obturador a 24 Hz + crujido
proj = np.zeros((N, 2), np.float32)
click = (np.exp(-np.arange(int(.012 * SR)) / (.002 * SR)) * rng.normal(0, 1, int(.012 * SR))).astype(np.float32)
for k in np.arange(0, END, 1 / 24): place(proj[:, :1], click[:, None], k + rng.normal(0, .0008), .08)
proj[:, 1] = proj[:, 0]
crack = (rng.random((N, 1)) < 25 / SR) * rng.normal(0, .5, (N, 1)); crack = hp(crack, 1500).astype(np.float32)
hiss = hp(rng.normal(0, .012, (N, 1)), 3000).astype(np.float32)
proj = (lp(proj, 2500) + crack * .35 + hiss) * mN
# viento suave en la doble exposición
wind = lp(rng.normal(0, 1, (N, 2)), 500) * (.5 + .5 * np.sin(2 * np.pi * t / 5.3)[:, None]) * .06
wind = wind.astype(np.float32) * mD
# silbido de marmota: chirrido agudo con caída (sintético)
def whistle(d=.42, f0=3100, f1=2500):
    n = int(d * SR); tt = np.arange(n) / SR; f = f0 + (f1 - f0) * (tt / d) ** .7
    ph = 2 * np.pi * np.cumsum(f) / SR; a = np.minimum(1, tt / .015) * np.exp(-tt / (d * .45))
    s = (np.sin(ph) + .25 * np.sin(2 * ph)) * a * .5; return np.stack([s, s], 1).astype(np.float32)
fx = np.zeros((N, 2), np.float32)
for tw in (19.75, 21.05, 25.6, 26.4, 40.95): place(fx, whistle(), tw, .22)
# aire en el mapa 3D (whoosh = ruido filtrado con barrido)
def whoosh(d, lo=200, hi=1800, g=1.):
    n = int(d * SR); x = rng.normal(0, 1, (n, 2)).astype(np.float32); out = np.zeros_like(x); seg = 2048
    for i in range(0, n, seg):
        p = i / n; f = lo + (hi - lo) * np.sin(np.pi * p); out[i:i + seg] = bp(x[i:i + seg], f * .6, f * 1.6, 1)
    a = np.sin(np.pi * np.linspace(0, 1, n)) ** 1.5; return (out * a[:, None] * g * .25).astype(np.float32)
for tw, d, g in [(0, 2.6, .9), (42.3, 2.2, .8), (46.0, 1.6, .5), (35.1, 1.0, .9)]: place(fx, whoosh(d), tw, g)
air = lp(rng.normal(0, 1, (N, 2)), 900).astype(np.float32) * .025 * mM
# el cable se dibuja: brillo agudo ascendente (47,8 → 49,4)
n = int(1.6 * SR); tt = np.arange(n) / SR; f = 900 + 900 * tt / 1.6
sh = (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / 1.6) * .06).astype(np.float32); place(fx, np.stack([sh, sh], 1), 47.8)
# góndola: zumbido bajo + traqueteo al pasar torres (51,05 → 55,3)
n = int(4.3 * SR); tt = np.arange(n) / SR
hum = (np.sin(2 * np.pi * 62 * tt) * .5 + np.sin(2 * np.pi * 124 * tt) * .25) * np.minimum(1, tt / .6) * np.minimum(1, (4.3 - tt) / .8) * .05
place(fx, np.stack([hum, hum], 1).astype(np.float32), 51.05)
clack = (np.exp(-np.arange(int(.05 * SR)) / (.01 * SR)) * rng.normal(0, 1, int(.05 * SR))).astype(np.float32)
for tc in (52.2, 52.35, 54.0, 54.15): place(fx, lp(np.stack([clack, clack], 1), 1800).astype(np.float32), tc, .25)
# cartel: tachón y sello · periódico
n = int(.35 * SR); sc = bp(rng.normal(0, 1, (n, 2)), 1500, 6000) * np.linspace(1, 0, n)[:, None] * .12; place(fx, sc.astype(np.float32), 32.7)
n = int(.4 * SR); th = (np.sin(2 * np.pi * 70 * np.arange(n) / SR) * np.exp(-np.arange(n) / (.06 * SR)) * .5).astype(np.float32)
place(fx, np.stack([th, th], 1), 33.86, .9); place(fx, lp(np.stack([clack, clack], 1), 3000).astype(np.float32), 33.86, .6)
# cierre: efectos de la mezcla anterior a partir de 60,4
old_sfx = load(f'{A}/sfx.wav') * env([(0, 0), (60.35, 0), (60.45, 1), (END, 1)])
# ducking de música bajo la voz
vlev = lp(np.abs(voice[:, :1]), 4).astype(np.float32); duck = 1 - .45 * np.clip(vlev / .05, 0, 1)
mix = voice * 1.0 + mus * .42 * duck + proj + wind + fx + air + old_sfx * .9
mix[-int(.3 * SR):] *= np.linspace(1, 0, int(.3 * SR))[:, None]
mix = np.clip(mix, -1, 1)
tmp = f'{HERE}/out/mix_raw.wav'; wavfile.write(tmp, SR, (mix * 32767).astype(np.int16))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k',
                f'{HERE}/out/v01b_mix.m4a'], check=True)
print('ok')
