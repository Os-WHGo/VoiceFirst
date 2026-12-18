import sys,json; sys.path.insert(0,'tools')
from mu3mf import world_meshes; import trimesh,numpy as np
H='FUENTES_INTACTAS/03_REFERENCIAS_HISTORICAS/ESQUI/MU_Finger_Ski_MB19_Tripo_CAD/mecanica/'
def L(f): t=trimesh.load(f,process=False); t.merge_vertices(digits_vertex=6); return t
src=L(H+'FUENTE_CENTRADA.stl'); sol0=L(H+'SUELA_PETG_D.stl')
B='FUENTES_INTACTAS/01_FUENTES_CANONICAS/MU_FINGER_FUENTES_CONGELADAS_PRE_MUSE/PAQUETES_ORIGINALES/MB40_PAR_TPU_ROJO_PETG_NEGRO.3mf'
C='FUENTES_INTACTAS/02_CANDIDATOS_Y_PRUEBAS/'
cands={'MB40 original':(B,'Bota D'),'MB40R6':(C+'MB40_R6_Botas_Trabajo/MB40R6_Bota_D_Centrado_exterior.3mf',''),
       'Codex asiento correa/talón':(C+'MU_MB40_CORREA_PETG_ASIENTO_DELGADO_ENSAYO/MB40_D_BOTA_ASIENTO_CORREA_CANDIDATA.3mf','')}
def bb(t): return t.bounds
res={'FUENTE_ROJA (MB19 FUENTE_CENTRADA)':dict(bbox=src.bounds.round(3).tolist(),size=(src.bounds[1]-src.bounds[0]).round(3).tolist())}
res['SUELA_MB13 (MB19 SUELA_PETG_D)']=dict(bbox=sol0.bounds.round(3).tolist(),size=(sol0.bounds[1]-sol0.bounds[0]).round(3).tolist())
out={'FUENTE':dict(all=src,sole=sol0)}
for k,(f,flt) in cands.items():
    W=world_meshes(f)[0]; W=[w for w in W if flt in ((w.get('parent') or '')+' '+w['name']) and ('Suela' in w['name'] or 'Carcasa' in w['name'])]
    sole=[w for w in W if 'Suela' in w['name']][0]; car=[w for w in W if 'Carcasa' in w['name']][0]
    S=trimesh.Trimesh(sole['V'],sole['F']); Cc=trimesh.Trimesh(car['V'],car['F'])
    # register: XY by sole bbox centre to MB13 sole, Z by sole bottom
    d=np.r_[(sol0.bounds[0,:2]+sol0.bounds[1,:2])/2-(S.bounds[0,:2]+S.bounds[1,:2])/2, sol0.bounds[0,2]-S.bounds[0,2]]
    S.apply_translation(d); Cc.apply_translation(d)
    A=trimesh.util.concatenate([S,Cc])
    res[k]=dict(shift=d.round(3).tolist(),bbox=A.bounds.round(3).tolist(),size=(A.bounds[1]-A.bounds[0]).round(3).tolist(),
      sole_size=(S.bounds[1]-S.bounds[0]).round(3).tolist(),carcass_z=[round(Cc.bounds[0,2],3),round(Cc.bounds[1,2],3)])
    out[k]=dict(all=A,sole=S,car=Cc)
# rim height profile along X (max z per 2 mm slice), top-of-shaft
def prof(t,xs):
    v=t.vertices; return [round(float(v[(v[:,0]>=x-1)&(v[:,0]<x+1),2].max()),2) if ((v[:,0]>=x-1)&(v[:,0]<x+1)).any() else None for x in xs]
xs=list(range(-24,26,4)); res['perfil_altura_max_por_X']={'X':xs}
for k,o in out.items(): res['perfil_altura_max_por_X'][k]=prof(o['all'],xs)
json.dump(res,open('work/cmp_altura_esqui.json','w'),indent=1)
print(json.dumps(res,indent=1))
import pickle; pickle.dump({k:{kk:(vv.vertices,vv.faces) for kk,vv in o.items()} for k,o in out.items()},open('work/cmp_altura_esqui.pkl','wb'))
