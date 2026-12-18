import sys; sys.path.insert(0,'tools')
import numpy as np, trimesh
from ski_parts import load
side=sys.argv[1]; d=load(side); S=d['S']; C=d['C']
U=trimesh.util.concatenate([S,C])
# per-face thickness of the union along -normal, for Suela faces near the rim
fc=S.triangles_center; N=S.face_normals
sel=np.where((fc[:,2]>8)&(fc[:,2]<20))[0]
O=fc[sel]-N[sel]*1e-3
loc,ir,it=U.ray.intersects_location(O,-N[sel],multiple_hits=False)
th=np.full(len(sel),np.inf); th[ir]=np.linalg.norm(loc-O[ir],axis=1)
thin=sel[th<0.5]
print('suela faces z8-20:',len(sel),' thin<0.5mm:',len(thin), ' <0.3:',(th<0.3).sum())
P=fc[thin]
if len(P):
    ang=np.degrees(np.arctan2(P[:,1],P[:,0]))%360
    h=np.histogram(ang,bins=36,range=(0,360))[0]
    print('angle hist (10deg bins):',h.tolist())
    print('z range',P[:,2].min(),P[:,2].max())
    # components of thin faces
    sub=S.submesh([thin],append=True); parts=sub.split(only_watertight=False)
    big=sorted(parts,key=lambda p:-p.area)[:12]
    for p in big:
        c=p.bounds.mean(0); print('fin area %.2f ang %.0f z %.1f-%.1f ext %s'%(p.area,np.degrees(np.arctan2(c[1],c[0]))%360,p.bounds[0,2],p.bounds[1,2],np.round(p.extents,2)))
