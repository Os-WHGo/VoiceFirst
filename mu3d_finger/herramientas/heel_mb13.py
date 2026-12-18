import sys,json; sys.path.insert(0,'tools')
from ski_asm import *; import trimesh,numpy as np
H=FI+'03_REFERENCIAS_HISTORICAS/ESQUI/MU_Finger_Ski_MB19_Tripo_CAD/mecanica/'
base,tal,hb,_=load_ski()
B=to_mf(base['V'],base['F']); Tm=to_mf(tal['V'],tal['F'])
def L(f): t=trimesh.load(f,process=False); t.merge_vertices(digits_vertex=6); return to_mf(t.vertices,t.faces)
soles={'MB13 original (SUELA_PETG_D)':L(H+'SUELA_PETG_D.stl'),'Bota roja completa (FUENTE_CENTRADA)':L(H+'FUENTE_CENTRADA.stl')}
# MB40 sole in MB19 frame (registration found earlier: -80.005,-74.997,0)
bp=load_boot(FI+'01_FUENTES_CANONICAS/MU_FINGER_FUENTES_CONGELADAS_PRE_MUSE/PAQUETES_ORIGINALES/MB40_PAR_TPU_ROJO_PETG_NEGRO.3mf','Bota D',[80.005,74.997,0])
soles['MB40 suela']=to_mf(bp['Suela']['V'],bp['Suela']['F'])
res={}
for k,S in soles.items():
    r={}
    for dx in (0.0,0.85,2.0,3.0):
        Sx=S.translate((dx,0,0))
        row={'base':round((Sx^B).volume(),3)}
        for th in (0,30,35):
            T=mf_T(Tm,tal_pose(hb,tal['hole'],th,'A')); row[f'tal_{th}']=round((Sx^T).volume(),3)
        r[f'dx={dx}']=row
    res[k]=r; print(k,json.dumps(r),flush=True)
json.dump(res,open('work/heel_mb13_vs_mb40.json','w'),indent=1)
