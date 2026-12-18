"""render.py: scene of meshes -> PNG views via three.js headless. Usage from python: render(meshes, views, outdir)"""
import os, json, subprocess, tempfile, numpy as np, trimesh
from PIL import Image, ImageDraw, ImageFont
TOOLS=os.path.dirname(os.path.abspath(__file__))
VIEWS={ # dir points from target to camera; boot frame: X forward(toe +X), Y left, Z up
 'frente':dict(dir=[1,0,0],ortho=True),'posterior':dict(dir=[-1,0,0],ortho=True),
 'lateral_Ymas':dict(dir=[0,1,0],ortho=True),'lateral_Ymenos':dict(dir=[0,-1,0],ortho=True),
 'superior':dict(dir=[0,0,1],up=[1,0,0],ortho=True),'inferior':dict(dir=[0,0,-1],up=[1,0,0],ortho=True),
 'perspectiva':dict(dir=[1,-1.1,0.8]),'perspectiva_post':dict(dir=[-1,1.1,0.8])}
def render(meshes, views, outdir, w=900, h=700, bg=0xeceff3):
    os.makedirs(outdir, exist_ok=True)
    tmp=tempfile.mkdtemp(dir=os.path.join(TOOLS,'..'))
    sc={'w':w,'h':h,'bg':bg,'meshes':[]}
    for i,m in enumerate(meshes):
        fn=f'm{i}.stl'; trimesh.Trimesh(m['V'],m['F'],process=False).export(os.path.join(tmp,fn))
        sc['meshes'].append({'file':'/'+fn,'color':m.get('color',0xcc2233),'opacity':m.get('opacity',1),'flat':m.get('flat',False),'noFit':m.get('noFit',False)})
    json.dump(sc,open(os.path.join(tmp,'scene.json'),'w'))
    vl=[dict(name=n,**v) for n,v in views.items()]
    json.dump(vl,open(os.path.join(tmp,'views.json'),'w'))
    subprocess.run(['node',os.path.join(TOOLS,'render.js'),tmp,'scene.json',os.path.join(tmp,'views.json'),os.path.abspath(outdir)],check=True,cwd=TOOLS)
    return [os.path.join(outdir,n+'.png') for n in views]
def sheet(paths, labels, out, cols=4, title='', subtitle='', cell=(450,350)):
    rows=(len(paths)+cols-1)//cols; W=cols*cell[0]; H=rows*(cell[1]+28)+70
    im=Image.new('RGB',(W,H),'white'); d=ImageDraw.Draw(im)
    try: fb=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
    except: fb=f=ImageFont.load_default()
    d.text((12,8),title,fill='black',font=fb); d.text((12,40),subtitle,fill=(70,70,70),font=f)
    for i,(p,l) in enumerate(zip(paths,labels)):
        r,c=divmod(i,cols); x=c*cell[0]; y=70+r*(cell[1]+28)
        d.text((x+8,y+4),l,fill='black',font=f); t=Image.open(p).convert('RGB'); t.thumbnail(cell); im.paste(t,(x,y+26))
    im.save(out); return out
