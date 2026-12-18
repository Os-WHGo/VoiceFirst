# remove thin protruding PETG fins (heel sides etc.) by local morphological opening
import sys, time; sys.path.insert(0,'tools')
import numpy as np, trimesh, igl, manifold3d as m3
from scipy.ndimage import distance_transform_edt, label
from skimage import measure
from geo import to_mf, from_mf
side=sys.argv[1]; SRC=sys.argv[2]  # dir with Suela_frontera.stl / Carcasa_frontera.stl
from ski_parts import load
d=load(side); S=d['S']; C=d['C']
U=trimesh.util.concatenate([S,C])
fc=S.triangles_center; N=S.face_normals
sel=np.where((fc[:,2]>7.5)&(fc[:,2]<20))[0]
O=fc[sel]-N[sel]*1e-3
loc,ir,it=U.ray.intersects_location(O,-N[sel],multiple_hits=False)
th=np.full(len(sel),np.inf); th[ir]=np.linalg.norm(loc-O[ir],axis=1)
thin=sel[th<0.5]
sub=S.submesh([thin],append=True); parts=[p for p in sub.split(only_watertight=False) if p.area>0.3]
print('fin clusters',len(parts))
h=0.04; r=0.32
Vs=np.asarray(S.vertices,float); Fs=np.asarray(S.faces,np.int64)
fw=igl.fast_winding_number_precompute(Vs,Fs) if False else None
cut=[]
for p in parts:
    lo=p.bounds[0]-1.2; hi=p.bounds[1]+1.2; n=np.ceil((hi-lo)/h).astype(int)+1
    ax=[lo[i]+h*np.arange(n[i]) for i in range(3)]
    g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
    t0=time.time(); occ=S.contains(g).reshape(n); 
    d_in=distance_transform_edt(occ,sampling=h)
    er=d_in>r
    d_out=distance_transform_edt(~er,sampling=h); opened=d_out<=r
    diff=occ&~opened
    lab,nl=label(diff); 
    if nl==0: continue
    vol=np.bincount(lab.ravel())[1:]*h**3
    # keep components that touch the fin faces
    fp=np.floor((p.vertices-lo)/h).astype(int); fp=np.clip(fp,0,n-1)
    ids=set(lab[fp[:,0],fp[:,1],fp[:,2]].tolist())-{0}
    keep=np.isin(lab,[i for i in ids if vol[i-1]>0.02])
    if keep.sum()==0: continue
    # grow slightly so the subtraction fully clears the fin skin
    keep=distance_transform_edt(~keep,sampling=h)<=0.06
    keep[0,:,:]=keep[-1,:,:]=keep[:,0,:]=keep[:,-1,:]=keep[:,:,0]=keep[:,:,-1]=False
    v,f,_,_=measure.marching_cubes(keep.astype(np.float32),0.5,spacing=(h,h,h))
    t=trimesh.Trimesh(v+lo,f); 
    if t.volume<0: t.invert()
    c=t.bounds.mean(0)
    print('fin ang %.0f z %.1f-%.1f cut vol %.3f mm3 (%.1fs)'%(np.degrees(np.arctan2(c[1],c[0]))%360,t.bounds[0,2],t.bounds[1,2],t.volume,time.time()-t0))
    cut.append(t)
mS=to_mf(S.vertices,S.faces); mC=to_mf(C.vertices,C.faces)
K=m3.Manifold.batch_boolean([to_mf(t.vertices,t.faces) for t in cut],m3.OpType.Add)
S2=mS-K
print('S vol %.2f -> %.2f ; overlap cut with TPU %.3f'%(mS.volume(),S2.volume(),(K^mC).volume()))
ps=sorted(S2.decompose(),key=lambda x:-x.volume()); print('S bodies',len(ps),[round(x.volume(),3) for x in ps[:4]])
crumbs=[x for x in ps[1:]]; S2=ps[0]
C2=mC+m3.Manifold.batch_boolean(crumbs,m3.OpType.Add) if crumbs else mC
trimesh.Trimesh(*from_mf(S2)).export(f'{SRC}/Suela_sinaletas.stl'); trimesh.Trimesh(*from_mf(C2)).export(f'{SRC}/Carcasa_sinaletas.stl')
trimesh.util.concatenate(cut).export(f'{SRC}/aletas_quitadas.stl')
