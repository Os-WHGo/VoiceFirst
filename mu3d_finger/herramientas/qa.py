import numpy as np, trimesh, pymeshlab
def qa(V,F,selfint=True):
    t=trimesh.Trimesh(V,F,process=False)
    e=t.edges_sorted; u,c=np.unique(e,axis=0,return_counts=True)
    areas=t.area_faces
    r=dict(tris=int(len(F)),verts=int(len(V)),boundary_edges=int((c==1).sum()),nonmanifold_edges=int((c>2).sum()),
           degenerate=int((areas<1e-10).sum()),bodies=int(len(t.split(only_watertight=False))),
           watertight=bool(t.is_watertight),winding_consistent=bool(t.is_winding_consistent),
           volume=round(float(t.volume),3) if t.is_watertight else None,area=round(float(t.area),3),
           bbox=np.round(t.bounds,3).tolist())
    if selfint:
        ms=pymeshlab.MeshSet(); ms.add_mesh(pymeshlab.Mesh(vertex_matrix=np.asarray(V,float),face_matrix=np.asarray(F,np.int32)))
        ms.apply_filter('compute_selection_by_self_intersections_per_face'); r['self_intersecting_faces']=int(ms.current_mesh().selected_face_number())
    return r
