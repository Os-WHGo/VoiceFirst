import sys; sys.path.insert(0,'tools')
import numpy as np, trimesh
from mu3mf import world_meshes
from PIL import Image
side=sys.argv[1] if len(sys.argv)>1 else 'D'
W=world_meshes('FUENTES_INTACTAS/01_FUENTES_CANONICAS/MU_FINGER_FUENTES_CONGELADAS_PRE_MUSE/PAQUETES_ORIGINALES/MB40_PAR_TPU_ROJO_PETG_NEGRO.3mf')[0]
g={(w.get('parent') or '')+'|'+w['name']:w for w in W}
S=trimesh.Trimesh(g[f'Bota {side}|Suela']['V'],g[f'Bota {side}|Suela']['F']); C=trimesh.Trimesh(g[f'Bota {side}|Carcasa']['V'],g[f'Bota {side}|Carcasa']['F'])
U=trimesh.util.concatenate([S,C]); lab=np.r_[np.zeros(len(S.faces)),np.ones(len(C.faces))]
ctr=np.r_[(U.bounds[0,:2]+U.bounds[1,:2])/2]
th=np.radians(np.arange(0,360,0.5)); zs=np.arange(0.05,30,0.1)
T,Z=np.meshgrid(th,zs,indexing='ij'); d=np.c_[np.cos(T.ravel()),np.sin(T.ravel()),np.zeros(T.size)]
O=np.c_[ctr[0]+d[:,0]*80,ctr[1]+d[:,1]*80,Z.ravel()]
loc,ir,it=U.ray.intersects_location(O,-d,multiple_hits=False)
img=np.full(T.size,-1.0); img[ir]=lab[it]; img=img.reshape(T.shape)
np.save(f'work/frontier_{side}.npy',dict(img=img,th=th,zs=zs,ctr=ctr),allow_pickle=True)
rgb=np.zeros(img.shape+(3,),np.uint8); rgb[img==0]=(30,34,42); rgb[img==1]=(205,35,50); rgb[img<0]=(235,238,243)
Image.fromarray(rgb.transpose(1,0,2)[::-1]).resize((1440,600),Image.NEAREST).save(f'RENDERS/MB40_{side}_MAPA_FRONTERA.png')
# rim height per angle: lowest red going upward (first red from bottom)
rim=np.array([zs[np.where(col==1)[0][0]] if (col==1).any() else np.nan for col in img])
print('rim z: min %.2f max %.2f'%(np.nanmin(rim),np.nanmax(rim)))
for a in range(0,360,15): print(a, round(float(rim[a*2]),2))
