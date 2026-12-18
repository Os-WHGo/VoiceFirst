import sys,json,os; sys.path.insert(0,'tools')
from sb70 import *; from qa import qa; import numpy as np
from shapely.geometry import Polygon,MultiPolygon
from shapely.ops import unary_union
from shapely import affinity
side=sys.argv[1]; T=0.87
d=load_side(side); car=d['TPU_CARCASA_8_CUERPOS_REFERENCIA']; bodies=car.split(only_watertight=False)
Um=mf.Manifold.batch_boolean([to_mf(b.vertices,b.faces) for b in bodies],mf.OpType.Add); U=trimesh.Trimesh(*from_mf(Um))
U=U.subdivide()  # finer surface for smoother offset and seam
C=U.triangles_center; N=U.face_normals
ext=np.zeros(len(C),bool)
for i in range(0,len(C),20000): ext[i:i+20000]=~U.ray.intersects_any(C[i:i+20000]+N[i:i+20000]*0.03,N[i:i+20000])
def near(M,pts,pad=1.5):
    out=np.full(len(pts),np.inf); lo,hi=M.bounds; m=np.all((pts>lo-pad)&(pts<hi+pad),axis=1); idx=np.where(m)[0]
    q=trimesh.proximity.ProximityQuery(M)
    for i in range(0,len(idx),1500): out[idx[i:i+1500]]=q.on_surface(pts[idx[i:i+1500]])[1]
    return out
def smooth_normals(P,it=8):
    n=P.vertex_normals.copy(); nb=P.vertex_neighbors
    for _ in range(it):
        n=np.array([n[[i]+list(nb[i])].mean(0) for i in range(len(n))]); n/=np.linalg.norm(n,axis=1)[:,None]
    return n
def slab(fm,d0,d1):
    P=U.submesh([np.where(fm)[0]],append=True); P.merge_vertices()
    P=max(P.split(only_watertight=False),key=lambda c:c.area)
    n=smooth_normals(P); nv=len(P.vertices); F=P.faces
    e=np.sort(F[:,[0,1,1,2,2,0]].reshape(-1,2),axis=1); ue,cnt=np.unique(e,axis=0,return_counts=True); be=set(map(tuple,ue[cnt==1]))
    side_=[]
    for a,b in F[:,[0,1,1,2,2,0]].reshape(-1,2):
        if (min(a,b),max(a,b)) in be: side_+= [[a,b,b+nv],[a,b+nv,a+nv]]
    S=trimesh.Trimesh(np.vstack([P.vertices+n*d0,P.vertices+n*d1]),np.vstack([F[:,::-1],F+nv,np.array(side_)]))
    S.fix_normals(); return S
out=f'CANDIDATOS/SB70C2_{side}'; rep={}
for pk in ['PETG_PANEL_04_REPARADO_ENSAYO','PETG_PANEL_05_REPARADO_ENSAYO']:
    P=d[pk]; sgn=np.sign(P.bounds.mean(0)[0])
    s=P.vertices[::7]
    dist=np.array([near(b,s,0.5) for b in bodies]); cnts=np.bincount(dist.argmin(0),minlength=8); bi=int(cnts.argmax())
    Y=bodies[bi]; rad=sgn*N[:,0]
    dY=near(Y,C); dP=near(P,C); dO=near(bodies[4],C)
    # chart
    c=P.vertices.mean(0); w,vec=np.linalg.eigh(np.cov((P.vertices-c).T)); nrm=vec[:,0]*np.sign(vec[:,0][0]*sgn); e1=vec[:,2]; e2=np.cross(nrm,e1)
    to2=lambda X: np.c_[(X-c)@e1,(X-c)@e2]
    def poly(faces_mask):
        tri=to2(U.triangles[faces_mask].reshape(-1,3)).reshape(-1,3,2)
        return unary_union([Polygon(t).buffer(0.01) for t in tri if Polygon(t).area>1e-6])
    under=ext&(rad>0.2)&(dP<0.3)
    old2=poly(under).buffer(0.05)
    Yp=poly(ext&(rad>0.2)&(dY<2e-3)&(dP<4))
    Op=poly(ext&(rad>0.0)&(dO<2e-3)&(dP<4)).buffer(0.15).buffer(-0.15)
    # rear direction: from plate centroid toward orange region centroid
    rdir=np.array(Op.centroid.coords[0]); rdir=rdir/np.linalg.norm(rdir)
    sweep=unary_union([affinity.translate(old2,*(rdir*k*0.25)) for k in range(13)])
    f2=(sweep&(Yp.buffer(0.05)|old2))
    f2=f2.buffer(0.6).buffer(-1.2).buffer(0.6)      # quitar dientes (<~1,2 mm)
    f2=f2.difference(Op.buffer(0.08))
    f2=f2.buffer(-0.3).buffer(0.3)                   # redondear esquinas finas
    if isinstance(f2,MultiPolygon): f2=max(f2.geoms,key=lambda g:g.area)
    f2=f2.simplify(0.02)
    # prism from polygon in chart frame
    pr=trimesh.creation.extrude_polygon(f2,12.0); pr.apply_translation([0,0,-6])
    M=np.eye(4); M[:3,0]=e1; M[:3,1]=e2; M[:3,2]=nrm; M[:3,3]=c; pr.apply_transform(M)
    gen=ext&(rad>0.2)&((dP<1.2)|(dY<2e-3))&(dP<4)
    base=to_mf(*(lambda S:(S.vertices,S.faces))(slab(gen,0.0,T)))^to_mf(pr.vertices,pr.faces)
    cut=slab(gen|(ext&(dP<0.8)),-1.0,T-0.05)
    hooks=[h for h in (to_mf(P.vertices,P.faces)-to_mf(cut.vertices,cut.faces)).decompose() if h.volume()>1.0]
    new=mf.Manifold.batch_boolean([base]+hooks,mf.OpType.Add)
    parts=new.decompose(); new=max(parts,key=lambda p:p.volume())
    V,F=from_mf(new); t=trimesh.Trimesh(V,F)
    fn=f'{out}/{side}_{pk.replace("REPARADO_ENSAYO","BORDES_SB70C2")}.stl'; t.export(fn)
    r=dict(body=bi,hooks=[round(h.volume(),3) for h in hooks],old_vol=round(P.volume,2),new_vol=round(t.volume,2),old_bbox=P.bounds.round(2).tolist(),new_bbox=t.bounds.round(2).tolist(),
           area2d_old=round(old2.area,2),area2d_new=round(f2.area,2),inter_TPU=round((new^Um).volume(),3),dropped=len(parts)-1,qa=qa(V,F))
    rep[pk]=r; print(pk,json.dumps({k:v for k,v in r.items() if k!='qa'}),{k:r['qa'][k] for k in ['watertight','bodies','self_intersecting_faces']},flush=True)
json.dump(rep,open(f'{out}/QA_PLACAS_BORDES_{side}.json','w'),indent=1,default=float)
