"""Minimal 3MF reader: objects, components, build items, transforms, materials, metadata."""
import zipfile, numpy as np, re, sys, json
from lxml import etree
NS={'m':'http://schemas.microsoft.com/3dmanufacturing/core/2015/02'}
def T(s):
    if not s: return np.eye(4)
    v=[float(x) for x in s.split()]
    M=np.eye(4); M[:3,:3]=np.array(v[:9]).reshape(3,3).T if False else np.array([[v[0],v[3],v[6]],[v[1],v[4],v[7]],[v[2],v[5],v[8]]]); M[:3,3]=v[9:12]; return M
def parse_model(data):
    root=etree.fromstring(data); objs={}
    for o in root.iter('{%s}object'%NS['m']):
        oid=o.get('id'); d={'id':oid,'name':o.get('name'),'type':o.get('type'),'pid':o.get('pid'),'pindex':o.get('pindex'),'attrs':dict(o.attrib)}
        mesh=o.find('m:mesh',NS)
        if mesh is not None:
            vs=mesh.find('m:vertices',NS); ts=mesh.find('m:triangles',NS)
            V=np.array([[float(v.get('x')),float(v.get('y')),float(v.get('z'))] for v in vs],dtype=float)
            F=np.array([[int(t.get('v1')),int(t.get('v2')),int(t.get('v3'))] for t in ts],dtype=np.int64)
            pids=[ (t.get('pid'),t.get('p1')) for t in ts]
            d['V']=V; d['F']=F; d['tri_props']=pids
        comps=o.find('m:components',NS)
        if comps is not None:
            d['components']=[{'objectid':c.get('objectid'),'path':c.get('{http://schemas.microsoft.com/3dmanufacturing/production/2015/06}path'),'T':T(c.get('transform'))} for c in comps]
        objs[oid]=d
    build=[{'objectid':i.get('objectid'),'T':T(i.get('transform')),'attrs':dict(i.attrib)} for i in root.iter('{%s}item'%NS['m'])]
    return root,objs,build
def load(path):
    z=zipfile.ZipFile(path); models={}
    for n in z.namelist():
        if n.endswith('.model'): models['/'+n]=parse_model(z.read(n))
    return z,models
def world_meshes(path):
    """returns list of (name, V_world, F, objid, path, buildindex)"""
    z,models=load(path)
    main=[k for k in models if k.lower().endswith('3d/3dmodel.model')][0]
    out=[]
    def rec(mpath,oid,M,label,bi):
        root,objs,_=models[mpath]; o=objs[oid]
        nm=o.get('name') or label
        if 'V' in o:
            V=(np.c_[o['V'],np.ones(len(o['V']))]@M.T)[:,:3]
            out.append({'name':nm,'V':V,'F':o['F'],'objid':oid,'model':mpath,'build':bi,'parent':label})
        for c in o.get('components',[]):
            p=c['path'] or mpath
            rec(p,c['objectid'],M@c['T'],nm,bi)
    _,objs,build=models[main]
    for bi,it in enumerate(build):
        rec(main,it['objectid'],it['T'],objs[it['objectid']].get('name'),bi)
    return out,z,models
if __name__=='__main__':
    for p in sys.argv[1:]:
        out,z,models=world_meshes(p)
        print('##',p); print('  files:',[n for n in z.namelist() if not n.endswith('.png')][:30])
        for m in out:
            V=m['V']; print('  b%d %-55s parent=%-30s tris=%7d bbox=%s'%(m['build'],str(m['name'])[:55],str(m['parent'])[:30],len(m['F']),np.round(np.r_[V.min(0),V.max(0)],2).tolist()))
