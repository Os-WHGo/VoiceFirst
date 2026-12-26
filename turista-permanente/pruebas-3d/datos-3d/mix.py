"""Mezcla de la prueba J: voz A (voz/l1–l5) + foley de materiales + marimba a 120 BPM (re mayor) + vibráfono → out/mix.wav, −14 LUFS."""
import sys, os, json, subprocess, numpy as np, soundfile as sf
sys.path.insert(0, '/root/lemo-opuscar'); from core.audio import sampler as S
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000; S.seed(3); rng = np.random.default_rng(3)
DUR = 16.5; N = int((DUR + 1) * SR); BEAT = .5
VO = [('l1', .35), ('l2', 2.5), ('l3', 5.4), ('l4', 8.2), ('l5', 13.0)]
subprocess.run(['/root/lemo-opuscar/.venv/bin/python', os.path.expanduser('~/claude-video/tools/foley3d.py'), HERE + '/events.json', HERE + '/out/foley.wav', '0', str(DUR + 1)], check=True)
fx, _ = sf.read(HERE + '/out/foley.wav')
def rs(x, sr):
    if sr == SR: return x
    import soxr; return soxr.resample(x, sr, SR)
def st(x): return np.stack([x, x], 1) if x.ndim == 1 else x
def put(buf, x, t, g=1.):
    s = int(t * SR); x = st(x); e = min(len(buf), s + len(x)); buf[s:e] += x[:e - s] * g
def inst(buf, t, name, p, d, v, g=1.):
    I = S.load(name); x = S.hit(I, p, v, d) if I.kind == 'hit' else S.note(I, p, d, v); put(buf, rs(x, S.SR), t, g)
vox = np.zeros((N, 2)); mus = np.zeros((N, 2))
for i, t in VO:
    x, sr = sf.read(f'{HERE}/../voz/{i}.wav'); x = x.mean(1) if x.ndim > 1 else x; put(vox, rs(x, sr) / (np.abs(x).max() + 1e-9) * .9, t)
CH = [['D3', 'A3', 'F#4'], ['B2', 'F#3', 'D4'], ['G2', 'D3', 'B3'], ['A2', 'E3', 'C#4']]
NAME = {'C': 0, 'C#': 1, 'D': 2, 'E': 4, 'F#': 6, 'G': 7, 'A': 9, 'B': 11}
mi = lambda n: 12 * (int(n[-1]) + 1) + NAME[n[:-1]]
for bar in range(int(DUR / 2) + 1):
    ch = CH[bar % 4]; t0 = bar * 2
    if 9.62 <= t0 < 10.04: continue
    arp = [mi(n) + 12 for n in ch] + [mi(ch[1]) + 24]
    for k in range(8 if bar >= 1 else 4):
        t = t0 + k * (.25 if bar >= 1 else .5)
        if 9.62 <= t < 10.04 or t > DUR - .3: continue
        inst(mus, t, 'marimba', arp[k % 4], .4, .42 if k % 2 == 0 else .3, .5)
    inst(mus, t0, 'vibraphone_bowed', ch[2], 2.2, .35, .3)
for i, n in enumerate(['D5', 'F#5', 'A5', 'D6']): inst(mus, 13.0 + i * .25, 'vibraphone', n, 2.5, .45, .4)
def rms(x): return float(np.sqrt(np.mean(x[np.abs(x).mean(1) > 1e-4] ** 2)))
vr = rms(vox); mix = vox + mus * vr / rms(mus) * 10 ** (-12 / 20) + fx[:N] * vr / rms(fx[:N]) * 10 ** (-9 / 20)
mix = mix[:int(DUR * SR)]; f = int(.5 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]
tmp = HERE + '/out/mix_raw.wav'; sf.write(tmp, mix.astype(np.float32), SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', HERE + '/out/mix.wav'], check=True)
print('mix ok')
