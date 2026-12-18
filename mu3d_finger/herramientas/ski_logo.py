import sys, pickle, json; sys.path.insert(0,'tools')
import numpy as np, trimesh, manifold3d as m3
from ski_parts import load
from logo_relief import relief
from geo import to_mf, from_mf
side=sys.argv[1]; HMM=float(sys.argv[2]) if len(sys.argv)>2 else 11.0; ZC=float(sys.argv[3]) if len(sys.argv)>3 else 28.0
d=load(side); C=trimesh.load(f'work/ski_{side}/Carcasa_hebillas.stl'); S=trimesh.load(f'work/ski_{side}/Suela_frontera.stl')
shape=pickle.load(open(f'logo/simbolo_{HMM:.0f}mm.pkl','rb'))
# centro en y: medio de la espalda a esa altura
O=np.c_[np.full(81,-60.0),np.linspace(-10,10,81),np.full(81,ZC)]
loc,ir,_=C.ray.intersects_location(O,np.tile([1,0,0.],(81,1)),multiple_hits=False)
xs=np.full(81,np.nan); xs[ir]=loc[:,0]; yy=O[:,1]
y0=float(np.average(yy[~np.isnan(xs)])); print('y centro',round(y0,2))
P0=np.array([-30.0,y0,ZC])
print("relief...",flush=True); R,info=relief(C,shape,P0,[-1,0,0],[0,0,1],relief=0.7)
print("union...",flush=True); mC=to_mf(C.vertices,C.faces); C2=mC+R; print("ok union",flush=True)
rep=dict(info,lado=side,alto_mm=HMM,ancho_mm=round(shape.bounds[2]-shape.bounds[0],2),centro=[round(float(v),2) for v in P0[1:]],relieve_mm=0.7,
         vol_logo=round(R.volume(),2),choque_hebillas=[round((to_mf(b.vertices,b.faces)^R).volume(),3) for b in d['B']],
         choque_correa=round((to_mf(d['strap'].vertices,d['strap'].faces)^R).volume(),3),choque_suela=round((to_mf(S.vertices,S.faces)^R).volume(),3))
# distancia minima logo-hebillas/correa
Lm=trimesh.Trimesh(*from_mf(R)); pts=Lm.vertices[::3]
from scipy.spatial import cKDTree
tr=cKDTree(Lm.vertices); rep['dist_min_hebillas_mm']=round(float(min(tr.query(b.vertices)[0].min() for b in d['B']+[d['strap']])),2)
ps=sorted(C2.decompose(),key=lambda x:-x.volume()); rep['cuerpos_carcasa']=len(ps)
print(json.dumps(rep))
trimesh.Trimesh(*from_mf(ps[0])).export(f'work/ski_{side}/Carcasa_logo.stl'); Lm.export(f'work/ski_{side}/logo_relieve.stl')
json.dump(rep,open(f'work/ski_{side}/QA_logo.json','w'),indent=1)
