import sys; sys.path.insert(0,'tools')
import numpy as np, trimesh
from ski_parts import load
from render import render, sheet
side=sys.argv[1]; d=load(side)
C=trimesh.load(f'work/ski_{side}/Carcasa_hebillas.stl'); S=trimesh.load(f'work/ski_{side}/Suela_frontera.stl')
R=0xc8202a; K=0x1a1a1a
M=[dict(V=C.vertices,F=C.faces,color=R),dict(V=S.vertices,F=S.faces,color=K)]
for b in d['B']+[d['strap']]: M.append(dict(V=b.vertices,F=b.faces,color=K))
# reglas: marcas cada 5 mm en z, en la espalda
for z in range(10,56,5):
    t=trimesh.creation.box([0.3,30 if z%10==0 else 20,0.15]); t.apply_translation([-30,0,z]); M.append(dict(V=t.vertices,F=t.faces,color=0x1f77b4))
vs={'posterior':dict(dir=[-1,0,0],ortho=True),'post_izq45':dict(dir=[-1,-1,0.1],ortho=True),'post_der45':dict(dir=[-1,1,0.1],ortho=True)}
p=render(M,vs,f'work/r_back_{side}',900,1000)
sheet(p,list(vs),f'RENDERS/MB40_{side}_ESPALDA_ZONA_LOGO.png',cols=3,title=f'MB40 {side} — espalda (líneas azules cada 5 mm, la larga cada 10 mm desde z=10)',cell=(500,560))
