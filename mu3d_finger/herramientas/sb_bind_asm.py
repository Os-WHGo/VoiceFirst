import sys; sys.path.insert(0,'tools')
import numpy as np, trimesh, functools
D='work/sbbind/'
FI='FUENTES_INTACTAS/01_FUENTES_CANONICAS/SNOWBOARD/'
POSTS={'front':(22.62,5.95),'rear':(-13.55,14.77)}
STRAPS={'PUNTERA_TPU_SEMICONCAVA':'front','GUIA_TPU_CURVADA':'front','TOBILLO_TPU_ALMOHADILLA':'rear','TOBILLO_GUIA_TPU_CURVADA':'rear'}
@functools.lru_cache(None)
def base(side): return trimesh.load(f'{FI}MU_SB71_BASES_PETG/{side}_BASE_PETG_SB71.stl')
def _loops_x(m,x):
    s=m.section([1,0,0],[x,0,0]); out=[]
    if s is None: return out
    P,T=s.to_2D()
    for poly in P.polygons_full:
        for h in poly.interiors:
            hh=np.array(h.coords); c3=trimesh.transform_points([[*hh.mean(0),0]],T)[0]; out.append((c3,np.ptp(hh,0).max()))
    return out
# shaft x-ranges of the integral snap posts, measured on D_BASE_PETG_SB71 sections (I is the mirror)
SHAFT_D={('front',-1):(-19.5,-17.75,2.09),('front',1):(17.25,18.75,1.95),('rear',-1):(-20.25,-18.25,1.95),('rear',1):(17.75,20.0,1.95)}
def post_shaft(side,which,sgn):
    s0=sgn if side=='D' else -sgn
    a,b,d=SHAFT_D[(which,s0)]
    if side=='I': a,b=-b,-a
    return a,b,np.array(POSTS[which]),d
def eye(m):
    res=[]
    for x in np.arange(m.bounds[0,0]+0.02,m.bounds[1,0],0.05):
        for c,d in _loops_x(m,x):
            if 2.2<d<2.7: res.append((x,c,d))
    # take the cluster with most hits (eye ring)
    cs=np.array([c[1:] for _,c,_ in res]); key=np.round(cs).astype(int)
    u,inv,cnt=np.unique(key,axis=0,return_inverse=True,return_counts=True); k=cnt.argmax()
    sel=[r for r,i in zip(res,inv.ravel()) if i==k]
    xa=[a for a,_,_ in sel]; return min(xa),max(xa),np.mean([c for _,c,_ in sel],0),np.median([d for *_,d in sel])
@functools.lru_cache(None)
def reg(side,name):
    m=trimesh.load(D+f'{side}_{name}.stl')
    x0,x1,c,d=eye(m)
    sgn=-1 if (x0+x1)/2<m.bounds.mean(0)[0] else 1   # eye at low-x end -> post on -x side
    p0,p1,pc,pd=post_shaft(side,STRAPS[name],sgn)
    t=np.array([(p0+p1)/2-(x0+x1)/2, pc[0]-c[1], pc[1]-c[2]])
    return t,dict(eye_d=round(float(d),2),eye_len=round(x1-x0,2),shaft_d=round(float(pd),2),shaft_len=round(abs(p1-p0),2),side_sign=sgn)
@functools.lru_cache(None)
def footbed_reg(side):
    F=trimesh.load(D+f'{side}_FOOTBED_TPU.stl'); B=base(side)
    s=F.section([0,0,1],[0,0,F.bounds[0,2]+0.5]); pegs=np.array([e.mean(0)[:2] for e in s.discrete])
    sb=B.section([0,0,1],[0,0,4.3]); holes=np.array([e.mean(0)[:2] for e in sb.discrete if 2.9<np.ptp(e,0)[:2].max()<3.6])
    t2=holes.mean(0)-pegs.mean(0)
    import manifold3d as m3
    from sb70 import load_side
    mf=lambda t: m3.Manifold(m3.Mesh(vert_properties=np.asarray(t.vertices,np.float32),tri_verts=np.asarray(t.faces,np.uint32)))
    Bm=mf(B); Sm=mf(load_side(side)['PETG_SUELA_CERRADA_ENSAYO']); best=None
    for dz in np.arange(3.95,4.35,0.01):
        G=F.copy(); G.apply_translation([*t2,dz]); g=mf(G); a=(g^Bm).volume(); b=(g^Sm).volume()
        if best is None or a+b<best[0]: best=(a+b,dz,a,b)
    dz=best[1]
    return np.array([*t2,dz]),dict(peg_d=round(float(np.ptp(s.discrete[0],0)[:2].max()),2),hole_d=3.04,ov_base=round(best[2],3),ov_suela=round(best[3],3))
def part(side,name):
    m=trimesh.load(D+f'{side}_{name}.stl')
    t=footbed_reg(side)[0] if name=='FOOTBED_TPU' else reg(side,name)[0]
    m.apply_translation(t); return m
def binding(side):
    out={'BASE_PETG_SB71':base(side).copy(),'FOOTBED_TPU':part(side,'FOOTBED_TPU')}
    for k in STRAPS: out[k]=part(side,k)
    return out
