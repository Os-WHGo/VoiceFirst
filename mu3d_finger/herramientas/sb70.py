import sys,glob; sys.path.insert(0,'tools')
import trimesh,numpy as np
from geo import *
SB='FUENTES_INTACTAS/01_FUENTES_CANONICAS/MU_FINGER_FUENTES_CONGELADAS_PRE_MUSE/PAQUETES_ORIGINALES/MU_SB70_BOTAS_FUENTES_INTACTAS/04_BOTAS_ORIGINALES_NO_MODIFICADAS/'
def load_side(side):
    d={}
    for f in sorted(glob.glob(SB+side+'/*.stl')):
        k=f.split('/')[-1].replace('D_derecha_','').replace('I_izquierda_izquierda_','').replace('.stl','')
        m=trimesh.load(f,process=False); m.merge_vertices(digits_vertex=6); d[k]=m
    return d
