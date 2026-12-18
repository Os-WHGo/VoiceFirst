import sys; sys.path.insert(0,'tools')
import numpy as np, trimesh
from ski_parts import load
from geo import to_mf, from_mf
from render import render, sheet
side=sys.argv[1]; d=load(side)
C0=trimesh.load(f'work/ski_{side}/Carcasa_frontera.stl'); C1=trimesh.load(f'work/ski_{side}/Carcasa_hebillas.stl'); S=trimesh.load(f'work/ski_{side}/Suela_frontera.stl')
add=trimesh.Trimesh(*from_mf(to_mf(C1.vertices,C1.faces)-to_mf(C0.vertices,C0.faces)))
R=0xc8202a; K=0x1a1a1a; Y=0xf2b21b
vs={'lado_Ymenos':dict(dir=[0.15,-1,0.25],ortho=True),'lado_Ymas':dict(dir=[0.15,1,0.25],ortho=True),'frente':dict(dir=[1,0,0.35],ortho=True),'persp':dict(dir=[1,-1.1,0.8])}
def sc(withB,withAdd,Cm):
    M=[dict(V=Cm.vertices,F=Cm.faces,color=R,noFit=True),dict(V=S.vertices,F=S.faces,color=K,noFit=True)]
    if withAdd: M.append(dict(V=add.vertices,F=add.faces,color=Y,noFit=True))
    if withB:
        for b in d['B']: M.append(dict(V=b.vertices,F=b.faces,color=K,noFit=True))
    for c in [[-24,-15,6],[22,15,42],[-24,15,6],[22,-15,42]]:
        t=trimesh.creation.icosphere(0,0.01); t.apply_translation(c); M.append(dict(V=t.vertices,F=t.faces,color=0xeceff3))
    return M
p1=render(sc(False,False,C0),vs,f'work/r_bf_{side}_a',800,800)
p2=render(sc(False,True,C1),vs,f'work/r_bf_{side}_b',800,800)
p3=render(sc(True,False,C1),vs,f'work/r_bf_{side}_c',800,800)
sheet(p1+p2+p3,[f'SIN hebillas, antes · {k}' for k in vs]+[f'SIN hebillas, relleno TPU (amarillo) · {k}' for k in vs]+[f'CON hebillas, después · {k}' for k in vs],
      f'RENDERS/MB40_{side}_RELLENO_BAJO_HEBILLAS.png',cols=4,title=f'MB40 {side} — relleno de TPU bajo las hebillas (rojo=TPU, negro=PETG, amarillo=TPU añadido)',subtitle='El TPU sube hasta la hebilla dejando 0,1 mm para pegar; donde la hebilla se hundía en la bota se hizo el asiento',cell=(400,400))
