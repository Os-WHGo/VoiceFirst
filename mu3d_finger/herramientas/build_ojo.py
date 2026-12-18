# SB70 presillas segun dibujo IMG_5552: cola plana pegada + ojito cerrado redondeado con hoyito
# para el cordon (eje del hoyito tangente a la bota, perpendicular a la cola). Patita oculta abajo.
import sys,json; sys.path.insert(0,'tools')
from sb70 import *; from qa import qa; import numpy as np
import manifold3d as mf
from shapely.geometry import Polygon,Point,box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
from scipy.interpolate import NearestNDInterpolator
side=sys.argv[1]
TT=1.1; WALL=0.75; BORE=1.8; EXT=0.8; CLR=0.02; PAT_D=0.8; PAT_H=0.6; HOLE_D=0.9; HOLE_H=0.7; LACE=1.5
FAST='fast' in sys.argv; sys.argv=[a for a in sys.argv if a!='fast']
DBG=len(sys.argv)>2
LMED=6.6   # presillas del medio (06-09): alargadas por el extremo pegado, un poco mas cortas que las de afuera (puntera 7.6, empeine 10.9)
out=f'CANDIDATOS/SB70C2_{side}'
d=load_side(side)
shell=trimesh.load(f'{out}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2.stl')
pq=trimesh.proximity.ProximityQuery(shell); RI=shell.ray
def B(f,P,n=1200): return [f(P[i:i+n]) for i in range(0,len(P),n)]
def sdist(P): return np.concatenate(B(pq.signed_distance,P))
def onsurf(P):
    r=B(pq.on_surface,P); return np.vstack([a[0] for a in r]),np.concatenate([a[2] for a in r])

def profile(L):
    Ro=BORE/2+WALL; cx=L-Ro; cy=Ro
    tail=box(0,0,cx,TT); eye=Point(cx,cy).buffer(Ro,64)
    p=unary_union([tail,eye]).buffer(0.9,64).buffer(-0.9,64)          # cuello suave tipo gota
    p=p.intersection(box(-1,0,L+1,10)).buffer(-0.25,32).buffer(0.25,32)  # base plana, cantos redondeados
    p=p.difference(Point(cx,cy).buffer(BORE/2,64))
    return orient(p,1.0),(cx,cy)

def build(k,m,Lt,al=None,probe=False):
    V=m.vertices; c=V.mean(0)
    cp,fi=onsurf(V[::max(1,len(V)//1500)]); N=shell.face_normals[fi].mean(0); N/=np.linalg.norm(N)
    X=V-c; X-=np.outer(X@N,N); w,vec=np.linalg.eigh(np.cov(X.T)); e1=vec[:,2]; e1-=N*(e1@N); e1/=np.linalg.norm(e1); e2=np.cross(N,e1)
    P2=lambda P:np.c_[(P-c)@e1,(P-c)@e2]
    sd=sdist(V); outv=sd<0.05; p2=P2(V)
    tri=[Polygon(t) for t in p2[m.faces[outv[m.faces].any(1)]] if Polygon(t).area>1e-7]
    fp=unary_union([t.buffer(0.01) for t in tri]).buffer(-0.3).buffer(0.3)
    if fp.geom_type!='Polygon': fp=max(fp.geoms,key=lambda g:g.area)
    gap=np.clip(-sd,0,None); xs=p2[:,0]; lo=outv&(xs<np.percentile(xs,15)); hi=outv&(xs>np.percentile(xs,85))
    ex=np.array(fp.exterior.coords)
    A=ex[np.argmin(ex[:,0])] if np.median(gap[lo])<=np.median(gap[hi]) else ex[np.argmax(ex[:,0])]
    Fp=ex[np.argmax(np.linalg.norm(ex-A,axis=1))]; Lf=float(np.linalg.norm(Fp-A))
    # linea central (curva en planta) por tramos de distancia a A, ajuste cuadratico
    t=np.linalg.norm(p2-A,axis=1); nb=max(8,int(Lf/0.3)); ed=np.linspace(0,Lf,nb+1); tc=[];cc=[]
    for i in range(nb):
        s=outv&(t>=ed[i])&(t<ed[i+1])
        if s.sum()>3: tc.append(0.5*(ed[i]+ed[i+1])); cc.append(p2[s].mean(0))
    tc=np.array(tc); cc=np.array(cc); deg=2 if Lf>6 else 1
    cf=[np.polyfit(tc,cc[:,j],deg) for j in range(2)]
    ext=max(0.0,Lt-Lf) if Lt else 0.0
    tt=np.linspace(-ext,Lf,400); C=np.c_[np.polyval(cf[0],tt),np.polyval(cf[1],tt)]
    arc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]
    L=float(arc[-1]); L0=float(L-arc[np.searchsorted(tt,0.0)])
    Ro=BORE/2+WALL
    if probe:                                   # ojo original (centro) y direccion cola->ojo, en 3D
        E2=np.array([np.interp(L-Ro,arc,C[:,0]),np.interp(L-Ro,arc,C[:,1])]); dv=C[-1]-C[-12]; dv/=np.linalg.norm(dv)
        hE=NearestNDInterpolator(P2(cp),(cp-c)@N)(E2[None])[0]
        return dict(E3=c+E2[0]*e1+E2[1]*e2+N*hE,d3=dv[0]*e1+dv[1]*e2,N=N,c=c)
    if al is not None:                          # cola recta, perpendicular al borde, ojo sobre la linea comun
        L=float(Lt if Lt else L0)
        E2=P2(al['E3'][None])[0]; d2=np.array([al['d3']@e1,al['d3']@e2]); d2/=np.linalg.norm(d2)
        arc=np.linspace(0,L,400); C=E2[None]+d2[None]*(arc-(L-Ro))[:,None]
    W=float(fp.area/Lf); W=max(W,1.6)
    def cen(s):
        x=np.interp(s,arc,C[:,0]); y=np.interp(s,arc,C[:,1]); ds=1e-3
        x2=np.interp(s+ds,arc,C[:,0]); y2=np.interp(s+ds,arc,C[:,1]); x1=np.interp(s-ds,arc,C[:,0]); y1=np.interp(s-ds,arc,C[:,1])
        tg=np.c_[x2-x1,y2-y1]; tg/=np.linalg.norm(tg,axis=1)[:,None]; return np.c_[x,y],np.c_[-tg[:,1],tg[:,0]]
    # solido en coordenadas locales (s, y=altura, x=ancho)
    prof,(ecx,ecy)=profile(L)
    polys=[np.array(prof.exterior.coords)[:-1]]+[np.array(r.coords)[:-1] for r in prof.interiors]
    S=mf.CrossSection(polys).extrude(W).translate([0,0,-W/2])                    # (s,y,x)
    R=W/2*0.9
    S=S.refine_to_length(0.15)                                                   # sin booleana: punta redondeada por escala en x
    mesh=S.to_mesh(); LV=np.array(mesh.vert_properties)[:,:3]; LF=np.array(mesh.tri_verts)
    # altura de superficie bajo cada (s,x)
    ref=NearestNDInterpolator(P2(cp),(cp-c)@N)
    TILT=[0.0]
    def warp(LV,smooth=False):
        sc=np.sqrt(np.clip(1-((R-np.clip(LV[:,0],0,R))/R)**2,0.12,1)); sc[LV[:,0]>=R]=1
        cxy,nrm=cen(LV[:,0]); q=cxy+nrm*(LV[:,2]*sc)[:,None]
        h=ref(q); O=c+q[:,0:1]*e1+q[:,1:2]*e2+N*(h+3.0)[:,None]
        loc,ir,_=RI.intersects_location(O,np.tile(-N,(len(q),1)),multiple_hits=True)
        hh=np.full(len(q),np.nan); z=(loc-c)@N
        order=np.lexsort((-z,ir)); ir=ir[order]; z=z[order]
        first=np.r_[True,ir[1:]!=ir[:-1]]; hh[ir[first]]=z[first]          # superficie mas alta bajo el punto
        miss=np.isnan(hh); hh[miss]=h[miss]
        if smooth:                                                           # puentea ranuras, nunca penetra
            from scipy.spatial import cKDTree
            tr=cKDTree(q); nb=tr.query_ball_point(q,0.35)
            mx=np.array([hh[n].max() for n in nb])                       # dilatacion: cubre resaltes
            for _ in range(3): mx=np.array([mx[n].mean() for n in nb])   # suavizado
            hh=np.maximum(mx,hh)
            # ojito rigido: desde el inicio del cuello la altura sigue el plano de la cola (no se dobla con la bota)
            sf=ecx-Ro-0.6; tail=LV[:,0]<=sf; eye=~tail
            if eye.any() and tail.sum()>10:
                ip=NearestNDInterpolator(np.c_[LV[tail,0],LV[tail,2]],hh[tail])
                ctr_=tail&(np.abs(LV[:,2])<0.4)&(LV[:,0]>sf-1.5)
                g=np.polyfit(LV[ctr_,0],hh[ctr_],1)[0] if ctr_.sum()>4 else 0.0
                g=float(np.clip(g,-0.15,0.15))
                h0=ip(np.c_[np.full(eye.sum(),sf),LV[eye,2]]); ds_=LV[eye,0]-sf; far=ds_>0.2
                gn=max(g,float(np.max((hh[eye][far]-h0[far])/ds_[far]))) if far.any() else g
                TILT[0]=float(np.arctan(min(gn,0.8))-np.arctan(g))+0.02 if gn>g else 0.0   # giro rigido extra del ojo (se aplica despues)
                hh[eye]=h0+g*ds_
        return c+q[:,0:1]*e1+q[:,1:2]*e2+N*(hh+CLR+LV[:,1])[:,None],int(miss.sum()),hh
    uq,inv=np.unique(np.round(LV[:,[0,2]],6),axis=0,return_inverse=True)
    W3,miss,hS=warp(np.c_[uq[:,0],np.zeros(len(uq)),uq[:,1]],smooth=True); base3=W3[inv]
    fieldS=NearestNDInterpolator(uq,hS)
    def place(LV):                      # misma deformacion que la pieza (campo suavizado), x fuera del ancho = borde
        sc=np.sqrt(np.clip(1-((R-np.clip(LV[:,0],0,R))/R)**2,0.12,1)); sc[LV[:,0]>=R]=1
        cxy,nrm=cen(LV[:,0]); q=cxy+nrm*(LV[:,2]*sc)[:,None]
        hh=fieldS(np.c_[LV[:,0],np.clip(LV[:,2],-W/2,W/2)])
        return c+q[:,0:1]*e1+q[:,1:2]*e2+N*(hh+CLR+LV[:,1])[:,None]
    NV=base3+N*LV[:,1:2]
    sf=ecx-Ro-0.6
    cxy0,nr0=cen(np.array([sf])); tg0=np.array([nr0[0,1],-nr0[0,0]]); T3=tg0[0]*e1+tg0[1]*e2; T3-=N*(T3@N); T3/=np.linalg.norm(T3)
    ax=np.cross(T3,N); ax/=np.linalg.norm(ax)
    P0=c+cxy0[0,0]*e1+cxy0[0,1]*e2+N*(fieldS(np.array([[sf,0.0]]))[0]+CLR)
    def rot_eye(P,sv):
        th=TILT[0]*np.clip((sv-sf)/0.6,0,1)**2*(3-2*np.clip((sv-sf)/0.6,0,1))
        v=P-P0; ct=np.cos(th)[:,None]; st=np.sin(th)[:,None]
        return P0+v*ct+np.cross(ax[None],v)*st+ax[None]*(v@ax)[:,None]*(1-ct)
    NV=rot_eye(NV,LV[:,0])
    if trimesh.Trimesh(NV,LF,process=False).volume<0: LF=LF[:,::-1]
    piece=to_mf(NV,LF)
    if DBG: np.save(f'work/dbg_{k[:6]}.npy',dict(LV=LV,LF=LF,NV=NV),allow_pickle=True)
    # patita bajo la cola: punto con carcasa mas gruesa
    Rm=trimesh.geometry.align_vectors([0,0,1],N); cand=[]
    for sp in np.linspace(0.5,max(0.6,ecx-BORE/2-WALL-0.2),12):
        pr,_,hr=warp(np.array([[sp,0,0.]])); pr=pr[0]-N*CLR
        loc2,_,_=RI.intersects_location((pr-N*0.05)[None],-N[None]); dd=np.sort((pr-loc2)@N); wl=float(dd[dd>0.05][0]) if (dd>0.05).any() else 9.0
        cand.append((wl,sp,pr))
    ok=[c_ for c_ in cand if c_[0]>=1.2]
    best=min(ok,key=lambda c_:abs(c_[1]-1.0)) if ok else max(cand,key=lambda c_:c_[0])
    wall,sp,pr=best; ps_=place(np.array([[sp,0,0.]]))[0]-N*CLR        # pr=superficie real, ps_=fondo de la pieza
    hole_h=HOLE_H if wall>HOLE_H+0.35 else max(0.0,wall-0.45); pat_h=max(0.0,hole_h-0.1)
    top=(ps_-pr)@N+CLR+0.1                                              # sube hasta dentro de la pieza
    hgt=top+pat_h
    pat=trimesh.creation.cylinder(radius=PAT_D/2,height=hgt,sections=24); pat.apply_translation([0,0,-hgt/2+top]); pat.apply_transform(Rm); pat.apply_translation(pr)
    hole=trimesh.creation.cylinder(radius=HOLE_D/2,height=hole_h+0.2,sections=24); hole.apply_translation([0,0,-(hole_h+0.2)/2+0.2]); hole.apply_transform(Rm); hole.apply_translation(pr)
    if hole_h<0.3:                                                      # carcasa demasiado delgada: sin patita ni agujero
        pat=None; hole=trimesh.creation.box([1e-3]*3); hole.apply_translation(pr+N*5)
    if pat is not None: piece=piece+to_mf(pat.vertices,pat.faces)
    # limpieza: remallado por numero de vueltas (elimina autointersecciones del warp) + decimado suave
    from wn_remesh import wn_remesh
    import pymeshlab
    tm=trimesh.Trimesh(*from_mf(piece)) if FAST else wn_remesh(trimesh.Trimesh(*from_mf(piece)),h=0.03)
    parts=sorted(tm.split(only_watertight=False),key=lambda p:-abs(p.volume)); tm=parts[0]
    crumbs=round(float(sum(abs(p.volume) for p in parts[1:])),4)
    piece=to_mf(tm.vertices,tm.faces).simplify(0.006)
    # cordon de prueba Ø1.5 por el hoyito (para comprobar paso libre)
    xs_=np.linspace(-W/2-2.5,W/2+2.5,60); ang=np.linspace(0,2*np.pi,24,endpoint=False)
    ring=np.array([[ecx+LACE/2*np.cos(a),ecy+LACE/2*np.sin(a),x] for x in xs_ for a in ang])
    lace_pts=rot_eye(place(np.c_[ring[:,0],np.zeros(len(ring)),ring[:,2]])+N*ring[:,1:2],ring[:,0])
    lace_in_shell=int((sdist(lace_pts)>0).sum())
    info=dict(giro_ojo_grados=round(float(np.degrees(TILT[0])),1),dir_cola=np.round(e1*np.sign(((Fp-A)[0])),2).tolist(),largo_orig=round(L0,2),largo_nuevo=round(L,2),ancho=round(W,2),cola=TT,ojo_alto=round(2*(BORE/2+WALL),2),hoyito=BORE,pared_ojo=WALL,
              pared_carcasa_bajo_patita=round(wall,2),patita_s=round(float(sp),2),migas_eliminadas_mm3=crumbs,hueco_patita=round(hole_h,2),patita=round(pat_h,2),rayos_sin_golpe=miss,
              cordon_1_5_puntos_dentro_carcasa=lace_in_shell)
    return piece,to_mf(hole.vertices,hole.faces),info,lace_pts

rep={}; holes=[]; pieces={}; laces={}
# alineacion: por cada lado de la abertura, ojos sobre una linea recta y colas paralelas perpendiculares a ella
KS=[k for k in d if 'PRESILLA' in k or 'CORREA' in k]
pr={k:build(k,d[k],None,probe=True) for k in KS}
AL={}
def edge_t(Ep,N_,dd):                       # borde (escalon) bajo el ojo, a lo largo de la cola, respecto al centro del ojo
    ts=np.linspace(-2,2,81); P=Ep[None]+dd[None]*ts[:,None]
    loc,ir,_=RI.intersects_location(P+N_*4,np.tile(-N_,(len(P),1)),multiple_hits=True); z=np.full(len(P),np.nan)
    for j in range(len(P)):
        s_=ir==j
        if s_.any(): z[j]=((loc[s_]-Ep)@N_).max()
    dz=np.diff(z); i=int(np.nanargmin(dz)); return float(0.5*(ts[i]+ts[i+1])),float(dz[i])
for sg in (-1,1):
    ks=[k for k in KS if np.sign(d[k].vertices.mean(0)[0])==sg]
    E=np.array([pr[k]['E3'] for k in ks]); m0=E.mean(0); _,_,vt=np.linalg.svd(E-m0); te=vt[0]
    ks=sorted(ks,key=lambda k:(pr[k]['E3']-m0)@te); tpos=np.array([(pr[k]['E3']-m0)@te for k in ks])
    tun=np.linspace(tpos[0],tpos[-1],len(ks))          # misma separacion entre una y otra
    for k,tu in zip(ks,tun):
        Ep=m0+te*tu; dd=np.cross(pr[k]['N'],te); dd/=np.linalg.norm(dd)
        if dd@pr[k]['d3']<0: dd=-dd
        et,step=edge_t(Ep,pr[k]['N'],dd); AL[k]=dict(Ep=Ep,dd=dd,edge=et,step=step)
    off=float(np.mean([-AL[k]['edge'] for k in ks]))   # salida del ojo respecto al borde: igual para todas (media = minimo movimiento)
    for k in ks:
        a=AL[k]; E3=a['Ep']+a['dd']*(a['edge']+off)
        AL[k]=dict(E3=E3,d3=a['dd'],desvio_ojo_mm=round(float(np.linalg.norm(E3-pr[k]['E3'])),2),
                   giro_grados=round(float(np.degrees(np.arccos(np.clip(a['dd']@pr[k]['d3'],-1,1)))),1),
                   borde_escalon_mm=round(-a['step'],2),ojo_sobre_borde_mm=round(off,2),separacion_mm=round(float(tun[1]-tun[0]),2))
    print('lado',sg,{k[4:6]:(AL[k]['desvio_ojo_mm'],AL[k]['giro_grados'],AL[k]['borde_escalon_mm'],AL[k]['ojo_sobre_borde_mm'],AL[k]['separacion_mm']) for k in ks},flush=True)
for k in [k for k in d if ('PRESILLA' in k or 'CORREA' in k) and (not DBG or k.startswith(sys.argv[2]))]:
    piece,hole,info,lp=build(k,d[k],LMED if 'PRESILLA' in k else None,al=AL[k])
    info.update({kk:v for kk,v in AL[k].items() if kk not in ('E3','d3')})
    n=k.split('_')[1]; nm=f'PETG_PRESILLA_{n}_OJO_SB70C2'
    pieces[k]=(nm,piece); holes.append(hole); rep[k]=info; laces[k]=lp; print(nm,json.dumps(info),flush=True)
Sm=to_mf(shell.vertices,shell.faces)-mf.Manifold.batch_boolean(holes,mf.OpType.Add)
V,F=from_mf(Sm); trimesh.Trimesh(V,F).export(f'{out}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2_AGUJEROS_PATITAS.stl')
rep['carcasa_con_agujeros']={kk:v for kk,v in qa(V,F).items() if kk in ('watertight','bodies','self_intersecting_faces','volume')}
others=[trimesh.load(f'{out}/{side}_PETG_PANEL_0{i}_BORDES_SB70C2.stl') for i in (4,5)]
oth=mf.Manifold.batch_boolean([to_mf(o.vertices,o.faces) for o in others],mf.OpType.Add)
allp=list(pieces.items())
for i,(k,(nm,piece)) in enumerate(allp):
    V,F=from_mf(piece); tm=trimesh.Trimesh(V,F); tm.export(f'{out}/{side}_{nm}.stl')
    inter_p=sum((piece^q).volume() for j,(_,(_,q)) in enumerate(allp) if j!=i)
    lace_in_pieces=sum(int(trimesh.Trimesh(*from_mf(q)).contains(laces[k]).sum()) for _,(_,q) in allp)
    rep[k].update(vol_orig=round(d[k].volume,2),vol_nuevo=round(piece.volume(),2),interferencia_carcasa_mm3=round((piece^Sm).volume(),4),
                  interferencia_otras_presillas_mm3=round(inter_p,4),interferencia_placas_petg_mm3=round((piece^oth).volume(),4),
                  cordon_1_5_puntos_dentro_piezas=lace_in_pieces,
                  qa={kk:v for kk,v in qa(V,F).items() if kk in ('watertight','bodies','self_intersecting_faces')})
    print(nm,{kk:rep[k][kk] for kk in ('interferencia_carcasa_mm3','interferencia_otras_presillas_mm3','interferencia_placas_petg_mm3','cordon_1_5_puntos_dentro_piezas','qa')},flush=True)
np.save(f'work/laces_{side}.npy',np.array([laces[k] for k in pieces]),allow_pickle=True)
print(rep['carcasa_con_agujeros'])
json.dump(rep,open(f'{out}/QA_PRESILLAS_OJO_{side}.json','w'),indent=1,default=float)
