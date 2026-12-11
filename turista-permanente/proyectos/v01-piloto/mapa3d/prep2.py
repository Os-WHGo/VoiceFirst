"""Texturas horneadas: satélite graduado + nieve de invierno + relieve sombreado con sombras proyectadas (sol bajo)."""
import json, math, numpy as np
from PIL import Image, ImageFilter
m = json.load(open('assets/meta.json')); W, H = m['_']['w'], m['_']['h']; MPP = m['_']['m_per_px']
el = np.fromfile('assets/elev.bin', '<f4').reshape(H, W)
EX = 1.5
# 2x para coincidir con el satélite
from scipy.ndimage import zoom, gaussian_filter
e2 = zoom(el, 2, order=1); mpp = MPP / 2
gy, gx = np.gradient(e2 * EX, mpp)
slope = np.degrees(np.arctan(np.hypot(gx, gy)))
az, alt = math.radians(205), math.radians(19)            # sol bajo del sur-suroeste (invierno)
sx, sy = math.sin(az), -math.cos(az)                      # dirección hacia el sol en px (x este, y sur)
nx, ny, nz = -gx, -gy, np.ones_like(gx); nn = np.sqrt(nx**2 + ny**2 + 1)
lx, ly, lz = math.cos(alt) * sx, math.cos(alt) * sy, math.sin(alt)
lam = np.clip((nx * lx + ny * ly + nz * lz) / nn, 0, 1)
# sombras proyectadas: marcha hacia el sol
sh = np.zeros_like(e2, bool); E = e2 * EX; tanA = math.tan(alt)
Hh, Ww = E.shape; yy, xx = np.mgrid[0:Hh, 0:Ww]
for k in range(2, 420, 2):
    xs = np.clip((xx + sx * k).astype(int), 0, Ww - 1); ys = np.clip((yy - (-sy) * k).astype(int), 0, Hh - 1)
    sh |= E[ys, xs] > E + k * mpp * tanA
shadow = gaussian_filter(sh.astype(np.float32), 2.2)
direct = lam * (1 - 0.82 * shadow)
sat = np.asarray(Image.open('assets/sat.jpg').convert('RGB')).astype(np.float32) / 255
lum = sat.mean(2)
# verano graduado (cálido, menos saturado, más contraste)
summer = np.clip((sat - lum[..., None]) * 0.8 + lum[..., None], 0, 1) ** 1.08
summer = summer * np.array([1.04, 1.0, 0.94])
# invierno: nieve donde no es acantilado; el bosque oscuro conserva tono (nevado por encima)
forest = np.clip((0.33 - lum) / 0.18, 0, 1)
hi = np.clip((e2 - 750) / 700, 0, 1)
steep = np.clip((slope - 38) / 14, 0, 1)
snow = np.clip(0.55 + 0.45 * hi, 0, 1) * (1 - steep) * (1 - 0.62 * forest * (1 - hi * 0.6))
water = (sat[..., 2] > sat[..., 1] + 0.02) & (lum < 0.3) & (slope < 2)
snow[water] *= 0.35
snow = gaussian_filter(snow, 0.8)
white = np.array([0.95, 0.965, 0.99])
winter = summer * (1 - snow[..., None]) + white * snow[..., None]
def shade(alb, cool):
    amb = 0.42 + 0.12 * (1 - shadow)
    sky = np.array([0.78, 0.86, 1.0]) if cool else np.array([0.9, 0.92, 0.95])
    sun = np.array([1.0, 0.93, 0.80])
    c = alb * (amb[..., None] * sky + 0.95 * direct[..., None] * sun)
    return np.clip(c, 0, 1) ** (1 / 1.05)
for name, alb, cool in [('summer', summer, False), ('winter', winter, True)]:
    Image.fromarray((shade(alb, cool) * 255).astype(np.uint8)).save(f'assets/{name}.jpg', quality=92)
print('ok', e2.shape, float(shadow.mean()))
