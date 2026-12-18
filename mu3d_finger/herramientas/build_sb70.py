import sys,os,json,pickle; sys.path.insert(0,'tools')
from sb70 import *
from qa import qa
side=sys.argv[1]; ZJ=float(sys.argv[2]) if len(sys.argv)>2 else 18.5; C=0.4
d=load_side(side)
car=d['TPU_CARCASA_8_CUERPOS_REFERENCIA']; parts=car.split(only_watertight=False)
U=mf.Manifold.batch_boolean([to_mf(p.vertices,p.faces) for p in parts],mf.OpType.Add)
L=to_mf(d['TPU_LENGUETA_EXTRAIDA_REFERENCIA'].vertices,d['TPU_LENGUETA_EXTRAIDA_REFERENCIA'].faces)
R=to_mf(d['TPU_03_REFUERZO_TPU_SB09_NO_FUSIONADO'].vertices,d['TPU_03_REFUERZO_TPU_SB09_NO_FUSIONADO'].faces)
# approximate dilation of carcass by C using 26 direction translations
dirs=[np.array([i,j,k],float) for i in (-1,0,1) for j in (-1,0,1) for k in (-1,0,1) if (i,j,k)!=(0,0,0)]
Ud=mf.Manifold.batch_boolean([U]+[U.translate(tuple(C*v/np.linalg.norm(v))) for v in dirs],mf.OpType.Add)
bb=U.bounding_box() if callable(getattr(U,'bounding_box',None)) else None
upper=mf.Manifold.cube((200,200,200)).translate((-100,-100,ZJ))
cutter=Ud^upper
Lfree=L-cutter
TPU=mf.Manifold.batch_boolean([U,R,Lfree],mf.OpType.Add)
V,F=from_mf(TPU)
out=f'CANDIDATOS/SB70C1_{side}'; os.makedirs(out,exist_ok=True)
trimesh.Trimesh(V,F).export(f'{out}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C1.stl')
pickle.dump(dict(U=from_mf(U),L=from_mf(L),Lfree=from_mf(Lfree),R=from_mf(R)),open(f'work/sb70C1_{side}_parts.pkl','wb'))
rep=dict(side=side,z_join=ZJ,clearance=C,carcass_union_vol=U.volume(),tongue_vol=L.volume(),tongue_free_vol=Lfree.volume(),removed_from_tongue=L.volume()-Lfree.volume(),
 tongue_above_join_contact=(Lfree^upper^U).volume(), tpu_qa=qa(V,F))
# remaining tongue-to-shell min gap above ZJ (sample tongue verts above ZJ+0.5)
Ut=trimesh.Trimesh(*from_mf(U)); Lt=trimesh.Trimesh(*from_mf(Lfree))
sel=Lt.vertices[Lt.vertices[:,2]>ZJ+0.5]
dd=trimesh.proximity.ProximityQuery(Ut).signed_distance(sel[::max(1,len(sel)//4000)])
rep['tongue_above_join_signed_dist_to_shell']=dict(max_inside=float(dd.max()),min_gap=float((-dd).min()),p5_gap=float(np.percentile(-dd,5)))
json.dump(rep,open(f'{out}/QA_SB70C1_{side}.json','w'),indent=1,default=float)
print(json.dumps(rep,indent=1,default=float))
