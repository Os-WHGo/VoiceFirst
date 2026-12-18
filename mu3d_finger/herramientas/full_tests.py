import sys,json; sys.path.insert(0,'tools')
from full_asm import *
res={'snowboard':{},'esqui':{}}
# ---- snowboard
Bd=trimesh.util.concatenate([m for _,m in board('SB01')]); Bm=mf(Bd)
parts=sb_assembly('SB01')
for side in 'DI':
    r={}; M,info=sb_pose(side); r['pose']=info
    r['tetones: holgura radial nominal mm']=round((2.8-2.4)/2,2)
    r['tetones: desajuste de distancia mm']=round(info['dist_tetones']-info['dist_agujeros'],2)
    r['tetones: holgura axial mm']=round(info['punta_teton']-info['fondo_agujero'],2)
    for s,g,k,m in parts:
        if s!=side: continue
        v=round((mf(m)^Bm).volume(),3)
        if v>0.001 or k=='BASE_PETG_SB71': r[f'{g}:{k} ∩ tabla mm3']=v
    allp=trimesh.util.concatenate([m for s,g,k,m in parts if s==side])
    r['huella y (min,max) vs tabla 99–161']=[round(allp.bounds[0,1],2),round(allp.bounds[1,1],2)]
    r['altura mínima sobre tabla de bota mm']=round(min(m.bounds[0,2] for s,g,k,m in parts if s==side and g=='bota')-4.75,2)
    res['snowboard'][side]=r
# ---- esqui
s1,s2=skis('10')
for theta in (35,):
    parts=ski_assembly('10',theta)
    for side,ski in (('D',s1),('I',s2)):
        S=trimesh.util.concatenate([m for _,m in ski]); Sm=mf(S); r={}
        P={k:m for s,g,k,m in parts if s==side}
        r['agujeros esquí x']=ski_holes(ski)[:,0].round(2).tolist(); r['tetones: holgura radial nominal mm']=0.2; r['tetones: holgura axial mm']=round((8.26-1.5)-(8.26-1.2),2)*-1
        for k,m in P.items():
            v=round((mf(m)^Sm).volume(),3); r[f'{k} ∩ esquí mm3']=v
        B=mf(P['Base MB42'])
        for k in ['Suela','Carcasa','Hebilla 1','Hebilla 2','Hebilla 3','Hebilla 4','Correa velcro']: r[f'{k} ∩ base mm3']=round((mf(P[k])^B).volume(),3)
        Tt=mf(P['Talonera MB42'])
        for k in ['Suela','Carcasa']: r[f'{k} ∩ talonera(θ{theta}) mm3']=round((mf(P[k])^Tt).volume(),3)
        r['pasador ∩ base+talonera mm3']=round((mf(P['Pasador 1,75'])^(B+Tt)).volume(),3)
        allp=trimesh.util.concatenate(list(P.values()))
        r['huella y vs esquí']=[round(allp.bounds[0,1],2),round(allp.bounds[1,1],2),'esquí',round(S.bounds[0,1],2),round(S.bounds[1,1],2)]
        res['esqui'][side]=r
json.dump(res,open('work/full_tests.json','w'),indent=1,ensure_ascii=False,default=float)
print(json.dumps(res,indent=1,ensure_ascii=False,default=float))
