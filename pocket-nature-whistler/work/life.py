"""Whistler Village at the foot of Whistler Mountain: the mapped buildings drawn the way the village builds
(stone plinths, painted stucco, balconies, steep metal roofs with gabled dormers), the base-area landmarks traced
from photographs (see sources.md), the three lifts along their mapped lines, the Longhorn patio and people.
Colours, storeys and fittings are read from photographs and Street View; everything else is illustrative."""
import json
import math
import shapely
import random
from pathlib import Path

from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import split, triangulate, unary_union
from settlement import Model

# ---------------------------------------------------------------- styles
GENERIC = dict(walls=['#e2d2b2', '#d9c39c', '#c9a77a', '#e6d9bd', '#d2b98a', '#b9b49c', '#d6b07a', '#cdbda3'], roof=['#59606a', '#535e58', '#646a70', '#4f5d57'],
               stone='#8c877f', stone_h=1.2, floors=(4, 5), fl=2.95, slope=.72, trim='#f1e6cf', glass='#56697a',
               rail='#4a4440', balcony=.5, dormer=9.5, chimney=.6)
STYLE = {
    # The Westin Resort & Spa: golden stucco, red-brown balcony bands, dark stone piers, timber cross rails, tall
    'w176991859': dict(walls=['#dcc29a'], roof=['#4f555b'], stone='#8a7f70', stone_h=4.6, floors=(8, 8), trim='#a24e36',
                       rail='#a24e36', balcony=.9, dormer=9, gable_glass=True),
    'w176991860': dict(walls=['#d8bd94'], roof=['#4f555b'], stone='#8a7f70', stone_h=4.6, floors=(7, 7), trim='#a24e36',
                       rail='#a24e36', balcony=.9, dormer=9, gable_glass=True),
    # Sundial Boutique Hotel: ochre upper floors, red-brown lower floors, grey metal roof with rows of dormers (sundial.jpg)
    'w147438099': dict(walls=['#d7a65a'], roof=['#6c7278'], stone='#9a4b3b', stone_h=6.2, floors=(7, 7), trim='#f1e2c0',
                       rail='#5a4a40', balcony=.4, dormer=4.2),
    # The Listel: taupe stucco, grey standing-seam roofs, red eaves trim (listel.jpg)
    'w50677439': dict(walls=['#c9b79c'], roof=['#5c6268'], stone='#7d6a58', stone_h=3.4, floors=(4, 4), trim='#9a4a36',
                      balcony=.2, dormer=7),
    # Pan Pacific Village Centre: beige siding, stone piers, red timber balconies and brackets (pan-pacific.jpg)
    'w682492536': dict(walls=['#cfc2a2'], roof=['#5d6268'], stone='#8c8378', stone_h=4.0, floors=(7, 7), trim='#a03c2e',
                       rail='#a03c2e', balcony=.8, dormer=8, chimney=1),
    'w295034159': dict(walls=['#d4a55a'], roof=['#4f5d57'], stone='#66625d', stone_h=3.6, floors=(2, 2), trim='#8b4a36'),
    'w295034160': dict(walls=['#d4a55a'], roof=['#4f5d57'], stone='#66625d', stone_h=3.6, floors=(2, 2), trim='#8b4a36'),
    # Pan Pacific Mountainside: taupe stucco, round stone corner, pale grey roofs, tall glazed gables
    'w147438097': dict(walls=['#ddd3b8'], roof=['#b9bfc3'], stone='#b2a690', stone_h=3.6, floors=(7, 7), trim='#efe6d2',
                       glass='#5f727c', balcony=.6, dormer=11, gable_glass=True),
    # Carleton Lodge: taupe walls with blue vertical window bays, a central gable, timber entrance canopy (carleton-lodge.jpg)
    'w50677441': dict(walls=['#bcab8e'], roof=['#4e5359'], stone='#6d5644', stone_h=4.2, floors=(6, 6), trim='#e8d9a6',
                      glass='#56707e', bays='#4c77a6', balcony=.5, dormer=14, chimney=1),
    # Hilton Whistler Resort: beige and red-brown, gabled roofs, balconies on every floor (hilton-whistler-resort.jpg)
    'w147775790': dict(walls=['#d6c2a0'], roof=['#585e64'], floors=(6, 6), stone='#9c5a40', stone_h=6.2, trim='#9c5a40', rail='#7a4a36', balcony=1),
    # Whistler Village Inn & Suites: beige with brick and orange half-timbering, dark hipped roofs, brick chimneys
    'w146782939': dict(walls=['#dccaa6'], roof=['#4c5258'], stone='#a1573f', stone_h=3.4, floors=(4, 4), trim='#c9783a', chimney=1),
    'w147438104': dict(walls=['#dccaa6'], roof=['#4c5258'], stone='#a1573f', stone_h=3.4, floors=(5, 5), trim='#c9783a', chimney=1),
    # Mountainside Lodge: stone and beige stucco, orange panels under the eaves, metal roof
    'w50677437': dict(walls=['#d9c8a6'], roof=['#6a7076'], stone='#8f8679', stone_h=3.6, floors=(5, 5), trim='#d07a3c'),
    # Blackcomb Lodge: long, beige walls, red-brown timber balconies along the upper floors
    'w146694524': dict(walls=['#dccdaf'], roof=['#4f555b'], floors=(4, 4), rail='#8a4a32', balcony=1, trim='#8a4a32'),
    # St. Andrews House: beige with dark timber, grey metal roof
    'w146693955': dict(walls=['#d8c8a8'], roof=['#7a8086'], floors=(4, 4), trim='#5a4434', rail='#5a4434'),
    # The Village Gate House: blue-grey and beige walls, stone ground floor with shops
    'w146693951': dict(walls=['#8796a3', '#d8c9aa'], roof=['#6a7076'], stone='#8a8175', stone_h=3.8, floors=(4, 4)),
    # Whistler Peak Lodge (Earls below): cream walls, orange half-timbered gables, light metal roof
    'w295176551': dict(walls=['#e6d8b8'], roof=['#a7adb2'], floors=(4, 4), trim='#c9783a', stone='#8c8378', stone_h=3.6),
    'w146782951': dict(walls=['#e6d8b8'], roof=['#a7adb2'], floors=(5, 5), trim='#c9783a', stone='#8c8378', stone_h=3.6),
    # The Fitzsimmons (Maxx Fish below): dark shingle roof with many dormers, timber and stone
    'w147393389': dict(walls=['#b89a76'], roof=['#3f4246'], stone='#8a8175', stone_h=3.6, floors=(4, 4), dormer=4.5, trim='#7a4e32'),
    # Whistler Conference Centre: dark timber and stone, big glazing, metal roof
    'w50677436': dict(walls=['#6e5642'], roof=['#80868b'], stone='#8a8175', stone_h=2.6, floors=(3, 3), glass='#7e98a6', balcony=0),
    # Whistler Visitor Centre: curved stone front, blue-green siding, very steep A roof
    'w147393387': dict(walls=['#5f8784'], roof=['#4f555b'], stone='#8a8175', stone_h=2.8, floors=(1, 1), slope=1.3, balcony=0, dormer=99),
    'w147775793': dict(walls=['#d9c3a0'], roof=['#5a6a5e'], floors=(5, 5), stone_h=3.2),
    # The Crystal Lodge: light walls, curved glazing on the top floor, stone base, Beacon Pub patio below
    'w295035618': dict(walls=['#e8dcc0'], roof=['#5d6168'], floors=(5, 5), stone='#8a8175', stone_h=3.6, glass='#6f8a98'),
}

# ---------------------------------------------------------------- helpers
def parts(geom, kind):
    if geom.is_empty: return
    if geom.geom_type == kind: yield geom
    else:
        for g in getattr(geom, 'geoms', ()): yield from parts(g, kind)

def surfaces(m, poly, z, colour, roof=False):
    # constrained triangulation: follows every edge of L-shaped, curved and holed outlines, so no roof is left with gaps
    for g in parts(poly, 'Polygon'):
        try: tris = list(shapely.constrained_delaunay_triangles(g).geoms)
        except Exception: tris = [t for t in triangulate(g) if g.covers(t)]
        for tri in tris:
            if tri.area < 1e-5: continue
            m.face(colour, [(x, y, z(x, y)) for x, y in list(tri.exterior.coords)[:3]], roof)

def edges(poly):
    ring = list(poly.exterior.coords)
    if not poly.exterior.is_ccw: ring = ring[::-1]
    out = list(zip(ring, ring[1:]))
    for hole in poly.interiors:            # courtyard walls face into the courtyard
        r = list(hole.coords)
        if hole.is_ccw: r = r[::-1]
        out += list(zip(r, r[1:]))
    return out

def panel(m, a, b, t0, t1, z0, z1, colour, off=.07):
    """a rectangle on the outside of wall a→b (ccw ring: outside is to the right)"""
    (x, y), (p, q) = a, b; L = math.hypot(p-x, q-y)
    if L < .05: return
    ux, uy = (p-x)/L, (q-y)/L; nx, ny = uy, -ux
    P = lambda t, z: (x+ux*t+nx*off, y+uy*t+ny*off, z)
    m.face(colour, [P(t0, z0), P(t1, z0), P(t1, z1), P(t0, z1)])

def balcony(m, a, b, t0, t1, z, rail, depth=1.1, slab='#d6cebd'):
    (x, y), (p, q) = a, b; L = math.hypot(p-x, q-y)
    if L < .05: return
    ux, uy = (p-x)/L, (q-y)/L; nx, ny = uy, -ux
    P = lambda t, o, zz: (x+ux*t+nx*o, y+uy*t+ny*o, zz)
    m.face(slab, [P(t0, .02, z), P(t1, .02, z), P(t1, depth, z), P(t0, depth, z)], True)          # floor
    m.face(rail, [P(t0, depth, z-.22), P(t1, depth, z-.22), P(t1, depth, z+1.0), P(t0, depth, z+1.0)])   # slab edge and front rail
    m.face(rail, [P(t0, .02, z), P(t0, depth, z), P(t0, depth, z+1.0), P(t0, .02, z+1.0)])
    m.face(rail, [P(t1, depth, z), P(t1, .02, z), P(t1, .02, z+1.0), P(t1, depth, z+1.0)])

def extrude(m, poly, z0, z1, wall, top=None, roof=False):
    for a, b in edges(poly):
        m.face(wall, [(*a, z0), (*b, z0), (*b, z1), (*a, z1)])
    if top: surfaces(m, poly, lambda x, y: z1, top, roof)

def umbrella(m, x, y, z, colour, r=1.35, h=2.5):
    m.transform(0, 0, 0, 0)
    m.block(x-.05, y-.05, z, .1, .1, h, '#4a3a2e')
    ring = [(x+r*math.cos(k*math.pi/4), y+r*math.sin(k*math.pi/4)) for k in range(8)]
    for a, b in zip(ring, ring[1:]+ring[:1]):
        m.face(colour, [(*a, z+h-.55), (*b, z+h-.55), (x, y, z+h)], True)
    m.block(x-.5, y-.5, z+.72, 1.0, 1.0, .06, '#6b5444')

# ---------------------------------------------------------------- a Whistler lodge
def lodge(m, poly, st, rng, eave_over=None):
    ring = list(poly.exterior.coords)
    base = min(m.ground(x, y) for x, y in ring)
    floors = rng.randint(*st['floors'])
    eave = base + st['stone_h'] + (floors-1)*st['fl'] if eave_over is None else eave_over
    wall = rng.choice(st['walls']); roofc = rng.choice(st['roof'])
    for a, b in edges(poly):
        m.face(wall, [(*a, base-.4), (*b, base-.4), (*b, eave), (*a, eave)])
        L = math.dist(a, b)
        panel(m, a, b, 0, L, base-.4, base+st['stone_h'], st['stone'], .05)
        panel(m, a, b, 0, L, eave-.32, eave, st['trim'], .09)
        if L < 2.2: continue
        bays = max(1, round(L/3.3)); pitch = L/bays
        for k in range(bays):
            mid = (k+.5)*pitch
            if st.get('bays') and k % 2 == 0:
                panel(m, a, b, mid-pitch*.42, mid+pitch*.42, base+st['stone_h']+.3, eave-.5, st['bays'], .075)
            gnd = m.ground(a[0]+(b[0]-a[0])*mid/L, a[1]+(b[1]-a[1])*mid/L)
            for j in range(floors):
                z = base+st['stone_h']+.75+(j-1)*st['fl'] if j else base+.6
                if j == 0:
                    if st['stone_h'] > 2.5 and L > 4:   # shopfronts between the stone piers
                        panel(m, a, b, mid-pitch*.36, mid+pitch*.36, max(base, gnd)+.1, base+st['stone_h']-.5, '#8e7a5c', .09)
                    continue
                if z+1.6 > eave-.3: break
                w = min(.8, pitch*.24)
                panel(m, a, b, mid-w, mid+w, z, z+1.55, st['glass'], .09)
                if rng.random() < st['balcony']:
                    balcony(m, a, b, mid-w-.6, mid+w+.6, z-.3, st['rail'])
    # the roof: ridge along the footprint's long axis, steep for the snow
    rect = list(poly.minimum_rotated_rectangle.exterior.coords)
    dx, dy = max(((b[0]-a[0], b[1]-a[1]) for a, b in zip(rect, rect[1:])), key=lambda e: math.hypot(*e))
    length = math.hypot(dx, dy); dx, dy = dx/length, dy/length
    cx, cy = poly.centroid.coords[0]
    span = min(max(.5, poly.area/length), 26)
    height = lambda x, y: eave+max(0, span*.5-abs(-(x-cx)*dy+(y-cy)*dx))*st['slope']
    ridge = LineString([(cx-2*length*dx, cy-2*length*dy), (cx+2*length*dx, cy+2*length*dy)])
    for part in split(poly, ridge).geoms: surfaces(m, part, height, roofc, True)
    for a, b in zip(ring, ring[1:]):
        seg = LineString([a, b])
        for piece in (split(seg, ridge).geoms if seg.crosses(ridge) else [seg]):
            q, r = list(piece.coords)[0], list(piece.coords)[-1]
            if max(height(*q), height(*r)) > eave+.05:
                m.face(wall, [(*q, eave), (*r, eave), (*r, height(*r)), (*q, height(*q))])
    # gabled dormers along the long walls (the village's signature roofline)
    for a, b in edges(poly):
        L = math.dist(a, b)
        if L < 7: continue
        ux, uy = (b[0]-a[0])/L, (b[1]-a[1])/L
        if abs(ux*dx+uy*dy) < .7: continue
        n = max(1, int(L//st['dormer']))
        for k in range(n):
            t = (k+.5)*L/n; w = 1.7 if not st.get('gable_glass') else 2.3; h = 2.6 if not st.get('gable_glass') else 4.2
            nx, ny = uy, -ux
            P = lambda tt, z, o=.12: (a[0]+ux*tt+nx*o, a[1]+uy*tt+ny*o, z)
            back = lambda tt, z: P(tt, z, -2.4)
            z0 = eave-.05
            m.face(wall, [P(t-w, z0), P(t+w, z0), P(t, z0+h)])
            if st.get('gable_glass'):
                m.face(st['glass'], [P(t-w*.6, z0-3.4, .2), P(t+w*.6, z0-3.4, .2), P(t+w*.6, z0+.3, .2), P(t, z0+h*.8, .2), P(t-w*.6, z0+.3, .2)])
            else:
                m.face(st['glass'], [P(t-.45, z0+.2, .17), P(t+.45, z0+.2, .17), P(t+.45, z0+1.1, .17), P(t-.45, z0+1.1, .17)])
            for s in (-1, 1):
                m.face(roofc, [P(t+s*(w+.25), z0-.15), P(t, z0+h+.12), back(t, z0+h+.12), back(t+s*(w+.25), z0-.15)], True)
    # chimneys of stone
    if rng.random() < st['chimney'] and poly.area > 60:
        for k in range(1 + int(poly.area > 900)):
            q = poly.representative_point() if k == 0 else Point(cx+dx*length*.25, cy+dy*length*.25)
            if not poly.contains(q): continue
            h = height(q.x, q.y)
            m.transform(0, 0, 0, 0)
            m.block(q.x-.6, q.y-.6, h-1, 1.2, 1.2, 2.8, '#b9a98c', '#5a5550')
    return eave, height

# ---------------------------------------------------------------- landmarks
def gondola(m, poly):
    """Whistler Village Gondola base: grey sided ground floor with stone piers, the glazed Garibaldi Lift Co. floor with
    its deck and blue umbrellas, a long low metal roof, the lift-status tower at the slope (east) end."""
    base = min(m.ground(x, y) for x, y in poly.exterior.coords); G, U = base+4.5, base+8.4
    extrude(m, poly, base-.4, G, '#8f989d')
    for a, b in edges(poly):
        L = math.dist(a, b)
        for k in range(int(L//6)+1):
            t = min(L-.5, k*6+.5); panel(m, a, b, t-.5, t+.5, base-.4, G, '#b7ab95', .12)
        panel(m, a, b, 0, L, G-.35, G, '#d5cdbd', .1)
    upper = poly.buffer(-1.2, join_style=2)
    upper = max(parts(upper, 'Polygon'), key=lambda p: p.area)
    surfaces(m, poly, lambda x, y: G, '#9a8f80', True)          # the deck round the glazed floor
    extrude(m, upper, G, U, '#6f8492')
    for a, b in edges(upper):
        L = math.dist(a, b)
        for k in range(int(L//2.2)+1): panel(m, a, b, k*2.2, k*2.2+.12, G, U, '#3e474d', .05)
    for a, b in edges(poly):     # deck railing
        panel(m, a, b, 0, math.dist(a, b), G+.95, G+1.1, '#3e474d', .02)
    rect = list(upper.minimum_rotated_rectangle.exterior.coords)
    dx, dy = max(((b[0]-a[0], b[1]-a[1]) for a, b in zip(rect, rect[1:])), key=lambda e: math.hypot(*e))
    L = math.hypot(dx, dy); dx, dy = dx/L, dy/L; cx, cy = upper.centroid.coords[0]
    h = lambda x, y: U+max(0, 13-abs(-(x-cx)*dy+(y-cy)*dx))*.24
    ridge = LineString([(cx-2*L*dx, cy-2*L*dy), (cx+2*L*dx, cy+2*L*dy)])
    roof_poly = upper.buffer(1.0, join_style=2)
    for part in split(roof_poly, ridge).geoms: surfaces(m, part, h, '#7f878d', True)
    # skylight band (photographs): dark glass panels on the roof
    sky = LineString([(cx-L*.3*dx, cy-L*.3*dy), (cx+L*.3*dx, cy+L*.3*dy)]).buffer(1.1, cap_style=2).intersection(upper)
    for p in parts(sky, 'Polygon'): surfaces(m, p, lambda x, y: h(x, y)+.08, '#3b4650', True)
    # GLC deck umbrellas on the plaza (north) side
    for a, b in edges(poly):
        La = math.dist(a, b); nx, ny = (b[1]-a[1])/La, -(b[0]-a[0])/La
        if ny < .5 or La < 6: continue
        for k in range(int(La//4.5)):
            t = (k+.5)*La/int(La//4.5); x, y = a[0]+(b[0]-a[0])*t/La - nx*.7, a[1]+(b[1]-a[1])*t/La - ny*.7
            if upper.contains(Point(x, y)): continue
            umbrella(m, x, y, G, '#2f4f8a', 1.1, 2.3)
    # lift-status tower at the east end of the front
    ex = max(poly.exterior.coords, key=lambda p: p[0]+p[1]*.4)
    m.transform(0, 0, 0, 0)
    m.block(ex[0]-1.6, ex[1]-1.4, base, 2.8, 2.8, 12.5, '#4a5157', '#3e474d')
    m.face('#2a2f33', [(ex[0]-1.66, ex[1]-1.45, base+8.6), (ex[0]+1.26, ex[1]-1.45, base+8.6), (ex[0]+1.26, ex[1]-1.45, base+12.2), (ex[0]-1.66, ex[1]-1.45, base+12.2)])
    m.face('#2a2f33', [(ex[0]+1.26, ex[1]-1.45, base+8.6), (ex[0]+1.26, ex[1]+1.45, base+8.6), (ex[0]+1.26, ex[1]+1.45, base+12.2), (ex[0]+1.26, ex[1]-1.45, base+12.2)])
    return base

LONGHORN = [None]
def carleton(m, poly, rng):
    """Carleton Lodge: the Longhorn's patio on the plaza face, under timber pergolas, with yellow umbrellas."""
    eave, _ = lodge(m, poly, {**GENERIC, **STYLE['w50677441']}, rng)
    base = min(m.ground(x, y) for x, y in poly.exterior.coords)
    front = [(a, b) for a, b in edges(poly) if math.dist(a, b) > 4 and (b[0]-a[0]) / math.dist(a, b) > .2]   # faces with the outside to the south
    if LONGHORN[0]: front = [(a, b) for a, b in front if math.dist(((a[0]+b[0])/2, (a[1]+b[1])/2), LONGHORN[0]) < 26]
    spots = []
    for a, b in front:
        L = math.dist(a, b); ux, uy = (b[0]-a[0])/L, (b[1]-a[1])/L; nx, ny = uy, -ux
        m.transform(0, 0, 0, 0)
        for d in [x*4.6+1.5 for x in range(int((L-1)//4.6)+1)]:
            px, py = a[0]+ux*d+nx*3.4, a[1]+uy*d+ny*3.4; g = m.ground(px, py)
            m.block(px-.13, py-.13, g, .26, .26, 3.8, '#7a5233')
            wx, wy = a[0]+ux*d, a[1]+uy*d
            m.face('#7a5233', [(px, py, g+3.6), (wx, wy, base+3.6), (wx, wy, base+3.82), (px, py, g+3.82)])
        g0, g1 = m.ground(a[0]+nx*3.4, a[1]+ny*3.4), m.ground(b[0]+nx*3.4, b[1]+ny*3.4)
        m.face('#6a4529', [(a[0]+nx*3.4, a[1]+ny*3.4, g0+3.62), (b[0]+nx*3.4, b[1]+ny*3.4, g1+3.62), (b[0]+nx*3.4, b[1]+ny*3.4, g1+3.95), (a[0]+nx*3.4, a[1]+ny*3.4, g0+3.95)])
        for d in [x*3.6+2.2 for x in range(int((L-2.5)//3.6)+1)]:
            for o in (6.2, 9.6):
                x, y = a[0]+ux*d+nx*o, a[1]+uy*d+ny*o
                umbrella(m, x, y, m.ground(x, y), '#e9b93c'); spots.append((x, y, ux, uy, nx, ny))
    for i, (x, y, ux, uy, nx, ny) in enumerate(spots):       # guests at the tables and standing between them
        for k, (du, dv) in enumerate([(1.0, 0), (-1.0, 0), (0, 1.0), (1.6, 1.7), (-1.5, -1.8)]):
            px, py = x+ux*du+nx*dv, y+uy*du+ny*dv
            kind = 'sit' if k < 3 else 'stand'
            m.guest(px, py, m.ground(px, py), kind, math.atan2(y-py, x-px) if k < 3 else rng.uniform(-3, 3))

def lift_terminal(m, poly, band, glass, under='#eef0ee', cabins='#3b4148'):
    """A lift terminal as the photos show it: a roof on central columns over an open platform, white below a band of
    windows (maroon for Excalibur, red for the Fitzsimmons Express), cabins or chairs waiting underneath."""
    base = min(m.ground(x, y) for x, y in poly.exterior.coords)
    c = poly.centroid; m.transform(0, 0, 0, 0)
    rect = list(poly.minimum_rotated_rectangle.exterior.coords)
    dx, dy = max(((b[0]-a[0], b[1]-a[1]) for a, b in zip(rect, rect[1:])), key=lambda e: math.hypot(*e))
    L = math.hypot(dx, dy); dx, dy = dx/L, dy/L
    for t in (-L*.22, L*.22):
        m.block(c.x+dx*t-.5, c.y+dy*t-.5, base, 1.0, 1.0, 4.4, '#6f767c')
    surfaces(m, poly.buffer(-.6, join_style=2), lambda x, y: base+.15, '#9aa0a4')
    for k in range(3):                                                     # cabins on the platform
        t = (k-1)*2.6; x, y = c.x+dx*t, c.y+dy*t
        m.block(x-.9, y-.9, base+.2, 1.8, 1.8, 2.1, cabins, cabins)
    extrude(m, poly, base+4.4, base+5.3, under)
    extrude(m, poly, base+5.3, base+7.4, band, '#c9cdd0', True)
    for a, b in edges(poly):
        Le = math.dist(a, b)
        n = max(1, int(Le//1.5))
        for k in range(n):
            t = (k+.5)*Le/n; panel(m, a, b, t-.5, t+.5, base+5.5, base+7.15, glass, .08)

def excalibur(m, poly):
    lift_terminal(m, poly, '#8c3a34', '#2f343a')

def lift_shed(m, poly):
    """the low lift-operations sheds beside Excalibur: grey board walls, red doors, cedar-shingle gable roof (photos)"""
    base = min(m.ground(x, y) for x, y in poly.exterior.coords); top = base + 3.0
    extrude(m, poly, base-.3, top, '#a9afb2')
    rect = list(poly.minimum_rotated_rectangle.exterior.coords)
    dx, dy = max(((b[0]-a[0], b[1]-a[1]) for a, b in zip(rect, rect[1:])), key=lambda e: math.hypot(*e))
    L = math.hypot(dx, dy); dx, dy = dx/L, dy/L; c = poly.centroid; W = poly.area/L
    for a, b in edges(poly):
        Le = math.dist(a, b)
        if Le > 6:
            for k in range(int(Le//5)): t = (k+.5)*Le/int(Le//5); panel(m, a, b, t-.6, t+.6, base, base+2.2, '#c0392b', .06)
        panel(m, a, b, 0, Le, top-.18, top, '#b5443a', .1)
    h = lambda x, y: top + max(0, W*.5+.4-abs(-(x-c.x)*dy+(y-c.y)*dx))*.55
    ridge = LineString([(c.x-2*L*dx, c.y-2*L*dy), (c.x+2*L*dx, c.y+2*L*dy)])
    for part in split(poly.buffer(.4, join_style=2), ridge).geoms: surfaces(m, part, h, '#8b7a63', True)
    for a, b in edges(poly):
        seg = LineString([a, b])
        for piece in (split(seg, ridge).geoms if seg.crosses(ridge) else [seg]):
            q, r = list(piece.coords)[0], list(piece.coords)[-1]
            if max(h(*q), h(*r)) > top+.05: m.face('#a9afb2', [(*q, top), (*r, top), (*r, h(*r)), (*q, h(*q))])

def kiosk(m, poly, wall, roof):
    base = min(m.ground(x, y) for x, y in poly.exterior.coords); c = poly.centroid
    extrude(m, poly, base-.3, base+3.2, wall)
    for a, b in edges(poly):
        m.face(roof, [(*a, base+3.2), (*b, base+3.2), (c.x, c.y, base+5.4)], True)

def shelter(m, poly):
    """timber bus shelters at the Gondola Transit Exchange (Street View)"""
    base = min(m.ground(x, y) for x, y in poly.exterior.coords)
    m.transform(0, 0, 0, 0)
    ring = list(poly.exterior.coords)[:-1]
    for x, y in ring: m.block(x-.1, y-.1, base, .2, .2, 2.6, '#6b4a33')
    surfaces(m, poly.buffer(.4, join_style=2), lambda x, y: base+2.6+.08*(x-poly.centroid.x), '#5d4a3c', True)
    a, b = max(zip(ring, ring[1:]+ring[:1]), key=lambda e: math.dist(*e))
    m.face('#8a6a4c', [(*a, base+.2), (*b, base+.2), (*b, base+2.3), (*a, base+2.3)])

def canopy(m, poly, roof='#5d4a3c', post='#8a6a4c'):
    """open roofs on posts (the Gateway Loop's glulam roof, bus and walkway canopies)"""
    base = min(m.ground(x, y) for x, y in poly.exterior.coords); top = base + 5.2
    m.transform(0, 0, 0, 0)
    ring = list(poly.exterior.coords)[:-1]
    for k, (x, y) in enumerate(ring):
        if k % 2 == 0: m.block(x-.2, y-.2, base, .4, .4, top-base, post)
    rect = list(poly.minimum_rotated_rectangle.exterior.coords)
    dx, dy = max(((b[0]-a[0], b[1]-a[1]) for a, b in zip(rect, rect[1:])), key=lambda e: math.hypot(*e))
    L = math.hypot(dx, dy); dx, dy = dx/L, dy/L; c = poly.centroid
    h = lambda x, y: top + max(0, poly.area/L*.5-abs(-(x-c.x)*dy+(y-c.y)*dx))*.25
    ridge = LineString([(c.x-2*L*dx, c.y-2*L*dy), (c.x+2*L*dx, c.y+2*L*dy)])
    for part in split(poly.buffer(.5, join_style=2), ridge).geoms: surfaces(m, part, h, roof, True)

def turret(m, poly, gateway):
    """The Village Gate House's octagonal corner turret with a conical metal roof (village-gate-house.jpg), set on the
    corner nearest the Gateway Loop; its height is read from the photo, not measured."""
    base = min(m.ground(x, y) for x, y in poly.exterior.coords)
    cx, cy = min(poly.exterior.coords, key=lambda p: math.dist(p, gateway))
    c = poly.centroid; d = math.dist((cx, cy), (c.x, c.y)) or 1
    cx, cy = cx + (c.x-cx)/d*1.6, cy + (c.y-cy)/d*1.6
    r, top = 3.3, base + 3.8 + 3*2.95 + 2.2
    ring = [(cx+r*math.cos(k*math.pi/4+math.pi/8), cy+r*math.sin(k*math.pi/4+math.pi/8)) for k in range(8)]
    for a, b in zip(ring, ring[1:]+ring[:1]):
        m.face('#8a8175', [(*a, base-.3), (*b, base-.3), (*b, base+3.8), (*a, base+3.8)])
        m.face('#8796a3', [(*a, base+3.8), (*b, base+3.8), (*b, top), (*a, top)])
        mx, my = (a[0]+b[0])/2, (a[1]+b[1])/2; ox, oy = (mx-cx)/r*.06, (my-cy)/r*.06
        for z in (base+4.6, base+7.6, base+10.5):
            if z+1.5 < top: m.face('#4d5f6c', [(a[0]*.7+b[0]*.3+ox, a[1]*.7+b[1]*.3+oy, z), (a[0]*.3+b[0]*.7+ox, a[1]*.3+b[1]*.7+oy, z),
                                               (a[0]*.3+b[0]*.7+ox, a[1]*.3+b[1]*.7+oy, z+1.5), (a[0]*.7+b[0]*.3+ox, a[1]*.7+b[1]*.3+oy, z+1.5)])
        m.face('#6a7076', [(*a, top), (*b, top), (cx, cy, top+6.5)], True)
    m.transform(0, 0, 0, 0); m.block(cx-.06, cy-.06, top+6.4, .12, .12, 1.2, '#3a3f44')

# The Boneyard: dirt jumps and banked turns on the ski-out below the Fitzsimmons Express (explanada-verano.jpg,
# crankworx-whip-off.jpg). Their number, sizes and layout are illustrative; in winter they lie under snow.
DIRT, DIRT_TOP = '#a88d66', '#bea47a'
BONEYARD = [(58, -100, 1.25, 9, 4.5, 1.8), (66, -118, 1.05, 8, 4, 1.5), (54, -132, 1.4, 9, 4.5, 2.0), (70, -146, 1.1, 7, 3.6, 1.4),
            (60, -160, 1.3, 9, 4.2, 1.9), (74, -104, .4, 6, 3, 1.1), (50, -112, 2.1, 6, 3, 1.1), (76, -132, 2.3, 7, 3, 1.2)]
def boneyard(m):
    for x, y, a, L, W, H in BONEYARD:
        g = m.ground(x, y); m.transform(x, y, g, a)
        t = L/2 - 2.2                       # flat top from -t to t, ramps at both ends
        foot = [(-L/2, -W/2), (L/2, -W/2), (L/2, W/2), (-L/2, W/2)]
        top = [(-t, -W/2+.6, H), (t, -W/2+.6, H), (t, W/2-.6, H), (-t, W/2-.6, H)]
        m.face(DIRT_TOP, top, True)
        m.face(DIRT, [(-L/2, -W/2, -.2), (-t, -W/2+.6, H), (-t, W/2-.6, H), (-L/2, W/2, -.2)], True)          # take-off
        m.face(DIRT, [(L/2, W/2, -.2), (t, W/2-.6, H), (t, -W/2+.6, H), (L/2, -W/2, -.2)], True)              # landing
        m.face(DIRT, [(-L/2, -W/2, -.2), (L/2, -W/2, -.2), (t, -W/2+.6, H), (-t, -W/2+.6, H)])
        m.face(DIRT, [(L/2, W/2, -.2), (-L/2, W/2, -.2), (-t, W/2-.6, H), (t, W/2-.6, H)])
    m.transform(0, 0, 0, 0)

# The Dubh Linn Gate Irish Pub (OSM node at the Pan Pacific Mountainside's south-east corner) and its patio with red
# umbrellas facing the ski-out (photos); the stair beside it is OSM way 29166964 and its continuations. Layout illustrative.
PUB = (92.2, 13.4)
def pub_patio(m, fp):
    patio = box(84, 1.8, 113, 13).difference(fp.buffer(.3)).buffer(-.2)
    patio = max(parts(patio, 'Polygon'), key=lambda g: g.area)
    z = max(m.ground(x, y) for x, y in patio.exterior.coords) + .25
    extrude(m, patio, z-1.2, z, '#8a8175', '#b9a98c', True)                       # stone-edged terrace
    for a, b in edges(patio):
        if a[1] < 3 and b[1] < 3: panel(m, a, b, 0, math.dist(a, b), z, z+1.0, '#3e3a36', .02)   # railing on the stair side
    rng = random.Random(4)
    for x in range(87, 112, 4):
        for y in (5.0, 9.0):
            if patio.buffer(-1.3).contains(Point(x, y)):
                umbrella(m, x, y, z, '#b3262e', 1.3, 2.4)
                for dx, dy, ang in ((.9, 0, math.pi), (-.9, 0, 0)):
                    m.guest(x+dx, y+dy, z, 'sit', ang)
    return patio

def stairs(m, pts, width=2.4, rail='#3e3a36', tread='#b9b1a3'):
    m.transform(0, 0, 0, 0)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        L = math.dist((x0, y0), (x1, y1))
        if L < .3: continue
        ux, uy = (x1-x0)/L, (y1-y0)/L; nx, ny = -uy, ux
        z0, z1 = m.ground(x0, y0), m.ground(x1, y1)
        n = max(2, int(L/.4)); w = width/2
        for k in range(n):
            t0, t1 = k*L/n, (k+1)*L/n; z = z0+(z1-z0)*(k+1)/n + .15
            P = lambda t, o: (x0+ux*t+nx*o, y0+uy*t+ny*o)
            q = [P(t0, -w), P(t1, -w), P(t1, w), P(t0, w)]
            m.face(tread, [(*q[0], z), (*q[1], z), (*q[2], z), (*q[3], z)], True)
            m.face('#9a9284', [(*q[0], z-.4), (*q[3], z-.4), (*q[3], z), (*q[0], z)])
        for side in (-1, 1):
            a = (x0+nx*side*w, y0+ny*side*w, z0+1.1); b = (x1+nx*side*w, y1+ny*side*w, z1+1.1)
            m.face(rail, [(a[0], a[1], a[2]-.06), (b[0], b[1], b[2]-.06), b, a])
            for t in (0, L):
                px, py = x0+ux*t+nx*side*w, y0+uy*t+ny*side*w
                m.block(px-.04, py-.04, m.ground(px, py), .08, .08, 1.15, rail)

# ---------------------------------------------------------------- lifts
def lift(m, line, kind, every, gap, top, colour, band, tower_every=55):
    (x0, y0), (x1, y1) = line[0], line[-1]
    L = math.dist((x0, y0), (x1, y1)); ux, uy = (x1-x0)/L, (y1-y0)/L; nx, ny = -uy, ux
    z0 = m.ground(x0, y0)
    rope = lambda s, side: (x0+ux*s+nx*side*gap, y0+uy*s+ny*side*gap,
                            max(z0+top, m.ground(x0+ux*s, y0+uy*s)+top-1.5+min(s, 40)*.04))
    m.transform(0, 0, 0, 0)
    for s in range(int(tower_every*.6), int(L), tower_every):     # towers: a steel post and a crossarm
        x, y = x0+ux*s, y0+uy*s; g = m.ground(x, y); z = rope(s, 0)[2]
        m.block(x-.35, y-.35, g, .7, .7, z-g+.4, '#7d8288')
        m.face('#5d6268', [(x-nx*(gap+.6), y-ny*(gap+.6), z+.2), (x+nx*(gap+.6), y+ny*(gap+.6), z+.2), (x+nx*(gap+.6), y+ny*(gap+.6), z+.6), (x-nx*(gap+.6), y-ny*(gap+.6), z+.6)])
    for side in (-1, 1):
        prev = None
        for s in [i*4 for i in range(int(L//4)+1)] + [L]:
            p = rope(s, side)
            if prev: m.face('#3a3f44', [prev, p, (p[0], p[1], p[2]+.09), (prev[0], prev[1], prev[2]+.09)])
            prev = p
        s = every*.5 if side > 0 else every
        while s < L-2:
            x, y, z = rope(s, side)
            m.block(x-.03, y-.03, z-1.6, .06, .06, 1.6, '#3a3f44')
            if kind == 'gondola':
                m.block(x-1.0, y-1.0, z-3.9, 2.0, 2.0, 2.3, colour, colour)
                m.face('#a9bcc6', [(x-1.02, y-.7, z-2.9), (x-1.02, y+.7, z-2.9), (x-1.02, y+.7, z-2.0), (x-1.02, y-.7, z-2.0)])
                m.face('#a9bcc6', [(x+1.02, y-.7, z-2.9), (x+1.02, y+.7, z-2.9), (x+1.02, y+.7, z-2.0), (x+1.02, y-.7, z-2.0)])
                m.face(band, [(x-1.02, y-1.02, z-3.9), (x+1.02, y-1.02, z-3.9), (x+1.02, y-1.02, z-3.6), (x-1.02, y-1.02, z-3.6)])
            else:   # a quad chair
                m.face(colour, [(x-nx*1.2, y-ny*1.2, z-2.0), (x+nx*1.2, y+ny*1.2, z-2.0), (x+nx*1.2+ux*.5, y+ny*1.2+uy*.5, z-2.0), (x-nx*1.2+ux*.5, y-ny*1.2+uy*.5, z-2.0)])
                m.face(colour, [(x-nx*1.2, y-ny*1.2, z-2.0), (x+nx*1.2, y+ny*1.2, z-2.0), (x+nx*1.2, y+ny*1.2, z-1.2), (x-nx*1.2, y-ny*1.2, z-1.2)])
            s += every

# ---------------------------------------------------------------- events (drawn only in the Crankworx scene)
# Photographs (Lift Blog, spring 2022; Crankworx) show a black stage with a big screen, white tents and barrier fences
# set up on the ski-out beside the lifts; Crankworx's finish corral is in Skiers Plaza. Layout and sizes are illustrative.
EVENT = {'stage': '#27272b', 'screen': '#1e3552', 'frame': '#151517', 'tent': '#f8f8f5', 'tentroof': '#fcfcf9',
         'banner': '#e3552e', 'fence': '#4c5258'}
def event_structures(m):
    # the stage, facing the plaza (north-west)
    g = m.ground(22, -78); a = -math.pi/2          # back wall to the south: the screen faces the plaza (crankworx-skiers-plaza.jpg)
    m.transform(22, -78, g, a)
    m.block(-4, -7, 0, 8, 14, 1.4, EVENT['stage'])
    m.block(2.6, -7, 1.4, 1.4, 14, 5.6, EVENT['stage'])                 # back wall
    m.block(2.2, -5.5, 2.4, .35, 11, 4.2, EVENT['frame'])
    m.face(EVENT['screen'], [(2.15, -5.1, 2.8), (2.15, 5.1, 2.8), (2.15, 5.1, 6.2), (2.15, -5.1, 6.2)])
    m.block(-4, -7.6, 1.4, 8, .5, 6.6, EVENT['frame']); m.block(-4, 7.1, 1.4, 8, .5, 6.6, EVENT['frame'])   # speaker towers
    m.block(-4.4, -7.8, 8, 8.4, 15.6, .5, EVENT['stage'])               # roof truss
    # white tents
    for tx, ty, w in [(12, -62, 5), (19, -60, 5), (60, -64, 5), (68, -70, 4)]:
        gz = m.ground(tx, ty); m.transform(tx, ty, gz, a)
        for cx, cy in [(-w/2, -w/2), (w/2, -w/2), (w/2, w/2), (-w/2, w/2)]: m.block(cx-.06, cy-.06, 0, .12, .12, 2.4, EVENT['fence'])
        m.face(EVENT['tent'], [(-w/2, -w/2, 1.4), (w/2, -w/2, 1.4), (w/2, -w/2, 2.4), (-w/2, -w/2, 2.4)])
        for (x0, y0), (x1, y1) in [((-w/2, -w/2), (w/2, -w/2)), ((w/2, -w/2), (w/2, w/2)), ((w/2, w/2), (-w/2, w/2)), ((-w/2, w/2), (-w/2, -w/2))]:
            m.face(EVENT['tentroof'], [(x0, y0, 2.4), (x1, y1, 2.4), (0, 0, 3.6)])
    # the finish chute: barrier fences with orange banners down the ski-out into the plaza
    m.transform(0, 0, 0, 0)
    (x0, y0), (x1, y1) = (44, -150), (42, -84)
    L = math.dist((x0, y0), (x1, y1)); ux, uy = (x1-x0)/L, (y1-y0)/L; nx, ny = -uy, ux
    for side in (-1, 1):
        for k in range(int(L//2.5)):
            p0 = (x0+ux*k*2.5+nx*side*3.5, y0+uy*k*2.5+ny*side*3.5); p1 = (p0[0]+ux*2.4, p0[1]+uy*2.4)
            z0, z1 = m.ground(*p0), m.ground(*p1)
            m.face(EVENT['banner'], [(*p0, z0+.15), (*p1, z1+.15), (*p1, z1+1.05), (*p0, z0+1.05)])
    ex, ey = x1, y1; gz = m.ground(ex, ey)
    for side in (-1, 1): m.block(ex+nx*side*3.8-.2, ey+ny*side*3.8-.2, gz, .4, .4, 4.6, EVENT['frame'])
    m.face(EVENT['banner'], [(ex-nx*3.8, ey-ny*3.8, gz+3.6), (ex+nx*3.8, ey+ny*3.8, gz+3.6), (ex+nx*3.8, ey+ny*3.8, gz+4.6), (ex-nx*3.8, ey-ny*3.8, gz+4.6)])
    m.transform(0, 0, 0, 0)

# ---------------------------------------------------------------- the place
# The ski-out between Skiers Plaza, the lifts and Excalibur: open snow in winter, grass with one small stair in summer.
# Mapped paths and trails across it are left off (plot metres for the 560 m plot centred 50.113619, -122.954510).
SKI_OUT = Polygon([(-20, -112), (12, -58), (40, -60), (45, -40), (49, -9), (58, 5), (118, 7), (136, 14), (162, 12), (178, -2), (232, -27), (280, -62), (280, -280), (-80, -280), (-80, -125)])
def populate(scene, osm_path):
    m = Model(scene); meta = scene['meta']; rad = math.pi/180*6378137
    bounds = box(-m.half+.5, -m.half+.5, m.half-.5, m.half-.5)
    els = json.loads(Path(osm_path).read_text())['elements']
    proj = lambda el: [((p['lon']-meta['lon'])*rad*math.cos(math.radians(meta['lat'])), (p['lat']-meta['lat'])*rad) for p in el.get('geometry', [])]
    widths = {'pedestrian': 6, 'footway': 2.4, 'path': 1.8, 'steps': 2.2, 'service': 4.2, 'residential': 6.5, 'tertiary': 7.5, 'unclassified': 6}
    paving = {'road': [], 'lane': [], 'square': []}; footprints = []
    for el in els:
        t = el.get('tags', {}); pts = proj(el)
        if len(pts) < 2: continue
        closed = len(pts) > 3 and pts[0] == pts[-1]
        hw = t.get('highway')
        if t.get('building') and closed: footprints.append((el, Polygon(pts).buffer(0)))
        elif hw in widths and t.get('tunnel', 'no') == 'no' and not (hw in ('path', 'footway', 'track') and SKI_OUT.intersection(LineString(pts)).length > .5*LineString(pts).length):
            if closed and t.get('area') == 'yes': paving['square'].append(Polygon(pts).buffer(0))
            else:
                ln = LineString(pts)
                paving['road' if hw in ('service', 'residential', 'tertiary', 'unclassified') else 'lane' if hw in ('path', 'footway') else 'square'].append(ln.buffer(widths[hw]/2, quad_segs=3))
        elif t.get('amenity') == 'parking' and closed: paving['road'].append(Polygon(pts).buffer(0))
    pools, protect = [], []
    extra = Path(osm_path).with_name('extra-osm.json')
    if extra.exists():
        for el in json.loads(extra.read_text())['elements']:
            if el.get('tags', {}).get('leisure') == 'swimming_pool' and el.get('geometry'):
                q = Polygon(proj(el)).buffer(0)
                if q.area > 4 and bounds.contains(q.centroid): pools.append(q)
    decks = []
    if pools:
        cut = unary_union([q.buffer(2.8, join_style=2) for q in pools])
        kept = []
        for el, p in footprints:
            if p.intersects(cut):
                # the pool sits on the podium roof, in the open between the tower wings (photo: Condé Nast Traveler):
                # the tower stands back 9 m from the pools; the podium under the deck keeps the building's outline
                zone = p.intersection(cut.buffer(9, join_style=2))
                rest = p.difference(zone)
                rest = unary_union([g for g in parts(rest, 'Polygon') if g.area > 25])
                if zone.area > 4: decks.append((el, zone))
                p = rest
            kept.append((el, p))
        footprints = kept
        protect.append(cut)
    fp = unary_union([p for _, p in footprints])
    protect.append(box(84, 1.8, 113, 13).difference(fp))     # the pub patio stays paved (no ski-out snow line)
    # the Longhorn's paved patio in front of Carleton Lodge (photographs): a 14 m apron along its plaza face
    lh = proj({'geometry': [{'lat': 50.1132801, 'lon': -122.9542972}]})[0]
    for el, poly in footprints:
        if el['id'] == 50677441:
            protect.append(poly.buffer(13.5, join_style=2).intersection(Point(lh).buffer(30)))
    # OSM node 3882098244 "Longhorn Bar and Grill" (the terrain fetch does not keep amenity nodes)
    LONGHORN[0] = proj({'geometry': [{'lat': 50.1132801, 'lon': -122.9542972}]})[0]
    out = {}
    for k, shapes in paving.items():
        area = unary_union(shapes).intersection(bounds).difference(fp)
        if k in ('lane', 'square'): area = area.difference(SKI_OUT)      # paths and the plaza line stop where the ski-out's snow begins
        if k == 'square' and protect: area = area.union(unary_union(protect).intersection(bounds).difference(fp))
        out[k] = [[[[round(x, 2), round(y, 2)] for x, y in r.coords] for r in [p.exterior, *p.interiors]] for p in parts(area, 'Polygon') if p.area > .2]
    scene['paving'] = out

    for el, poly in footprints:
        bid = 'w%d' % el['id']; rng = random.Random(el['id'])
        for part in parts(poly.intersection(bounds), 'Polygon'):
            if part.area < 4: continue
            if bid == 'w50677442': gondola(m, part)
            elif bid == 'w50677441': carleton(m, part, rng)
            elif bid == 'w50677443': excalibur(m, part)
            elif bid == 'w147438106': kiosk(m, part, '#9aa3a8', '#3d6c9e')          # ticket kiosk: grey walls, blue roof
            elif bid in ('w147775795', 'w147775797'): lift_shed(m, part)
            elif bid == 'w435714351': canopy(m, part, '#c9a26a', '#a07a4c')       # Gateway Loop: light glulam roof
            elif bid == 'w146693951':
                lodge(m, part, {**GENERIC, **STYLE.get(bid, {})}, rng)
                gl = [p for e, p in footprints if e['id'] == 435714351]
                turret(m, part, (gl[0].centroid.x, gl[0].centroid.y) if gl else (part.centroid.x, part.centroid.y+50))
            elif bid.startswith('w3911113'): shelter(m, part)
            elif el['tags'].get('building') == 'parking': continue
            elif el['tags'].get('building') in ('roof', 'carport'): canopy(m, part)
            elif bid == 'w50677435': lift_terminal(m, part, '#c8323a', '#2f343a', cabins='#2b2d33')   # Fitzsimmons Express (red, photos)
            elif part.area < 60: kiosk(m, part, '#8a6f55', '#5d6168')
            else: lodge(m, part, {**GENERIC, **STYLE.get(bid, {})}, rng)

    pub_patio(m, fp)
    deck_tops = []
    for el, d in decks:
        st = {**GENERIC, **STYLE.get('w%d' % el['id'], {})}
        for part in parts(d, 'Polygon'):
            base = min(m.ground(x, y) for x, y in part.exterior.coords)
            top = max(max(m.ground(x, y) for x, y in part.exterior.coords) + .6, base + st['stone_h'])
            extrude(m, part, base-.4, top, st['stone'], '#d9d2c4', True)
            for a, b in edges(part): panel(m, a, b, 0, math.dist(a, b), top, top+1.0, '#c9cdd0', .02)   # glass balustrade
            deck_tops.append((part, top))
            # sun loungers' blue umbrellas on the deck (photo); the pools themselves are drawn below
            pts = [part.representative_point()] + [part.centroid]
            inner = part.buffer(-2.5)
            k = 0
            for i in range(60):
                if k >= 5 or inner.is_empty: break
                x0, y0, x1, y1 = inner.bounds; rr = random.Random(el['id']+i)
                q = Point(rr.uniform(x0, x1), rr.uniform(y0, y1))
                if inner.contains(q) and not any(pl.buffer(2.2).contains(q) for pl in pools):
                    umbrella(m, q.x, q.y, top, '#2a5fb8', 1.1, 2.3); k += 1
    for q in pools:   # pool water, a coping and a deck (water colour from photographs)
        on = [t for part, t in deck_tops if part.buffer(.5).contains(q.centroid)]
        lo = min(m.ground(x, y) for x, y in q.buffer(1.5).exterior.coords)
        z = on[0] + .02 if on else max(m.ground(x, y) for x, y in q.buffer(1.5).exterior.coords) + .08
        if not on: extrude(m, q.buffer(1.4, join_style=2), lo-.3, z, '#c9c0ae')      # a raised pool terrace where the ground slopes
        surfaces(m, q.buffer(1.4, join_style=2), lambda x, y: z, '#e3ddd0')
        surfaces(m, q, lambda x, y: z+.04, '#5cc2cf')
        for a, b in edges(q): m.face('#8fd6dc', [(*a, z+.04), (*b, z+.04), (*b, z+.06), (*a, z+.06)])
        # a round hot tub at the end of each pool (reference photos: Westin, Pan Pacific)
        r = list(q.minimum_rotated_rectangle.exterior.coords)
        ex = max(zip(r, r[1:]), key=lambda e: math.dist(*e)); ux, uy = (ex[1][0]-ex[0][0]), (ex[1][1]-ex[0][1]); L = math.hypot(ux, uy); ux, uy = ux/L, uy/L
        c = q.centroid; hx, hy = c.x+ux*(L/2+1.7), c.y+uy*(L/2+1.7)
        ring = [(hx+1.2*math.cos(k*math.pi/6), hy+1.2*math.sin(k*math.pi/6)) for k in range(12)]
        for a, b in zip(ring, ring[1:]+ring[:1]): m.face('#d8d0c0', [(*a, z), (*b, z), (*b, z+.45), (*a, z+.45)])
        surfaces(m, Polygon(ring).buffer(-.2), lambda x, y: z+.42, '#7fd3d8')
    # Earls Kitchen + Bar's patio: blue umbrellas outside the Village Centre (earls-verano.jpg); illustrative layout
    earls = proj({'geometry': [{'lat': 50.1156, 'lon': -122.95437}]})[0]
    placed = 0; EARLS_SPOTS = []
    for rr in (6, 8.5, 11):
        for k in range(16):
            x, y = earls[0]+rr*math.cos(k*math.pi/8), earls[1]+rr*math.sin(k*math.pi/8)
            if placed < 7 and not fp.buffer(1.6).contains(Point(x, y)) and bounds.contains(Point(x, y)) and all(math.dist((x, y), q) > 3.2 for q in EARLS_SPOTS):
                EARLS_SPOTS.append((x, y))
                umbrella(m, x, y, m.ground(x, y), '#2a5fb8', 1.25, 2.5); placed += 1
                m.guest(x+.9, y, m.ground(x+.9, y), 'sit', math.pi); m.guest(x-.9, y, m.ground(x-.9, y), 'sit', 0)
    event_structures(m)
    boneyard(m)
    for st_ in scene['lines'].get('steps', []):
        p_ = st_['points'] if isinstance(st_, dict) else st_
        if any(80 < x < 150 and -10 < y < 15 for x, y in p_): stairs(m, p_)
    scene['lines']['path'] = [ln for ln in scene['lines'].get('path', [])
                              if SKI_OUT.intersection(LineString(ln)).length < .5*LineString(ln).length]
    lines = scene['lines'].get('lift', [])
    for ln in lines:
        (x0, y0), (x1, y1) = ln[0], ln[-1]
        if abs(x1-x0) < 3: lift(m, ln, 'chair', 13, 2.3, 8, '#2b2d33', '#2b2d33')            # Fitzsimmons Express, due south
        elif x1 > 100: lift(m, ln, 'gondola', 19, 2.6, 9, '#3b4148', '#c8423a')              # Excalibur, east
        else: lift(m, ln, 'gondola', 19, 2.8, 10, '#56656e', '#e07a3a')                       # Whistler Village Gondola
    scene['lines']['lift'] = []

    # skiers and riders at the foot of the runs and waiting at the lifts; walkers in the plazas
    rng = random.Random(7)
    clear = fp.buffer(2.5)
    spots = [(20, -72, 14, 26), (60, -65, 12, 26), (85, -75, 5, 10), (35, -10, 16, 18), (5, 15, 10, 10), (125, -10, 8, 6), (160, -45, 6, 6), (40, -150, 25, 14), (70, -210, 30, 10), (-107, 131, 18, 22), (-20, -9, 14, 16), (-60, 60, 14, 12), (-20, 140, 14, 12)]
    for cx, cy, r, n in spots:
        k = 0
        while k < n:
            x, y = cx+rng.uniform(-r, r), cy+rng.uniform(-r, r)
            if clear.contains(Point(x, y)) or not bounds.contains(Point(x, y)): continue
            m.guest(x, y, m.ground(x, y), rng.choice(['stand', 'stand', 'photo']), rng.uniform(-3.1, 3.1)); k += 1
    scene['buildings'] = []
    scene['laneObstacles'] = [[[round(x, 2), round(y, 2)] for x, y in p.exterior.coords] for _, poly in footprints for p in parts(poly.intersection(bounds), 'Polygon')]
    scene['life'] = {'faces': m.faces, 'colours': m.colours, 'guests': m.guests}
    scene['architecture'] = m.roofs
