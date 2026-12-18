import sys; sys.path.insert(0,'tools')
import numpy as np, trimesh
from ski_parts import load
from render import render, sheet
side=sys.argv[1]; d=load(side); out=sys.argv[2]
C0=trimesh.load(f'work/ski_{side}/Carcasa_frontera.stl'); C1=trimesh.load(f'work/ski_{side}/Carcasa_hebillas.stl'); S=trimesh.load(f'work/ski_{side}/Suela_frontera.stl')
R=0xc8202a; K=0x1a1a1a
spots={'hebillas_1_2_Ymenos':([-1,-12,26],[0.1,-1,0.15]),'hebillas_1_2_frente':([10,0,30],[1,0,0.1]),'hebillas_1_2_Ymas':([-1,12,26],[0.1,1,0.15]),'hebillas_3_4_Ymenos':([8,-10,15],[0.3,-1,0.4])}
P=[];L=[]
for tag,Cm in (('antes',C0),('después',C1)):
    for k,(cc,dv) in spots.items():
        M=[dict(V=Cm.vertices,F=Cm.faces,color=R,noFit=True),dict(V=S.vertices,F=S.faces,color=K,noFit=True)]
        for b in d['B']+[d['strap']]: M.append(dict(V=b.vertices,F=b.faces,color=K,noFit=True))
        cc=np.array(cc,float)
        for o in [[-7,-7,-7],[7,7,7],[-7,7,7],[7,-7,-7]]:
            t=trimesh.creation.icosphere(0,0.005); t.apply_translation(cc+o); M.append(dict(V=t.vertices,F=t.faces,color=0xeceff3))
        P+=render(M,{k:dict(dir=dv,ortho=True)},f'work/r_bz_{side}_{tag[:3]}',900,900); L.append(f'{tag} · {k}')
sheet(P,L,out,cols=4,title=f'MB40 {side} — hebillas de cerca: antes / después del relleno TPU',cell=(420,420))
