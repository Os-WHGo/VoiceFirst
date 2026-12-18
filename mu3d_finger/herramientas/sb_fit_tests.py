import sys,json; sys.path.insert(0,'tools')
import numpy as np, trimesh, manifold3d as m3
from sb_bind_asm import *
from sb70 import load_side
def mf(t): return m3.Manifold(m3.Mesh(vert_properties=np.asarray(t.vertices,np.float32),tri_verts=np.asarray(t.faces,np.uint32)))
def ov(a,b): return round((mf(a)^mf(b)).volume(),3)
def boot(side):
    c=f'CANDIDATOS/SB70C2_{side}'; L=load_side(side)
    import glob
    out={'carcasa':trimesh.load(glob.glob(f'{c}/{side}_TPU_CARCASA_LENGUETA_REFUERZO_SB70C2_LOGO_FINAL.stl')[0]),'suela':L['PETG_SUELA_CERRADA_ENSAYO'],'circulo14':L['PETG_14_CIRCULO_ORIGINAL_PETG']}
    for f in sorted(glob.glob(f'{c}/{side}_PETG_PANEL_0*_BORDES_SB70C2.stl'))+sorted(glob.glob(f'{c}/{side}_PETG_PRESILLA_*_OJO_SB70C2.stl')): out[f.split('/')[-1][2:-4]]=trimesh.load(f)
    return out
if __name__=='__main__':
    res={}
    for side in 'DI':
        b=binding(side); bt=boot(side); r={}
        bootall=trimesh.util.concatenate(list(bt.values()))
        for k,m in b.items():
            if k=='BASE_PETG_SB71': continue
            r[f'{k} ∩ base']=ov(m,b['BASE_PETG_SB71'])
            r[f'{k} ∩ bota(todas las piezas)']=sum(ov(m,x) for x in bt.values())
        for k,x in bt.items(): r[f'bota:{k} ∩ base']=ov(x,b['BASE_PETG_SB71'])
        r['footbed ∩ suela']=ov(b['FOOTBED_TPU'],bt['suela'])
        # clearance footbed top vs sole bottom
        F=b['FOOTBED_TPU']; S=bt['suela']
        pts=F.vertices[F.face_normals.T[2][F.faces[:,0]]>0] if False else F.vertices
        q=pts[(pts[:,2]>F.bounds[0,2]+0.5)]
        loc,ri,_=S.ray.intersects_location(q,np.tile([0,0,1],(len(q),1)),multiple_hits=False)
        g=loc[:,2]-q[ri,2]; g=g[g<3]
        r['holgura footbed→suela mm (p5/mediana)']=[round(float(np.percentile(g,5)),2),round(float(np.median(g)),2)]
        r['registro']={k:reg(side,k)[1] for k in STRAPS}
        res[side]=r; print(side,json.dumps(r,indent=1,ensure_ascii=False,default=float),flush=True)
    json.dump(res,open('work/sbbind/fit_tests.json','w'),indent=1,ensure_ascii=False,default=float)
