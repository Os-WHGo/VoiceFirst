import sys,json; sys.path.insert(0,'tools')
from sb70 import *; import numpy as np
side=sys.argv[1] if len(sys.argv)>1 else 'D'
d=load_side(side); car=d['TPU_CARCASA_8_CUERPOS_REFERENCIA']; bodies=car.split(only_watertight=False)
U=trimesh.Trimesh(*from_mf(mf.Manifold.batch_boolean([to_mf(b.vertices,b.faces) for b in bodies],mf.OpType.Add)))
for pk in ['PETG_PANEL_04_REPARADO_ENSAYO','PETG_PANEL_05_REPARADO_ENSAYO']:
    P=d[pk]; c=P.bounds.mean(0)
    # which body is under the panel: nearest body to panel vertices
    pq=[trimesh.proximity.ProximityQuery(b) for b in bodies]
    s=P.vertices[::max(1,len(P.vertices)//1500)]
    dist=np.array([q.on_surface(s)[1] for q in pq]); near=np.bincount(dist.argmin(0),minlength=8)
    # distance of panel vertices to carcass union surface (height above shell)
    _,h,_=trimesh.proximity.ProximityQuery(U).on_surface(P.vertices[::5])
    print(pk,'bbox',P.bounds.round(2).tolist(),'vol',round(P.volume,2),'cuerpo bajo placa',near.tolist())
    print('  altura sobre carcasa p10/p50/p90/max',np.percentile(h,[10,50,90,100]).round(3).tolist())
    hv=P.vertices[::5][h>1.2]; 
    if len(hv): print('  vertices >1.2mm (ganchos) n',len(hv),'bbox',hv.min(0).round(2).tolist(),hv.max(0).round(2).tolist())
for i,b in enumerate(bodies): print(i,b.bounds.round(2).tolist(),round(abs(b.volume),2))
