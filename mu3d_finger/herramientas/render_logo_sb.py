import sys; sys.path.insert(0,'tools')
import numpy as np, trimesh
from render import render, sheet
from sb70 import load_side
paths=[];labs=[]
for side in 'DI':
    out=f'CANDIDATOS/SB70C2_{side}'
    C=trimesh.load(f'{out}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2_LOGO.stl')
    S=load_side(side)['PETG_SUELA_CERRADA_ENSAYO']; L=trimesh.load(f'work/sb_logo_{side}.stl')
    pe=[trimesh.load(f'{out}/{side}_PETG_PANEL_0{i}_BORDES_SB70C2.stl') for i in (4,5)]+[trimesh.load(f'{out}/{side}_PETG_PRESILLA_{k:02d}_OJO_SB70C2.stl') for k in range(6,14)]
    def mk(gold,fit=True):
        m=[dict(V=C.vertices,F=C.faces,color=0xc8202a,noFit=fit),dict(V=S.vertices,F=S.faces,color=0x1a1a1a,noFit=fit)]
        m+=[dict(V=p.vertices,F=p.faces,color=0x1a1a1a,noFit=fit) for p in pe]
        if gold: m.append(dict(V=L.vertices,F=L.faces,color=0xe0b000,noFit=fit))
        if fit:
            for c in [[-15,-20,5],[15,-20,52]]:
                t=trimesh.creation.icosphere(0,0.005); t.apply_translation(c); m.append(dict(V=t.vertices,F=t.faces,color=0xeceff3))
        return m
    paths+=render(mk(False),{'e':dict(dir=[0,-1,0.1],ortho=True),'r':dict(dir=[0.3,-1,-0.9],ortho=True)},f'work/r_sblogo_{side}a',800,800)
    paths+=render(mk(True),{'g':dict(dir=[0,-1,0.1],ortho=True)},f'work/r_sblogo_{side}b',800,800)
    paths+=render(mk(False,False),{'p':dict(dir=[-0.7,-1,0.5])},f'work/r_sblogo_{side}c',800,800)
    labs+=[f'{side} espalda',f'{side} espalda, luz rasante desde abajo',f'{side} logo resaltado (solo para ubicarlo)',f'{side} bota completa']
sheet(paths,labs,'RENDERS/SB70_LOGO_ESPALDA_DI.png',cols=4,title='SB70 D / I — símbolo oficial en relieve TPU 0,7 mm en la espalda',subtitle='11 × 13,5 mm, centrado a z=31 mm; 13,8 mm sobre la suela PETG; sin tocar suela, placas ni presillas',cell=(420,420))
