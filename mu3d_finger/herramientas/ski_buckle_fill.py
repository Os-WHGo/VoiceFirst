# Fill missing TPU under the PETG buckles (leave GAP glue clearance), carve TPU where a buckle penetrates
import sys, time; sys.path.insert(0,'tools')
import numpy as np, trimesh, manifold3d as m3
from scipy.ndimage import distance_transform_edt, binary_closing, generate_binary_structure, label
from skimage import measure
from ski_parts import load
from geo import to_mf, from_mf
side=sys.argv[1]; H=0.06; GAP=0.10; RC=1.4
d=load(side)
C=trimesh.load(f'work/ski_{side}/Carcasa_frontera.stl'); S=trimesh.load(f'work/ski_{side}/Suela_frontera.stl')
def occ_columns(m,lo,n):
    xs=lo[0]+H*(np.arange(n[0])+0.5); ys=lo[1]+H*(np.arange(n[1])+0.5); zs=lo[2]+H*(np.arange(n[2])+0.5)
    X,Y=np.meshgrid(xs,ys,indexing='ij'); O=np.c_[X.ravel(),Y.ravel(),np.full(X.size,m.bounds[0,2]-1)]
    loc,ir,_=m.ray.intersects_location(O,np.tile([0,0,1.],(len(O),1)),multiple_hits=True)
    occ=np.zeros(n,bool); order=np.lexsort((loc[:,2],ir)); ir=ir[order]; z=loc[order,2]
    for r in np.unique(ir):
        zz=np.unique(np.round(z[ir==r],6))
        if len(zz)%2: zz=zz[:-1]
        i,j=divmod(r,n[1])
        for a,b in zip(zz[0::2],zz[1::2]): occ[i,j,(zs>a)&(zs<b)]=True
    return occ
mC=to_mf(C.vertices,C.faces); adds=[]; cuts=[]; rep=[]
for bi,b in enumerate(d['B']):
    t0=time.time()
    lo=b.bounds[0]-RC-0.6; hi=b.bounds[1]+RC+0.6; n=np.ceil((hi-lo)/H).astype(int)
    sub=lambda m: m.slice_plane(lo,[1,0,0]).slice_plane(hi,[-1,0,0]) if False else m
    oB=occ_columns(b,lo,n); oT=occ_columns(C,lo,n)|occ_columns(S,lo,n)
    dB=distance_transform_edt(~oB,sampling=H)          # distancia a la hebilla
    keepout=dB<=GAP                                     # hebilla + holgura de pegado
    dT=distance_transform_edt(~oT,sampling=H)
    # cierre morfologico de bota+hebilla: rellena huecos estrechos entre ambas
    U=oT|keepout
    dU=distance_transform_edt(~U,sampling=H); dil=dU<=RC
    closed=distance_transform_edt(dil,sampling=H)>RC
    fill=closed&~oT&~keepout&(dT<=RC*2)&(dB<=RC*2)
    # solo bajo la hebilla: desde el voxel, hacia fuera (gradiente de distancia a la bota), se encuentra la hebilla
    idx=np.argwhere(fill)
    if len(idx):
        g=np.stack(np.gradient(dT,H),-1)[fill]; gn=np.linalg.norm(g,axis=1); ok=gn>1e-6; g[ok]/=gn[ok,None]
        P=lo+H*(idx+0.5)
        def under(Q,G):
            ok=np.zeros(len(Q),bool)
            for k0 in range(0,len(Q),150000):
                sl=slice(k0,k0+150000); q=Q[sl]; gg=G[sl]
                loc,ir,tri=b.ray.intersects_location(q,gg,multiple_hits=False)
                dd=np.full(len(q),np.inf); dd[ir]=np.linalg.norm(loc-q[ir],axis=1)
                dn=np.zeros(len(q)); dn[ir]=np.einsum('ij,ij->i',b.face_normals[tri],gg[ir])
                ok[sl]=(dd<=3.0)&(dn<-0.5)
            return ok
        hit=under(P,g)
        u=np.cross(g,[0.3,0.5,0.81]); u/=np.linalg.norm(u,axis=1)[:,None]+1e-12; v=np.cross(g,u)
        for o in (u,-u,v,-v):                       # 0,5 mm hacia dentro del borde de la hebilla: no asoma
            hi_=np.where(hit)[0]; hit[hi_]=under(P[hi_]+0.5*o[hi_],g[hi_])
        F=np.zeros_like(fill); F[tuple(idx[hit].T)]=True
        dF=distance_transform_edt(F,sampling=H); er=dF>0.12; F=F&(distance_transform_edt(~er,sampling=H)<=0.12+1e-9)   # quita astillas finas
        lab,nl=label(F); 
        if nl:
            sz=np.bincount(lab.ravel())[1:]*H**3; F=np.isin(lab,np.where(sz>0.01)[0]+1)
    else: F=fill
    fv=F.sum()*H**3
    pen=(oB&oT).sum()*H**3
    rep.append((bi+1,round(fv,2),round(pen,2)))
    if F.any():
        Fp=np.pad(F,1); v,f,_,_=measure.marching_cubes(Fp.astype(np.float32),0.5,spacing=(H,H,H)); t=trimesh.Trimesh(v+lo-H*0.5,f)
        if t.volume<0: t.invert()
        adds.append(to_mf(t.vertices,t.faces))
    Kp=np.pad(keepout,1); v,f,_,_=measure.marching_cubes(Kp.astype(np.float32),0.5,spacing=(H,H,H)); t=trimesh.Trimesh(v+lo-H*0.5,f)
    if t.volume<0: t.invert()
    cuts.append(to_mf(t.vertices,t.faces))
    print(f'hebilla{bi+1}: relleno TPU {fv:.2f} mm3, penetracion hebilla-bota {pen:.2f} mm3 ({time.time()-t0:.0f}s)',flush=True)
A=m3.Manifold.batch_boolean(adds,m3.OpType.Add) if adds else None
K=m3.Manifold.batch_boolean(cuts,m3.OpType.Add)
C2=((mC+A if A is not None else mC)-K)-to_mf(S.vertices,S.faces)
mS=to_mf(S.vertices,S.faces)
print('TPU vol %.1f -> %.1f ; solape con suela %.3f ; cuerpos %d'%(mC.volume(),C2.volume(),(C2^mS).volume(),len(C2.decompose())))
ps=sorted(C2.decompose(),key=lambda x:-x.volume()); print('vols',[round(p.volume(),3) for p in ps[:4]])
C2=ps[0]
trimesh.Trimesh(*from_mf(C2)).export(f'work/ski_{side}/Carcasa_hebillas.stl')
for i,b in enumerate(d['B']):
    print('hebilla',i+1,'interferencia final con TPU %.4f'%(to_mf(b.vertices,b.faces)^C2).volume())
