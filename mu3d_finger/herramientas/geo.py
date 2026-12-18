import numpy as np, trimesh, manifold3d as mf
def to_mf(V,F):
    m=mf.Manifold(mf.Mesh(vert_properties=np.asarray(V,dtype=np.float32),tri_verts=np.asarray(F,dtype=np.uint32)))
    return m
def mf_vol(m): return m.volume()
def inter_vol(a,b): return (a^b).volume()
def from_mf(m):
    me=m.to_mesh(); return np.array(me.vert_properties)[:,:3], np.array(me.tri_verts)
def Rx(a):
    c,s=np.cos(a),np.sin(a); return np.array([[1,0,0,0],[0,c,-s,0],[0,s,c,0],[0,0,0,1]])
def Ry(a):
    c,s=np.cos(a),np.sin(a); return np.array([[c,0,s,0],[0,1,0,0],[-s,0,c,0],[0,0,0,1]])
def Rz(a):
    c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0,0],[s,c,0,0],[0,0,1,0],[0,0,0,1]])
def Tr(t): M=np.eye(4); M[:3,3]=t; return M
def apply(M,V): return (np.c_[V,np.ones(len(V))]@M.T)[:,:3]
def mf_T(m,M): return m.transform(np.asarray(M[:3,:4]))
