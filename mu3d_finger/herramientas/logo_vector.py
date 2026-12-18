# simbolo oficial (hoja de marca, recuadro "SIMBOLO SOLO") -> poligonos shapely en mm
import numpy as np, json, pickle
from PIL import Image
from skimage import measure
from shapely.geometry import Polygon
from shapely.ops import unary_union
from shapely import affinity
im=Image.open('logo/hoja_marca.png').convert('L').crop((760,40,950,205))
im=im.resize((im.width*8,im.height*8),Image.LANCZOS)
a=np.array(im,float)/255.0
mask=a<0.5
lab=measure.label(mask); props=measure.regionprops(lab)
# quedarse con el simbolo (componentes no diminutas)
keep=np.isin(lab,[p.label for p in props if p.area>400])
cs=measure.find_contours(np.pad(keep,1).astype(float),0.5)
polys=[]
for c in cs:
    if len(c)<20: continue
    P=Polygon(np.c_[c[:,1],-c[:,0]]).buffer(0)
    if P.area>50: polys.append(P)
# armar con agujeros por paridad (contornos anidados)
polys.sort(key=lambda p:-p.area); shape=None
for p in polys:
    if shape is None: shape=p; continue
    shape=shape.symmetric_difference(p)
shape=shape.buffer(0)
minx,miny,maxx,maxy=shape.bounds
print('px bounds',shape.bounds,'aspect w/h %.3f'%((maxx-minx)/(maxy-miny)))
pickle.dump(dict(shape=shape),open('logo/simbolo_px.pkl','wb'))
def to_mm(height_mm,thicken=0.08,simplify=0.02):
    s=affinity.translate(shape,-(minx+maxx)/2,-(miny+maxy)/2); k=height_mm/(maxy-miny); s=affinity.scale(s,k,k,origin=(0,0))
    s=s.buffer(thicken,32).buffer(0).simplify(simplify)
    return s
for h in (12.0,11.0):
    s=to_mm(h); print(h,'mm -> bounds',np.round(s.bounds,2),'area',round(s.area,1),'parts',len(getattr(s,'geoms',[s])))
    pickle.dump(s,open(f'logo/simbolo_{h:.0f}mm.pkl','wb'))
# preview
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
s=to_mm(12.0); fig,ax=plt.subplots(figsize=(6,5))
for g in getattr(s,'geoms',[s]):
    x,y=g.exterior.xy; ax.fill(x,y,'k')
    for r in g.interiors: x,y=r.xy; ax.fill(x,y,'w')
ax.set_aspect('equal'); ax.set_title('Simbolo oficial vectorizado, 12 mm alto, trazos engrosados +0,08 mm'); plt.savefig('logo/simbolo_12mm_preview.png',dpi=150)
