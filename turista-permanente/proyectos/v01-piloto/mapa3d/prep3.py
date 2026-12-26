"""Mapa ancho (25 km): DEM AWS z13 8×8 + Sentinel-2 cloudless 2016 z14 16×16 → elev.bin, summer.jpg, winter.jpg, meta.json."""
import json, math, numpy as np
from PIL import Image
from scipy.ndimage import zoom, gaussian_filter
X0, Y0, N = 1295, 2771, 8
el = np.zeros((N*256, N*256), np.float32)
for i in range(N):
    for j in range(N):
        a = np.asarray(Image.open(f'tiles/dem/t_{X0+i}_{Y0+j}.png').convert('RGB')).astype(np.float32)
        el[j*256:(j+1)*256, i*256:(i+1)*256] = a[..., 0]*256 + a[..., 1] + a[..., 2]/256 - 32768
el = np.maximum(el, 0); H, W = el.shape
el.astype('<f4').tofile('assets/elev.bin')
sat = Image.new('RGB', (2*W, 2*H))
for i in range(16):
    for j in range(16):
        sat.paste(Image.open(f'tiles/sat/s_{2*X0+i}_{2*Y0+j}.jpg').convert('RGB'), (i*256, j*256))
def px(lat, lon):
    n = 2**13
    x = (lon + 180) / 360 * n * 256
    y = (1 - math.log(math.tan(math.radians(lat)) + 1/math.cos(math.radians(lat))) / math.pi) / 2 * n * 256
    return (x - X0*256) / W, (y - Y0*256) / H
P = {'whistler': (50.05917, -122.95695), 'blackcomb': (50.08139, -122.87083), 'pueblo': (50.11466, -122.95598),
     'roundhouse': (50.0693267, -122.9461949), 'rendezvous': (50.0957762, -122.900238),
     'alta': (50.11340, -122.98082), 'green': (50.15580, -122.92681)}
meta = {k: px(*v) for k, v in P.items()}
mpp = 156543.03392 / 2**13 * math.cos(math.radians(50.09))
meta['_'] = {'w': W, 'h': H, 'm_per_px': mpp, 'km_w': W*mpp/1000, 'km_h': H*mpp/1000, 'emin': float(el.min()), 'emax': float(el.max())}
def hz(u, v): return float(el[int(v*H), int(u*W)])
(u0, v0), (u1, v1) = meta['roundhouse'], meta['rendezvous']
meta['cable'] = {'e0': hz(u0, v0) + 25, 'e1': hz(u1, v1) + 25}
json.dump(meta, open('assets/meta.json', 'w'), indent=1)
print({k: v for k, v in meta.items()})
# sombreado a resolución DEM, luego ×2
EX = 1.5; E = gaussian_filter(el, .7) * EX
gy, gx = np.gradient(E, mpp)
slope = np.degrees(np.arctan(np.hypot(gx, gy) / EX))
az, alt = math.radians(205), math.radians(23)
sx, sy = math.sin(az), -math.cos(az)
lam = np.clip((-gx*math.cos(alt)*sx - gy*math.cos(alt)*sy + math.sin(alt)) / np.sqrt(gx**2 + gy**2 + 1), 0, 1)
sh = np.zeros_like(E, bool); tanA = math.tan(alt); yy, xx = np.mgrid[0:H, 0:W]
for k in range(1, 260):
    xs = np.clip(np.rint(xx + sx*k).astype(np.int32), 0, W-1); ys = np.clip(np.rint(yy + sy*k).astype(np.int32), 0, H-1)
    sh |= E[ys, xs] > E + k*mpp*tanA
shadow = gaussian_filter(sh.astype(np.float32), 1.2)
direct = lam * (1 - .72*shadow)
up = lambda a: zoom(a, 2, order=1)
direct, shadow, el2, slope2 = up(direct), up(shadow), up(el), up(slope)
s = np.asarray(sat).astype(np.float32) / 255; lum = s.mean(2)
summer = np.clip((s - lum[..., None])*.8 + lum[..., None], 0, 1)**1.08 * np.array([1.04, 1., .94])
forest = np.clip((.33 - lum)/.18, 0, 1); hi = np.clip((el2 - 750)/700, 0, 1); steep = np.clip((slope2 - 40)/14, 0, 1)
snow = np.clip(.55 + .45*hi, 0, 1) * (1 - steep) * (1 - .62*forest*(1 - hi*.6))
water = (s[..., 2] > s[..., 1] + .02) & (lum < .3) & (slope2 < 2)
snow[water] *= .3; snow = gaussian_filter(snow, 1.0)
winter = summer*(1 - snow[..., None]) + np.array([.95, .965, .99])*snow[..., None]
def shade(alb, cool):
    amb = .56 + .1*(1 - shadow)
    sky = np.array([.78, .86, 1.]) if cool else np.array([.9, .92, .95])
    c = alb*(amb[..., None]*sky + .95*direct[..., None]*np.array([1., .93, .8]))
    return np.clip(c, 0, 1)**(1/1.05)
for name, alb, cool in [('summer', summer, False), ('winter', winter, True)]:
    Image.fromarray((shade(alb, cool)*255).astype(np.uint8)).save(f'assets/{name}.jpg', quality=90)
print('ok')
