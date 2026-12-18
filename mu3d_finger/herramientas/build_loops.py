import sys,json,os; sys.path.insert(0,'tools')
from sb70 import *; from qa import qa; import numpy as np
from scipy.ndimage import gaussian_filter1d
side=sys.argv[1]; TH=0.9; EXT=0.8; PAT_D=0.8; PAT_H=0.6; HOLE_D=0.9; HOLE_H=0.7
d=load_side(side); car=d['TPU_CARCASA_8_CUERPOS_REFERENCIA']
Um=mf.Manifold.batch_boolean([to_mf(b.vertices,b.faces) for b in car.split(only_watertight=False)],mf.OpType.Add)
U=trimesh.Trimesh(*from_mf(Um)); pq=trimesh.proximity.ProximityQuery(U)
def surf(p):
    cp,dist,fi=pq.on_surface(p[None])[0:3] if False else pq.on_surface(np.atleast_2d(p))
    n=U.face_normals[fi[0]]; return cp[0],n
def build(m,ext_free=0.0):
    c=m.vertices.mean(0); w,vec=np.linalg.eigh(np.cov((m.vertices-c).T)); ax=vec[:,2]
    s=(m.vertices-c)@ax; lo,hi=s.min(),s.max(); K=40
    ts=np.linspace(lo+0.2,hi-0.2,K); pts=[];gaps=[];wid=[]
    for t in ts:
        sel=m.vertices[np.abs(s-t)<0.25]
        if len(sel)<4: sel=m.vertices[np.argsort(np.abs(s-t))[:40]]
        sd=pq.signed_distance(sel); bot=float(np.clip((-sd).min(),0,None))
        cen=sel.mean(0); cp,n=surf(cen)
        pts.append(cp); gaps.append(bot if bot>0.25 else 0.0)
        side_ax=np.cross(n,ax); side_ax/=np.linalg.norm(side_ax); wid.append(np.ptp(sel@side_ax))
    pts=np.array(pts)
    coef=[np.polyfit(ts,pts[:,j],3) for j in range(3)]; pts=np.c_[[np.polyval(cf,ts) for cf in coef]].T
    pts=np.array([surf(p)[0] for p in pts])
    gaps=gaps_raw=np.array(gaps)
    gaps=gaps_raw.copy()
    W=float(np.percentile(wid,60))
    # which end is free (raised)?
    free_at_end=gaps[-5:].mean()>gaps[:5].mean()
    if not free_at_end: pts=pts[::-1]; gaps=gaps[::-1]
    # extend free end along tangent keeping the end height
    if ext_free>0:
        tg=pts[-1]-pts[-3]; tg/=np.linalg.norm(tg); n_end=int(np.ceil(ext_free/np.linalg.norm(pts[-1]-pts[-2])))
        for i in range(n_end):
            p=pts[-1]+tg*ext_free/n_end; cp,_=surf(p); pts=np.vstack([pts,cp]); gaps=np.r_[gaps,gaps[-1]]
    gaps=np.maximum.accumulate(gaps)          # monotone rise toward the free end (no bumps)
    gaps=gaussian_filter1d(gaps,2,mode='nearest'); gaps[gaps<0.05]=0
    P=pts
    rows=[]
    for i,p in enumerate(P):
        cp,n=surf(p)
        tg=P[min(i+1,len(P)-1)]-P[max(i-1,0)]; tg-=n*(tg@n); tg/=np.linalg.norm(tg)
        b=np.cross(n,tg)
        base=cp+n*(gaps[i]+0.03)
        rows.append((base,n,b,tg))
    # cross-section: rectangle W x TH with 0.15 mm chamfer, ends rounded in plan (radius 0.6)
    ch=0.15; prof=np.array([[-W/2+ch,0],[W/2-ch,0],[W/2,ch],[W/2,TH-ch],[W/2-ch,TH],[-W/2+ch,TH],[-W/2,TH-ch],[-W/2,ch]])
    V=[];F=[]; R=min(0.6,W/2-0.05); L=len(rows)
    arc=np.r_[0,np.cumsum([np.linalg.norm(rows[i+1][0]-rows[i][0]) for i in range(L-1)])]; Ltot=arc[-1]
    for i,(base,n,b,tg) in enumerate(rows):
        # plan rounding: shrink width near ends
        de=min(arc[i],Ltot-arc[i]); sc=1.0 if de>=R else np.sqrt(max(1-((R-de)/R)**2,0.05))
        for (x,y) in prof: V.append(base+b*x*sc*1.0+n*y)
    np_=len(prof)
    for i in range(L-1):
        for j in range(np_):
            a=i*np_+j; bb=i*np_+(j+1)%np_; c2=(i+1)*np_+(j+1)%np_; d2=(i+1)*np_+j
            F+= [[a,bb,c2],[a,c2,d2]]
    # caps
    c0=len(V); V.append(np.mean(V[:np_],axis=0)); c1=len(V); V.append(np.mean(V[(L-1)*np_:L*np_],axis=0))
    for j in range(np_):
        F.append([c0,(j+1)%np_,j]); F.append([c1,(L-1)*np_+j,(L-1)*np_+(j+1)%np_])
    V=np.array(V); segs=[mf.Manifold.hull_points(np.vstack([V[i*np_:(i+1)*np_],V[(i+1)*np_:(i+2)*np_]])) for i in range(L-1)]
    Sm=mf.Manifold.batch_boolean(segs,mf.OpType.Add); S=trimesh.Trimesh(*from_mf(Sm))
    # patita: under the attached end (first quarter), pointing into the shell
    k=max(1,L//6); base,n,b,tg=rows[k]
    pat=trimesh.creation.cylinder(radius=PAT_D/2,height=PAT_H+0.1,sections=24); pat.apply_translation([0,0,-(PAT_H+0.1)/2+0.1])
    Rm=trimesh.geometry.align_vectors([0,0,1],n); pat.apply_transform(Rm); pat.apply_translation(base)
    hole=trimesh.creation.cylinder(radius=HOLE_D/2,height=HOLE_H+0.2,sections=24); hole.apply_translation([0,0,-(HOLE_H+0.2)/2+0.2]); hole.apply_transform(Rm); hole.apply_translation(base)
    piece=to_mf(S.vertices,S.faces)+to_mf(pat.vertices,pat.faces)
    return piece,to_mf(hole.vertices,hole.faces),dict(width=round(W,2),thick=TH,length=round(float(Ltot),2),max_gap=round(float(gaps.max()),2),free_end_raised=bool(free_at_end))
out=f'CANDIDATOS/SB70C2_{side}'; rep={}; holes=[]
for k in [k for k in d if 'PRESILLA' in k or 'CORREA' in k]:
    m=d[k]; piece,hole,info=build(m,EXT if 'PRESILLA' in k else 0.0)
    V,F=from_mf(piece); t=trimesh.Trimesh(V,F)
    nm=k.replace('SUPERFICIAL_SB19','LISA_SB70C2').replace('ANCLAJES_SB18','LISA_SB70C2')
    t.export(f'{out}/{side}_{nm}.stl'); holes.append(hole)
    info.update(old_vol=round(m.volume,2),new_vol=round(t.volume,2),inter_shell_excl_patita=None,qa={kk:v for kk,v in qa(V,F).items() if kk in ('watertight','bodies','self_intersecting_faces','volume')})
    rep[k]=info; print(nm,json.dumps(info),flush=True)
# shell with locating holes
shell=trimesh.load(f'{out}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2.stl')
Sm=to_mf(shell.vertices,shell.faces)-mf.Manifold.batch_boolean(holes,mf.OpType.Add)
V,F=from_mf(Sm); trimesh.Trimesh(V,F).export(f'{out}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2_AGUJEROS_PATITAS.stl')
rep['carcasa_con_agujeros']={kk:v for kk,v in qa(V,F).items() if kk in ('watertight','bodies','self_intersecting_faces','volume')}
# interference new pieces (sin patita) vs shell with holes
for k in [k for k in d if 'PRESILLA' in k or 'CORREA' in k]:
    nm=k.replace('SUPERFICIAL_SB19','LISA_SB70C2').replace('ANCLAJES_SB18','LISA_SB70C2'); t=trimesh.load(f'{out}/{side}_{nm}.stl')
    rep[k]['interferencia_con_carcasa_mm3']=round((to_mf(t.vertices,t.faces)^Sm).volume(),4)
print(json.dumps({k:v.get('interferencia_con_carcasa_mm3') for k,v in rep.items() if isinstance(v,dict)}))
print(rep['carcasa_con_agujeros'])
json.dump(rep,open(f'{out}/QA_PRESILLAS_CORREAS_LISAS_{side}.json','w'),indent=1,default=float)
