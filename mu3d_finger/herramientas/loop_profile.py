import sys,json; sys.path.insert(0,'tools')
from sb70 import *; import numpy as np
d=load_side('D'); car=d['TPU_CARCASA_8_CUERPOS_REFERENCIA']
U=trimesh.Trimesh(*from_mf(mf.Manifold.batch_boolean([to_mf(b.vertices,b.faces) for b in car.split(only_watertight=False)],mf.OpType.Add)))
pq=trimesh.proximity.ProximityQuery(U)
for k in [k for k in d if 'PRESILLA' in k or 'CORREA' in k]:
    m=d[k]; c=m.vertices.mean(0); w,vec=np.linalg.eigh(np.cov((m.vertices-c).T)); ax=vec[:,2]
    s=(m.vertices-c)@ax; L=s.max()-s.min()
    rows=[]
    for t in np.linspace(s.min(),s.max(),9):
        sel=m.vertices[np.abs(s-t)<L/18]
        if len(sel)<5: continue
        sd=pq.signed_distance(sel[::max(1,len(sel)//300)])  # >0 inside shell
        gap=-sd; rows.append([round(t-s.min(),1),round(float(gap.min()),2),round(float(gap.max()),2)])
    print(k.replace('TPU_',''),'largo %.1f'%L,'ancho %.2f'%(np.ptp((m.vertices-c)@vec[:,1])),'vol %.2f'%m.volume)
    print('   pos | dist_min_a_carcasa | dist_max :',rows)
