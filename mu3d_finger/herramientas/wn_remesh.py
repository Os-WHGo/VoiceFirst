# remesh a small self-intersecting closed body via generalized winding number + marching cubes
import numpy as np,igl,trimesh
from skimage import measure
def wn_remesh(m,h=0.02,pad=0.1):
    V=np.asarray(m.vertices,float); F=np.asarray(m.faces,np.int64)
    lo=V.min(0)-pad; hi=V.max(0)+pad; n=np.ceil((hi-lo)/h).astype(int)+1
    g=np.stack(np.meshgrid(*[lo[i]+h*np.arange(n[i]) for i in range(3)],indexing='ij'),-1).reshape(-1,3)
    w=np.concatenate([igl.winding_number(V,F,g[i:i+200000]) for i in range(0,len(g),200000)]).reshape(n)
    v,f,_,_=measure.marching_cubes(w,0.5,spacing=(h,h,h))
    t=trimesh.Trimesh(v+lo,f[:,::-1] if False else f); 
    if t.volume<0: t.invert()
    return t
