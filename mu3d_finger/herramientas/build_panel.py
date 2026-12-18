import sys,json,os; sys.path.insert(0,'tools')
from sb70 import *; from slab import patch_slab; from qa import qa; import numpy as np
side=sys.argv[1]; T=0.87
d=load_side(side); car=d['TPU_CARCASA_8_CUERPOS_REFERENCIA']; bodies=car.split(only_watertight=False)
Um=mf.Manifold.batch_boolean([to_mf(b.vertices,b.faces) for b in bodies],mf.OpType.Add); U=trimesh.Trimesh(*from_mf(Um))
out=f'CANDIDATOS/SB70C2_{side}'; rep={}
for pk in ['PETG_PANEL_04_REPARADO_ENSAYO','PETG_PANEL_05_REPARADO_ENSAYO']:
    P=d[pk]
    s=P.vertices[::max(1,len(P.vertices)//1500)]
    bi=2 if 'PANEL_04' in pk else 3
    if side=='I': bi=np.bincount(np.array([trimesh.proximity.ProximityQuery(b).on_surface(s[::3])[1] for b in bodies]).argmin(0),minlength=8).argmax()
    Y=bodies[bi]
    C=U.triangles_center; N=U.face_normals
    # exterior faces: ray along normal escapes
    hit=U.ray.intersects_any(C+N*0.03,N)
    def near(M,pts,pad=1.5):
        out=np.full(len(pts),np.inf); lo,hi=M.bounds; m=np.all((pts>lo-pad)&(pts<hi+pad),axis=1); idx=np.where(m)[0]
        q=trimesh.proximity.ProximityQuery(M)
        for i in range(0,len(idx),1500): out[idx[i:i+1500]]=q.on_surface(pts[idx[i:i+1500]])[1]
        return out
    dY=near(Y,C); dP=near(P,C)
    # outward relative to shaft axis
    ax=np.c_[np.zeros(len(C)),C[:,1]*0+np.median(Y.vertices[:,1]),C[:,2]]
    rad=np.sign(Y.bounds.mean(0)[0])*N[:,0]
    fm=(~hit)&(rad>0.35)&((dY<2e-3)|(dP<0.35))
    base,patch=patch_slab(U,fm,0.0,T)
    cut,_=patch_slab(U,fm|(dP<0.6),-1.0,T-0.05)
    Pm=to_mf(P.vertices,P.faces); hooks=Pm-to_mf(cut.vertices,cut.faces)
    hp=[h for h in hooks.decompose() if h.volume()>0.05]
    new=mf.Manifold.batch_boolean([to_mf(base.vertices,base.faces)]+hp,mf.OpType.Add)
    V,F=from_mf(new); t=trimesh.Trimesh(V,F)
    fn=f'{out}/{side}_{pk.replace("REPARADO_ENSAYO","COSTURAS_SB70C2")}.stl'; t.export(fn)
    r=dict(body=int(bi),patch_faces=int(fm.sum()),hooks=[round(h.volume(),3) for h in hp],old_vol=round(P.volume,2),new_vol=round(t.volume,2),
           old_bbox=P.bounds.round(2).tolist(),new_bbox=t.bounds.round(2).tolist(),inter_TPU=round((new^Um).volume(),3),qa=qa(V,F))
    rep[pk]=r; print(pk,json.dumps({k:v for k,v in r.items() if k!='qa'}),{k:r['qa'][k] for k in ['watertight','bodies','self_intersecting_faces']},flush=True)
json.dump(rep,open(f'{out}/QA_PLACAS_COSTURAS_{side}.json','w'),indent=1,default=float)
