import sys; sys.path.insert(0,'tools')
import mu3mf, numpy as np, trimesh
from geo import *
FI='FUENTES_INTACTAS/'
def load_ski():
    out,_,_=mu3mf.world_meshes(FI+'01_FUENTES_CANONICAS/ESQUI/MB42_FIJACIONES_Y_PASADORES_PETG.3mf')
    g={m['name']:m for m in out}
    T_base=Tr([-65.3934694,-80.0,-4.2])            # MB42 bed -> MB19 assembly frame (verified 0.0001 mm)
    hb=apply(T_base,np.array([[37.40,80.0,11.25]]))[0]
    ht=np.array([34.59,137.0,2.907])               # talonera hole (bed)
    base=dict(V=apply(T_base,g['Base 1']['V']),F=g['Base 1']['F'])
    tal=dict(V=g['Talonera 1']['V'],F=g['Talonera 1']['F'],hole=ht)
    pins={k:g[k] for k in g if k.startswith('Pasador')}
    return base,tal,hb,pins
def tal_pose(hb,ht,theta_deg,orientation='A'):
    R=Ry(np.pi) if orientation=='A' else Rx(np.pi)
    return Tr(hb)@Ry(np.radians(theta_deg))@R@Tr(-ht)
def load_boot(path,parent,offset):
    out,_,_=mu3mf.world_meshes(path)
    parts={}
    for m in out:
        if m['parent']==parent: parts[m['name']]=dict(V=m['V']-np.array(offset),F=m['F'])
    return parts
