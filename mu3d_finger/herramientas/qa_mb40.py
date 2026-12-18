import sys,json; sys.path.insert(0,'tools')
from mu3mf import world_meshes; from qa import qa; import trimesh,numpy as np
out={}
F=sys.argv[1:]
for f in F:
    if f.endswith('.stl'):
        t=trimesh.load(f,process=False); t.merge_vertices(digits_vertex=6); items=[dict(name=f.split('/')[-1],V=t.vertices,F=t.faces)]
    else: items=world_meshes(f)[0]
    for it in items:
        t=trimesh.Trimesh(it['V'],it['F'],process=False); t.merge_vertices(digits_vertex=6)
        r=qa(t.vertices,t.faces,len(t.faces)<700000)
        out[f.split('/')[-1]+'::'+it['name']]=r; print(f.split('/')[-1],it.get('parent'),it['name'],{k:r[k] for k in ['tris','boundary_edges','nonmanifold_edges','degenerate','bodies','watertight','volume','self_intersecting_faces']},flush=True)
json.dump(out,open('work/qa/QA_MB40_FUENTES.json','w'),indent=1,default=float)
