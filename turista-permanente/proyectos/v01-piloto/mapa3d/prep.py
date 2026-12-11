"""Terreno real (AWS Terrain Tiles z13) + satélite Sentinel-2 (EOX, z14) alineados para el mapa 3D del v01."""
import json, math, numpy as np
from PIL import Image
DEM = '/home/user/VoiceFirst/turista-permanente/pruebas-3d/datos-3d/assets/dem'
SAT = '/root/claude-video/v01-nombre/assets/prep/sat/whistler_z14.jpg'
X0, Y0 = 1297, 2773                       # tiles z13
W, H = 896, 1024                          # px z13 usados (el satélite cubre hasta 896)
el = np.zeros((1024, 1024), np.float32)
for i in range(4):
    for j in range(4):
        a = np.asarray(Image.open(f'{DEM}/t_{X0+i}_{Y0+j}.png').convert('RGB')).astype(np.float32)
        el[j*256:(j+1)*256, i*256:(i+1)*256] = a[..., 0]*256 + a[..., 1] + a[..., 2]/256 - 32768
el = el[:H, :W]
print('elev', el.min(), el.max())
el.astype('<f4').tofile('assets/elev.bin')
sat = Image.open(SAT).crop((512, 0, 512 + 2*W, 2*H)); sat.save('assets/sat.jpg', quality=92)
def px(lat, lon):                          # lat/lon -> (u, v) en 0..1 del recorte
    n = 2**13
    x = (lon + 180) / 360 * n * 256
    y = (1 - math.log(math.tan(math.radians(lat)) + 1/math.cos(math.radians(lat))) / math.pi) / 2 * n * 256
    return (x - X0*256) / W, (y - Y0*256) / H
P = {'whistler': (50.05917, -122.95695), 'blackcomb': (50.08139, -122.87083), 'pueblo': (50.11466, -122.95598),
     'roundhouse': (50.0693267, -122.9461949), 'rendezvous': (50.0957762, -122.900238),
     'alta': (50.11340, -122.98082), 'green': (50.15580, -122.92681)}
meta = {k: px(*v) for k, v in P.items()}
lat0 = 50.09; m_per_px = 156543.03392 / 2**13 * math.cos(math.radians(lat0))
meta['_'] = {'w': W, 'h': H, 'm_per_px': m_per_px, 'km_w': W*m_per_px/1000, 'km_h': H*m_per_px/1000, 'emin': float(el.min()), 'emax': float(el.max())}
# altura del cable sobre el terreno (estaciones +25 m, recto): máximo
(u0, v0), (u1, v1) = meta['roundhouse'], meta['rendezvous']
def hz(u, v): return float(el[min(H-1, int(v*H)), min(W-1, int(u*W))])
e0, e1 = hz(u0, v0) + 25, hz(u1, v1) + 25
gap = max((e0 + (e1-e0)*s - hz(u0+(u1-u0)*s, v0+(v1-v0)*s), s) for s in np.linspace(0, 1, 400))
meta['cable'] = {'e0': e0, 'e1': e1, 'gap_max_m': gap[0], 'gap_s': gap[1]}
for k, v in meta.items(): print(k, v)
json.dump(meta, open('assets/meta.json', 'w'), indent=1)
