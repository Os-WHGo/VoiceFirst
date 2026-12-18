import sys; sys.path.insert(0,'tools')
import trimesh, numpy as np
from ski_parts import load as ski_load
from sb70 import load_side
R=[200,32,42,255]; K=[26,26,26,255]
def mk(m,c): m=m.copy(); m.visual=trimesh.visual.ColorVisuals(m,face_colors=np.tile(c,(len(m.faces),1))); return m
for s in 'DI':
    d=ski_load(s); sc=trimesh.Scene()
    sc.add_geometry(mk(trimesh.load(f'work/ski_{s}/Carcasa_final.stl'),R),node_name='Carcasa_TPU95A')
    sc.add_geometry(mk(trimesh.load(f'work/ski_{s}/Suela_final.stl'),K),node_name='Suela_PETG')
    for i,b in enumerate(d['B']): sc.add_geometry(mk(b,K),node_name=f'Hebilla{i+1}_PETG')
    sc.add_geometry(mk(d['strap'],K),node_name='Correa_velcro_V2_PETG')
    sc.export(f'ENTREGA/GLB/MB40_{s}_ENSAMBLE.glb')
    c=f'CANDIDATOS/SB70C2_{s}'; L=load_side(s); sc=trimesh.Scene()
    sc.add_geometry(mk(trimesh.load(f'{c}/{s}_TPU_CARCASA_LENGUETA_REFUERZO_SB70C2_LOGO_FINAL.stl'),R),node_name='Carcasa_lengueta_TPU95A')
    sc.add_geometry(mk(L['PETG_SUELA_CERRADA_ENSAYO'],K),node_name='Suela_PETG')
    for i in (4,5): sc.add_geometry(mk(trimesh.load(f'{c}/{s}_PETG_PANEL_0{i}_BORDES_SB70C2.stl'),K),node_name=f'Placa_0{i}_PETG')
    for k in range(6,14): sc.add_geometry(mk(trimesh.load(f'{c}/{s}_PETG_PRESILLA_{k:02d}_OJO_SB70C2.stl'),K),node_name=f'Presilla_{k:02d}_PETG')
    sc.add_geometry(mk(L['PETG_14_CIRCULO_ORIGINAL_PETG'],K),node_name='Circulo_14_original_PETG')
    sc.export(f'ENTREGA/GLB/SB70_{s}_ENSAMBLE.glb')
# reimport
import glob
for f in sorted(glob.glob('ENTREGA/GLB/*.glb')):
    g=trimesh.load(f); print(f.split('/')[-1],len(g.geometry),'piezas',round(sum(m.volume for m in g.geometry.values()),1),'mm3')
