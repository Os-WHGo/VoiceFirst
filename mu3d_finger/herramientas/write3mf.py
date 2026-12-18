"""Minimal core-spec 3MF writer: objects made of parts (mesh objects) grouped by components, basematerials per part."""
import zipfile,numpy as np
def write_3mf(path, items, materials=(('PETG','#2B313BFF'),('TPU 95A','#CC2233FF')), unit='millimeter', title=''):
    # items: list of dict(name, parts=[dict(name,V,F,mat)], offset=(x,y,z))
    out=['<?xml version="1.0" encoding="UTF-8"?>',
     f'<model unit="{unit}" xml:lang="es-ES" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">',
     f'<metadata name="Title">{title}</metadata><metadata name="Designer">MU 3D LAB</metadata>','<resources>',
     '<basematerials id="1">'+''.join(f'<base name="{n}" displaycolor="{c}"/>' for n,c in materials)+'</basematerials>']
    mi={n:i for i,(n,_) in enumerate(materials)}; oid=2; builds=[]
    for it in items:
        comp=[]
        for p in it['parts']:
            V=np.asarray(p['V'],float); F=np.asarray(p['F'],int)
            vs=''.join(f'<vertex x="{x:.4f}" y="{y:.4f}" z="{z:.4f}"/>' for x,y,z in V)
            ts=''.join(f'<triangle v1="{a}" v2="{b}" v3="{c}"/>' for a,b,c in F)
            out.append(f'<object id="{oid}" type="model" name="{p["name"]}" pid="1" pindex="{mi[p["mat"]]}"><mesh><vertices>{vs}</vertices><triangles>{ts}</triangles></mesh></object>')
            comp.append(oid); oid+=1
        out.append(f'<object id="{oid}" type="model" name="{it["name"]}"><components>'+''.join(f'<component objectid="{c}"/>' for c in comp)+'</components></object>')
        ox,oy,oz=it.get('offset',(0,0,0)); builds.append(f'<item objectid="{oid}" transform="1 0 0 0 1 0 0 0 1 {ox:.4f} {oy:.4f} {oz:.4f}"/>'); oid+=1
    out+=['</resources>','<build>']+builds+['</build>','</model>']
    with zipfile.ZipFile(path,"w",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        z.writestr('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>')
        z.writestr('_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>')
        z.writestr('3D/3dmodel.model','\n'.join(out))
