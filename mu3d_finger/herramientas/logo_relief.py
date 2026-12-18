# relieve del simbolo oficial sobre una superficie TPU (proyeccion por rayos + campo de altura suavizado)
import sys, pickle, json; sys.path.insert(0,'tools')
import numpy as np, trimesh, manifold3d as m3
from scipy.ndimage import gaussian_filter
from scipy.interpolate import RegularGridInterpolator
from geo import to_mf, from_mf
def relief(shell, shape, P0, nb, up, relief=0.7, sink=0.5, h=0.1, sigma=0.4):
    nb=np.asarray(nb,float); nb/=np.linalg.norm(nb); up=np.asarray(up,float); up-=nb*(up@nb); up/=np.linalg.norm(up)
    right=np.cross(-nb,up)
    minx,miny,maxx,maxy=shape.bounds; us=np.arange(minx-1.2,maxx+1.2,h); vs=np.arange(miny-1.2,maxy+1.2,h)
    U,V=np.meshgrid(us,vs,indexing='ij')
    O=P0+U.ravel()[:,None]*right+V.ravel()[:,None]*up+nb*40
    loc,ir,_=shell.ray.intersects_location(O,np.tile(-nb,(len(O),1)),multiple_hits=False)
    H=np.full(len(O),np.nan); H[ir]=(loc-P0)@nb; H=H.reshape(U.shape)
    miss=np.isnan(H).sum()
    if miss: H[np.isnan(H)]=np.nanmin(H)
    Hs=gaussian_filter(H,sigma/h); Hs=np.maximum(Hs,gaussian_filter(np.maximum(H,Hs),sigma/h/2))
    f=RegularGridInterpolator((us,vs),Hs); fr=RegularGridInterpolator((us,vs),H)
    polys=[]
    from shapely.geometry.polygon import orient
    for g in getattr(shape,'geoms',[shape]):
        g=orient(g,1.0)
        polys.append(np.array(g.exterior.coords)[:-1])
        polys+= [np.array(r.coords)[:-1] for r in g.interiors]
    cs=m3.CrossSection(polys)
    S=cs.extrude(1.0).refine_to_length(0.15); me=S.to_mesh(); LV=np.array(me.vert_properties)[:,:3]; LF=np.array(me.tri_verts)
    uv=LV[:,:2]; w=LV[:,2]; hs=f(uv); hr=fr(uv)
    top=np.maximum(hs+relief, hr+relief*0.85)
    d=(hs-sink)*(1-w)+top*w
    NV=P0+uv[:,0:1]*right+uv[:,1:2]*up+d[:,None]*nb
    t=trimesh.Trimesh(NV,LF,process=False)
    if t.volume<0: LF=LF[:,::-1]
    return to_mf(NV,LF), dict(rayos_sin_golpe=int(miss),altura_min=float(H.min()),altura_max=float(H.max()))
