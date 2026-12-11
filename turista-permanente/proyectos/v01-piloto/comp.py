"""v01 piloto · compositor: mapa 3D (render three.js) + noticiero de época + doble exposición + fotos reales + cierre.
uso: python3 comp.py <seguir|suscribir> [t0 t1 salida.mp4]   ·   python3 comp.py still <t> [...]
Todo es función de t (sin estado), así que se puede trocear en paralelo y los fundidos evalúan dos tramos a la vez."""
import sys, math, json, subprocess, functools, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
PH = os.path.expanduser('~/claude-video/v01-nombre/assets/prep/photos')
FR = f'{HERE}/frames'
W, H, FPS = 1080, 1920, 30
END = 67.185
F = lambda n: f'{HERE}/fonts/{n}.ttf'
INK, CREAM = np.array([.13, .12, .11]), np.array([.94, .9, .82])

def clamp(x, a=0., b=1.): return max(a, min(b, x))
def seg(t, a, b): return clamp((t - a) / (b - a))
def eo(x): x = clamp(x); return 1 - (1 - x) ** 3
def ss(x): x = clamp(x); return x * x * (3 - 2 * x)
def hsh(i): s = math.sin(i * 127.1 + 311.7) * 43758.5453; return s - math.floor(s)
def vnoise(x):                                   # ruido de valor 1D suave
    i = math.floor(x); f = x - i; f = f * f * (3 - 2 * f); return hsh(i) * (1 - f) + hsh(i + 1) * f

@functools.lru_cache(None)
def photo(name): return Image.open(f'{PH}/{name}.jpg').convert('RGB')
@functools.lru_cache(None)
def font(n, s): return ImageFont.truetype(F(n), s)

def kb(name, tw, th, p, z0=1.0, z1=1.08, cx0=.5, cy0=.5, cx1=.5, cy1=.5):
    """Ken Burns: recorte con relación tw:th, zoom z0→z1 y centro (cx,cy) en fracciones, p∈[0,1]."""
    im = photo(name); iw, ih = im.size; r = tw / th
    bw, bh = (ih * r, ih) if iw / ih > r else (iw, iw / r)
    p = ss(p); z = z0 + (z1 - z0) * p; cw, ch = bw / z, bh / z
    cx, cy = (cx0 + (cx1 - cx0) * p) * iw, (cy0 + (cy1 - cy0) * p) * ih
    x0 = min(max(cx - cw / 2, 0), iw - cw); y0 = min(max(cy - ch / 2, 0), ih - ch)
    return np.asarray(im.resize((tw, th), Image.BICUBIC, box=(x0, y0, x0 + cw, y0 + ch))).astype(np.float32) / 255

# ———— capas de texto (cacheadas): RGBA float ————
@functools.lru_cache(None)
def txt(s, fnt, size, col=(239, 230, 210), sp=0, align='c', shadow=0):
    f = font(fnt, size); ws = [f.getlength(ch) + sp for ch in s]; tw = int(sum(ws) - sp) + 4
    asc, desc = f.getmetrics(); pad = 30 if shadow else 4
    im = Image.new('RGBA', (tw + 2 * pad, asc + desc + 2 * pad), (0, 0, 0, 0)); d = ImageDraw.Draw(im); x = pad
    for ch, w in zip(s, ws): d.text((x, pad), ch, font=f, fill=col + (255,)); x += w
    a = np.asarray(im).astype(np.float32) / 255
    if shadow:
        sh = np.asarray(Image.fromarray((a[..., 3] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(shadow))).astype(np.float32) / 255
        rgb = a[..., :3] * a[..., 3:] ; al = a[..., 3] + sh * .55 * (1 - a[..., 3])
        a = np.dstack([np.where(al[..., None] > 0, rgb / np.maximum(al[..., None], 1e-4), 0), al])
    return a, pad, align

def put(cv, layer, x, y, alpha=1.):
    """pega una capa de texto centrada (align c) o a la izquierda en x; y = línea superior del texto."""
    if alpha <= .01: return
    a, pad, align = layer; h, w = a.shape[:2]
    x0 = int(x - w / 2) if align == 'c' else int(x - pad) if align == 'l' else int(x - w + pad); y0 = int(y - pad)
    xa, ya, xb, yb = max(x0, 0), max(y0, 0), min(x0 + w, W), min(y0 + h, H)
    if xa >= xb or ya >= yb: return
    s = a[ya - y0:yb - y0, xa - x0:xb - x0]; k = s[..., 3:] * alpha
    cv[ya:yb, xa:xb] = cv[ya:yb, xa:xb] * (1 - k) + s[..., :3] * k

# ═══════════ NOTICIERO (archivo proyectado) ═══════════
GW, GH, GX, GY = 1000, 730, 40, 560                 # ventanilla 1,37:1
@functools.lru_cache(None)
def gate_masks():
    m = Image.new('L', (GW, GH), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, GW - 1, GH - 1), 22, fill=255)
    m = np.asarray(m.filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32) / 255
    yy, xx = np.mgrid[0:GH, 0:GW]; d = np.sqrt(((xx - GW / 2) / (GW * .62)) ** 2 + ((yy - GH / 2) / (GH * .62)) ** 2)
    vig = np.clip(1.08 - .55 * d ** 2.2, .35, 1).astype(np.float32)
    big = Image.new('L', (W, H), 0); ImageDraw.Draw(big).rounded_rectangle((GX, GY, GX + GW, GY + GH), 22, fill=255)
    spill = np.asarray(big.filter(ImageFilter.GaussianBlur(60))).astype(np.float32) / 255
    return m, vig, spill

def silver(rgb, t, seed):
    """color → plata de época: tono, curva, parpadeo, grano, rayas y polvo."""
    L = rgb @ np.array([.3, .59, .11], np.float32)
    L = np.clip((L - .48) * 1.18 + .5, 0, 1) ** 1.08
    fl = 1 + .045 * (vnoise(t * 18 + seed) - .5) * 2
    rng = np.random.default_rng(int(t * FPS) * 7 + seed)
    g = rng.normal(0, .05, (GH // 2 + 1, GW // 2 + 1)).astype(np.float32)
    g = np.repeat(np.repeat(g, 2, 0), 2, 1)[:GH, :GW]
    m, vig, _ = gate_masks()
    L = (L * fl + g) * vig
    fi = int(t * FPS)
    for k in range(2):                              # rayas verticales que duran unos fotogramas
        r = hsh(fi // 5 * 3 + k + seed)
        if r < .55:
            x = int(hsh(fi // 5 * 7 + k) * GW); w = 1 + int(hsh(fi + k) * 2); L[:, x:x + w] = np.clip(L[:, x:x + w] + (.35 if k else -.3), 0, 1)
    for k in range(5):                              # polvo
        if hsh(fi * 13 + k) < .35:
            x, y, r = int(hsh(fi * 3 + k) * GW), int(hsh(fi * 5 + k) * GH), 2 + int(hsh(fi * 11 + k) * 5)
            L[max(0, y - r):y + r, max(0, x - r):x + r] *= .25 if k % 2 else 1.0
            if k % 2 == 0: L[max(0, y - r):y + r, max(0, x - 1):x + 1] = .95
    L = np.clip(L, 0, 1)
    return np.clip(np.dstack([L * 1.02, L * .985, L * .92]), 0, 1), fl

def news_canvas(gate_rgb, t, seed=0, card=None, cap=None, plain=False):
    """compone la ventanilla sobre negro con temblor de proyección, halo de luz y textos en las franjas."""
    cv = np.zeros((H, W, 3), np.float32) + np.array([.035, .032, .03], np.float32)
    img, fl = (gate_rgb, 1.) if plain else silver(gate_rgb, t, seed)
    m, vig, spill = gate_masks()
    cv += spill[..., None] * np.array([.10, .09, .075], np.float32) * fl
    dx = int(round(2.2 * (vnoise(t * 7 + 3) - .5) * 2)); dy = int(round(3 * (vnoise(t * 6 + 9) - .5) * 2))
    y0, x0 = GY + dy, GX + dx
    cv[y0:y0 + GH, x0:x0 + GW] = cv[y0:y0 + GH, x0:x0 + GW] * (1 - m[..., None]) + img * m[..., None]
    if card: card(cv)
    if cap: put(cv, txt(cap, 'BarlowCondensed-500', 28, (170, 163, 150), 2, 'l'), GX + 6, GY - 42, 1)
    return cv

def title_card(cv, kicker, title, t, t0, size=104, y=250):
    a = seg(t, t0, t0 + .35)
    if kicker: put(cv, txt(kicker, 'BarlowCondensed-600', 40, (214, 168, 92), 10), W / 2, y, a)
    put(cv, txt(title, 'PlayfairDisplay-900', size, (239, 230, 210), 2), W / 2, y + 56, seg(t, t0 + .12, t0 + .5))

def intertitle(lines, t):
    """intertítulo de cine mudo dentro de la ventanilla: marco doble art déco y texto crema."""
    im = Image.new('RGB', (GW, GH), (22, 21, 20)); d = ImageDraw.Draw(im)
    for i, (r, wd) in enumerate([(26, 4), (40, 2)]): d.rectangle((r, r, GW - r, GH - r), outline=(200, 192, 176), width=wd)
    for cx, cy in [(40, 40), (GW - 40, 40), (40, GH - 40), (GW - 40, GH - 40)]: d.ellipse((cx - 9, cy - 9, cx + 9, cy + 9), fill=(200, 192, 176))
    yy = GH / 2 - sum(s for _, _, s in lines) * .62
    for s, fn, sz in lines:
        f = font(fn, sz); w = f.getlength(s); d.text(((GW - w) / 2, yy), s, font=f, fill=(232, 224, 208)); yy += sz * 1.25
    return np.asarray(im).astype(np.float32) / 255

@functools.lru_cache(None)
def poster(strike, stamp):
    """cartel publicitario: ILUSTRACIÓN NUESTRA (no es un cartel real). LONDON tachado → WHISTLER."""
    im = Image.new('RGB', (GW, GH), (226, 214, 188)); d = ImageDraw.Draw(im)
    m = photo('P02').convert('L').resize((GW - 120, int((GW - 120) * 1139 / 1920)))
    m = m.point(lambda v: 0 if v < 120 else 255).convert('L')        # dos tintas
    m = m.crop((0, 0, m.width, min(m.height, GH - 380))); ink = Image.new('RGB', m.size, (36, 58, 82)); im.paste(ink, (60, 370), Image.eval(m, lambda v: 255 - v))
    d.rectangle((20, 20, GW - 20, GH - 20), outline=(36, 58, 82), width=5)
    f1, f2, f3 = font('PlayfairDisplay-900', 120), font('BarlowCondensed-600', 44), font('BarlowCondensed-500', 26)
    d.text((GW / 2 - f2.getlength('ESQUÍ EN LA COSTA DEL PACÍFICO') / 2, 52), 'ESQUÍ EN LA COSTA DEL PACÍFICO', font=f2, fill=(36, 58, 82))
    word = 'LONDON'; w = f1.getlength(word); d.text((GW / 2 - w / 2, 98), word, font=f1, fill=(36, 58, 82))
    if strike:
        k = strike; x0, x1 = GW / 2 - w / 2 - 20, GW / 2 + w / 2 + 20
        d.line((x0, 180, x0 + (x1 - x0) * k, 168), fill=(196, 40, 30), width=16)
    if stamp:
        f4 = font('PlayfairDisplay-900', 150); s = 'WHISTLER'; w4 = f4.getlength(s)
        lay = Image.new('RGBA', (int(w4) + 80, 230), (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
        dl.rectangle((6, 6, lay.width - 6, lay.height - 6), fill=(236, 226, 200, int(255 * stamp)), outline=(150, 30, 24, int(255 * stamp)), width=8)
        dl.text((40, 8), s, font=f4, fill=(150, 30, 24, int(255 * stamp)))
        sc = 1.25 - .25 * stamp; lay = lay.resize((int(lay.width * sc), int(lay.height * sc)), Image.BICUBIC)
        lay = lay.rotate(-4, expand=True, resample=Image.BICUBIC); im.paste(lay, (int(GW / 2 - lay.width / 2), int(300 - lay.height / 2)), lay)
    d.text((GW - 40 - f3.getlength('ILUSTRACIÓN'), GH - 52), 'ILUSTRACIÓN', font=f3, fill=(36, 58, 82))
    return np.asarray(im).astype(np.float32) / 255

@functools.lru_cache(None)
def newspaper():
    """periódico de recreación con cabecera propia (no imita a ningún diario real)."""
    pw, ph = 980, 1360
    im = Image.new('RGB', (pw, ph), (232, 226, 212)); d = ImageDraw.Draw(im)
    fM, fS, fH, fK = font('PlayfairDisplay-900', 82), font('BarlowCondensed-500', 28), font('PlayfairDisplay-900', 88), font('BarlowCondensed-600', 34)
    c = (24, 22, 20)
    s = 'TURISTA PERMANENTE'; d.text(((pw - fM.getlength(s)) / 2, 40), s, font=fM, fill=c)
    d.line((40, 150, pw - 40, 150), fill=c, width=3); d.line((40, 196, pw - 40, 196), fill=c, width=1)
    d.text((44, 158), 'EDICIÓN ESPECIAL', font=fS, fill=c); s = '27 DE AGOSTO DE 1965'; d.text((pw - 44 - fS.getlength(s), 158), s, font=fS, fill=c)
    y = 230
    for s in ['LONDON MOUNTAIN', 'AHORA ES', 'WHISTLER']:
        d.text(((pw - fH.getlength(s)) / 2, y), s, font=fH, fill=c); y += 104
    s = 'EL NOMBRE QUE USABAN LOS VECINOS SE VUELVE OFICIAL'; d.text(((pw - fK.getlength(s)) / 2, y + 14), s, font=fK, fill=c)
    y += 80; d.line((40, y, pw - 40, y), fill=c, width=2)
    rng = np.random.default_rng(4)
    for col in range(3):                             # columnas de texto simuladas (barras grises)
        x0 = 44 + col * (pw - 88) / 3 + 8; x1 = x0 + (pw - 88) / 3 - 24; yy = y + 24
        while yy < ph - 120:
            e = x1 - (rng.random() * 120 if rng.random() < .12 else 0); d.rectangle((x0, yy, e, yy + 9), fill=(120, 114, 104)); yy += 22
    s = 'RECREACIÓN'; d.text((pw - 44 - fS.getlength(s), ph - 70), s, font=fS, fill=c)
    return im

def spin_paper(t, t0):
    p = eo(seg(t, t0, t0 + 1.0)); ang = (1 - p) * 540 + 3 * (vnoise(t) - .5); sc = .12 + .78 * p + .03 * seg(t, t0 + 1, t0 + 6)
    im = newspaper(); w, h = int(im.width * sc), int(im.height * sc)
    im = im.resize((max(w, 2), max(h, 2)), Image.BICUBIC).convert('RGBA').rotate(ang, expand=True, resample=Image.BICUBIC)
    cv = Image.new('RGB', (W, H), (9, 8, 8)); cv.paste(im, (W // 2 - im.width // 2, 820 - im.height // 2), im)
    a = np.asarray(cv).astype(np.float32) / 255
    # grano y parpadeo sobre todo el cuadro
    L = a @ np.array([.3, .59, .11], np.float32); rng = np.random.default_rng(int(t * FPS) + 99)
    g = np.repeat(np.repeat(rng.normal(0, .04, (H // 2, W // 2)).astype(np.float32), 2, 0), 2, 1)
    L = np.clip(L * (1 + .04 * (vnoise(t * 18) - .5) * 2) + g * (L > .05), 0, 1)
    return np.clip(np.dstack([L * 1.02, L * .985, L * .92]), 0, 1)

def NEWS1(t):
    if t < 6.75:
        return news_canvas(kb('P02', GW, GH, seg(t, 4.3, 7.0), 1.0, 1.1, .5, .42, .5, .38), t, 1,
                           lambda cv: title_card(cv, 'WHISTLER · COLUMBIA BRITÁNICA', 'ESTA MONTAÑA', t, 4.75, 96), 'Whistler Mountain · foto actual: M. Foubister (CC BY-SA)')
    if t < 10.7:
        inter = intertitle([('LONDON', 'PlayfairDisplay-900', 150), ('MOUNTAIN', 'PlayfairDisplay-900', 150), ('NOMBRE OFICIAL · 4 OCT 1932', 'BarlowCondensed-600', 46)], t)
        return news_canvas(inter, t, 2, lambda cv: title_card(cv, 'EN LOS MAPAS OFICIALES', '1932', t, 6.9, 130), 'BC Geographical Names')
    if t < 13.2:
        return news_canvas(kb('P07', GW, GH, seg(t, 10.5, 13.4), 1.02, 1.12, .55, .55, .5, .5), t, 3,
                           lambda cv: title_card(cv, '', '¿POR QUÉ LONDON?', t, 10.85, 92), 'Alta Lake, 14 jun 1925 · Stuart Thomson (dominio público)')
    return news_canvas(kb('P08', GW, GH, seg(t, 13.0, 16.6), 1.0, 1.1, .4, .55, .5, .5), t, 4,
                       lambda cv: title_card(cv, 'CONCESIÓN MINERA «LONDON»', '1903', t, 13.3, 130), 'Alta Lake, años 20 · archivo PGE (dominio público)')

def NEWS2(t):
    if t < 31.6:
        return news_canvas(kb('P04', GW, GH, seg(t, 27.3, 31.8), 1.0, 1.12, .45, .45, .5, .4), t, 5,
                           lambda cv: title_card(cv, 'UNOS EMPRESARIOS, UNA ESTACIÓN DE ESQUÍ', 'AÑOS 60', t, 27.85, 130), 'Whistler · foto actual: M. Foubister (CC BY-SA)')
    if t < 35.1:
        st = round(eo(seg(t, 32.7, 33.1)), 2); sp = round(seg(t, 33.85, 34.0), 2)
        pst = poster(st, sp); g = kb_arr(pst, seg(t, 31.4, 35.3))
        return news_canvas(g, t, 6, lambda cv: title_card(cv, 'SU PUBLICIDAD', 'NO DECÍA LONDON', t, 31.85, 92))
    return spin_paper(t, 35.15)

def kb_arr(a, p, z=1.06):
    im = Image.fromarray((a * 255).astype(np.uint8)); z = 1 + (z - 1) * ss(p); w, h = im.size
    cw, ch = w / z, h / z; return np.asarray(im.resize((w, h), Image.BICUBIC, box=((w - cw) / 2, (h - ch) / 2, (w + cw) / 2, (h + ch) / 2))).astype(np.float32) / 255

# ═══════════ DOBLE EXPOSICIÓN (marmota) ═══════════
SIL_W = 960
@functools.lru_cache(None)
def sil_base():
    im = Image.open(f'{HERE}/assets/marmota.png').convert('RGBA'); a = im.split()[3]
    if a.getextrema()[0] == 255: a = Image.eval(im.convert('L'), lambda v: 255 - v)   # PNG sin alfa: negro = figura
    a = a.transpose(Image.FLIP_LEFT_RIGHT)                                              # mira a la derecha
    h = int(SIL_W * a.height / a.width); return a.resize((SIL_W, h), Image.LANCZOS)
SX0, SY0 = 50, 500                                   # posición de la figura
SNOUT = (SX0 + SIL_W - 30, SY0 + 125)                # hocico (tras el volteo)

@functools.lru_cache(None)
def sil_masks(sc):
    a = sil_base(); w, h = int(a.width * sc), int(a.height * sc); a = a.resize((w, h), Image.LANCZOS)
    big = Image.new('L', (W, H), 0); big.paste(a, (int(SX0 + SIL_W / 2 - w / 2), int(SY0 + a.height / sc / 2 - h / 2)))
    m = np.asarray(big).astype(np.float32) / 255
    inner = np.asarray(big.filter(ImageFilter.GaussianBlur(34))).astype(np.float32) / 255
    halo = np.asarray(big.filter(ImageFilter.GaussianBlur(70))).astype(np.float32) / 255
    rim = np.clip((1 - inner) * 2.2, 0, 1) * m; return m, rim, halo * (1 - m)

@functools.lru_cache(None)
def mist_bg():
    """mundo exterior en clave alta: bruma, y la montaña apenas insinuada abajo."""
    yy = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    base = np.array([.955, .95, .935], np.float32) * (1 - .05 * yy) + 0 * yy
    base = np.broadcast_to(base, (H, W, 3)).copy()
    mt = kb('P02', W, int(W * .6), 0, 1.0, 1.0, .5, .45, .5, .45) @ np.array([.3, .59, .11], np.float32)
    mt = 1 - (1 - mt) * .16; y0 = H - mt.shape[0] - 40
    fade = np.clip(np.linspace(-.4, 1.4, mt.shape[0]), 0, 1)[:, None]
    base[y0:y0 + mt.shape[0]] *= (1 - fade + fade * mt)[..., None]
    return base

def fill_img(name, t0, t1, t, z0=1.12, z1=1.2):
    """relleno monocromo frío; se mueve más lento que el contorno (paralaje)."""
    a = kb(name, W, H, seg(t, t0, t1), z0, z1, .5, .62, .5, .58)
    L = a @ np.array([.3, .59, .11], np.float32); L = np.clip((L - .5) * 1.2 + .45, 0, .93)
    return np.dstack([L * .96, L * .99, L * 1.03]), a

def dex(t, fills, k, sc, lamps=(), rings=(), text=None):
    """fills: [(nombre, t0, t1)] · k: mezcla en pantalla del 1º al 2º relleno · sc: respiración del contorno."""
    m, rim, halo = sil_masks(round(sc, 3))
    bg = mist_bg() + halo[..., None] * np.array([.03, .025, .015], np.float32)
    f0, _ = fill_img(*fills[0], t)
    if len(fills) > 1 and k > 0:
        f1, _ = fill_img(*fills[1], t); f0 = 1 - (1 - f0 * (1 - k)) * (1 - f1 * k)
    fill = f0 * (1 - .7 * rim[..., None])
    cv = bg * (1 - m[..., None]) + fill * m[..., None]
    for (x, y, r, ph) in lamps:                      # luces cálidas: el único color
        tw = .75 + .25 * math.sin(t * 2.3 + ph); yy, xx = np.ogrid[max(0, y - 4 * r):y + 4 * r, max(0, x - 4 * r):x + 4 * r]
        gl = np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (2 * r * r)) * tw * m[yy, xx] * .9
        cv[max(0, y - 4 * r):y + 4 * r, max(0, x - 4 * r):x + 4 * r] += gl[..., None] * np.array([1., .62, .25], np.float32)
    if rings: draw_rings(cv, t, rings)
    if text: text(cv)
    return np.clip(cv, 0, 1)

def draw_rings(cv, t, starts, origin=None, col=(42, 38, 34), dark=True):
    """silbido: arcos concéntricos que salen del hocico."""
    ox, oy = origin or SNOUT
    lay = Image.new('L', (W, H), 0); d = ImageDraw.Draw(lay); any_ = False
    for t0 in starts:
        for j in range(3):
            p = (t - t0 - j * .14) / 1.1
            if 0 < p < 1:
                r = 30 + 260 * eo(p); a = int(255 * (1 - p) * .85); any_ = True
                d.arc((ox - r, oy - r, ox + r, oy + r), -38, 38, fill=a, width=5)
    if not any_: return
    k = np.asarray(lay).astype(np.float32)[..., None] / 255
    cv[:] = cv * (1 - k) + np.array(col, np.float32) / 255 * k

def dex_text(lines):
    def f(cv):
        for s, fn, sz, y, a in lines: put(cv, txt(s, fn, sz, (38, 34, 30)), W / 2, y, a)
    return f

LAMPS_VILLAGE = [(470, 930, 9, 0), (560, 980, 7, 1.3), (640, 900, 8, 2.1), (380, 1010, 7, 2.9), (720, 1040, 6, .7), (520, 1080, 8, 3.7)]

def DEX1(t):
    sc = 1 + .012 * math.sin(2 * math.pi * t / 3.6) + .025 * seg(t, 16.4, 27.5)
    k = ss(seg(t, 21.6, 22.6))
    lamps = [(x, y, r, p) for x, y, r, p in LAMPS_VILLAGE] if k < .6 else []
    txt_ = dex_text([('Whistler', 'CormorantGaramond-600', 128, 250, seg(t, 18.6, 19.3) * (1 - seg(t, 21.0, 21.5))),
                     ('la que silba', 'CormorantGaramond-500i', 64, 400, seg(t, 19.4, 20.0) * (1 - seg(t, 21.0, 21.5))),
                     ('marmota canosa', 'CormorantGaramond-600', 96, 270, seg(t, 22.1, 22.7)),
                     ('Marmota caligata', 'CormorantGaramond-500i', 56, 390, seg(t, 22.4, 23.0))])
    cv = dex(t, [('P09', 16.0, 22.8), ('P02', 21.4, 27.8)], k, sc, lamps, (19.75, 21.05), txt_)
    if t > 24.0:                                    # la marmota real
        a = ss(seg(t, 24.1, 24.7)); ph = kb('P10', W, H, seg(t, 24.0, 27.9), 1.05, 1.16, .48, .5, .5, .45)
        ph = np.clip((ph - .5) * 1.05 + .5, 0, 1)
        draw_rings(ph, t, (25.6, 26.4), (650, 840), (250, 246, 238))
        cv = cv * (1 - a) + ph * a
        put(cv, txt('Marmota canosa en Whistler · Charles J. Sharp (CC BY-SA)', 'BarlowCondensed-500', 28, (240, 236, 228), 1, 'l', 6), 44, 160, a * .9)
    return cv

def DEX2(t):
    sc = 1.03 + .012 * math.sin(2 * math.pi * t / 3.6)
    txt_ = dex_text([('Whistler Mountain', 'CormorantGaramond-600', 104, 250, seg(t, 40.9, 41.4)),
                     ('27 de agosto de 1965', 'CormorantGaramond-500i', 58, 380, seg(t, 41.1, 41.6))])
    return dex(t, [('P01', 40.4, 42.6)], 0, sc, (), (40.95,), txt_)

# ═══════════ 3D, fotos y cierre ═══════════
@functools.lru_cache(maxsize=8)
def jpg(path): return np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255
def m3d(local):
    i = int(round(local * FPS)) + 1; return jpg(f'{FR}/m3d/{min(max(i, 1), 534):04d}.jpg')
def M1(t): return m3d(min(t, 4.6 - 1 / FPS))
def M2(t): return m3d(max(t - 42.3 + 4.6, 4.6))

def grade(a): return np.clip((a - .5) * 1.04 + .51, 0, 1)
def credit(cv, s, a=1.):
    put(cv, txt(s, 'BarlowCondensed-500', 28, (246, 242, 234), 1, 'l', 6), 44, 160, a * .9)
def PH1(t):                                           # cabina real
    cv = grade(kb('P06', W, H, seg(t, 53.9, 55.9), 1.0, 1.1, .62, .45, .6, .42)); credit(cv, 'Peak 2 Peak · Ruth Hartnup (CC BY)'); return cv
def PH2(t):
    cv = grade(kb('P01', W, H, seg(t, 55.2, 58.3), 1.0, 1.09, .32, .4, .36, .42)); credit(cv, 'Green Lake · Ruth Hartnup (CC BY)'); return cv
def PH3(t):
    cv = grade(kb('P05', W, H, seg(t, 57.7, 61.0), 1.08, 1.0, .42, .5, .5, .5)); credit(cv, 'Whistler Peak · Ruth Hartnup (CC BY)'); return cv
COLA = 'cola'
def END_(t): i = int(round((t - 60.58) * FPS)) + 1; return jpg(f'{FR}/{COLA}/{min(max(i, 1), 198):04d}.jpg')

# tramos: (inicio, fin, función); fundidos de XF s centrados en cada corte
TL = [(0, 4.6, M1), (4.6, 16.4, NEWS1), (16.4, 27.5, DEX1), (27.5, 40.7, NEWS2), (40.7, 42.3, DEX2),
      (42.3, 54.4, M2), (54.4, 55.5, PH1), (55.5, 58.0, PH2), (58.0, 60.58, PH3), (60.58, END + 1, END_)]
XF = {4.6: .3, 16.4: .45, 27.5: .45, 40.7: .3, 42.3: .35, 54.4: .6, 55.5: .5, 58.0: .5, 60.58: .3}

def frame(t):
    for i, (a, b, fn) in enumerate(TL):
        if a <= t < b: break
    d = XF.get(a, 0)
    if i > 0 and t < a + d / 2:
        k = ss((t - (a - d / 2)) / d); return TL[i - 1][2](t) * (1 - k) + fn(t) * k
    d = XF.get(b, 0)
    if i + 1 < len(TL) and t >= b - d / 2:
        k = ss((t - (b - d / 2)) / d); return fn(t) * (1 - k) + TL[i + 1][2](t) * k
    return fn(t)

def encode(t0, t1, out):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-crf', '16', '-preset', 'fast', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    for n in range(int(round(t0 * FPS)), int(round(t1 * FPS))):
        p.stdin.write((np.clip(frame(n / FPS), 0, 1) * 255 + .5).astype(np.uint8).tobytes())
    p.stdin.close(); p.wait()

if __name__ == '__main__':
    if sys.argv[1] == 'still':
        for s in sys.argv[2:]:
            Image.fromarray((frame(float(s)) * 255).astype(np.uint8)).save(f'{HERE}/stills/c_{s}.jpg', quality=88)
    else:
        COLA = 'cola' if sys.argv[1] == 'seguir' else 'cola_s'
        encode(float(sys.argv[2]), float(sys.argv[3]), sys.argv[4])
