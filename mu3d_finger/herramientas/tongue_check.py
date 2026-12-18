import sys,pickle,json; sys.path.insert(0,'tools')
from geo import *; import trimesh,numpy as np
from sb70 import load_side
side=sys.argv[1]
P=pickle.load(open(f'work/sb70C1_{side}_parts.pkl','rb'))
L=trimesh.Trimesh(*P['L']); Lf=trimesh.Trimesh(*P['Lfree']); U=trimesh.Trimesh(*P['U'])
d=load_side(side)
occl=[U]+[d[k] for k in d if ('PRESILLA' in k or 'CORREA' in k or 'PANEL' in k or 'CIRCULO' in k or 'SUELA' in k or 'REFUERZO' in k)]
O=trimesh.util.concatenate(occl)
pts,fi=trimesh.sample.sample_surface_even(L,20000,seed=1)
n=L.face_normals[fi]
pq=trimesh.proximity.ProximityQuery(Lf)
_,dist,_=pq.on_surface(pts)
# visibility: rays along normal and along 6 axis dirs with positive dot to normal
ri=trimesh.ray.ray_triangle.RayMeshIntersector(O)
dirs=np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],float)
vis=np.zeros(len(pts),bool)
for D in list(dirs):
    m=(n@D)>0.2
    o=pts[m]+D*0.02
    hit=ri.intersects_any(o,np.repeat(D[None],m.sum(),0))
    idx=np.where(m)[0]; vis[idx[~hit]]=True
# also check tongue self-occlusion: a ray from tongue surface hitting tongue itself is not visible from outside
riL=trimesh.ray.ray_triangle.RayMeshIntersector(L)
res=dict(side=side,samples=len(pts),visible_frac=float(vis.mean()),
 changed_gt005=float((dist>0.05).mean()),
 visible_changed_gt005=int(((dist>0.05)&vis).sum()),
 visible_max_disp=float(dist[vis].max()),visible_p99=float(np.percentile(dist[vis],99)),
 hidden_max_disp=float(dist[~vis].max()),
 vis_changed_z=[float(pts[(dist>0.05)&vis][:,2].min()) if ((dist>0.05)&vis).any() else None])
ch=(dist>0.05)&vis
if ch.any():
    p=pts[ch]; res['vis_changed_bbox']=[p.min(0).round(2).tolist(),p.max(0).round(2).tolist()]
    res['vis_changed_hist']=np.histogram(dist[ch],[0.05,0.1,0.2,0.4,0.6,0.9,2])[0].tolist()
# tongue thickness via inward rays
def thick(M,k=3000):
    p,f=trimesh.sample.sample_surface_even(M,k,seed=2); nn=-M.face_normals[f]
    loc,ir,_=trimesh.ray.ray_triangle.RayMeshIntersector(M).intersects_location(p+nn*0.005,nn,multiple_hits=False)
    t=np.linalg.norm(loc-p[ir],axis=1); return np.percentile(t,[1,5,50]).round(3).tolist()
res['tongue_thickness_p1_p5_p50_before']=thick(L); res['after']=thick(Lf)
print(json.dumps(res,indent=1))
np.save(f'work/tongue_{side}_pts.npy',np.c_[pts,dist,vis])
