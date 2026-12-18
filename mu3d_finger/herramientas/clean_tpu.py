import sys; sys.path.insert(0,'tools')
from geo import *; import trimesh,numpy as np,pymeshlab,json
fn=sys.argv[1]; out=sys.argv[2]
t=trimesh.load(fn)
cs=t.split(only_watertight=False); big=max(cs,key=lambda c:abs(c.volume))
def si(V,F):
    ms=pymeshlab.MeshSet(); ms.add_mesh(pymeshlab.Mesh(V,F)); ms.compute_selection_by_self_intersections_per_face()
    return int(ms.current_mesh().face_selection_array().sum())
res={'voids_removed':len(cs)-1,'void_vol':float(sum(abs(c.volume) for c in cs if c is not big))}
best=(big.vertices,big.faces,si(big.vertices,big.faces),0.0)
for tol in (1e-4,5e-4,1e-3,2e-3):
    m=to_mf(big.vertices,big.faces).simplify(tol)
    V,F=from_mf(m); n=si(V,F); tm=trimesh.Trimesh(V,F)
    res[f'tol_{tol}']=dict(selfint=n,vol=float(tm.volume),tris=len(F),bodies=len(tm.split(only_watertight=False)))
    if n<best[2]: best=(V,F,n,tol)
res['chosen_tol']=best[3]; res['selfint_final']=best[2]
trimesh.Trimesh(best[0],best[1]).export(out)
print(json.dumps(res,indent=1))
