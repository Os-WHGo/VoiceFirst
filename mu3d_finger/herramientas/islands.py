import sys; sys.path.insert(0,'tools')
import trimesh, numpy as np
from geo import to_mf, from_mf
from render import render, sheet
paths=[]
for s in 'DI':
    S=trimesh.load(f'work/ski_{s}/Suela_frontera.stl'); C=trimesh.load(f'work/ski_{s}/Carcasa_logo.stl')
    ps=sorted(to_mf(S.vertices,S.faces).decompose(),key=lambda x:-x.volume())
    isl=ps[1]
    for p in ps[2:]: isl=isl+p
    Im=trimesh.Trimesh(*from_mf(isl)); Mm=trimesh.Trimesh(*from_mf(ps[0]))
    m=[dict(V=C.vertices,F=C.faces,color=0xc8202a),dict(V=Mm.vertices,F=Mm.faces,color=0x1a1a1a),dict(V=Im.vertices,F=Im.faces,color=0xe0b000)]
    for c in [[-26,-12,8],[-10,12,20]]:
        t=trimesh.creation.icosphere(0,0.005); t.apply_translation(c); m.append(dict(V=t.vertices,F=t.faces,color=0xeceff3))
    for mm in m[:3]: mm['noFit']=True
    paths+=render(m,{'a':dict(dir=[-0.5,-1,0.2],ortho=True),'b':dict(dir=[-0.5,1,0.2],ortho=True)},f'work/r_isl_{s}',800,800)
sheet(paths,['D lado Y-','D lado Y+','I lado Y-','I lado Y+'],'RENDERS/MB40_ISLAS_PETG_TALON.png',cols=4,title='MB40 — trozos PETG sueltos (amarillo) en el talón',cell=(400,400))
