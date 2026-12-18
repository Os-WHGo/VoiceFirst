import sys; sys.path.insert(0,'tools')
from sb70 import *; from render import render,sheet
d=load_side('D'); t=trimesh.load('CANDIDATOS/SB70C2_D/D_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2.stl')
COL={'PRESILLA':0x111111,'CORREA':0x2a6fdb,'CIRCULO':0xf2b705,'SUELA':0x8a8f99}
acc=[dict(V=v.vertices,F=v.faces,color=c) for k,v in d.items() for s,c in COL.items() if s in k]
old=[dict(V=d[k].vertices,F=d[k].faces,color=0xd8d8d8) for k in d if 'PANEL' in k]
new=[]
for k in ['PETG_PANEL_04_COSTURAS_SB70C2','PETG_PANEL_05_COSTURAS_SB70C2']:
    m=trimesh.load(f'CANDIDATOS/SB70C2_D/D_{k}.stl'); new.append(dict(V=m.vertices,F=m.faces,color=0xd8d8d8))
shell=[dict(V=t.vertices,F=t.faces,color=0x4a5263)]
V={'Xmenos':dict(dir=[-1,0.35,0.15]),'Xmas':dict(dir=[1,0.35,0.15]),'frente':dict(dir=[0,1,0.3]),'persp_post':dict(dir=[-0.9,-1.1,0.8])}
p1=render(shell+acc+old,V,'RENDERS/placa_old',900,800); p2=render(shell+acc+new,V,'RENDERS/placa_new',900,800)
ps=[];ls=[]
for a,b,v in zip(p1,p2,V): ps+=[a,b]; ls+=[f'ACTUAL · {v}',f'PROPUESTA costuras · {v}']
sheet(ps,ls,'RENDERS/SB70_PLACAS_PROPUESTA_COSTURAS_D.png',cols=4,title='SB70 D — placa PETG con ganchos: actual vs propuesta siguiendo las costuras del panel',subtitle='Propuesta: placa = contorno completo del panel lateral de la carcasa (costuras), espesor 0,87 mm, mismos 3 ganchos. NO aplicada; pendiente de aprobación.',cell=(450,400))
