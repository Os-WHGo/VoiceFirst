import numpy as np, trimesh
def patch_slab(M, fmask, d0, d1, subdiv=0):
    """closed solid between offsets d0<d1 of the face patch M[fmask] along vertex normals of the patch"""
    P=M.submesh([np.where(fmask)[0]],append=True)
    P.merge_vertices()
    for _ in range(subdiv): P=P.subdivide()
    # keep largest component
    cc=P.split(only_watertight=False); P=max(cc,key=lambda c:c.area)
    n=P.vertex_normals
    V0=P.vertices+n*d0; V1=P.vertices+n*d1; F=P.faces; nv=len(P.vertices)
    faces=[F[:,::-1], F+nv]
    # boundary edges -> side walls
    e=np.sort(F[:,[0,1,1,2,2,0]].reshape(-1,2),axis=1)
    ue,cnt=np.unique(e,axis=0,return_counts=True); be=set(map(tuple,ue[cnt==1]))
    E=F[:,[0,1,1,2,2,0]].reshape(-1,2)  # directed edges
    side=[]
    for a,b in E:
        if (min(a,b),max(a,b)) in be:
            side.append([a,b,b+nv]); side.append([a,b+nv,a+nv])
    faces.append(np.array(side))
    S=trimesh.Trimesh(np.vstack([V0,V1]),np.vstack(faces),process=True)
    S.fix_normals()
    return S,P
