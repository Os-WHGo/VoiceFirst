import sys,json; sys.path.insert(0,'tools')
from full_asm import *
from render import render
R=0xc8202a; R2=0xe0503c; K=0x1a1a1a; K2=0x4a5060
PLA={'Black':0x222222,'White':0xf0f0f0,'Grey':0x9aa0a6,'Dark Blue':0x1f3a93,'Purple':0x7b3fa0}
def pla(name):
    for k,v in PLA.items():
        if name.startswith('PLA '+k) or name.startswith(k): return v
    return 0x888888
def col(g,k):
    if g=='bota': return R if k=='carcasa' or k=='Carcasa' else K
    if 'TPU' in k: return R2
    return K2
def M(m,c,off=(0,0,0),nf=False): return dict(V=m.vertices+np.array(off),F=m.faces,color=c,noFit=nf)
out='PDF'
# ---------- snowboard completo ----------
parts=sb_assembly('SB01'); bd=board('SB01')
S=[M(m,pla(n)) for n,m in bd]+[M(m,col(g,k)) for s,g,k,m in parts]
render(S,{'sbfull_persp':dict(dir=[0.45,-1,0.6]),'sbfull_top':dict(dir=[0,0,1],up=[0,1,0],ortho=True)},out,1400,900)
# close-up D binding with board crop
Dp=[(g,k,m) for s,g,k,m in parts if s=='D']
render([M(m,pla(n),nf=True) for n,m in bd]+[M(m,col(g,k)) for g,k,m in Dp],{'sb_binding_zoom':dict(dir=[0.55,1,0.75])},out,1000,850)
# exploded D binding (in base frame, then posed)
Mx,_=sb_pose('D'); b=binding('D'); bt=sb_boot('D')
PAL={'BASE_PETG_SB71':K2,'FOOTBED_TPU':0x2bb673,'PUNTERA_TPU_SEMICONCAVA':0x2f7de1,'GUIA_TPU_CURVADA':0xf2a900,'TOBILLO_TPU_ALMOHADILLA':0x9b59b6,'TOBILLO_GUIA_TPU_CURVADA':0x00a8a8}
OFF={'BASE_PETG_SB71':(0,0,0),'FOOTBED_TPU':(0,0,10),'PUNTERA_TPU_SEMICONCAVA':(0,14,30),'GUIA_TPU_CURVADA':(12,10,28),'TOBILLO_TPU_ALMOHADILLA':(0,0,40),'TOBILLO_GUIA_TPU_CURVADA':(14,0,36)}
E=[]
for k,m in b.items():
    mm=m.copy(); mm.apply_translation(OFF[k]); E.append(M(mm,PAL[k]))
for k,m in bt.items():
    mm=m.copy(); mm.apply_translation((0,0,70)); E.append(M(mm,R if k=='carcasa' else K))
# tabla: trozo central como referencia, en el marco de la base
inv=np.linalg.inv(Mx)
for n,m in bd:
    mm=m.copy(); mm.apply_transform(inv); mm=mm.slice_plane([0,0,-25],[0,0,1]) if False else mm
    E.append(M(mm,pla(n),nf=True))
render(E,{'sb_explosion_binding':dict(dir=[0.8,1.2,0.6])},out,1100,1100)
# ---------- esqui completo ----------
parts=ski_assembly('10',35); s1,s2=skis('10')
S=[M(m,pla(n.split(' /')[0])) for n,m in s1+s2]+[M(m,col(g,k)) for s,g,k,m in parts]
render(S,{'skifull_persp':dict(dir=[0.3,-1,0.3]),'skifull_lado':dict(dir=[0,-1,0.05],ortho=True)},out,1400,800)
Dp=[(g,k,m) for s,g,k,m in parts if s=='D']
render([M(m,pla(n.split(' /')[0]),nf=True) for n,m in s1]+[M(m,col(g,k)) for g,k,m in Dp],{'ski_binding_zoom':dict(dir=[-0.8,-1,0.55]),'ski_talon_zoom':dict(dir=[-0.7,-1,0.2])},out,1000,850)
# exploded ski binding
bnd,hb=ski_binding(35); bt=ski_boot('D'); hs=ski_holes(s1); t=np.array([(hs[0][0]+17.5+hs[1][0]-20.0)/2,(hs[0][1]+hs[1][1])/2,11.26])
E=[M(m,pla(n.split(' /')[0]),nf=True) for n,m in s1]
E+=[M(bnd['Base MB42'],0x2f7de1,t+[0,0,12]),M(bnd['Talonera MB42'],0xf2a900,t+[-16,0,12]),M(bnd['Pasador 1,75'],0x2bb673,t+[-16,-14,12])]
for k,m in bt.items(): E.append(M(m,R if k=='Carcasa' else K,t+[0,0,40]))
render(E,{'ski_explosion_binding':dict(dir=[0.35,-1,0.45])},out,1100,900)
print('ok')
