# SB70 presillas/correas lisas v3: planta = huella original (sin anclajes), espesor 0.9,
# rampa suave monotona hasta el extremo libre, patita inferior oculta + agujero en carcasa.
import sys,json; sys.path.insert(0,'tools')
from sb70 import *; from qa import qa; import numpy as np
import manifold3d as mf
from shapely.geometry import Polygon,Point,LineString
from shapely.ops import unary_union
from scipy.ndimage import gaussian_filter1d
from scipy.interpolate import NearestNDInterpolator
side=sys.argv[1]; TH=0.9; EXT=0.8; CLR=0.02; PAT_D=0.8; PAT_H=0.6; HOLE_D=0.9; HOLE_H=0.7
out=f'CANDIDATOS/SB70C2_{side}'
d=load_side(side)
shell=trimesh.load(f'{out}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2.stl')
pq=trimesh.proximity.ProximityQuery(shell); RI=shell.ray
def sdist(P):
    return np.concatenate([pq.signed_distance(P[i:i+1200]) for i in range(0,len(P),1200)])
def onsurf(P):
    r=[pq.on_surface(P[i:i+1200]) for i in range(0,len(P),1200)]
    return np.vstack([a[0] for a in r]),np.concatenate([a[2] for a in r])
def hits(O,D):
    loc,ir,it=RI.intersects_location(O,D,multiple_hits=True); return loc,ir,it

def build(k,m,ext):
    V=m.vertices; c=V.mean(0)
    cp,fi=onsurf(V[::max(1,len(V)//1500)]); N=shell.face_normals[fi].mean(0); N/=np.linalg.norm(N)
    X=V-c; X-=np.outer(X@N,N); w,vec=np.linalg.eigh(np.cov(X.T)); e1=vec[:,2]; e1-=N*(e1@N); e1/=np.linalg.norm(e1); e2=np.cross(N,e1)
    P2=lambda P:np.c_[(P-c)@e1,(P-c)@e2]
    sd=sdist(V); out_v=sd<0.05          # vertices fuera (o en) la carcasa; sd>0 = dentro
    F=m.faces[out_v[m.faces].any(1)]
    tri=[Polygon(t) for t in P2(V)[F] if Polygon(t).area>1e-7]
    fp=unary_union([t.buffer(0.01) for t in tri])
    fp=fp.buffer(-0.3).buffer(0.3)       # quita pestañas de anclaje
    if fp.geom_type!='Polygon': fp=max(fp.geoms,key=lambda g:g.area)
    if 'PRESILLA' in k: fp=fp.convex_hull.buffer(-0.45).buffer(0.45)   # contorno limpio, sin muesca del escalón
    else: fp=fp.buffer(0.7).buffer(-0.7).buffer(-0.3).buffer(0.3)      # cierra muescas, conserva la curva
    if fp.geom_type!='Polygon': fp=max(fp.geoms,key=lambda g:g.area)
    fp=Polygon(fp.exterior).simplify(0.02)
    # gap (altura del fondo sobre la carcasa) por vertice exterior
    gap=np.clip(-sd,0,None); p2=P2(V)
    # extremo unido A = extremo del eje e1 con menor gap; libre F = opuesto
    xs=p2[:,0]; lo=xs<np.percentile(xs,15); hi=xs>np.percentile(xs,85)
    gl=np.median(gap[lo&out_v]) if (lo&out_v).any() else 0; gh=np.median(gap[hi&out_v]) if (hi&out_v).any() else 0
    ex=np.array(fp.exterior.coords)
    A=ex[np.argmin(ex[:,0])] if gl<=gh else ex[np.argmax(ex[:,0])]
    Fp=ex[np.argmax(np.linalg.norm(ex-A,axis=1))]
    # perfil 1D de gap vs distancia a A (fondo = minimo por tramo)
    t=np.linalg.norm(p2-A,axis=1); Lf=np.linalg.norm(Fp-A); nb=max(8,int(Lf/0.25))
    edges=np.linspace(0,Lf,nb+1); g=np.zeros(nb)
    for i in range(nb):
        s=out_v&(t>=edges[i])&(t<edges[i+1])
        g[i]=gap[s].min() if s.any() else (g[i-1] if i else 0)
    g[g<0.25]=0; g=np.maximum.accumulate(g); g=gaussian_filter1d(g,2,mode='nearest'); g[g<0.05]=0
    tc=0.5*(edges[1:]+edges[:-1])
    if ext>0:
        dv=(Fp-A)/Lf; fp=unary_union([Polygon(np.array(fp.exterior.coords)+dv*ext*i/10) for i in range(11)])
        fp=fp.buffer(0.05).buffer(-0.05); fp=Polygon(fp.exterior).simplify(0.02)
    gfun=lambda T:np.interp(T,tc,g)
    # prisma plano refinado, luego se deforma sobre la superficie
    from shapely.geometry.polygon import orient; fp=orient(fp,1.0); cs=mf.CrossSection([np.array(fp.exterior.coords)[:-1]])
    assert not cs.is_empty(), 'cs vacio'; pr=cs.extrude(1.0).refine_to_length(0.12)
    mesh=pr.to_mesh(); PV=np.array(mesh.vert_properties)[:,:3]; PF=np.array(mesh.tri_verts)
    # altura de superficie por (x,y): rayo a lo largo de -N, golpe mas cercano a la referencia
    ref=NearestNDInterpolator(P2(cp),(cp-c)@N)
    xy=np.unique(np.round(PV[:,:2],6),axis=0)
    O=c+xy[:,0:1]*e1+xy[:,1:2]*e2+N*6; Dd=np.tile(-N,(len(xy),1))
    loc,ir,_=hits(O,Dd); hgt=np.full(len(xy),np.nan); href=ref(xy)
    for j in range(len(xy)):
        s=ir==j
        if s.any():
            hh=(loc[s]-c)@N; hgt[j]=hh[np.argmin(np.abs(hh-href[j]))]
    miss=np.isnan(hgt); hgt[miss]=href[miss]
    key={tuple(v):i for i,v in enumerate(np.round(xy,6))}
    idx=np.array([key[tuple(v)] for v in np.round(PV[:,:2],6)])
    T=np.linalg.norm(PV[:,:2]-A,axis=1)
    zz=hgt[idx]+CLR+gfun(T)+PV[:,2]*TH
    NV=c+PV[:,0:1]*e1+PV[:,1:2]*e2+zz[:,None]*N
    piece=to_mf(NV,PF)
    # patita: 0.9 mm dentro desde A, en zona apoyada (gap 0)
    inner=fp.buffer(-0.55); q=LineString([A,Fp]).interpolate(min(1.0,0.35*Lf)); q=inner.exterior.interpolate(inner.exterior.project(q)) if not inner.contains(q) else q
    qx,qy=q.x,q.y; O=c+qx*e1+qy*e2+N*6; loc,ir,_=hits(O[None],-N[None]); hh=(loc-c)@N; h0=hh[np.argmin(np.abs(hh-ref([[qx,qy]])[0]))]
    base=c+qx*e1+qy*e2+N*(h0+CLR+gfun(np.hypot(qx-A[0],qy-A[1])))
    # espesor de carcasa bajo la patita
    loc2,ir2,_=hits((base-N*0.05)[None],-N[None]); dd=np.sort((base-loc2)@N); wall=float(dd[dd>0.05][0]) if (dd>0.05).any() else None
    hole_h=HOLE_H if (wall is None or wall>HOLE_H+0.35) else max(0.3,wall-0.35); pat_h=min(PAT_H,hole_h-0.1)
    Rm=trimesh.geometry.align_vectors([0,0,1],N)
    pat=trimesh.creation.cylinder(radius=PAT_D/2,height=pat_h+CLR+0.1,sections=24); pat.apply_translation([0,0,-(pat_h+CLR+0.1)/2+0.1]); pat.apply_transform(Rm); pat.apply_translation(base)
    hole=trimesh.creation.cylinder(radius=HOLE_D/2,height=hole_h+CLR+0.2,sections=24); hole.apply_translation([0,0,-(hole_h+CLR+0.2)/2+0.2+CLR]); hole.apply_transform(Rm); hole.apply_translation(base-N*CLR)
    piece=piece+to_mf(pat.vertices,pat.faces)
    info=dict(largo_planta_orig=round(float(Lf),2),largo_planta_nuevo=round(float(Lf+ext),2),ancho_planta=round(float(fp.area/(Lf+ext)),2),espesor=TH,
              gap_max=round(float(g.max()),2),pared_carcasa_bajo_patita=None if wall is None else round(wall,2),hueco_patita=round(hole_h,2),patita=round(pat_h,2),rayos_sin_golpe=int(miss.sum()))
    return piece,to_mf(hole.vertices,hole.faces),info

rep={}; holes=[]; pieces={}
for k in [k for k in d if 'PRESILLA' in k or 'CORREA' in k]:
    piece,hole,info=build(k,d[k],EXT if 'PRESILLA' in k else 0.0)
    nm=k.replace('SUPERFICIAL_SB19','LISA_SB70C2').replace('ANCLAJES_SB18','LISA_SB70C2')
    pieces[k]=(nm,piece); holes.append(hole); rep[k]=info; print(nm,json.dumps(info),flush=True)
Sm=to_mf(shell.vertices,shell.faces)-mf.Manifold.batch_boolean(holes,mf.OpType.Add)
V,F=from_mf(Sm); trimesh.Trimesh(V,F).export(f'{out}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2_AGUJEROS_PATITAS.stl')
rep['carcasa_con_agujeros']={kk:v for kk,v in qa(V,F).items() if kk in ('watertight','bodies','self_intersecting_faces','volume')}
for k,(nm,piece) in pieces.items():
    V,F=from_mf(piece); trimesh.Trimesh(V,F).export(f'{out}/{side}_{nm}.stl')
    rep[k].update(vol_orig=round(d[k].volume,2),vol_nuevo=round(piece.volume(),2),interferencia_carcasa_mm3=round((piece^Sm).volume(),4),
                  qa={kk:v for kk,v in qa(V,F).items() if kk in ('watertight','bodies','self_intersecting_faces')})
    print(k,rep[k]['interferencia_carcasa_mm3'],rep[k]['qa'],flush=True)
print(rep['carcasa_con_agujeros'])
json.dump(rep,open(f'{out}/QA_PRESILLAS_CORREAS_LISAS_{side}.json','w'),indent=1,default=float)
