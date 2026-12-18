import sys,pickle,json; sys.path.insert(0,'tools')
import numpy as np
from PIL import Image,ImageDraw,ImageFont
P=pickle.load(open('work/cmp_altura_esqui.pkl','rb'))
px=0.1; X0,X1,Y0,Y1,Z0,Z1=-30,30,-18,18,-1,60
def mask(V,F,axes,rng):
    (a0,a1),(b0,b1)=rng; W=int((a1-a0)/px); Hh=int((b1-b0)/px)
    im=Image.new('L',(W,Hh),0); d=ImageDraw.Draw(im)
    P2=np.c_[(V[:,axes[0]]-a0)/px,(b1-V[:,axes[1]])/px]
    for tri in P2[F]: d.polygon([tuple(p) for p in tri],fill=255)
    return np.array(im)>0
views={'lateral (X-Z)':((0,2),((X0,X1),(Z0,Z1))),'frontal (Y-Z)':((1,2),((Y0,Y1),(Z0,Z1))),'planta (X-Y)':((0,1),((X0,X1),(Y0,Y1)))}
pairs=[('FUENTE','MB40 original'),('FUENTE','MB40R6')]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16); fb=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
tiles=[]; stats={}
for a,b in pairs:
    for vn,(ax,rng) in views.items():
        ma=mask(*P[a]['all'],ax,rng); mb=mask(*P[b]['all'],ax,rng)
        rgb=np.full(ma.shape+(3,),255,np.uint8)
        rgb[ma&mb]=(170,170,170); rgb[ma&~mb]=(220,40,40); rgb[mb&~ma]=(30,90,220)
        # z grid lines every 5 mm for side/front
        im=Image.fromarray(rgb); d=ImageDraw.Draw(im)
        if 'planta' not in vn:
            for z in range(0,60,5):
                y=(rng[1][1]-z)/px; d.line([(0,y),(im.width,y)],fill=(200,200,200) if z%10 else (150,150,150)); d.text((3,y-16),f'{z}',fill=(90,90,90),font=font)
        im=im.resize((im.width//1,im.height//1)); tiles.append((f'{a} vs {b} — {vn}',im))
        stats[f'{b}|{vn}']=dict(solo_fuente_mm2=round(float((ma&~mb).sum()*px*px),1),solo_nueva_mm2=round(float((mb&~ma).sum()*px*px),1),comun_mm2=round(float((ma&mb).sum()*px*px),1))
# compose
W=sum(t[1].width for t in tiles[:3])+40; Hh=2*(max(t[1].height for t in tiles)+40)+110
sheet=Image.new('RGB',(W,Hh),'white'); d=ImageDraw.Draw(sheet)
d.text((10,8),'Bota de esquí — FUENTE ROJA original (MB19 FUENTE_CENTRADA) vs versiones actuales, alineadas por la suela',fill='black',font=fb)
d.text((10,38),'gris = común · ROJO = solo en la original · AZUL = solo en la versión nueva · rejilla Z cada 5 mm (líneas oscuras cada 10)',fill=(60,60,60),font=font)
y=80
for r in range(2):
    x=10; hmax=0
    for t,im in tiles[r*3:r*3+3]:
        d.text((x,y),t,fill='black',font=font); sheet.paste(im,(x,y+24)); x+=im.width+10; hmax=max(hmax,im.height)
    y+=hmax+40
sheet.save('RENDERS/ESQUI_COMPARA_ALTURA_FUENTE_ROJA.png'); print(json.dumps(stats,indent=1))
