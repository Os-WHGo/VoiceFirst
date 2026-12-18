# Gap map: from boot surface points, ray outward to buckles/strap -> gap thickness where TPU is missing
import sys; sys.path.insert(0,'tools')
import numpy as np, trimesh
from ski_parts import load
side=sys.argv[1]; d=load(side); C=trimesh.load(sys.argv[2]) if len(sys.argv)>2 else d['C']; S=trimesh.load(sys.argv[3]) if len(sys.argv)>3 else d['S']
print('off',d['off'])
parts=d['B']+[d['strap']]; names=['hebilla1','hebilla2','hebilla3','hebilla4','correa']
boot=trimesh.util.concatenate([C,S])
for n,b in zip(names,parts):
    # sample buckle surface, inward-facing (towards boot) points: cast ray from buckle point along -normal
    P,fi=trimesh.sample.sample_surface_even(b,20000); N=b.face_normals[fi]
    pq=trimesh.proximity.ProximityQuery(boot)
    cp,dist,tid=pq.on_surface(P)
    v=cp-P; facing=(np.einsum("ij,ij->i",N,v)>0.5*dist)  # normal points away from boot
    under=facing&(dist<3.0)
    g=dist[under]
    inside=boot.contains(P[::10]).mean()
    print(f'{n}: underside pts {under.sum()}  gap p10 {np.percentile(g,10):.2f} p50 {np.percentile(g,50):.2f} p90 {np.percentile(g,90):.2f} max {g.max():.2f}  frac>0.3mm {(g>0.3).mean():.2f}  buckle pts inside boot {inside:.2f}')
