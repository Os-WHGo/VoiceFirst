import sys; sys.path.insert(0,'tools')
from sb70 import *; from render import render,sheet
side=sys.argv[1]; O=f'CANDIDATOS/SB70C2_{side}'
d=load_side(side); t=trimesh.load(f'{O}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2.stl')
shell=[dict(V=t.vertices,F=t.faces,color=0x4a5263)]
keys=[k for k in d if 'PRESILLA' in k or 'CORREA' in k]
grp={'PRESILLAS':[k for k in keys if 'PRESILLA' in k],'EMPEINE':[k for k in keys if 'EMPEINE' in k],'PUNTERA':[k for k in keys if 'PUNTERA' in k]}
col=lambda k:0x111111 if 'PRESILLA' in k else 0x2a6fdb
ps=[];ls=[]
for g,ks in grp.items():
  for j,sub in enumerate([ks] if g!='EMPEINE' else [ks[:1],ks[1:]]):
    ks=sub; gg=g+('' if len(grp[g])<2 or g!='EMPEINE' else str(j+1))
    lo=np.min([d[k].bounds[0] for k in ks],0); hi=np.max([d[k].bounds[1] for k in ks],0); fit=[(lo-1.5).tolist(),(hi+1.5).tolist()]
    P=np.vstack([d[k].vertices for k in ks]); _,_,fi=trimesh.proximity.closest_point(t,P[::max(1,len(P)//800)]); out=t.face_normals[fi].mean(0); out/=np.linalg.norm(out)
    V={f'{gg}_frente':dict(dir=out.tolist(),fit=fit),f'{gg}_rasante':dict(dir=(out*0.35+np.cross(out,[0,0,1])*0.9+[0,0,0.15]).tolist(),fit=fit)}
    for lab,ms in (('ACTUAL',[d[k] for k in ks]),('NUEVA',[trimesh.load(f"{O}/{side}_{k.replace('SUPERFICIAL_SB19','LISA_SB70C2').replace('ANCLAJES_SB18','LISA_SB70C2')}.stl") for k in ks])):
        p=render(shell+[dict(V=m.vertices,F=m.faces,color=col(k)) for m,k in zip(ms,ks)],V,f'RENDERS/lp_{lab}_{side}',800,700)
        ps+=p; ls+=[f'{lab} · {k}' for k in V]
order=[i*4+o for i in range(len(ps)//4) for o in (0,2,1,3)]
sheet([ps[i] for i in order],[ls[i] for i in order],f'RENDERS/SB70_PRESILLAS_CORREAS_LISAS_{side}.png',cols=4,title=f'SB70 {side} — presillas (negro) y correas (azul): ACTUAL vs NUEVA lisa',subtitle='Misma planta original, sin cilindros ni escalón, espesor 0,9 mm, rampa suave, patita Ø0,8 oculta abajo; presillas +0,8 mm.',cell=(420,370))
