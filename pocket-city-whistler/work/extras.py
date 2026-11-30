"""Patch scene.json after prep.py: the ski-run grass at the foot of Whistler Mountain (illustrative: the map has no
landuse there; photographs show grass and bike-park dirt in summer, snow in winter)."""
import json, sys
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union
s = json.load(open('work/scene.json'))
slope = Polygon([(-22, -110), (-22, -72), (2, -66), (22, -62), (45, -60), (68, -50), (110, -48), (110, -110)])
blocked = unary_union([Polygon(b['ring']).buffer(1.2) for b in s['buildings']] +
                      [Polygon(r).buffer(.3) for w in s['roads'] for r in w if len(r) > 2])
g = slope.difference(blocked)
parts = list(g.geoms) if isinstance(g, MultiPolygon) else [g]
s['lawns'] = [l for l in s['lawns'] if l.get('kind') != 'slope']
for p in parts:
    if p.area < 30: continue
    s['lawns'].append({'kind': 'grass', 'slope': 1, 'r': [[[round(x, 2), round(y, 2)] for x, y in list(p.exterior.coords)[:-1]]]})
json.dump(s, open('work/scene.json', 'w'))
print('lawns', len(s['lawns']))
