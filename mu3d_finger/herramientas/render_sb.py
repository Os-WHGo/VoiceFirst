import sys,os; sys.path.insert(0,'tools')
from sb70 import *; from render import render,sheet
import trimesh
side=sys.argv[1]; mode=sys.argv[2]  # cand|fuente
d=load_side(side)
COL={'PRESILLA':0x111111,'CORREA':0x2a6fdb,'PANEL':0xd8d8d8,'CIRCULO':0xf2b705,'SUELA':0x8a8f99}
M=[]
if mode=='cand':
    t=trimesh.load(f'CANDIDATOS/SB70C2_{side}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2.stl'); M.append(dict(V=t.vertices,F=t.faces,color=0x4a5263))
else:
    for k in ['TPU_CARCASA_8_CUERPOS_REFERENCIA','TPU_03_REFUERZO_TPU_SB09_NO_FUSIONADO']: M.append(dict(V=d[k].vertices,F=d[k].faces,color=0x4a5263))
    M.append(dict(V=d['TPU_LENGUETA_EXTRAIDA_REFERENCIA'].vertices,F=d['TPU_LENGUETA_EXTRAIDA_REFERENCIA'].faces,color=0x6b7488))
for k,v in d.items():
    for s,c in COL.items():
        if s in k: M.append(dict(V=v.vertices,F=v.faces,color=c))
V={'frente':dict(dir=[0,1,0],ortho=True),'posterior':dict(dir=[0,-1,0],ortho=True),
 'lateral_Xmas':dict(dir=[1,0,0],ortho=True),'lateral_Xmenos':dict(dir=[-1,0,0],ortho=True),
 'superior':dict(dir=[0,0,1],up=[0,1,0],ortho=True),'inferior':dict(dir=[0,0,-1],up=[0,1,0],ortho=True),
 'perspectiva':dict(dir=[0.9,1.1,0.8]),'perspectiva_post':dict(dir=[-0.9,-1.1,0.8]),
 'macro_lengueta_arriba':dict(dir=[0.25,0.9,1.0],fit=[[-10,2,30],[10,16,50]]),
 'macro_lengueta_superior':dict(dir=[0,0.15,1],up=[0,1,0],fit=[[-12,-2,40],[12,18,51]]),
 'macro_presillas':dict(dir=[0.5,1,0.5],fit=[[-9,8,16],[9,22,26]]),
 'macro_puntera_costura':dict(dir=[0,1,0.6],fit=[[-6,20,12],[6,32,20]])}
out=f'RENDERS/SB70_{mode}_{side}'
p=render(M,V,out,1000,800)
sheet(p,list(V),f'RENDERS/SB70_{mode}_{side}_LAMINA.png',cols=4,
 title=f'SB70 {"C2 candidato" if mode=="cand" else "FUENTE intacta"} — bota {"derecha" if side=="D" else "izquierda"} (mallas reales)',
 subtitle='TPU carcasa gris · presillas SB19 originales negro · correas SB18 azul · paneles PETG gris claro · círculo PETG amarillo · suela PETG gris. Sin logo en relieve.')
print('ok')
