import json
from reportlab.lib.pagesizes import A4
from reportlab.platypus import (BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, Image, Table, TableStyle, PageBreak, KeepTogether, ListFlowable, ListItem)
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
pdfmetrics.registerFont(TTFont('DV','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('DVB','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'))
from reportlab.lib.fonts import addMapping
addMapping('DV',0,0,'DV'); addMapping('DV',1,0,'DVB'); addMapping('DV',0,1,'DV'); addMapping('DV',1,1,'DVB')
RED=colors.HexColor('#c8202a'); INK=colors.HexColor('#1d2330'); GREY=colors.HexColor('#5b6270'); LIGHT=colors.HexColor('#f1f3f6')
H1=ParagraphStyle('h1',fontName='DVB',fontSize=19,leading=24,textColor=INK,spaceAfter=6)
H2=ParagraphStyle('h2',fontName='DVB',fontSize=13,leading=17,textColor=RED,spaceBefore=8,spaceAfter=4)
B=ParagraphStyle('b',fontName='DV',fontSize=9.6,leading=13.2,textColor=INK)
S=ParagraphStyle('s',fontName='DV',fontSize=8.2,leading=11,textColor=GREY)
STEP=ParagraphStyle('st',parent=B,leftIndent=0)
P=lambda t,st=B: Paragraph(t,st)
D='PDF/'
def img(f,w):
    from PIL import Image as I
    im=I.open(D+f); r=im.height/im.width; return Image(D+f,width=w,height=w*r)
def box(flow,bg=LIGHT,border=None):
    t=Table([[flow]],colWidths=[170*mm]); st=[('BACKGROUND',(0,0),(-1,-1),bg),('LEFTPADDING',(0,0),(-1,-1),8),('RIGHTPADDING',(0,0),(-1,-1),8),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),6)]
    if border: st.append(('BOX',(0,0),(-1,-1),1,border))
    t.setStyle(TableStyle(st)); return t
def table(rows,cw,swatch=None):
    data=[[P(f'<b>{c}</b>',S) for c in rows[0]]]+[[P(str(c),B) if not hasattr(c,'wrap') else c for c in r] for r in rows[1:]]
    t=Table(data,colWidths=cw,repeatRows=1)
    st=[('BACKGROUND',(0,0),(-1,0),LIGHT),('LINEBELOW',(0,0),(-1,0),0.6,GREY),('LINEBELOW',(0,1),(-1,-1),0.25,colors.HexColor('#d8dce3')),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('TOPPADDING',(0,0),(-1,-1),3),('BOTTOMPADDING',(0,0),(-1,-1),3)]
    if swatch:
        for i,c in enumerate(swatch,1):
            if c: st.append(('BACKGROUND',(0,i),(0,i),colors.HexColor(c)))
    t.setStyle(TableStyle(st)); return t
def steps(items):
    return ListFlowable([ListItem(P(t,STEP),leftIndent=14,value=i+1) for i,t in enumerate(items)],bulletType='1',bulletFontName='DVB',bulletFontSize=10,bulletColor=RED,leftIndent=16)
def footer(c,doc):
    c.saveState(); c.setFont('DV',7.5); c.setFillColor(GREY)
    c.drawString(20*mm,10*mm,'MU 3D LAB · Finger Ski & Snowboard · Instrucciones de ensamblado · revisión 2026-12-18 · CANDIDATO (sin validación física)')
    c.drawRightString(190*mm,10*mm,f'{doc.page}'); c.setFillColor(RED); c.rect(20*mm,285*mm,170*mm,1.2*mm,fill=1,stroke=0); c.restoreState()
doc=BaseDocTemplate('PDF/MU3DLAB_Finger_Instrucciones_Ensamblado.pdf',pagesize=A4,leftMargin=20*mm,rightMargin=20*mm,topMargin=18*mm,bottomMargin=18*mm,
    title='MU 3D LAB Finger Ski & Snowboard — Instrucciones de ensamblado',author='MU 3D LAB',subject='Ensamblado botas MB40 / SB70')
doc.addPageTemplates([PageTemplate(id='p',frames=[Frame(20*mm,16*mm,170*mm,265*mm,id='f')],onPage=footer)])
X=[]
# ---------------- portada ----------------
X+= [Spacer(1,6*mm),P('MU 3D LAB · Finger Ski &amp; Snowboard',ParagraphStyle('k',parent=S,fontSize=10,textColor=RED)),
     P('Instrucciones de ensamblado: botas, fijaciones, esquís y tabla',H1),
     P('Esquí: bota <b>MB40</b> + fijación <b>MB42</b> + esquís MB42 · Snowboard: bota <b>SB70</b> + fijación <b>SB71/SB70</b> + tabla <b>SB78</b> · derecha (D) e izquierda (I)',B),Spacer(1,5*mm)]
X+= [Table([[img('ski_montada.png',80*mm),img('sb_montada.png',80*mm)]],colWidths=[85*mm,85*mm]),Spacer(1,4*mm)]
X+= [box(P('<b>Estado: CANDIDATO.</b> Estas piezas tienen verificación digital (ajustes, interferencias, reimportación), '
           'pero todavía <b>no se han impreso ni probado físicamente</b>. El pegamento y la estrategia de impresión con dos materiales '
           'se confirman con los ensayos A, B y C (ver <i>INFORME_ENSAYOS_A_B_C</i>).',B),bg=colors.HexColor('#fdf1f1'),border=RED),Spacer(1,4*mm)]
X+= [P('Contenido',H2),
     table([['','Sección','Página'],['','1 · Antes de empezar: piezas, herramientas y preparación','2'],['','2 · Bota de esquí MB40','3'],['','3 · Bota de snowboard SB70','5'],['','4 · Esquí completo: fijación MB42 y esquí','7'],['','5 · Snowboard completo: fijación y tabla SB78','9'],['','6 · Revisión final','12']],[8*mm,130*mm,32*mm]),
     Spacer(1,4*mm),
     P('Convención de colores en las imágenes: <font color="#c8202a"><b>rojo = TPU 95A</b></font> (carcasa flexible), <b>negro = PETG</b> (suela). '
       'Las piezas pequeñas de PETG se muestran en colores distintos solo para reconocerlas; se imprimen en el color que elijas. '
       'Las imágenes muestran la bota <b>derecha (D)</b>; la izquierda (I) es su espejo.',S)]
X.append(PageBreak())
# ---------------- 1 antes de empezar ----------------
X+= [P('1 · Antes de empezar',H1),P('Qué piezas lleva cada bota',H2),
     table([['Bota','Pieza impresa grande','Piezas pequeñas PETG (por bota)'],
            ['Esquí MB40','Bota = suela PETG + carcasa TPU 95A','4 hebillas (1–4) + 1 correa-anillo de velcro V2'],
            ['Snowboard SB70','Bota = suela PETG + carcasa y lengüeta TPU 95A','8 presillas (06–13) + 2 placas de ganchos (04, 05) + 1 círculo (14)']],[32*mm,62*mm,76*mm]),
     Spacer(1,2*mm),P('Cada archivo lleva en el nombre el lado (<b>D</b> o <b>I</b>) y el número de la pieza. No mezcles piezas de un lado con el otro: son espejo y no encajan cambiadas.',S),
     P('Material y herramientas',H2),
     table([['Necesario','Para qué'],
            ['Cúter fino / alicate de corte al ras','Quitar soportes y rebabas de las piezas PETG'],
            ['Lija fina (400–600) o lima de aguja','Repasar los puntos donde estaban los soportes, sobre todo en la cara que apoya en la bota'],
            ['Pinzas finas','Colocar presillas y el círculo 14'],
            ['Palillo o aguja','Poner una gota pequeña de pegamento'],
            ['Pegamento — <b>por confirmar</b>','Unir PETG sobre TPU. Pruébalo antes en restos de la cama A (ver recuadro)'],
            ['Cordón Ø 1,5 mm (snowboard)','Es el diámetro con el que se comprobó el paso por las presillas']],[62*mm,108*mm]),
     Spacer(1,3*mm),
     box(P('<b>Pegamento sin probar.</b> No hay todavía un pegamento validado para PETG sobre TPU 95A. Antes de pegar en una bota, haz una prueba '
           'en la probeta A (TPU sobre PETG): pega, deja curar el tiempo que indique el fabricante, dobla y tira con la mano. '
           'Usa poca cantidad: el TPU debe seguir doblándose y el pegamento no debe verse.',B),bg=colors.HexColor('#fff7e0')),
     P('Preparación',H2),
     steps(['Imprime las camas finales (o la bota del ensayo C) según la estrategia que haya salido bien en los ensayos A/B/C.',
            'Retira con cuidado los soportes. En el TPU no tires fuerte: corta los soportes al ras.',
            'Revisa que la suela PETG no tenga hilos ni rebabas en la parte que entra en la fijación.',
            '<b>Prueba en seco</b>: presenta cada pieza pequeña en su sitio sin pegamento. Todas están diseñadas para apoyar sin interferencia; si alguna no asienta, lija el punto de soporte, no la bota.',
            'Si en los ensayos se decidió imprimir la bota en dos partes (suela PETG y carcasa TPU por separado), primero pega la carcasa sobre la suela siguiendo la línea de color, y deja curar antes de seguir.'])]
X.append(PageBreak())
# ---------------- 2 esqui ----------------
pal=['#2f7de1','#f2a900','#2bb673','#9b59b6','#00a8a8']
X+= [P('2 · Bota de esquí MB40',H1),
     Table([[img('ski_explosion.png',95*mm),
             table([['','Pieza (PETG)','Dónde va'],['','Correa velcro V2 (anillo)','Arriba de la caña, en su asiento'],['','Hebilla 1','Caña, la de arriba'],['','Hebilla 2','Caña, debajo de la 1'],['','Hebilla 3','Empeine'],['','Hebilla 4','Puntera']],[6*mm,30*mm,34*mm],swatch=[pal[4],pal[0],pal[1],pal[2],pal[3]])]],
           colWidths=[98*mm,72*mm],style=[('VALIGN',(0,0),(-1,-1),'MIDDLE')]),
     P('Vista explosionada: cada pieza se separa en la dirección en que se coloca.',S),
     P('Pasos',H2),
     steps(['<b>Correa-anillo de velcro V2.</b> Es un anillo cerrado: se coloca <b>desde arriba</b>. Pásalo por el borde de la caña y bájalo hasta su asiento, '
            'justo encima de donde irá la hebilla 1 (entre 38 y 47 mm de altura). La caña de TPU es apenas más ancha que el interior del anillo (≈1 mm): '
            'apriétala un poco con los dedos para que pase. El detalle del velcro queda hacia afuera.',
            '<b>Hebillas 1 y 2 (caña).</b> Rodean la caña por delante y por los lados y quedan <b>abiertas por detrás</b>. Ábrelas un poco y empújalas '
            'desde el frente hasta que abracen la caña: la 1 arriba y la 2 debajo. Sus puntas quedan a ambos lados del logo de la espalda, sin taparlo.',
            '<b>Hebillas 3 (empeine) y 4 (puntera).</b> Se apoyan encima del pie. El TPU debajo tiene la forma de cada hebilla (se rellenó para que asienten planas): '
            'busca la posición en que apoyan sin balancearse.',
            '<b>Pegar.</b> Con todo en su sitio, levanta un extremo de cada pieza y pon una gota pequeña de pegamento (el que hayas probado) en 2–3 puntos de contacto. '
            'Presiona y respeta el tiempo de curado. El anillo de velcro no necesita pegamento si queda firme en su asiento.',
            '<b>No pegues nada en la suela.</b> La suela PETG es la que entra en la fijación del esquí y no debe tener restos.'])]
X.append(PageBreak())
X+= [P('Bota de esquí montada',H2),
     Table([[img('ski_montada.png',82*mm),img('ski_montada_atras.png',82*mm)]],colWidths=[85*mm,85*mm]),
     Table([[P('Vista delantera: anillo de velcro arriba, hebillas 1–2 en la caña, 3–4 sobre el pie.',S),P('Vista trasera: hebillas abiertas por detrás, el logo queda libre entre sus puntas.',S)]],colWidths=[85*mm,85*mm]),
     P('Paso a paso',H2),
     Table([[img('ski_p1.png',54*mm),img('ski_p2.png',54*mm),img('ski_p3.png',54*mm)],
            [P('1 · Anillo de velcro desde arriba',S),P('2 · Hebillas 1 y 2 desde el frente',S),P('3 · Hebillas 3 y 4 sobre el pie',S)]],colWidths=[57*mm]*3),
     Spacer(1,3*mm),
     box(P('<b>Comprobación esquí:</b> ☐ anillo asentado y recto · ☐ hebillas 1–2 paralelas, sin tapar el logo · ☐ hebillas 3–4 apoyadas sin balanceo · '
           '☐ sin pegamento visible · ☐ suela limpia · ☐ la bota se dobla sin despegar ninguna pieza.',B))]
X.append(PageBreak())
# ---------------- 3 snowboard ----------------
X+= [P('3 · Bota de snowboard SB70',H1),
     Table([[img('sb_explosion.png',92*mm),
             table([['','Pieza (PETG)','Cant.'],['','Placas de ganchos 04 y 05','2'],['','Presillas 06–13','8'],['','Círculo 14','1']],[6*mm,50*mm,14*mm],swatch=[pal[0],pal[1],pal[2]])]],
           colWidths=[98*mm,72*mm],style=[('VALIGN',(0,0),(-1,-1),'MIDDLE')]),
     P('La lengüeta ya viene impresa con la bota, por dentro, y <b>solo unida abajo</b>: no se pega ni se monta.',S),
     P('Presillas: cuál va en cada sitio',H2),
     table([['Posición (de la puntera al tobillo)','Lado A','Lado B','Largo'],
            ['1 · Puntera','12','13','larga (7,8 mm)'],['2 · Medio','06','08','corta (6,6 mm)'],['3 · Medio','07','09','corta (6,6 mm)'],['4 · Empeine alto','10','11','la más larga (11,3 mm)']],[62*mm,26*mm,26*mm,56*mm]),
     Spacer(1,1.5*mm),P('Las dos del medio de cada lado son más cortas que las de los extremos. Todas quedan alineadas, con la misma separación (≈4,4 mm) y asomando lo mismo desde el borde.',S),
     P('Pasos',H2),
     steps(['<b>Presillas.</b> Cada presilla tiene una <b>patita</b> debajo de la cola (0,6 mm) que entra en su <b>agujero</b> de la carcasa (0,7 mm). '
            'Coloca la presilla con el <b>ojito redondo hacia la abertura</b> de los cordones, mete la patita en el agujero y apoya la cola plana sobre la bota. '
            'Pon una gota mínima de pegamento bajo la cola, nunca en el ojito.',
            '<b>Placas de ganchos 04 y 05.</b> Van a los lados de la caña, sobre el panel, siguiendo la costura (mismo largo y posición que el diseño). '
            'Los ganchos miran hacia afuera para recibir el cordón. Presenta en seco, luego pega con 2–3 gotas en el centro de la placa.',
            '<b>Círculo 14.</b> Va en el frente de la lengüeta, arriba. Pega con una gota pequeña. La lengüeta debe seguir libre arriba.',
            '<b>Cordones Ø 1,5 mm.</b> Empieza en la puntera (12/13) y sube cruzando: 06/08 → 07/09 → 10/11 → ganchos de las placas.'])]
X.append(PageBreak())
X+= [P('Bota de snowboard montada',H2),
     Table([[img('sb_montada.png',82*mm),img('sb_presillas_zoom.png',82*mm)]],colWidths=[85*mm,85*mm]),
     Table([[P('Vista delantera: placas de ganchos (azul) a los lados, presillas (amarillo) y círculo 14 (verde) en la lengüeta.',S),
             P('Vista desde arriba: las 4 presillas de cada lado alineadas, con el ojito hacia la abertura.',S)]],colWidths=[85*mm,85*mm]),
     Spacer(1,2*mm),img('sb_montada_atras.png',80*mm),P('Vista trasera: el logo queda libre en la espalda, por encima de la suela.',S),
     Spacer(1,3*mm),
     box(P('<b>Comprobación snowboard:</b> ☐ 8 presillas con la patita dentro de su agujero · ☐ ojitos redondos libres de pegamento · ☐ cordón de 1,5 mm pasa por todos los ojitos · '
           '☐ placas planas sobre la costura · ☐ círculo 14 centrado · ☐ lengüeta libre arriba · ☐ suela limpia.',B))]
X.append(PageBreak())
# ---------------- 4 esqui completo ----------------
GOOD=colors.HexColor('#eaf6ee'); WARN=colors.HexColor('#fff7e0')
def res_table(rows):
    data=[[P('<b>Prueba digital</b>',S),P('<b>Medida</b>',S),P('<b>Resultado</b>',S)]]
    st=[('BACKGROUND',(0,0),(-1,0),LIGHT),('LINEBELOW',(0,0),(-1,0),0.6,GREY),('LINEBELOW',(0,1),(-1,-1),0.25,colors.HexColor('#d8dce3')),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('TOPPADDING',(0,0),(-1,-1),2.5),('BOTTOMPADDING',(0,0),(-1,-1),2.5)]
    for i,(a,b,c,ok) in enumerate(rows,1):
        data.append([P(a,S),P(b,S),P(c,S)]); st.append(('BACKGROUND',(2,i),(2,i),GOOD if ok=='ok' else WARN))
    t=Table(data,colWidths=[52*mm,62*mm,56*mm]); t.setStyle(TableStyle(st)); return t
X+= [P('4 · Esquí completo: bota + fijación MB42 + esquí',H1),
     Table([[img('ski_explosion_binding.png',96*mm),
             table([['','Pieza','Material'],['','Esquí MB42 (10, 21, 26 o 28)','PLA'],['','Base de fijación MB42 (2 tetones abajo)','PETG'],['','Talonera MB42','PETG'],['','Pasador Ø 1,75 (prueba también 1,65 / 1,85)','PETG'],['','Bota MB40 montada (sección 2)','TPU + PETG']],[6*mm,48*mm,18*mm],swatch=[None,'#2f7de1','#f2a900','#2bb673','#c8202a'])]],
           colWidths=[99*mm,71*mm],style=[('VALIGN',(0,0),(-1,-1),'MIDDLE')]),
     P('Vista explosionada de un esquí (derecho). El otro esquí lleva las mismas piezas de fijación y la bota izquierda.',S),
     P('Pasos',H2),
     steps(['<b>Elige el esquí.</b> Los cuatro diseños MB42 (10, 21, 26 y 28) tienen los agujeros en el mismo sitio, comprobado: dos alojamientos ciegos Ø 2,8 × 1,5 mm separados 37,5 mm. No abras agujeros nuevos.',
            '<b>Presenta la base.</b> Mete los dos tetones Ø 2,4 de la base en los dos agujeros del esquí, con la <b>talonera hacia la cola</b> (el lado corto del esquí) y la punta de la base hacia la espátula. Debe asentar plana sin forzar. <b>Todavía no pegues.</b>',
            '<b>Talonera y pasador.</b> Coloca la talonera en la parte de atrás de la base, alinea sus agujeros Ø 2,0 con el de la base y mete el pasador de <b>Ø 1,75</b> (holgura 0,25 mm). Si queda flojo, prueba el de 1,85; si no entra, el de 1,65. El pasador mide 10 mm, el ancho de la talonera. Comprueba que la talonera gira sin trabarse. No calientes el pasador sobre la pieza.',
            '<b>Prueba la bota.</b> Apoya la suela de la bota en la base, con la puntera hacia la espátula, y cierra la talonera sobre el talón. Debe abrir y cerrar sin forzar, igual que con la bota roja original.',
            '<b>Fija la base</b> solo cuando todo calce, con un método de unión PLA/PETG que hayas probado antes. Haz lo mismo con el otro esquí y la bota izquierda.'])]
X.append(PageBreak())
X+= [P('Esquí montado y resultados de la prueba digital',H2),
     img('skifull_persp.png',165*mm),
     Table([[img('ski_binding_zoom.png',82*mm),img('ski_talon_zoom.png',82*mm)],
            [P('Bota en la fijación: la base entra en el esquí por sus dos tetones.',S),P('Talón: la talonera cerrada sobre el talón de la suela, con su pasador.',S)]],colWidths=[85*mm,85*mm]),
     Spacer(1,2*mm),
     res_table([
       ('Tetones de la base en el esquí','Ø 2,4 en Ø 2,8 · separación 37,5 = 37,5 mm · tetón 1,2 en agujero 1,5','Encaja: 0,2 mm por lado y 0,3 mm de aire abajo','ok'),
       ('Base sobre el esquí','Penetración con la base apoyada','0 mm³: asiento plano (solo contacto)','ok'),
       ('Bota en la base','Suela / carcasa / hebillas / velcro contra la base','0,24 mm³ la suela (roce mínimo; la bota roja original da 0,58); el resto 0','ok'),
       ('Bota contra el esquí','Todas las piezas de la bota','0 mm³','ok'),
       ('Pasador de la talonera','Ø 1,75 en agujeros Ø 2,0','Holgura 0,25 mm, sin choque','ok'),
       ('Talonera cerrada sobre el talón','Cierre a 35° (mi montaje digital)','46 mm³ de apriete, igual que la bota roja original (48 mm³), que ya probaste en físico: no es un choque nuevo','warn'),
       ('Ancho','Bota 27,7 mm · esquí 19,3 mm','La bota sobresale a los lados, sin tocar el esquí','ok')]),
     Spacer(1,1.5*mm),P('Verde: encaja en digital. Amarillo: comprobar en la prueba física. La suela MB40 no se modificó.',S)]
X.append(PageBreak())
# ---------------- 5 snowboard completo ----------------
X+= [P('5 · Snowboard completo: bota + fijación + tabla SB78',H1),
     Table([[img('sb_explosion_binding.png',90*mm),
             table([['','Pieza (por pie)','Mat.'],['','Base SB71 con highback (2 tetones abajo)','PETG'],['','Footbed (plantilla, 4 tetones)','TPU'],['','Correa de puntera semicóncava','TPU'],['','Guía de puntera (escalera)','TPU'],['','Almohadilla de tobillo','TPU'],['','Guía de tobillo (escalera)','TPU'],['','2 hebillas: base con botón + tapa + 2 pasadores','PETG']],[6*mm,51*mm,16*mm],swatch=['#4a5060','#2bb673','#2f7de1','#f2a900','#9b59b6','#00a8a8',None])]],
           colWidths=[93*mm,77*mm],style=[('VALIGN',(0,0),(-1,-1),'MIDDLE')]),
     P('Vista explosionada de la fijación derecha sobre la tabla.',S),
     P('Montar la fijación (antes de la tabla)',H2),
     steps(['<b>Separa D e I.</b> Por pie: una base, un footbed, dos correas, dos guías, dos hebillas y cuatro pasadores.',
            '<b>Footbed.</b> Mete sus 4 tetones (Ø 2,35) en los 4 agujeros del piso de la base (Ø 3,0). Queda apoyado entre la base y la suela de la bota, sin sobresalir.',
            '<b>Correas y guías.</b> La base tiene 4 botones laterales (dos delante y dos detrás). Cada ojal (Ø 2,4–2,45) se encaja <b>a presión</b> sobre la cabeza del botón (Ø 2,8–3,0) y queda girando en el cuello (Ø 1,95–2,1). '
            'Delante: correa de puntera en un lado y su guía en el otro. Detrás: almohadilla de tobillo en un lado y su guía en el otro. Las dos guías (escaleras) quedan en el mismo lado, como en la imagen de la página siguiente.',
            '<b>Hebillas.</b> Monta cada base de hebilla con su tapa y los dos pasadores (cabeza abajo en una oreja, arriba en la otra, ver imagen). Prueba primero el collar de 1,92 mm (hay variantes de 1,82 y 2,02 mm). Comprueba que la tapa gira. '
            'Pasa la escalera de la guía por la hebilla y abre y cierra varias veces sin forzar.'])]
X.append(PageBreak())
X+= [P('Montar en la tabla',H2),
     steps(['<b>Elige la tabla:</b> SB01, SB02, SB04 o SB09. Las cuatro tienen los mismos 4 agujeros funcionales Ø 2,8 × 1,5 mm, comprobado. Los otros 28 puntos son decorativos: no los perfores.',
            '<b>Base derecha (D)</b> en el par de agujeros del lado <b>contrario al gato</b>; <b>base izquierda (I)</b> en el par del <b>lado del gato</b>. Por la posición de sus tetones, cada base solo entra en su par: la D queda a +12° y la I a −12°, con 76 mm entre centros (stance). Las dos punteras miran al mismo canto.',
            '<b>Asiento.</b> Los tetones Ø 2,4 entran en los agujeros Ø 2,8 sin forzar. La base debe quedar plana sobre la tabla. Pega solo después de probar un método de unión PLA/PETG; no hay tornillos ni regulación posterior.',
            '<b>Bota.</b> Mete la bota con el talón contra el highback, cierra primero el tobillo y después la puntera. No fuerces el dedo ni las correas.']),
     Table([[img('sb_binding_zoom.png',86*mm),img('sb_hebilla_kit.png',62*mm)],
            [P('Bota derecha en su fijación sobre la tabla.',S),P('Hebilla: base (gris), tapa (lila) y los dos pasadores (verde) en las orejas.',S)]],colWidths=[100*mm,70*mm]),
     img('sbfull_persp.png',150*mm),
     P('Tabla completa: D a +12°, I a −12°, stance de 76 mm.',S)]
X.append(PageBreak())
X+= [P('Resultados de la prueba digital — snowboard',H2),
     img('sbfull_top.png',160*mm),Spacer(1,2*mm),
     res_table([
       ('Tetones de la base en la tabla','Ø 2,4 en Ø 2,8 · distancia 31,24 = 31,24 mm · tetón 1,2 en agujero 1,5','Encaja: 0,2 mm por lado y 0,31 mm de aire abajo · stance 76,0 mm · ±12,0°','ok'),
       ('Base sobre la tabla (las 4 tablas)','Penetración','0 mm³: asiento plano','ok'),
       ('Bota en la base','Carcasa, suela, placas, presillas y círculo 14','0 mm³ en todas las piezas, D e I','ok'),
       ('Footbed','Entre el piso de la base y la suela','0,17 mm³ con la base y 0,12 mm³ con la suela: asiento justo','ok'),
       ('Ojales de las correas en los botones','Ojal Ø 2,45 · cuello Ø 1,95–2,1 · cabeza Ø 2,8–3,0','Gira con 0,35–0,5 mm de holgura; entra a presión por la cabeza. Correas contra la base: 0','ok'),
       ('Correa de puntera contra la bota','Cerrada sobre la puntera','0,08 mm³ (roce)','ok'),
       ('Almohadilla de tobillo contra las presillas nuevas','Ojitos 07, 09, 10 y 11','Apoya unos 0,4 mm sobre los ojitos (5,6 mm³). Con las presillas originales daba 0. Es TPU y se acomoda; revisa en físico que cierre bien','warn'),
       ('Pasadores de las hebillas','Collar Ø 1,92 en agujero Ø 1,90 · eje Ø 1,60','Collar a presión (0,02 mm); eje gira con 0,30 mm','ok'),
       ('Bordes de la tabla','Huella de bota y correas','La puntera de la bota sobresale 0,2 mm del canto y la correa de puntera hasta 3,3 mm, en el aire, sin tocar la tabla','ok'),
       ('Posición de la hebilla sobre la correa','—','No comprobada en digital: el montaje de referencia SB70 (GLB, 25 MB) pasa el límite de descarga. Sigue la foto de la guía SB70','warn')]),
     Spacer(1,1.5*mm),P('Verde: encaja en digital. Amarillo: comprobar en la prueba física. Fijaciones y tablas sin modificar.',S)]
X.append(PageBreak())
# ---------------- 6 revision final ----------------
X+= [P('6 · Revisión final',H1),
     table([['☐','Comprobación'],
            ['☐','Cada bota y cada fijación llevan solo piezas de su lado (D con D, I con I).'],
            ['☐','No hay pegamento a la vista ni en la suela.'],
            ['☐','Doblar suavemente la bota 10 veces: ninguna pieza PETG se despega.'],
            ['☐','La línea de color TPU/PETG del talón queda pareja (sin manchas negras subiendo).'],
            ['☐','El logo de la espalda se lee bien y no lo tapa ninguna pieza.'],
            ['☐','Esquí: la base asienta plana, la talonera gira con su pasador y cierra sobre el talón sin forzar.'],
            ['☐','Snowboard: footbed plano, las 4 correas giran en sus botones, las hebillas abren y cierran.'],
            ['☐','Snowboard: bases a +12° (D) y −12° (I), planas sobre la tabla, punteras al mismo canto.'],
            ['☐','La bota entra y sale de su fijación sin forzar.']],[10*mm,160*mm]),
     Spacer(1,4*mm),
     box(P('<b>Pendiente antes de dar todo por bueno</b><br/>'
           '• Confirmar el pegamento con la probeta A, y el método de unión PLA/PETG para fijar las bases.<br/>'
           '• Confirmar en Creality Print / SPARKX i7 si la impresora alterna sola entre PETG (CFS) y TPU (bobina externa). Si no puede, usar la alternativa elegida en los ensayos.<br/>'
           '• Imprimir y probar A → B → C, anotando los resultados en el informe de ensayos.<br/>'
           '• En la prueba física: cierre de la talonera (esquí), almohadilla de tobillo sobre los ojitos (snowboard) y posición de las hebillas.<br/>'
           'Hasta entonces, estas instrucciones son para un <b>prototipo de prueba</b>, no para producción.',B),bg=colors.HexColor('#fdf1f1'),border=RED),
     Spacer(1,4*mm),
     P('Archivos de referencia (Drive, revisión REV_2026-12-18_CLAUDE): CANDIDATOS (STL por pieza, 3MF de ensamble, GLB), CAMAS_FINALES_3MF, PRUEBAS (camas A/B/C e informe). '
       'Fijaciones y tablas: FUENTES_INTACTAS (MB42, SB71, SB70, SB78), sin modificar.',S)]
doc.build(X)
print('ok')
