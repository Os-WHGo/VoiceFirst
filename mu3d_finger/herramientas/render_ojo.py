import sys; sys.path.insert(0,'tools')
from sb70 import *; from render import render,sheet
side=sys.argv[1]; O=f'CANDIDATOS/SB70C2_{side}'
d=load_side(side); t=trimesh.load(f'{O}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2_AGUJEROS_PATITAS.stl')
keys=[k for k in d if 'PRESILLA' in k or 'CORREA' in k]
new={k:trimesh.load(f"{O}/{side}_PETG_PRESILLA_{k.split('_')[1]}_OJO_SB70C2.stl") for k in keys}
L=np.load(f'work/laces_{side}.npy',allow_pickle=True)
def tube(P,nr=60,na=24):
    F=[]
    for i in range(nr-1):
        for j in range(na):
            a=i*na+j;b=i*na+(j+1)%na;c=(i+1)*na+(j+1)%na;e=(i+1)*na+j; F+=[[a,b,c],[a,c,e]]
    return dict(V=P,F=np.array(F),color=0xf2b705)
L=[p.reshape(60,24,3)[13:47].reshape(-1,3) for p in L]
laces=[tube(p,nr=34) for p in L]
pl=[trimesh.load(f'{O}/{side}_PETG_PANEL_0{i}_BORDES_SB70C2.stl') for i in (4,5)]
base=[dict(V=t.vertices,F=t.faces,color=0x4a5263)]+[dict(V=p.vertices,F=p.faces,color=0xd8d8d8) for p in pl]
old=[dict(V=d[k].vertices,F=d[k].faces,color=0x111111) for k in keys]
nw=[dict(V=new[k].vertices,F=new[k].faces,color=0x111111) for k in keys]
lo=np.min([d[k].bounds[0] for k in keys],0); hi=np.max([d[k].bounds[1] for k in keys],0)
fit=[(lo-2).tolist(),(hi+2).tolist()]
V={'frente':dict(dir=[0,0.55,1],up=[0,1,0],fit=fit),'lado_ext':dict(dir=[-1 if side=='D' else 1,0.4,0.5],fit=fit),'lado_int':dict(dir=[1 if side=='D' else -1,0.4,0.5],fit=fit)}
ps=[];ls=[]
for lab,acc in (('ACTUAL',old),('NUEVA',nw),('NUEVA+CORDON',nw+laces)):
    p=render(base+acc,V,f'RENDERS/oj_{lab}_{side}',900,760); ps+=p; ls+=[f'{lab} · {v}' for v in V]
order=[0,3,6,1,4,7,2,5,8]
sheet([ps[i] for i in order],[ls[i] for i in order],f'RENDERS/SB70_PRESILLAS_OJO_{side}.png',cols=3,
      title=f'SB70 {side} — presillas con ojito ALINEADAS, misma separación y misma salida del borde',
      subtitle='Separación 4,4 mm entre ojitos; todos salen igual del borde; colas paralelas. Cola 1,1 mm + ojito cerrado con hoyito Ø1,8 (cordón 1,5 mm, amarillo). Patita oculta abajo. Las 2 del medio 6,7 mm; puntera 7,8 y empeine 11,3 sin cambio.',cell=(520,440))
# macro de una presilla del medio y una de afuera
mac=[];ml=[]
for k in [keys[0],keys[4],keys[6]]:
    m=new[k]; c=m.bounds.mean(0); i=keys.index(k); f2=[(m.bounds[0]-1.5).tolist(),(m.bounds[1]+1.5).tolist()]
    P=L[i].reshape(34,24,3); ax=P[-1].mean(0)-P[0].mean(0); ax/=np.linalg.norm(ax)
    VV={f'{k[:6]}_arriba':dict(dir=[0,0.4,1],up=[0,1,0],fit=f2),f'{k[:6]}_por_el_hoyito':dict(dir=(ax+[0,0,0.15]).tolist(),fit=f2),f'{k[:6]}_lado':dict(dir=[1 if c[0]>0 else -1,0.2,0.3],fit=f2)}
    hv={kk:v for kk,v in VV.items() if 'hoyito' in kk}; ov={kk:v for kk,v in VV.items() if 'hoyito' not in kk}
    p1=render(base+[dict(V=m.vertices,F=m.faces,color=0x111111),laces[i]],ov,f'RENDERS/oj_MACRO_{side}',800,700)
    p2=render([dict(V=m.vertices,F=m.faces,color=0x111111),laces[i]],hv,f'RENDERS/oj_MACRO_{side}',800,700)
    mac+=[p1[0],p2[0],p1[1]]; ml+=[list(ov)[0],list(hv)[0]+' (pieza sola)',list(ov)[1]]
sheet(mac,ml,f'RENDERS/SB70_PRESILLAS_OJO_MACRO_{side}.png',cols=3,title=f'SB70 {side} — macro presilla con ojito y cordón 1,5 mm',subtitle='Filas: presilla del medio 06 · empeine 10 · puntera 12. Cordón de prueba Ø1,5 mm en amarillo.',cell=(520,450))
