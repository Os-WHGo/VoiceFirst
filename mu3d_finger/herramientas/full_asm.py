import sys,json,glob; sys.path.insert(0,'tools')
import numpy as np, trimesh, mu3mf, functools
from geo import *
from sb_bind_asm import binding, base as sb_base
from sb_fit_tests import boot as sb_boot, mf, ov
FI='FUENTES_INTACTAS/01_FUENTES_CANONICAS/'
def Rz(a):
    c,s=np.cos(a),np.sin(a); M=np.eye(4); M[:2,:2]=[[c,-s],[s,c]]; return M
def T4(t): M=np.eye(4); M[:3,3]=t; return M
# ---------------- snowboard ----------------
@functools.lru_cache(None)
def board(code='SB01'):
    out,_,_=mu3mf.world_meshes(glob.glob(FI+f'SNOWBOARD/MU_SB78_4_TABLAS_LOGO_CORREGIDO/{code}_*.3mf')[0])
    return [(m['name'],trimesh.Trimesh(m['V'],m['F'])) for m in out]
def cfit(P):
    A=np.c_[2*P,np.ones(len(P))]; b=(P**2).sum(1); c=np.linalg.lstsq(A,b,rcond=None)[0]; return c[:2]
def board_holes(code='SB01'):
    T=trimesh.util.concatenate([m for _,m in board(code)])
    s=T.section([0,0,1],[0,0,3.5]); hs=[]
    for e in s.discrete:
        d=np.ptp(e,0)[:2]
        if 2.6<d.max()<3.0 and d.min()>2.6: hs.append(cfit(e[:,:2]))
    hs=np.array(sorted(hs,key=lambda p:p[0]))
    # hole bottom
    l,_,_=T.ray.intersects_location([[*hs[0],20]],[[0,0,-1]]); zs=sorted(l[:,2])
    top=4.75; bottom=[z for z in zs if z<top-0.1][-1]
    d=np.ptp(s.discrete[0],0)
    return hs,top,bottom
def tetons(side):
    B=sb_base(side); s=B.section([0,0,1],[0,0,2.3])
    return np.array([cfit(e[:,:2]) for e in s.discrete])
def sb_pose(side,code='SB01'):
    hs,top,bot=board_holes(code); pair=hs[:2] if side=='D' else hs[2:]
    t=tetons(side); best=None
    for perm in [(0,1),(1,0)]:
        a=t[perm[0]]; b=t[perm[1]]; va=b-a; vh=pair[1]-pair[0]
        ang=np.arctan2(vh[1],vh[0])-np.arctan2(va[1],va[0]); ang=(ang+np.pi)%(2*np.pi)-np.pi
        if best is None or abs(ang)<abs(best[0]): best=(ang,a,b,pair)
    ang,a,b,pair=best
    R=Rz(ang); mid_t=(a+b)/2; mid_h=pair.mean(0)
    rt=(R[:2,:2]@mid_t)
    M=T4([mid_h[0]-rt[0],mid_h[1]-rt[1],top-2.92])@R
    info=dict(angulo_deg=round(np.degrees(ang),2),centro=mid_h.round(2).tolist(),dist_tetones=round(float(np.linalg.norm(b-a)),2),dist_agujeros=round(float(np.linalg.norm(pair[1]-pair[0])),2),
              fondo_agujero=round(bot,2),punta_teton=round(1.73+top-2.92,2))
    return M,info
def sb_assembly(code='SB01'):
    parts=[]
    for side in 'DI':
        M,info=sb_pose(side,code)
        b=binding(side); bt=sb_boot(side)
        for k,m in b.items(): mm=m.copy(); mm.apply_transform(M); parts.append((side,'binding',k,mm))
        for k,m in bt.items(): mm=m.copy(); mm.apply_transform(M); parts.append((side,'bota',k,mm))
    return parts
# ---------------- ski ----------------
from ski_asm import load_ski, tal_pose
from ski_parts import load as ski_load
@functools.lru_cache(None)
def skis(code='10'):
    out,_,_=mu3mf.world_meshes(FI+f'ESQUI/MB42_{code}_CENTRADO.3mf')
    ms=[(m['name'],trimesh.Trimesh(m['V'],m['F'])) for m in out]
    return ms[:4],ms[4:]   # first ski y~148, second y~112
def ski_holes(ski):
    T=trimesh.util.concatenate([m for _,m in ski]); s=T.section([0,0,1],[0,0,7.2])
    hs=np.array(sorted([cfit(e[:,:2]) for e in s.discrete if 2.6<np.ptp(e,0)[:2].max()<3.0],key=lambda p:p[0]))
    return hs
def ski_boot(side):
    d=ski_load(side)
    out={'Carcasa':trimesh.load(f'work/ski_{side}/Carcasa_final.stl'),'Suela':trimesh.load(f'work/ski_{side}/Suela_final.stl')}
    for i,b in enumerate(d['B']): out[f'Hebilla {i+1}']=b
    out['Correa velcro']=d['strap']; return out
def ski_binding(theta=35):
    base,tal,hb,pins=load_ski()
    B=trimesh.Trimesh(base['V'],base['F'])
    Tt=trimesh.Trimesh(tal['V'],tal['F']); Tt.apply_transform(tal_pose(hb,tal['hole'],theta,'A'))
    p=pins['Pasador 1.75 - 1']; P=trimesh.Trimesh(p['V'],p['F'])
    c=P.bounds.mean(0); P.apply_translation(-c); P.apply_transform(trimesh.transformations.rotation_matrix(np.pi/2,[0,0,1])); P.apply_translation(hb)
    return {'Base MB42':B,'Talonera MB42':Tt,'Pasador 1,75':P},hb
def ski_assembly(code='10',theta=35):
    s1,s2=skis(code); parts=[]
    for side,ski in (('D',s1),('I',s2)):
        hs=ski_holes(ski); t=np.array([(hs[0][0]+17.5+hs[1][0]-20.0)/2,(hs[0][1]+hs[1][1])/2,8.26+3.0])
        bnd,_=ski_binding(theta); bt=ski_boot(side)
        for k,m in bnd.items(): mm=m.copy(); mm.apply_translation(t); parts.append((side,'binding',k,mm))
        for k,m in bt.items(): mm=m.copy(); mm.apply_translation(t); parts.append((side,'bota',k,mm))
    return parts
