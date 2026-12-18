import sys,glob,os; sys.path.insert(0,'tools')
import numpy as np, trimesh
from render import render, sheet
paths=[];labs=[]
for d in sorted(glob.glob('CAMAS/*/')):
    n=os.path.basename(d.rstrip('/')); m=[]
    for f in sorted(glob.glob(d+'*.stl')):
        t=trimesh.load(f); m.append(dict(V=t.vertices,F=t.faces,color=0x1a1a1a if f.endswith('PETG.stl') else 0xc8202a))
    plate=trimesh.creation.box([200,200,0.4]); plate.apply_translation([0,0,-0.25]); m.append(dict(V=plate.vertices,F=plate.faces,color=0xb8bcc4,noFit=True))
    paths+=render(m,{'p':dict(dir=[0.15,-1,0.9])},f'work/r_bed_{n}',900,700); labs.append(n)
sheet(paths,labs,'RENDERS/CAMAS_ENSAYO_Y_FINALES.png',cols=4,title='Camas de ensayo A/B/C y camas finales (rojo = TPU 95A, negro = PETG)',subtitle='Placa gris 200×200 mm solo como referencia de escala; medida real del SPARKX i7 por confirmar. Sin G-code.',cell=(420,330))
