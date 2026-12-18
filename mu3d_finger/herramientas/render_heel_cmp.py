import sys; sys.path.insert(0,'tools')
import numpy as np, trimesh
from ski_parts import load
from render import render, sheet
side=sys.argv[1]; d=load(side); BOX=[[-28,-13,7],[-14,13,21],[-28,13,7],[-14,-13,21]]; R=0xc8202a; K=0x1a1a1a
S2=trimesh.load(f'work/ski_{side}/Suela_frontera.stl'); C2=trimesh.load(f'work/ski_{side}/Carcasa_frontera.stl')
vs={'post_Ymenos':dict(dir=[-1,-1,0.3],ortho=True),'post':dict(dir=[-1,0,0.15],ortho=True),'post_Ymas':dict(dir=[-1,1,0.3],ortho=True),
    }
paths=[];labels=[]
for tag,(S,C) in (('ANTES',(d['S'],d['C'])),('DESPUÉS',(S2,C2))):
    M=[dict(V=C.vertices,F=C.faces,color=R,noFit=True),dict(V=S.vertices,F=S.faces,color=K,noFit=True)]
    for b in d['B']+[d['strap']]: M.append(dict(V=b.vertices,F=b.faces,color=K,noFit=True))
    for c in BOX:
        t=trimesh.creation.icosphere(0,0.01); t.apply_translation(c); M.append(dict(V=t.vertices,F=t.faces,color=0xeceff3))
    p=render(M,vs,f'work/r_heelcmp_{side}_{tag[:3]}',1100,1000); paths+=p; labels+=[f'{tag} · {k}' for k in vs]
sheet(paths,labels,f'RENDERS/MB40_{side}_TALON_FRONTERA_ANTES_DESPUES.png',cols=3,title=f'MB40 {side} — línea suela/bota en el talón: antes y después (rojo=TPU, negro=PETG)',subtitle='Se quitan los picos negros a cada lado del talón; la forma exterior no cambia (solo qué parte es TPU o PETG)',cell=(560,500))
