import sys; sys.path.insert(0,'tools')
from sb70 import *; from render import render,sheet
d=load_side('D'); car=d['TPU_CARCASA_8_CUERPOS_REFERENCIA']; L=d['TPU_LENGUETA_EXTRAIDA_REFERENCIA']
paths=[];labels=[]
for side,x in (('Xmenos',-1),('Xmas',1)):
    pk='PETG_PANEL_04_REPARADO_ENSAYO' if x<0 else 'PETG_PANEL_05_REPARADO_ENSAYO'
    P=d[pk]; lo,hi=P.bounds; fit=[[lo[0]-2,lo[1]-3,lo[2]-3],[hi[0]+2,hi[1]+3,hi[2]+3]]
    V={f'{side}_carcasa_sola':dict(dir=[x,0.35,0.15],fit=fit),f'{side}_con_panel':dict(dir=[x,0.35,0.15],fit=fit),f'{side}_panel_transl':dict(dir=[x,0.35,0.15],fit=fit)}
    base=[dict(V=car.vertices,F=car.faces,color=0x4a5263),dict(V=L.vertices,F=L.faces,color=0x6b7488)]
    paths+=render(base,{f'{side}_carcasa_sola':V[f'{side}_carcasa_sola']},'RENDERS/panel',900,800)
    paths+=render(base+[dict(V=P.vertices,F=P.faces,color=0xd8d8d8)],{f'{side}_con_panel':V[f'{side}_con_panel']},'RENDERS/panel',900,800)
    paths+=render(base+[dict(V=P.vertices,F=P.faces,color=0xf0a020,opacity=0.45)],{f'{side}_panel_transl':V[f'{side}_panel_transl']},'RENDERS/panel',900,800)
    labels+=[f'{side}: carcasa sola (costuras)',f'{side}: con placa PETG',f'{side}: placa semitransparente']
sheet(paths,labels,'RENDERS/SB70_PLACAS_PETG_vs_COSTURAS_D.png',cols=3,title='SB70 D — placas PETG con ganchos frente a las costuras de la carcasa (mallas fuente)',subtitle='Comparar borde de la placa con las líneas de costura visibles en la carcasa sola',cell=(500,440))
