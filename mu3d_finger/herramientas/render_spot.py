import sys; sys.path.insert(0,'tools')
import numpy as np, trimesh
from ski_parts import load
from render import render, sheet
side=sys.argv[1]; ang=float(sys.argv[2]); zc=float(sys.argv[3]); out=sys.argv[4]
d=load(side); ctr=np.zeros(2)
a=np.radians(ang); u=np.array([np.cos(a),np.sin(a),0]); 
U=trimesh.util.concatenate([d['S'],d['C']]); loc,_,_=U.ray.intersects_location([[u[0]*60,u[1]*60,zc]],[-u],multiple_hits=False)
p=loc[0]; print('surface point',np.round(p,2))
R=0xc8202a; K=0x1a1a1a
def scene(S,C,showC=True):
    M=[dict(V=S.vertices,F=S.faces,color=K,noFit=True)]
    if showC: M.append(dict(V=C.vertices,F=C.faces,color=R,noFit=True))
    for c in [p-[3,3,3],p+[3,3,3],p+[3,-3,-3],p-[3,-3,3]]:
        t=trimesh.creation.icosphere(0,0.005); t.apply_translation(c); M.append(dict(V=t.vertices,F=t.faces,color=0xeceff3))
    return M
vs={'frontal':dict(dir=list(u+[0,0,0.15]),ortho=True),'desde_arriba':dict(dir=list(u*0.5+[0,0,1]),ortho=True),'rasante':dict(dir=list(np.cross([0,0,1],u)+u*0.3),ortho=True)}
S0,C0=d['S'],d['C']
if len(sys.argv)>5: S0,C0=trimesh.load(sys.argv[5]+'/Suela_frontera.stl'),trimesh.load(sys.argv[5]+'/Carcasa_frontera.stl')
P1=render(scene(S0,C0),vs,f'work/r_spot_a',900,900); P2=render(scene(S0,C0,False),vs,f'work/r_spot_b',900,900)
sheet(P1+P2,[f'bota+suela {k}' for k in vs]+[f'solo suela PETG {k}' for k in vs],out,cols=3,title=f'MB40 {side} zoom θ={ang}° z={zc}',cell=(450,450))
