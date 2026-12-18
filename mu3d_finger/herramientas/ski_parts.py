import sys; sys.path.insert(0,'tools')
import numpy as np, trimesh, glob
from mu3mf import world_meshes
P='FUENTES_INTACTAS/01_FUENTES_CANONICAS/MU_FINGER_FUENTES_CONGELADAS_PRE_MUSE/PAQUETES_ORIGINALES/MB40_PAR_TPU_ROJO_PETG_NEGRO.3mf'
H='FUENTES_INTACTAS/02_CANDIDATOS_Y_PRUEBAS/MB40_Hebillas_y_Probetas_Encaje/'
V2='FUENTES_INTACTAS/02_CANDIDATOS_Y_PRUEBAS/MU_MB40_CORREA_PETG_ASIENTO_DELGADO_ENSAYO/'
def load(side='D',off=None,cand=True):
    W=world_meshes(V2+f'MB40_{side}_BOTA_ASIENTO_CORREA_CANDIDATA.3mf' if cand else P)[0]; g={(w.get('parent') or '')+'|'+w['name']:w for w in W}
    g={k.replace('Suela PETG','Suela').replace('Carcasa TPU','Carcasa'):v for k,v in g.items()}
    if f'Bota {side}|Suela' not in g: print(list(g))
    S=trimesh.Trimesh(g[f'Bota {side}|Suela']['V'],g[f'Bota {side}|Suela']['F']); C=trimesh.Trimesh(g[f'Bota {side}|Carcasa']['V'],g[f'Bota {side}|Carcasa']['F'])
    if off is None:
        W0=world_meshes(P)[0]; U=np.vstack([w['V'] for w in W0 if w.get('parent')==f'Bota {side}']); off=np.r_[(U[:,:2].min(0)+U[:,:2].max(0))/2,0]
        S0=[w['V'] for w in W0 if w.get('parent')==f'Bota {side}' and w['name']=='Suela'][0]
        off=off+(S.vertices.min(0)-S0.min(0))*[1,1,0]   # candidate file may be translated vs. the original pair file
    S.apply_translation(-off); C.apply_translation(-off)
    B=[trimesh.load(f) for f in sorted(glob.glob(H+f'{side}_hebilla?_acabado.stl'))]
    st=trimesh.load(V2+f'MB40_{side}_CORREA_PETG_DELGADA_V2_ENSAYO.stl')
    # Codex buckle/strap frame is offset 0.4 mm in Y vs. this boot frame (found by zero-overlap search of the V2 strap)
    sh=[0,0.4 if side=='D' else -0.4,0]
    for b in B+[st]: b.apply_translation(sh)
    return dict(S=S,C=C,B=B,strap=st,off=off)
if __name__=='__main__':
    d=load(sys.argv[1] if len(sys.argv)>1 else 'D')
    U=trimesh.util.concatenate([d['S'],d['C']]); pq=trimesh.proximity.ProximityQuery(U)
    for i,b in enumerate(d['B']+[d['strap']]):
        v=b.vertices[::max(1,len(b.vertices)//3000)]; sd=pq.signed_distance(v)
        print(i,'sd (+dentro) p1 %.2f p50 %.2f p99 %.2f  frac dentro>0.05: %.2f'%(*np.percentile(sd,[1,50,99]),(sd>0.05).mean()))
