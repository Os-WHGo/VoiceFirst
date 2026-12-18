import sys; sys.path.insert(0,'tools')
from sb70 import *; from render import render,sheet
d=load_side('D'); car=d['TPU_CARCASA_8_CUERPOS_REFERENCIA']; bodies=car.split(only_watertight=False)
cols=[0xe6194b,0x3cb44b,0xffe119,0x4363d8,0xf58231,0x911eb4,0x46f0f0,0xf032e6]
M=[dict(V=b.vertices,F=b.faces,color=cols[i]) for i,b in enumerate(bodies)]
P4=d['PETG_PANEL_04_REPARADO_ENSAYO']; lo,hi=P4.bounds
fit=[[lo[0]-2,lo[1]-3,lo[2]-3],[hi[0]+2,hi[1]+3,hi[2]+3]]
V={'cuerpos_Xmenos':dict(dir=[-1,0.35,0.15],fit=fit),'cuerpos_Xmenos_lejos':dict(dir=[-1,0.35,0.15]),'cuerpos_Xmenos_panel':dict(dir=[-1,0.35,0.15],fit=fit)}
p=render(M,{k:V[k] for k in ['cuerpos_Xmenos','cuerpos_Xmenos_lejos']},'RENDERS/bodies',900,800)
p+=render(M+[dict(V=P4.vertices,F=P4.faces,color=0xffffff,opacity=0.5)],{'cuerpos_Xmenos_panel':V['cuerpos_Xmenos_panel']},'RENDERS/bodies',900,800)
sheet(p,['8 cuerpos (macro)','8 cuerpos','8 cuerpos + placa 50%'],'RENDERS/SB70_8CUERPOS_D.png',cols=3,title='SB70 D — 8 cuerpos de la carcasa',subtitle=' '.join(f'{i}:{len(b.faces)}' for i,b in enumerate(bodies)),cell=(500,440))
