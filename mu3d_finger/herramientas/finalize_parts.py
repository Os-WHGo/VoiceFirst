# Limpieza final de materiales: islas PETG sueltas del esquí -> TPU; carcasa SB70 menos solape con la suela PETG
import sys, json; sys.path.insert(0,'tools')
import trimesh, numpy as np
from geo import to_mf, from_mf
from sb70 import load_side
rep={}
for s in 'DI':
    S=trimesh.load(f'work/ski_{s}/Suela_frontera.stl'); C=trimesh.load(f'work/ski_{s}/Carcasa_logo.stl')
    ps=sorted(to_mf(S.vertices,S.faces).decompose(),key=lambda x:-x.volume()); main=ps[0]
    C2=to_mf(C.vertices,C.faces)
    for p in ps[1:]: C2=C2+p
    C2=C2-main
    cs=sorted(C2.decompose(),key=lambda x:-x.volume())
    r=dict(islas_PETG_a_TPU=len(ps)-1,vol_islas=round(sum(p.volume() for p in ps[1:]),3),suela_vol=round(main.volume(),2),carcasa_vol=round(cs[0].volume(),2),
           carcasa_cuerpos=len(cs),restos_descartados=round(sum(p.volume() for p in cs[1:]),4),solape=round((cs[0]^main).volume(),4))
    trimesh.Trimesh(*from_mf(main)).export(f'work/ski_{s}/Suela_final.stl'); trimesh.Trimesh(*from_mf(cs[0])).export(f'work/ski_{s}/Carcasa_final.stl')
    rep[f'MB40_{s}']=r; print(s,r,flush=True)
for s in 'DI':
    c=f'CANDIDATOS/SB70C2_{s}'; Sm=load_side(s)['PETG_SUELA_CERRADA_ENSAYO']; C=trimesh.load(f'{c}/{s}_TPU_CARCASA_LENGUETA_REFUERZO_FUSIONADO_SB70C2_LOGO.stl')
    mS=to_mf(Sm.vertices,Sm.faces); mC=to_mf(C.vertices,C.faces); D=mC-mS
    cs=sorted(D.decompose(),key=lambda x:-x.volume())
    r=dict(solape_quitado_de_TPU=round((mC^mS).volume(),3),carcasa_vol=round(cs[0].volume(),2),carcasa_cuerpos=len(cs),restos=[round(p.volume(),4) for p in cs[1:6]],solape_final=round((cs[0]^mS).volume(),4))
    trimesh.Trimesh(*from_mf(cs[0])).export(f'{c}/{s}_TPU_CARCASA_LENGUETA_REFUERZO_SB70C2_LOGO_FINAL.stl'); rep[f'SB70_{s}']=r; print(s,r,flush=True)
json.dump(rep,open('work/QA_finalize.json','w'),indent=1)
