import sys,glob,json,os; sys.path.insert(0,'tools')
import numpy as np, trimesh
from mu3mf import load
res={}
for f in sorted(glob.glob('CAMAS/*/*.3mf')):
    z,models=load(f); root,objs,build=list(models.values())[0]
    q=json.load(open(glob.glob(os.path.dirname(f)+'/QA_*.json')[0])); ok=True; n=0; worst=0
    exp={(o['objeto'],k):v['volumen_mm3'] for o in q['objetos'] for k,v in o['partes'].items()}
    for it in build:
        par=objs[it['objectid']]
        for c in par['components']:
            o=objs[c['objectid']]; v=trimesh.Trimesh(o['V'],o['F'],process=False).volume; e=exp[(par['name'],o['name'])]
            worst=max(worst,abs(v-e)); n+=1
    res[os.path.basename(f)]=dict(partes=n,objetos=len(build),dif_vol_max_mm3=round(float(worst),4),ok=bool(worst<0.05))
    print(os.path.basename(f),res[os.path.basename(f)],flush=True)
json.dump(res,open('CAMAS/VERIFICACION_REIMPORTACION_3MF.json','w'),indent=1)
