import sys; sys.path.insert(0,'tools')
from ski_parts import load
from render import render, sheet, VIEWS
side=sys.argv[1]; d=load(side)
R=0xc8202a; K=0x1a1a1a
M=[dict(V=d['C'].vertices,F=d['C'].faces,color=R),dict(V=d['S'].vertices,F=d['S'].faces,color=K)]
for b in d['B']+[d['strap']]: M.append(dict(V=b.vertices,F=b.faces,color=K))
vs={k:VIEWS[k] for k in ['lateral_Ymenos','lateral_Ymas','frente','posterior','perspectiva','perspectiva_post','superior','inferior']}
p=render(M,vs,f'work/r_ski_{side}',900,800)
sheet(p,list(vs),f'RENDERS/MB40_{side}_ACTUAL_CON_HEBILLAS.png',cols=4,title=f'MB40 {side} — estado actual (rojo=TPU, negro=PETG)',subtitle='Carcasa+suela originales MB40 + hebillas Codex acabado + correa V2 colocadas')
