import sys,os,json,pickle,time; sys.path.insert(0,'tools')
from sb70 import *
from qa import qa
side=sys.argv[1]; ZJ=float(sys.argv[2]); C=float(sys.argv[3])
t0=time.time()
d=load_side(side)
car=d['TPU_CARCASA_8_CUERPOS_REFERENCIA']
from wn_remesh import wn_remesh
bodies=car.split(only_watertight=False); repaired=[]
ms_=[]
for p in bodies:
    if abs(p.volume)<0.05:   # lamina de costura auto-intersecada -> remallado por numero de giro (desv. <=0.01 mm)
        p=wn_remesh(p,0.02); repaired.append(dict(bbox=p.bounds.round(2).tolist(),vol=float(p.volume)))
    ms_.append(to_mf(p.vertices,p.faces))
U=mf.Manifold.batch_boolean(ms_,mf.OpType.Add)
L=to_mf(d['TPU_LENGUETA_EXTRAIDA_REFERENCIA'].vertices,d['TPU_LENGUETA_EXTRAIDA_REFERENCIA'].faces)
R=to_mf(d['TPU_03_REFUERZO_TPU_SB09_NO_FUSIONADO'].vertices,d['TPU_03_REFUERZO_TPU_SB09_NO_FUSIONADO'].faces)
upper=mf.Manifold.cube((200,200,200)).translate((-100,-100,ZJ))
T=L-(U^upper)                       # tongue loses only what was buried inside the shell above the join
Tup=T^upper
sph=mf.Manifold.sphere(C*1.03,24)
G=Tup.minkowski_sum(sph)^upper        # 0.3 mm envelope of the free tongue, only above the join
U2=U-G
print('booleans',round(time.time()-t0,1),flush=True)
TPU=mf.Manifold.batch_boolean([U2,R,T],mf.OpType.Add)
# drop debris bodies < 0.01 mm3
V,F=from_mf(TPU)
tt=trimesh.Trimesh(V,F); cs=tt.split(only_watertight=False); big=max(cs,key=lambda c:abs(c.volume))
dropped=[float(c.volume) for c in cs if c is not big]   # huecos internos cerrados (volumen negativo)
V,F=big.vertices,big.faces
out=f'CANDIDATOS/SB70C2_{side}'; os.makedirs(out,exist_ok=True)
fn=f'{out}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2.stl'
trimesh.Trimesh(V,F).export(fn)
pickle.dump(dict(U=from_mf(U),U2=from_mf(U2),L=from_mf(L),T=from_mf(T),R=from_mf(R)),open(f'work/sb70C2_{side}_parts.pkl','wb'))
rep=dict(side=side,z_join=ZJ,clearance=C,method='lengueta: solo se retira lo enterrado en carcasa sobre z_join; holgura sacada de cara interior de carcasa (Minkowski esfera)',
 carcass_union_vol=U.volume(),carcass_after=U2.volume(),removed_from_carcass=U.volume()-U2.volume(),
 tongue_vol=L.volume(),tongue_after=T.volume(),removed_from_tongue=L.volume()-T.volume(),
 tongue_above_contact=(T^upper^U2).volume(),internal_voids_removed=dict(n=len(dropped),vol=sum(dropped)),repaired_bodies=repaired,tpu_qa=qa(V,F))
Ut=trimesh.Trimesh(*from_mf(U2)); Tt=trimesh.Trimesh(*from_mf(T))
sel=Tt.vertices[Tt.vertices[:,2]>ZJ+0.3]; sel=sel[::max(1,len(sel)//3000)]
pq=trimesh.proximity.ProximityQuery(Ut)
dd=np.concatenate([pq.signed_distance(sel[i:i+1000]) for i in range(0,len(sel),1000)])
rep['tongue_gap_above_join']=dict(min_gap=float((-dd).min()),p5=float(np.percentile(-dd,5)),median=float(np.median(-dd)))
json.dump(rep,open(f'{out}/QA_SB70C2_{side}.json','w'),indent=1,default=float)
print(json.dumps(rep,indent=1,default=float)); print('t',round(time.time()-t0,1))
