import sys,glob; sys.path.insert(0,'tools')
import numpy as np
from mu3mf import load
from write3mf import write_3mf
for f in sys.argv[1:]:
    z,models=load(f); root,objs,build=list(models.values())[0]
    mats=['PETG','TPU 95A']; items=[]
    for it in build:
        par=objs[it['objectid']]; parts=[dict(name=objs[c['objectid']]['name'],V=objs[c['objectid']]['V'],F=objs[c['objectid']]['F'],mat=mats[int(objs[c['objectid']]['pindex'])]) for c in par['components']]
        items.append(dict(name=par['name'],parts=parts,offset=tuple(it['T'][:3,3])))
    title=[m.text for m in root.iter() if m.get('name')=='Title']
    write_3mf(f,items,title=title[0] if title else '')
    print(f.split('/')[-1],'ok',flush=True)
