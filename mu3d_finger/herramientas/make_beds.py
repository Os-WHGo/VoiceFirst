# Camas de ensayo A/B/C y camas finales: 3MF multi-parte (PETG ext/CFS, TPU 95A externo) + STL por pieza/material + QA. Sin G-code.
import sys, json, os; sys.path.insert(0,'tools')
import numpy as np, trimesh, manifold3d as m3
from geo import to_mf, from_mf
from write3mf import write_3mf
from ski_parts import load as ski_load
from sb70 import load_side
OUT='CAMAS'; LH=0.2
T='FUENTES_INTACTAS/02_CANDIDATOS_Y_PRUEBAS/MU_T13_T14_probetas/'
def tm(m): return trimesh.Trimesh(*from_mf(m)) if isinstance(m,m3.Manifold) else m
def P(name,m,mat): m=tm(m); return dict(name=name,V=m.vertices.copy(),F=m.faces.copy(),mat=mat)
def drop(parts):                      # apoyar en z=0 y centrar XY del objeto
    V=np.vstack([p['V'] for p in parts]); lo=V.min(0); hi=V.max(0); c=(lo+hi)/2
    for p in parts: p['V']=p['V']-[c[0],c[1],lo[2]]
    return parts, (hi-lo)
def layers(parts):                    # capas con ambos materiales (cambios de filamento por capa)
    zmax=max(p['V'][:,2].max() for p in parts); zs=np.arange(LH/2,zmax,LH); have={'PETG':np.zeros(len(zs),bool),'TPU 95A':np.zeros(len(zs),bool)}
    for p in parts:
        m=trimesh.Trimesh(p['V'],p['F'],process=False); lo,hi=m.bounds[:,2]
        for i,z in enumerate(zs):
            if lo<z<hi and not have[p['mat']][i]:
                s=m.section(plane_origin=[0,0,z],plane_normal=[0,0,1])
                if s is not None and len(s.entities): have[p['mat']][i]=True
    both=have['PETG']&have['TPU 95A']; idx=np.where(both)[0]
    # cambios si se imprime capa a capa PETG->TPU->PETG...: 2 por capa mixta aprox
    return dict(capas_total=len(zs),capas_mixtas=int(both.sum()),z_mixto_mm=[round(float(zs[idx[0]]),2),round(float(zs[idx[-1]]),2)] if len(idx) else None,
                capas_solo_PETG=int((have['PETG']&~have['TPU 95A']).sum()),capas_solo_TPU=int((have['TPU 95A']&~have['PETG']).sum()))
def inter(parts):
    r={}
    for i in range(len(parts)):
        for j in range(i+1,len(parts)):
            if parts[i]['mat']!=parts[j]['mat']:
                v=(to_mf(parts[i]['V'],parts[i]['F'])^to_mf(parts[j]['V'],parts[j]['F'])).volume()
                if v>1e-4: r[f"{parts[i]['name']}×{parts[j]['name']}"]=round(v,4)
    return r
def flat_pose(m):                     # pose estable de mayor probabilidad (menos soportes en general)
    tf,pr=trimesh.poses.compute_stable_poses(m,n_samples=1); m=m.copy(); m.apply_transform(tf[0]); return m
def bed(name,objs,title,notes):
    d=f'{OUT}/{name}'; os.makedirs(d,exist_ok=True); items=[]; qa=dict(cama=name,objetos=[],notas=notes)
    for o in objs:
        parts,size=drop(o['parts']); items.append(dict(name=o['name'],parts=parts,offset=(o['xy'][0],o['xy'][1],0)))
        for p in parts:
            mm=trimesh.Trimesh(p['V']+[o['xy'][0],o['xy'][1],0],p['F'],process=False)
            mm.export(f"{d}/{o['name']}__{p['name']}__{'PETG' if p['mat']=='PETG' else 'TPU95A'}.stl")
        mats=sorted({p['mat'] for p in parts})
        q=dict(objeto=o['name'],tamano_mm=[round(float(v),1) for v in size],posicion_xy=o['xy'],materiales=mats,
               partes={p['name']:dict(material=p['mat'],volumen_mm3=round(float(trimesh.Trimesh(p['V'],p['F'],process=False).volume),1),
                        estanca=bool(trimesh.Trimesh(p['V'],p['F'],process=False).is_watertight)) for p in parts},
               interferencia_entre_materiales_mm3=inter(parts))
        if len(mats)>1: q['capas_0_2mm']=layers(parts)
        q.update(o.get('extra',{})); qa['objetos'].append(q)
    write_3mf(f'{d}/{name}.3mf',items,title=title)
    # huella total
    allV=np.vstack([p['V']+[it['offset'][0],it['offset'][1],0] for it in items for p in it['parts']])
    qa['huella_xy_mm']=[[round(float(v),1) for v in allV.min(0)[:2]],[round(float(v),1) for v in allV.max(0)[:2]]]; qa['altura_max_mm']=round(float(allV[:,2].max()),1)
    json.dump(qa,open(f'{d}/QA_{name}.json','w'),indent=1,ensure_ascii=False); print(name,json.dumps(qa['huella_xy_mm']),qa['altura_max_mm'],flush=True)
    return qa
# ---------------- A: plano (T13 directo vs T14 encaje) ----------------
def tload(n): return trimesh.load(T+n+'.stl')
A=[dict(name='A1_T13_PLANO_DIRECTO',xy=(-35,0),parts=[P('PETG_base',tload('T13_PETG'),'PETG'),P('TPU_capa',tload('T13_TPU'),'TPU 95A')],
        extra=dict(union='directa, cara plana z=2'))]
A.append(dict(name='A2_T14_PLANO_ENCAJE',xy=(0,0),parts=[P('PETG_base',tload('T14_PETG'),'PETG'),P('TPU_capa',tload('T14_TPU'),'TPU 95A')],extra=dict(union='encaje geométrico T14 (dientes z 2-4)')))
A.append(dict(name='A3_T13_PLANO_BEAM_INTERLOCKING_LAMINADOR',xy=(35,0),parts=[P('PETG_base',tload('T13_PETG'),'PETG'),P('TPU_capa',tload('T13_TPU'),'TPU 95A')],
        extra=dict(union='misma geometría que A1; activar en laminador Beam Interlocking: ancho 0,8 · 22,5° · beam_layer_count 2 · profundidad 2 · evitar borde 2 (NO verificado en la instalación del usuario)')))
# ---------------- B: curvo (pared en arco como la bota, frontera no plana) ----------------
R=15.0; TH=2.0; SPAN=np.radians(120); L=R*SPAN; H=16.0
def zf(s): return 6.0+1.5*np.cos(np.pi*s/L)            # frontera ondulada tipo talón/suela (sube en los extremos)
def wall_parts(teeth):
    ss=np.linspace(-L/2,L/2,241)
    below=[(L/2+1,-1)]+[(s,zf(s)) for s in ss[::-1]]+[(-L/2-1,-1)]  # poligono bajo la frontera
    if teeth:   # dientes PETG hacia arriba 1,5 mm, 2 mm ancho, paso 4 mm (como T14 pero en el arco)
        pts=[(-L/2-1,-1)]; 
        for s in ss:
            k=int(np.floor((s+L/2)/2.0))
            pts.append((s,zf(s)+(1.5 if (k%2==1 and -L/2+2<s<L/2-2) else 0)))
        pts.append((L/2+1,-1)); below=pts
    from shapely.geometry import Polygon, box
    from shapely.geometry.polygon import orient
    pg=orient(Polygon(below).buffer(0),1.0)
    bx=box(-L/2,0,L/2,H)
    petg=orient(pg.intersection(bx),1.0); tpu=orient(bx.difference(pg),1.0)
    out=[]
    for g in (petg,tpu):
        geoms=getattr(g,'geoms',[g]); polys=[]
        for gg in geoms: polys.append(np.array(gg.exterior.coords)[:-1]); polys+=[np.array(r.coords)[:-1] for r in gg.interiors]
        cs=m3.CrossSection(polys); M=cs.extrude(TH).refine_to_length(0.5); me=M.to_mesh(); V=np.array(me.vert_properties)[:,:3]; F=np.array(me.tri_verts)
        s,z,r=V[:,0],V[:,1],V[:,2]; ang=s/R; rr=R+r
        W=np.c_[rr*np.sin(ang),rr*np.cos(ang)-R,z]; t=trimesh.Trimesh(W,F)
        if t.volume<0: t.invert()
        out.append(t)
    return out
b1=wall_parts(False); b2=wall_parts(True)
B=[dict(name='B1_ARCO_R15_DIRECTO',xy=(-22,0),parts=[P('PETG_base',b1[0],'PETG'),P('TPU_pared',b1[1],'TPU 95A')],extra=dict(union='directa, frontera ondulada 4,5-7,5 mm',radio_mm=R,pared_mm=TH,arco_grados=120,alto_mm=H)),
   dict(name='B2_ARCO_R15_ENCAJE',xy=(22,0),parts=[P('PETG_base',b2[0],'PETG'),P('TPU_pared',b2[1],'TPU 95A')],extra=dict(union='dientes PETG 2 mm × 1,5 mm paso 4 mm en la frontera',radio_mm=R,pared_mm=TH,arco_grados=120,alto_mm=H)),
   dict(name='B3_ARCO_R15_BEAM_INTERLOCKING_LAMINADOR',xy=(0,30),parts=[P('PETG_base',b1[0],'PETG'),P('TPU_pared',b1[1],'TPU 95A')],extra=dict(union='geometría B1 + Beam Interlocking del laminador (no verificado)'))]
# ---------------- piezas reales ----------------
sk={s:ski_load(s) for s in 'DI'}
def ski_boot(s): return [P('Suela_PETG',trimesh.load(f'work/ski_{s}/Suela_final.stl'),'PETG'),P('Carcasa_TPU',trimesh.load(f'work/ski_{s}/Carcasa_final.stl'),'TPU 95A')]
def sb_boot(s):
    c=f'CANDIDATOS/SB70C2_{s}'; return [P('Suela_PETG',load_side(s)['PETG_SUELA_CERRADA_ENSAYO'],'PETG'),P('Carcasa_lengueta_TPU',trimesh.load(f'{c}/{s}_TPU_CARCASA_LENGUETA_REFUERZO_SB70C2_LOGO_FINAL.stl'),'TPU 95A')]
def ski_acc(s): return [('hebilla%d'%(i+1),b) for i,b in enumerate(sk[s]['B'])]+[('correa_velcro_V2',sk[s]['strap'])]
def sb_acc(s):
    c=f'CANDIDATOS/SB70C2_{s}'; L=[(f'placa_0{i}',trimesh.load(f'{c}/{s}_PETG_PANEL_0{i}_BORDES_SB70C2.stl')) for i in (4,5)]
    L+=[(f'presilla_{k:02d}',trimesh.load(f'{c}/{s}_PETG_PRESILLA_{k:02d}_OJO_SB70C2.stl')) for k in range(6,14)]
    L+=[('circulo_14_original',load_side(s)['PETG_14_CIRCULO_ORIGINAL_PETG'])]; return L
# ---------------- C: bota real + accesorio ----------------
hb=flat_pose(sk['D']['B'][0])
C=[dict(name='C1_MB40_D_BOTA_SUELA_PETG_CARCASA_TPU',xy=(-25,0),parts=ski_boot('D'),extra=dict(union='frontera corregida (sin picos en talón), relleno TPU bajo hebillas, logo')),
   dict(name='C2_MB40_D_HEBILLA1_PETG',xy=(35,0),parts=[P('hebilla1',hb,'PETG')],extra=dict(nota='accesorio PETG solo, pose estable automática; se pega sobre la carcasa'))]
notesA=['T13/T14 reutilizados sin cambios (FUENTES_INTACTAS).','PETG en extrusor/CFS; TPU 95A desde bobina externa: confirmar que Creality Print permite cambio CFS↔externo en el SPARKX i7 antes de laminar.']
qa={}
qa['A']=bed('CAMA_A_PLANO',A,'Ensayo A plano TPU/PETG',notesA)
qa['B']=bed('CAMA_B_CURVO',B,'Ensayo B curvo TPU/PETG',notesA+['Arco R15 mm ≈ curvatura de la espalda de las botas; pared 2 mm; frontera no plana como la suela.'])
qa['C']=bed('CAMA_C_BOTA_REAL',C,'Ensayo C bota real MB40 D + accesorio',notesA+['La bota es la prueba de cambio de material en una pieza real.'])
# ---------------- finales ----------------
def accs(L,x0,y0,dx,dy,cols):
    o=[]
    for i,(n,m) in enumerate(L):
        r,c=divmod(i,cols); o.append(dict(name=n,xy=(x0+c*dx,y0+r*dy),parts=[P(n,flat_pose(m),'PETG')]))
    return o
F1=[dict(name='MB40_D_BOTA',xy=(-30,0),parts=ski_boot('D')),dict(name='MB40_I_BOTA',xy=(30,0),parts=ski_boot('I'))]
F2=[dict(name=f'{s}_{o["name"]}',xy=o['xy'],parts=o['parts']) for s,x0 in (('D',-75),('I',5)) for o in accs(ski_acc(s),x0,-50,35,35,2)]
F3=[dict(name='SB70_D_BOTA',xy=(-22,0),parts=sb_boot('D')),dict(name='SB70_I_BOTA',xy=(22,0),parts=sb_boot('I'))]
F4=[dict(name=f'{s}_{o["name"]}',xy=o['xy'],parts=o['parts']) for s,y0 in (('D',-45),('I',10)) for o in accs(sb_acc(s),-60,y0,22,18,6)]
nf=['Cama final: usar solo cuando los ensayos A/B/C aprueben la estrategia elegida.']
qa['F1']=bed('FINAL_1_ESQUI_BOTAS_TPU_PETG',F1,'Final esquí botas',nf)
qa['F2']=bed('FINAL_2_ESQUI_ACCESORIOS_PETG',F2,'Final esquí accesorios PETG',nf+['Accesorios en pose estable automática; revisar orientación en el laminador.'])
qa['F3']=bed('FINAL_3_SNOW_BOTAS_TPU_PETG',F3,'Final snowboard botas',nf)
qa['F4']=bed('FINAL_4_SNOW_ACCESORIOS_PETG',F4,'Final snowboard accesorios PETG',nf+['Presillas con patita: se insertan en los agujeros de la carcasa.'])
json.dump(qa,open(f'{OUT}/QA_CAMAS.json','w'),indent=1,ensure_ascii=False)
