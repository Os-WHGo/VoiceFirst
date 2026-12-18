import sys,json; sys.path.insert(0,'tools')
from sb70 import *; import numpy as np
side=sys.argv[1]; new=trimesh.load(sys.argv[2])
d=load_side(side)
car=d['TPU_CARCASA_8_CUERPOS_REFERENCIA']
S=mf.Manifold.batch_boolean([to_mf(p.vertices,p.faces) for p in car.split(only_watertight=False)]+[to_mf(d[k].vertices,d[k].faces) for k in ['TPU_LENGUETA_EXTRAIDA_REFERENCIA','TPU_03_REFUERZO_TPU_SB09_NO_FUSIONADO']],mf.OpType.Add)
St=trimesh.Trimesh(*from_mf(S))
acc=[d[k] for k in d if any(s in k for s in ('PRESILLA','CORREA','PANEL','CIRCULO','SUELA'))]
O=trimesh.util.concatenate([St]+acc); ri=O.ray
pts,fi=trimesh.sample.sample_surface_even(St,30000,seed=5); n=St.face_normals[fi]
dirs=np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[.7,-.7,.4],[-.7,-.7,.4],[.7,.7,.4],[-.7,.7,.4]],float); dirs/=np.linalg.norm(dirs,axis=1)[:,None]
vis=np.zeros(len(pts),bool)
for D in dirs:
    m=(n@D)>0.2; o=pts[m]+D*0.02
    hit=np.concatenate([ri.intersects_any(o[i:i+1500],np.repeat(D[None],len(o[i:i+1500]),0)) for i in range(0,len(o),1500)]) if len(o) else np.zeros(0,bool); idx=np.where(m)[0]; vis[idx[~hit]]=True
pq=trimesh.proximity.ProximityQuery(new)
dist=np.concatenate([pq.on_surface(pts[i:i+1000])[1] for i in range(0,len(pts),1000)])
r=dict(side=side,samples=len(pts),visible=int(vis.sum()),
 visible_dev_p50_p99_max=np.percentile(dist[vis],[50,99,100]).round(4).tolist(),
 visible_gt_0_05=int((vis&(dist>0.05)).sum()),visible_gt_0_10=int((vis&(dist>0.10)).sum()),
 hidden_dev_max=float(dist[~vis].max()))
ch=vis&(dist>0.05)
if ch.any(): r['visible_changed_bbox']=[pts[ch].min(0).round(2).tolist(),pts[ch].max(0).round(2).tolist()]
r['vol_source_fused']=S.volume(); r['vol_new']=float(new.volume)
json.dump(r,open(sys.argv[3],'w'),indent=1); np.save(sys.argv[3].replace('.json','.npy'),np.c_[pts,dist,vis])
print(json.dumps(r,indent=1))
