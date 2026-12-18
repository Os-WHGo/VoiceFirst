# MB40: smooth the outer TPU/PETG frontier (remove PETG spikes, fill notches) in an outer skin band; union geometry unchanged
import sys, json; sys.path.insert(0,'tools')
import numpy as np, trimesh, manifold3d as m3
from scipy.ndimage import grey_opening, grey_closing, gaussian_filter1d, minimum_filter
from PIL import Image
from ski_parts import load
from geo import to_mf, from_mf
side=sys.argv[1]; OPEN=float(sys.argv[4]) if len(sys.argv)>4 else 10; CLOSE=float(sys.argv[5]) if len(sys.argv)>5 else 8; d=load(side); SRCIN=sys.argv[6] if len(sys.argv)>6 else 'cand'; S,C=(d['S'],d['C']) if SRCIN=='cand' else (trimesh.load(f'work/ski_{side}/Suela_sinaletas.stl'),trimesh.load(f'work/ski_{side}/Carcasa_sinaletas.stl'))
U=trimesh.util.concatenate([S,C]); lab=np.r_[np.zeros(len(S.faces)),np.ones(len(C.faces))]
ctr=np.r_[(U.bounds[0,:2]+U.bounds[1,:2])/2]
dth=0.5; th=np.radians(np.arange(0,360,dth)); zs=np.arange(0.05,30,0.1)
def rays(Sm,Cm):
    U=trimesh.util.concatenate([Sm,Cm]); lab=np.r_[np.zeros(len(Sm.faces)),np.ones(len(Cm.faces))]
    T,Z=np.meshgrid(th,zs,indexing='ij'); dd=np.c_[np.cos(T.ravel()),np.sin(T.ravel()),np.zeros(T.size)]
    O=np.c_[ctr[0]+dd[:,0]*80,ctr[1]+dd[:,1]*80,Z.ravel()]
    loc,ir,it=U.ray.intersects_location(O,-dd,multiple_hits=False)
    img=np.full(T.size,-1.0); img[ir]=lab[it]; r=np.full(T.size,np.nan); r[ir]=np.linalg.norm(loc[:,:2]-ctr,axis=1)
    return img.reshape(T.shape), r.reshape(T.shape)
img,rout=rays(S,C)
rim=np.array([zs[np.where(col==1)[0][0]] for col in img])
# smoothed design line
n=len(rim); W=lambda deg:int(round(deg/dth))
f=grey_opening(rim,size=W(OPEN),mode='wrap')      # removes PETG spikes up to ~16 deg wide
f=grey_closing(f,size=W(CLOSE),mode='wrap')         # fills narrow red notches (missing black)
f=gaussian_filter1d(f,W(2.5),mode='wrap')
print('rim->f change: max up %.2f max down %.2f'%((f-rim).max(),(rim-f).max()))
for a in range(0,360,15): print(a, round(float(rim[int(a/dth)]),2),'->',round(float(f[int(a/dth)]),2))
# outer radius field, filled & conservative
R=rout.copy()
for j in range(R.shape[1]):
    col=R[:,j]; bad=np.isnan(col)
    if bad.all(): continue
    col[bad]=np.interp(np.where(bad)[0],np.where(~bad)[0],col[~bad],period=n); R[:,j]=col
Rmin=minimum_filter(R,size=(W(3),5),mode=('wrap','nearest'))
def band(z0f,z1f,t,nz=60,Rmax=70):
    # closed tube solid: theta x z grid, inner wall r=Rmin(z)-t, outer wall r=Rmax, between z0(th) and z1(th)
    V=[];F=[]; nt=n
    def ri(i,z): return np.interp(z,zs,Rmin[i])-t
    grid_in=np.zeros((nt,nz),int); grid_out=np.zeros((nt,nz),int)
    for i in range(nt):
        zz=np.linspace(z0f[i],z1f[i],nz); c,s=np.cos(th[i]),np.sin(th[i])
        for k,z in enumerate(zz):
            r=ri(i,z); grid_in[i,k]=len(V); V.append([ctr[0]+c*r,ctr[1]+s*r,z])
            grid_out[i,k]=len(V); V.append([ctr[0]+c*Rmax,ctr[1]+s*Rmax,z])
    for i in range(nt):
        j=(i+1)%nt
        for k in range(nz-1):
            a,b,c_,e=grid_in[i,k],grid_in[j,k],grid_in[j,k+1],grid_in[i,k+1]; F+= [[a,e,c_],[a,c_,b]]
            a,b,c_,e=grid_out[i,k],grid_out[j,k],grid_out[j,k+1],grid_out[i,k+1]; F+= [[a,b,c_],[a,c_,e]]
        for k,flip in ((0,False),(nz-1,True)):
            a,b,c_,e=grid_in[i,k],grid_in[j,k],grid_out[j,k],grid_out[i,k]
            F+= ([[a,b,c_],[a,c_,e]] if not flip else [[a,c_,b],[a,e,c_]])
    tm=trimesh.Trimesh(np.array(V),np.array(F),process=True)
    if tm.volume<0: tm.invert()
    return tm
TUP=float(sys.argv[2]) if len(sys.argv)>2 else 2.5   # depth for PETG spikes -> TPU
TDN=float(sys.argv[3]) if len(sys.argv)>3 else 1.2   # depth for TPU notches -> PETG
A=band(f,np.full(n,40.0),TUP); B=band(np.full(n,-1.0),f,TDN)
th_t=np.radians(np.array([148,150,158.0])); z_t=np.array([14.0,14.0,14.4]); dd_=np.c_[np.cos(th_t),np.sin(th_t),0*th_t]
O_=np.c_[ctr[0]+dd_[:,0]*80,ctr[1]+dd_[:,1]*80,z_t]; lo_,ir_,_=U.ray.intersects_location(O_,-dd_,multiple_hits=False)
pts=lo_-dd_[ir_]*0.05; print('DEBUG pts r',np.linalg.norm(pts[:,:2]-ctr,axis=1),'inA',A.contains(pts),'inS',S.contains(pts),'inC',C.contains(pts))
print('DEBUG f',[f[int(a/dth)] for a in (148,150,158)],'Rmin',[np.interp(z,zs,Rmin[int(a/dth)]) for a,z in zip((148,150,158),z_t)])
print('band A wt',A.is_watertight,A.volume,' B wt',B.is_watertight,B.volume)
mS,mC,mA,mB=[to_mf(t.vertices,t.faces) for t in (S,C,A,B)]
toT=mS^mA; toP=mC^mB
S2=(mS-mA)+toP; C2=(mC-mB)+toT
print('moved PETG->TPU %.2f mm3, TPU->PETG %.2f mm3'%(toT.volume(),toP.volume()))
# isolated crumbs (<20 mm3) go to the other material
def split_mf(m):
    return sorted(m.decompose(),key=lambda x:-x.volume())
pS=split_mf(S2); pC=split_mf(C2)
def isolated(p,main):
    v=np.array(p.to_mesh().vert_properties)[:,:3]
    mt=trimesh.Trimesh(*from_mf(main)); dd=trimesh.proximity.ProximityQuery(mt).signed_distance(v[::max(1,len(v)//200)])
    return np.abs(dd).min()>0.005
cS=[p for p in pS[1:] if p.volume()<20 and isolated(p,pS[0])]; cC=[p for p in pC[1:] if p.volume()<20 and isolated(p,pC[0])]
print('crumbs S->C %d (%.2f mm3), C->S %d (%.2f mm3)'%(len(cS),sum(p.volume() for p in cS),len(cC),sum(p.volume() for p in cC)))
S2=m3.Manifold.batch_boolean([p for p in pS if p not in cS]+cC,m3.OpType.Add) if True else S2
C2=m3.Manifold.batch_boolean([p for p in pC if p not in cC]+cS,m3.OpType.Add)
S2t=trimesh.Trimesh(*from_mf(S2)); C2t=trimesh.Trimesh(*from_mf(C2))
# keep largest bodies and report crumbs
def clean(t,name):
    parts=t.split(only_watertight=False); vols=sorted([p.volume for p in parts],reverse=True)
    print(name,'bodies',len(parts),'vols',[round(v,3) for v in vols[:5]]); return t
clean(S2t,'Suela2'); clean(C2t,'Carcasa2')
print('volumes S %.1f->%.1f  C %.1f->%.1f  total %.1f->%.1f'%(S.volume,S2t.volume,C.volume,C2t.volume,S.volume+C.volume,S2t.volume+C2t.volume))
img2,_=rays(S2t,C2t)
def save(im,p):
    rgb=np.zeros(im.shape+(3,),np.uint8); rgb[im==0]=(30,34,42); rgb[im==1]=(205,35,50); rgb[im<0]=(235,238,243)
    Image.fromarray(rgb.transpose(1,0,2)[::-1][:220]).resize((1440,440),Image.NEAREST).save(p)
save(img,f'work/fmap_{side}_antes.png'); save(img2,f'work/fmap_{side}_despues.png')
import os; os.makedirs(f'work/ski_{side}',exist_ok=True)
S2t.export(f'work/ski_{side}/Suela_frontera.stl'); C2t.export(f'work/ski_{side}/Carcasa_frontera.stl')
np.save(f'work/ski_{side}/f.npy',dict(f=f,rim=rim,ctr=ctr),allow_pickle=True)
