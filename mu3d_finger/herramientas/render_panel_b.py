import sys; sys.path.insert(0,'tools')
from sb70 import *; from render import render,sheet
side=sys.argv[1]
d=load_side(side); t=trimesh.load(f'CANDIDATOS/SB70C2_{side}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2.stl')
COL={'PRESILLA':0x111111,'CORREA':0x2a6fdb,'CIRCULO':0xf2b705,'SUELA':0x8a8f99}
acc=[dict(V=v.vertices,F=v.faces,color=c) for k,v in d.items() for s,c in COL.items() if s in k]
shell=[dict(V=t.vertices,F=t.faces,color=0x4a5263)]
ps=[];ls=[]
for pk in ['PETG_PANEL_04','PETG_PANEL_05']:
    old=d[pk+'_REPARADO_ENSAYO']; new=trimesh.load(f'CANDIDATOS/SB70C2_{side}/{side}_{pk}_BORDES_SB70C2.stl')
    sx=np.sign(old.bounds.mean(0)[0]); lo,hi=old.bounds; fit=[[lo[0]-1,lo[1]-3,lo[2]-3],[hi[0]+1,hi[1]+2,hi[2]+2]]
    V={f'{pk}_lat':dict(dir=[sx,0.3,0.1],fit=fit),f'{pk}_tras':dict(dir=[sx,-0.8,0.2],fit=fit)}
    for lab,m in (('ACTUAL',old),('BORDES',new)):
        p=render(shell+acc+[dict(V=m.vertices,F=m.faces,color=0xd8d8d8)],V,f'RENDERS/pb_{lab}_{side}',800,800)
        ps+=p; ls+=[f'{lab} · {k}' for k in V]
order=[0,2,1,3,4,6,5,7]
sheet([ps[i] for i in order],[ls[i] for i in order],f'RENDERS/SB70_PLACAS_BORDES_{side}.png',cols=4,title=f'SB70 {side} — placa PETG de ganchos: ACTUAL vs BORDES corregidos (mismo largo)',subtitle='Borde trasero a la costura, bordes lisos sin dientes, espesor 0,87 mm, 3 ganchos originales intactos.',cell=(420,420))
