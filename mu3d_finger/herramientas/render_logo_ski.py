import sys; sys.path.insert(0,'tools')
import numpy as np, trimesh
from ski_parts import load
from render import render, sheet
side=sys.argv[1]; d=load(side)
C=trimesh.load(f'work/ski_{side}/Carcasa_logo.stl'); S=trimesh.load(f'work/ski_{side}/Suela_frontera.stl')
R=0xc8202a; K=0x1a1a1a
def M(fit):
    m=[dict(V=C.vertices,F=C.faces,color=R,noFit=fit),dict(V=S.vertices,F=S.faces,color=K,noFit=fit)]
    for b in d['B']+[d['strap']]: m.append(dict(V=b.vertices,F=b.faces,color=K,noFit=fit))
    if fit:
        for c in [[-26,-11,17],[-10,11,40],[-26,11,17],[-10,-11,40]]:
            t=trimesh.creation.icosphere(0,0.005); t.apply_translation(c); m.append(dict(V=t.vertices,F=t.faces,color=0xeceff3))
    return m
p=render(M(True),{'espalda':dict(dir=[-1,0,0.05],ortho=True),'espalda_rasante_izq':dict(dir=[-1,-0.8,0.25],ortho=True),'espalda_rasante_der':dict(dir=[-1,0.8,0.25],ortho=True)},f'work/r_logo_{side}',900,900)
p+=render(M(False),{'bota_completa':dict(dir=[-1,-0.6,0.35])},f'work/r_logo_{side}b',900,900)
sheet(p,['espalda','espalda rasante izq','espalda rasante der','bota completa'],f'RENDERS/MB40_{side}_LOGO_ESPALDA.png',cols=4,title=f'MB40 {side} — símbolo oficial en relieve TPU (0,7 mm), espalda',subtitle='11 mm alto × 13,5 mm ancho, centrado a z=28 mm; sin tocar hebillas (≥1 mm) ni correa ni suela',cell=(420,420))
