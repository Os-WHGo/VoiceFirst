# simbolo oficial en relieve TPU en la espalda de la bota SB70C2 (sin tocar suela PETG ni placas)
import sys, pickle, json; sys.path.insert(0,'tools')
import numpy as np, trimesh
from logo_relief import relief
from geo import to_mf, from_mf
from sb70 import load_side
from scipy.spatial import cKDTree
side=sys.argv[1]; HMM=float(sys.argv[2]); ZC=float(sys.argv[3])
out=f'CANDIDATOS/SB70C2_{side}'
C=trimesh.load(f'{out}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2_AGUJEROS_PATITAS.stl')
S=load_side(side)['PETG_SUELA_CERRADA_ENSAYO']
others=[trimesh.load(f'{out}/{side}_PETG_PANEL_0{i}_BORDES_SB70C2.stl') for i in (4,5)]
others+=[trimesh.load(f'{out}/{side}_PETG_PRESILLA_{k:02d}_OJO_SB70C2.stl') for k in range(6,14)]
shape=pickle.load(open(f'logo/simbolo_{HMM:.0f}mm.pkl','rb'))
# centro x = punto mas posterior a la altura ZC; plano local para la normal
xs=np.linspace(-9,9,73); O=np.c_[xs,np.full(73,-60.),np.full(73,ZC)]
loc,ir,_=C.ray.intersects_location(O,np.tile([0,1,0.],(73,1)),multiple_hits=False)
Y=np.full(73,np.nan); Y[ir]=loc[:,1]
k=np.nanargmin(Y); sel=np.abs(Y-Y[k])<0.4; x0=float(np.average(xs[sel & ~np.isnan(Y)]))
g=np.mgrid[-6:6.1:1,-5:5.1:1].reshape(2,-1).T
O=np.c_[x0+g[:,0],np.full(len(g),-60.),ZC+g[:,1]]
loc,ir,_=C.ray.intersects_location(O,np.tile([0,1,0.],(len(O),1)),multiple_hits=False)
c=loc.mean(0); _,_,vt=np.linalg.svd(loc-c); nb=vt[2]; nb=nb if nb[1]<0 else -nb
nb[0]=0; nb/=np.linalg.norm(nb)          # simetrico: sin giro lateral
P0=c+nb*0; print('x0',round(x0,2),'nb',nb.round(3),flush=True)
R,info=relief(C,shape,c,nb,[0,0,1],relief=0.7)
mC=to_mf(C.vertices,C.faces); C2=mC+R
ps=sorted(C2.decompose(),key=lambda x:-x.volume())
Lm=trimesh.Trimesh(*from_mf(R)); tr=cKDTree(Lm.vertices)
rep=dict(info,lado=side,alto_mm=HMM,ancho_mm=round(shape.bounds[2]-shape.bounds[0],2),centro=[round(float(v),2) for v in c],normal=nb.round(3).tolist(),relieve_mm=0.7,
  vol_logo=round(R.volume(),2),choque_suela_petg=round((to_mf(S.vertices,S.faces)^R).volume(),4),
  choque_otras_petg=round(sum((to_mf(o.vertices,o.faces)^R).volume() for o in others),4),
  dist_min_suela_mm=round(float(tr.query(S.vertices)[0].min()),2),
  cuerpos_carcasa=len(ps),vol_carcasa_antes=round(mC.volume(),2),vol_carcasa_despues=round(ps[0].volume(),2))
print(json.dumps(rep))
trimesh.Trimesh(*from_mf(ps[0])).export(f'{out}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2_LOGO.stl'); Lm.export(f'work/sb_logo_{side}.stl')
json.dump(rep,open(f'{out}/QA_LOGO_{side}.json','w'),indent=1)
