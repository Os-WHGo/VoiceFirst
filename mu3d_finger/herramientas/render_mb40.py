import sys; sys.path.insert(0,'tools')
from mu3mf import world_meshes; from render import render,sheet,VIEWS; import numpy as np
f=sys.argv[1]; tag=sys.argv[2]; side=sys.argv[3] if len(sys.argv)>3 else 'D'
W=world_meshes(f)[0]; W=[w for w in W if (' '+side+' ') in (' '+(w.get('parent') or '')+' '+w['name']+' ') and ('Suela' in w['name'] or 'Carcasa' in w['name'])]
allV=np.vstack([w['V'] for w in W]); c=np.r_[(allV[:,:2].min(0)+allV[:,:2].max(0))/2,0]
M=[]
for w in W:
    col=0xcc2233 if ('Carcasa' in w['name'] or 'TPU' in w['name']) else 0x2b313b
    M.append(dict(V=w['V']-c,F=w['F'],color=col))
lo=allV.min(0)-c; hi=allV.max(0)-c
V=dict(VIEWS)
V['macro_talon']=dict(dir=[-1,-0.6,0.3],fit=[[lo[0],-8,lo[2]],[lo[0]+14,8,lo[2]+14]])
V['macro_talon_inferior']=dict(dir=[-0.6,-0.2,-1],fit=[[lo[0],-10,lo[2]],[lo[0]+16,10,lo[2]+8]])
V['macro_hebilla_inferior']=dict(dir=[0.3,-1,0.2],fit=[[lo[0]+20,-14,lo[2]+6],[hi[0],0,lo[2]+30]])
V['macro_hebilla_inferior_Ymas']=dict(dir=[0.3,1,0.2],fit=[[lo[0]+20,0,lo[2]+6],[hi[0],14,lo[2]+30]])
p=render(M,V,f'RENDERS/MB40_{tag}_{side}',1000,800)
sheet(p,list(V),f'RENDERS/MB40_{tag}_{side}_LAMINA.png',cols=4,title=f'MB40 {tag} — bota {side} (mallas reales, sin cambios)',subtitle=f'{f.split("/")[-1]} · TPU rojo, PETG negro · X+ = puntera')
print([w['name'] for w in W], lo.round(1), hi.round(1))
