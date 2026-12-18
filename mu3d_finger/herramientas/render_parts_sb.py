import sys; sys.path.insert(0,'tools')
from sb70 import *; from render import render,sheet
import numpy as np
d=load_side('D')
keys=[k for k in d if 'PRESILLA' in k or 'CORREA' in k]
paths=[];labels=[]
for k in keys:
    m=d[k]; c=m.bounds.mean(0); n=np.r_[0,0,0.]
    # local normal: direction from shell centre axis outward
    V={'_a':dict(dir=[0,1,0.15]),'_b':dict(dir=[1 if c[0]>0 else -1,0.3,0.4]),'_c':dict(dir=[0,0,1],up=[0,1,0],ortho=True),'_d':dict(dir=[0,-0.2,-1],up=[0,1,0])}
    p=render([dict(V=m.vertices,F=m.faces,color=0x111111 if 'PRESILLA' in k else 0x2a6fdb)],{k+n_:v for n_,v in V.items()},'RENDERS/piezas_sb',600,450)
    paths+=p; labels+=[k.replace('TPU_','')[:34]+n_ for n_ in V]
sheet(paths,labels,'RENDERS/SB70_PRESILLAS_CORREAS_AISLADAS_D.png',cols=4,title='SB70 D — presillas SB19 (negro) y correas SB18 (azul), piezas aisladas, mallas reales sin cambios',subtitle='_a frente · _b lateral exterior · _c superior · _d desde abajo (cara de apoyo)',cell=(400,300))
for k in keys: print(k, d[k].bounds.round(2).tolist(), round(d[k].volume,2))
