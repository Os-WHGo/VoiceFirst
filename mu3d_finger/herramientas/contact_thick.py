import sys,pickle,json; sys.path.insert(0,'tools')
from geo import *; import trimesh,numpy as np
side=sys.argv[1]; ZJ=18.5
P=pickle.load(open(f'work/sb70C1_{side}_parts.pkl','rb'))
L=trimesh.Trimesh(*P['L']); U=trimesh.Trimesh(*P['U'])
def contact_thick(A,B,tag):
    # samples on A's surface above ZJ within 0.5mm of B (or inside B): measure A thickness inward
    p,f=trimesh.sample.sample_surface_even(A,12000,seed=3)
    m=p[:,2]>ZJ; p=p[m]; f=f[m]
    pq=trimesh.proximity.ProximityQuery(B); sd=np.concatenate([pq.signed_distance(p[i:i+1500]) for i in range(0,len(p),1500)])  # >0 inside B
    c=sd>-0.5; p=p[c]; f=f[c]; sd=sd[c]
    nn=-A.face_normals[f]
    loc,ir,_=trimesh.ray.ray_triangle.RayMeshIntersector(A).intersects_location(p+nn*0.005,nn,multiple_hits=False)
    t=np.full(len(p),np.nan); t[ir]=np.linalg.norm(loc-p[ir],axis=1)
    # thickness left after removing (penetration + gap)
    out={}
    for g in (0.2,0.3,0.4):
        rem=np.clip(sd,-1,None)+g; left=t-np.clip(rem,0,None)
        out[f'left_if_all_{g}']=np.nanpercentile(left,[1,5,50]).round(3).tolist()
    return dict(tag=tag,n=int(len(p)),thick_p1_p5_p50=np.nanpercentile(t,[1,5,50]).round(3).tolist(),pen_max=float(sd.max()),**out)
print(json.dumps([contact_thick(L,U,'lengueta_vs_carcasa'),contact_thick(U,L,'carcasa_vs_lengueta')],indent=1))
