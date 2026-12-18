import sys; sys.path.insert(0,'tools')
import numpy as np, trimesh
from ski_parts import load
from render import render, sheet
paths=[];labs=[]
for side in 'DI':
    d=load(side)
    C=trimesh.load(f'work/ski_{side}/Carcasa_logo.stl'); S=trimesh.load(f'work/ski_{side}/Suela_frontera.stl'); L=trimesh.load(f'work/ski_{side}/logo_relieve.stl')
    def M(gold):
        m=[dict(V=C.vertices,F=C.faces,color=0xc8202a),dict(V=S.vertices,F=S.faces,color=0x1a1a1a,noFit=True)]
        if gold: m.append(dict(V=L.vertices,F=L.faces,color=0xe0b000))
        for b in d['B']+[d['strap']]: m.append(dict(V=b.vertices,F=b.faces,color=0x1a1a1a,noFit=True))
        return m
    def mk(gold):
        m=M(gold)
        for mm in m: mm['noFit']=True
        for c in [[-20,-14,16],[-20,14,40]]:
            t=trimesh.creation.icosphere(0,0.005); t.apply_translation(c); m.append(dict(V=t.vertices,F=t.faces,color=0xeceff3))
        return m
    paths+=render(mk(False),{'e':dict(dir=[-1,0,0.05],ortho=True),'r':dict(dir=[-1,0,-0.9],ortho=True)},f'work/r_logo2_{side}a',800,800)
    paths+=render(mk(True),{'g':dict(dir=[-1,0,0.05],ortho=True)},f'work/r_logo2_{side}b',800,800)
    labs+=[f'{side} espalda',f'{side} espalda (vista desde abajo, luz rasante)',f'{side} logo resaltado en amarillo (solo para ubicarlo)']
sheet(paths,labs,'RENDERS/MB40_LOGO_ESPALDA_DI.png',cols=3,title='MB40 D / I — símbolo oficial en relieve TPU 0,7 mm en la espalda',subtitle='11 × 13,5 mm, centrado entre hebillas a z=28 mm; ≥1 mm de las hebillas; sin tocar correa ni suela',cell=(480,480))
