import sys; sys.path.insert(0,'tools')
import numpy as np, trimesh
from ski_parts import load
from render import render, sheet
side=sys.argv[1]; d=load(side)
R=0xc8202a; K=0x1a1a1a
M=[dict(V=d['C'].vertices,F=d['C'].faces,color=R,noFit=True),dict(V=d['S'].vertices,F=d['S'].faces,color=K,noFit=True)]
for b in d['B']+[d['strap']]: M.append(dict(V=b.vertices,F=b.faces,color=K,noFit=True))
for c in [[-28,-15,0],[-5,15,26],[-28,15,0],[-5,-15,26]]:
    t=trimesh.creation.icosphere(0,0.01); t.apply_translation(c); M.append(dict(V=t.vertices,F=t.faces,color=0xeceff3))
vs={'post':dict(dir=[-1,0,0],ortho=True),'post_Ymenos':dict(dir=[-1,-1,0.3],ortho=True),'post_Ymas':dict(dir=[-1,1,0.3],ortho=True),
    'lado_Ymenos':dict(dir=[0,-1,0],ortho=True),'lado_Ymas':dict(dir=[0,1,0],ortho=True),'arriba_post':dict(dir=[-0.6,0,1],ortho=True)}
p=render(M,vs,f'work/r_heel_{side}',900,800)
sheet(p,list(vs),f'RENDERS/MB40_{side}_TALON_ACTUAL.png',cols=3,title=f'MB40 {side} — talón actual (rojo=TPU, negro=PETG)',subtitle='Bota candidata (asiento correa) + suela PETG original')
