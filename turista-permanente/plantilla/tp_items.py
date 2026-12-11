"""Piezas compartidas de Turista Permanente (sacadas del v01): fotos sobre papel, colores, sellos, contadores, cierre con el matasellos y el CTA."""
import datetime
import json
import math
import os
import pathlib

import numpy as np
import skia
from PIL import Image, ImageOps

from engine import (Item, BigText, Card, Counter, Film, PenMark, Stamp, SAMPLING, draw_text, draw_label, drop_anim,
                    ease_in_out, ease_out_back, ease_out_cubic, paint, paper_fill, partial_path, ramp, rot_point, text_width, clamp)

ROJO = (217, 72, 59)      # rojo postal #D9483B
CREMA = (244, 235, 221)   # crema #F4EBDD
LAGO = (47, 111, 143)     # azul lago #2F6F8F
TINTA = (34, 30, 28)
VERT = os.environ.get("TP_VERTICAL", "1") == "1"
CTA_KIND = os.environ.get("TP_CTA", "seguir")
LLEGADA = datetime.date(2024, 5, 25)
PROJ = pathlib.Path(os.environ.get("TP_PROJ", ".")).resolve()


def dia_actual():
    f = os.environ.get("TP_FECHA")
    d = datetime.date.fromisoformat(f) if f else datetime.date.today()
    return (d - LLEGADA).days + 1          # the arrival day is day 1


# ---------------------------------------------------------------- images
_IMG = {}


def load(rel, crop=None, sepia=False, max_side=1900):
    """A project image as a skia image (own cache: the engine's loader caps photos at ~770 px on a 1080-wide render)."""
    key = (rel, crop, sepia)
    if key not in _IMG:
        im = Image.open(PROJ / "assets" / "prep" / rel).convert("RGBA")
        if crop:
            l, t, r, b = crop
            im = im.crop((int(l * im.width), int(t * im.height), int(r * im.width), int(b * im.height)))
        if sepia:
            g = ImageOps.grayscale(im.convert("RGB"))
            im = ImageOps.colorize(g, (40, 30, 24), (246, 234, 210)).convert("RGBA")
        if max(im.size) > max_side:
            im.thumbnail((max_side, max_side), Image.LANCZOS)
        arr = np.ascontiguousarray(np.asarray(im))
        _IMG[key] = skia.Image.fromarray(arr, colorType=skia.ColorType.kRGBA_8888_ColorType).withDefaultMipmaps()
    return _IMG[key]


def aspect_of(rel, crop=None):
    with Image.open(PROJ / "assets" / "prep" / rel) as im:
        w, h = im.size
    if crop:
        w, h = w * (crop[2] - crop[0]), h * (crop[3] - crop[1])
    return w / h


class Img(Item):
    """A photo, map or logo on the desk: cream paper border, shadow, drop-in, optional name bar under it."""
    z = 10

    def __init__(self, rel, x, y, w, rot=0.0, t_in=0.0, t_out=None, crop=None, sepia=False, border=0.03, label=None,
                 label_t=None, label_rgb=ROJO, z=None, sfx=True, shadow=True):
        super().__init__(t_in, t_out, z, sfx)
        self.rel, self.x, self.y, self.w, self.rot, self.crop, self.sepia = rel, x, y, w, rot, crop, sepia
        self.h = w / aspect_of(rel, crop)
        self.border, self.label, self.label_t, self.label_rgb, self.shadow = border, label, label_t, label_rgb, shadow

    def bounds(self, res):
        r = max(self.w, self.h) * 0.75 + 500
        return skia.Rect.MakeLTRB(self.x - r, self.y - r, self.x + r, self.y + r + 400)

    def cues(self):
        return [("pop", self.t_in, 0.7, {})]

    def at(self, fx, fy):
        """World point at a fraction of the image."""
        return rot_point(self.x, self.y, (fx - 0.5) * self.w, (fy - 0.5) * self.h, self.rot)

    def draw(self, c, res, t):
        s, a, lift = drop_anim(t, self.t_in)
        a *= self.fade(t)
        if a <= 0:
            return
        w, h = self.w, self.h
        b = self.border * min(w, h)
        W, H = w + 2 * b, h + 2 * b
        c.save(); c.translate(self.x, self.y); c.rotate(self.rot + 3.0 * lift); c.scale(s, s)
        if self.shadow:
            off = 18 + 70 * lift
            c.drawRect(skia.Rect.MakeXYWH(-W / 2 + off * 0.4, -H / 2 + off, W, H), paint((0, 0, 0), 0.4 * a, blur=26 + 50 * lift))
        if b > 0:
            paper_fill(c, res, skia.Rect.MakeXYWH(-W / 2, -H / 2, W, H), a, 1.0)
        ip = skia.Paint(AntiAlias=True); ip.setAlphaf(a)
        c.drawImageRect(load(self.rel, self.crop, self.sepia), skia.Rect.MakeXYWH(-w / 2, -h / 2, w, h), SAMPLING, ip)
        c.restore()
        if self.label:
            lt = self.label_t if self.label_t is not None else self.t_in + 0.35
            la = ramp(t, lt, 0.15) * self.fade(t)
            if la > 0:
                lx, ly = rot_point(self.x, self.y, 0, H / 2 * s + 30, self.rot)
                draw_label(c, res, self.label, lx, ly, la, size=max(130, 0.06 * W), rot=self.rot, reveal=ramp(t, lt, 0.4), rgb=self.label_rgb)


class GeoImg(Img):
    """A satellite mosaic made by sat_mosaic.py; geo(lat, lon) gives the world point of a place on it."""

    def __init__(self, rel, *a, **k):
        super().__init__(rel, *a, **k)
        self.ref = json.loads((PROJ / "assets" / "prep" / (rel + ".json")).read_text())

    def geo(self, lat, lon):
        z, n = self.ref["zoom"], 256 * 2 ** self.ref["zoom"]
        r = math.radians(lat)
        px = (lon + 180) / 360 * n - self.ref["tx0"] * 256
        py = (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n - self.ref["ty0"] * 256
        return self.at(px / self.ref["w"], py / self.ref["h"])


# ---------------------------------------------------------------- desk
class ColourField(Item):
    """Colour on the paper desk: one soft multiplied colour pool per cluster (the paper grain shows through),
    plus a few screen-blended light blobs for depth."""
    z = -99

    def __init__(self, base, pools, lights=()):
        super().__init__(-1)
        self.base, self.pools, self.lights = base, pools, lights

    def draw(self, c, res, t):
        p = paint(self.base); p.setBlendMode(skia.BlendMode.kMultiply)
        c.drawRect(res.view, p)
        for x, y, r, rgb in self.pools:
            q = skia.Paint(Shader=skia.GradientShader.MakeRadial(skia.Point(x, y), r, [skia.Color(*rgb, 255), skia.Color(*rgb, 200), skia.Color(*rgb, 0)], [0, 0.55, 1]))
            q.setBlendMode(skia.BlendMode.kMultiply)
            c.drawCircle(x, y, r, q)
        for x, y, r, a in self.lights:
            q = skia.Paint(Shader=skia.GradientShader.MakeRadial(skia.Point(x, y), r, [skia.Color(255, 255, 255, int(255 * a)), skia.Color(255, 255, 255, 0)]))
            q.setBlendMode(skia.BlendMode.kScreen)
            c.drawCircle(x, y, r, q)


class Ghost(Item):
    """A giant word printed faintly into the desk behind a cluster: fills the tall frame without competing."""
    z = -50

    def __init__(self, text, x, y, size, t_in=0.0, a=0.42, rot=0.0, rgb=(255, 255, 255)):
        super().__init__(t_in)
        self.text, self.x, self.y, self.size, self.a, self.rot, self.rgb = text, x, y, size, a, rot, rgb

    def bounds(self, res):
        r = len(self.text) * self.size * 0.7
        return skia.Rect.MakeLTRB(self.x - r, self.y - self.size * 1.5, self.x + r, self.y + self.size)

    def draw(self, c, res, t):
        a = ramp(t, self.t_in, 0.8) * self.a
        if a <= 0:
            return
        c.save(); c.translate(self.x, self.y); c.rotate(self.rot)
        p_tr = 0.02 + 0.03 * (1 - ease_out_cubic(ramp(t, self.t_in, 2.5)))
        draw_text(c, res, self.text, 0, self.size * 0.36, self.size, "cond", self.rgb, a, p_tr, "center")
        c.restore()


# ---------------------------------------------------------------- map pieces
class GeoRoute(Item):
    """The drive drawn along a polyline over the map, with a leading dot; progress is linear in time
    so pins can be timed to the moment the dot reaches them."""
    z = 28

    def __init__(self, pts, t_in, dur, width=34, rgb=ROJO):
        super().__init__(t_in)
        self.pts, self.dur, self.wd, self.rgb = pts, dur, width, rgb
        self.p = skia.Path(); self.p.moveTo(*pts[0])
        for i in range(1, len(pts) - 1):           # smooth corners: quad through each midpoint
            mx, my = (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2
            self.p.quadTo(pts[i][0], pts[i][1], mx, my)
        self.p.lineTo(*pts[-1])
        self.box = self.p.getBounds().makeOutset(400, 400)
        self.len = skia.PathMeasure(self.p, False).getLength()

    def bounds(self, res):
        return self.box

    def cues(self):
        return [("whoosh", self.t_in, 0.35, {})]

    def pos(self, u):
        pm = skia.PathMeasure(self.p, False); r = pm.getPosTan(self.len * clamp(u))
        return (r[0].x(), r[0].y()) if r else self.pts[-1]

    def time_at(self, pt):
        """When the dot passes closest to pt."""
        best = min(range(201), key=lambda i: math.dist(self.pos(i / 200), pt))
        return self.t_in + self.dur * best / 200

    def draw(self, c, res, t):
        u = ramp(t, self.t_in, self.dur)
        if u <= 0:
            return
        seg = partial_path(self.p, u)
        c.drawPath(seg, paint((255, 255, 255), 0.95, stroke=self.wd * 1.9))
        c.drawPath(seg, paint(self.rgb, 1.0, stroke=self.wd))
        x, y = self.pos(u)
        if u < 1:
            c.drawCircle(x, y, self.wd * 2.6, paint((255, 255, 255), 1))
            c.drawCircle(x, y, self.wd * 1.7, paint(self.rgb, 1))


class Pin(Item):
    """A map pin with a pulse and a dark label tag."""
    z = 32

    def __init__(self, x, y, label, t_in, side="right", size=1.0, rgb=ROJO, t_out=None):
        super().__init__(t_in, t_out)
        self.x, self.y, self.label, self.side, self.k, self.rgb = x, y, label, side, size, rgb

    def bounds(self, res):
        r = 2400 * self.k
        return skia.Rect.MakeLTRB(self.x - r, self.y - 600 * self.k, self.x + r, self.y + 600 * self.k)

    def cues(self):
        return [("pop", self.t_in, 0.5, {})]

    def draw(self, c, res, t):
        u = ramp(t, self.t_in, 0.35); a = u * self.fade(t)
        if a <= 0:
            return
        k = self.k
        ph = (t - self.t_in) % 1.8 / 1.8
        c.drawCircle(self.x, self.y, 50 * k + 170 * k * ph, paint(self.rgb, 0.5 * (1 - ph) * a, stroke=10 * k))
        c.drawCircle(self.x, self.y, 46 * k * ease_out_back(u), paint((255, 255, 255), a))
        c.drawCircle(self.x, self.y, 32 * k * ease_out_back(u), paint(self.rgb, a))
        if self.label:
            la = ramp(t, self.t_in + 0.12, 0.3) * self.fade(t)
            size = 120 * k
            tw = text_width(res, self.label, size, "label", 0.06)
            pad = size * 0.4
            W, H = tw + 2 * pad, size * 1.45
            x0 = self.x + 95 * k if self.side == "right" else self.x - 95 * k - W
            wu = ease_out_cubic(ramp(t, self.t_in + 0.12, 0.35))
            r = skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(x0, self.y - H / 2, W * wu, H), H * 0.2, H * 0.2)
            c.drawRRect(r, paint(TINTA, 0.9 * la))
            c.save(); c.clipRect(skia.Rect.MakeXYWH(x0, self.y - H / 2, W * wu, H))
            draw_text(c, res, self.label, x0 + pad, self.y + size * 0.36, size, "label", CREMA, la, 0.06)
            c.restore()


class MapTag(Item):
    """A place name printed on the map, typed in, on a cream chip (the 'official' label)."""
    z = 34

    def __init__(self, text, x, y, size, t_in, rgb=TINTA, bg=CREMA, t_out=None):
        super().__init__(t_in, t_out)
        self.text, self.x, self.y, self.size, self.rgb, self.bg = text, x, y, size, rgb, bg

    def bounds(self, res):
        r = len(self.text) * self.size
        return skia.Rect.MakeLTRB(self.x - r, self.y - self.size * 2, self.x + r, self.y + self.size * 2)

    def cues(self):
        return [("tick", self.t_in, 0.5, {})]

    def draw(self, c, res, t):
        a = ramp(t, self.t_in, 0.15) * self.fade(t)
        if a <= 0:
            return
        tw = text_width(res, self.text, self.size, "label", 0.08)
        pad = self.size * 0.35
        r = skia.Rect.MakeXYWH(self.x - tw / 2 - pad, self.y - self.size * 0.75, tw + 2 * pad, self.size * 1.15)
        c.drawRect(r.makeOffset(10, 16), paint((0, 0, 0), 0.3 * a, blur=10))
        c.drawRect(r, paint(self.bg, 0.95 * a))
        n = len(self.text) * ramp(t, self.t_in, 0.45) + 0.999
        draw_text(c, res, self.text, self.x - tw / 2, self.y + self.size * 0.3, self.size, "label", self.rgb, a, 0.08, "left", reveal=n)


# ---------------------------------------------------------------- the claim
class Claim(Item):
    """A claim stake hammered into the ground: the stake drops in, a pickaxe strikes it twice,
    the sign reads LONDON 1903."""
    z = 40

    def __init__(self, x, y, t_in, hits=(0.55, 1.05), size=1.0):
        super().__init__(t_in)
        self.x, self.y, self.hits, self.k = x, y, hits, size     # (x, y): foot of the stake on the ground

    def bounds(self, res):
        return skia.Rect.MakeLTRB(self.x - 2200, self.y - 2600, self.x + 2200, self.y + 700)

    def cues(self):
        return [("drop", self.t_in, 0.5, {})] + [("stamp", self.t_in + h, 0.9, {}) for h in self.hits]

    def shakes(self):
        return [(self.t_in + h, 12, 0.3) for h in self.hits]

    def draw(self, c, res, t):
        k = self.k
        a = ramp(t, self.t_in, 0.1)
        if a <= 0:
            return
        x, y = self.x, self.y
        # ground: a mound of dirt with a few stones
        c.drawOval(skia.Rect.MakeXYWH(x - 1300 * k, y - 120 * k, 2600 * k, 300 * k), paint((150, 112, 78), a))
        c.drawOval(skia.Rect.MakeXYWH(x - 1100 * k, y - 150 * k, 2200 * k, 200 * k), paint((176, 136, 96), a))
        for dx, r in ((-800, 60), (-560, 38), (640, 70), (880, 40), (300, 30)):
            c.drawCircle(x + dx * k, y - 40 * k, r * k, paint((128, 122, 114), a))
        # stake: drops, then each hit drives it a little deeper
        drop = (1 - ease_out_back(ramp(t, self.t_in, 0.4), 1.2)) * -900 * k
        sink = sum(70 * k * ease_out_cubic(ramp(t, self.t_in + h, 0.08)) for h in self.hits)
        top = y - 1500 * k + drop + sink
        c.save(); c.clipRect(skia.Rect.MakeLTRB(x - 3000, y - 6000, x + 3000, y - 20 * k))
        c.drawRect(skia.Rect.MakeLTRB(x - 55 * k, top, x + 55 * k, y + 200 * k), paint((122, 84, 52), a))
        c.drawRect(skia.Rect.MakeLTRB(x - 55 * k, top, x - 20 * k, y + 200 * k), paint((150, 108, 70), a))
        c.restore()
        # sign on the stake
        sw, sh = 1500 * k, 640 * k
        sy = top + 90 * k
        c.save(); c.translate(x, sy + sh / 2); c.rotate(-3)
        c.drawRect(skia.Rect.MakeXYWH(-sw / 2 + 14, -sh / 2 + 24, sw, sh), paint((0, 0, 0), 0.35 * a, blur=16))
        c.drawRect(skia.Rect.MakeXYWH(-sw / 2, -sh / 2, sw, sh), paint((236, 214, 170), a))
        c.drawRect(skia.Rect.MakeXYWH(-sw / 2, -sh / 2, sw, sh), paint((122, 84, 52), a, stroke=22 * k))
        for nx in (-sw / 2 + 50 * k, sw / 2 - 50 * k):
            c.drawCircle(nx, -sh / 2 + 50 * k, 16 * k, paint((90, 70, 60), a))
        draw_text(c, res, "LONDON", 0, -sh * 0.02, 330 * k, "cond", TINTA, a, 0.08, "center")
        draw_text(c, res, "CONCESIÓN MINERA · 1903", 0, sh * 0.33, 96 * k, "label", ROJO, a, 0.06, "center")
        c.restore()
        # pickaxe: raised, swings down onto the stake top at each hit
        ang = -75.0
        for h in self.hits:
            th = self.t_in + h
            if th - 0.32 <= t < th:
                ang = -75 + 75 * ease_in_out(ramp(t, th - 0.32, 0.32)) ** 2
            elif th <= t < th + 0.25:
                ang = -75 * ease_out_cubic(ramp(t, th + 0.05, 0.2))
        pa = ramp(t, self.t_in + 0.15, 0.2)
        if pa <= 0:
            return
        px, py = x + 900 * k, top - 520 * k          # the hands
        c.save(); c.translate(px, py); c.rotate(ang)
        dx, dy = -0.88, 0.47                          # handle direction at rest (toward the stake top)
        L = 1000 * k
        hx, hy = dx * L, dy * L
        c.drawLine(40 * k * -dx, 40 * k * -dy, hx, hy, paint((140, 96, 58), pa, stroke=60 * k))
        # head: a curved steel bar across the handle end
        nx, ny = -dy, dx
        head = skia.Path()
        head.moveTo(hx + nx * 330 * k, hy + ny * 330 * k)
        head.quadTo(hx + dx * 120 * k, hy + dy * 120 * k, hx - nx * 330 * k, hy - ny * 330 * k)
        c.drawPath(head, paint((80, 84, 92), pa, stroke=72 * k))
        c.drawPath(head, paint((150, 156, 166), pa, stroke=26 * k))
        c.restore()


# ---------------------------------------------------------------- the marmot's whistle
class Waves(Item):
    """Sound waves: arcs rippling out from a point toward a direction."""
    z = 45

    def __init__(self, x, y, t_in, t_out, direction=180, spread=80, r0=120, r1=1600, n=4, period=0.9, width=40, rgb=CREMA):
        super().__init__(t_in, t_out)
        self.x, self.y, self.dir, self.spread, self.r0, self.r1 = x, y, direction, spread, r0, r1
        self.n, self.period, self.wd, self.rgb = n, period, width, rgb

    def bounds(self, res):
        return skia.Rect.MakeLTRB(self.x - self.r1 - 200, self.y - self.r1 - 200, self.x + self.r1 + 200, self.y + self.r1 + 200)

    def draw(self, c, res, t):
        a = self.fade(t) * ramp(t, self.t_in, 0.1)
        if a <= 0:
            return
        for i in range(self.n):
            ph = (t - self.t_in) / self.period - i / self.n
            if ph < 0:
                continue
            ph %= 1.0
            r = self.r0 + (self.r1 - self.r0) * ease_out_cubic(ph)
            al = a * (1 - ph) ** 1.2
            rect = skia.Rect.MakeLTRB(self.x - r, self.y - r, self.x + r, self.y + r)
            c.drawArc(rect, self.dir - self.spread / 2, self.spread, False, paint((0, 0, 0), 0.25 * al, stroke=self.wd * 1.6, blur=8))
            c.drawArc(rect, self.dir - self.spread / 2, self.spread, False, paint(self.rgb, al, stroke=self.wd))


# ---------------------------------------------------------------- the 1960s ski poster
class Poster(Item):
    """An illustrated retro ski poster (our drawing, not a real 1960s advert). The band at the bottom first
    reads LONDON, gets crossed out, then WHISTLER lands."""
    z = 20

    def __init__(self, x, y, w, h, t_in, t_london, t_cross, t_title, rot=-1.5):
        super().__init__(t_in)
        self.x, self.y, self.w, self.h, self.rot = x, y, w, h, rot
        self.tl, self.tc, self.tt = t_london, t_cross, t_title

    def bounds(self, res):
        r = max(self.w, self.h) * 0.8
        return skia.Rect.MakeLTRB(self.x - r, self.y - r, self.x + r, self.y + r)

    def cues(self):
        return [("pop", self.t_in, 0.8, {}), ("pencil", self.tc, 0.6, {"dur": 0.3}), ("impact", self.tt, 0.7, {})]

    def draw(self, c, res, t):
        s, a, lift = drop_anim(t, self.t_in, 0.6)
        if a <= 0:
            return
        w, h = self.w, self.h
        c.save(); c.translate(self.x, self.y); c.rotate(self.rot + 2.5 * lift); c.scale(s, s)
        c.drawRect(skia.Rect.MakeXYWH(-w / 2 + 30, -h / 2 + 50, w, h), paint((0, 0, 0), 0.4 * a, blur=40))
        c.drawRect(skia.Rect.MakeXYWH(-w / 2 - 50, -h / 2 - 50, w + 100, h + 100), paint((250, 244, 232), a))
        c.save(); c.clipRect(skia.Rect.MakeXYWH(-w / 2, -h / 2, w, h))
        sky = skia.Paint(Shader=skia.GradientShader.MakeLinear([skia.Point(0, -h / 2), skia.Point(0, h * 0.1)],
                                                              [skia.Color(126, 190, 222), skia.Color(250, 226, 190)]))
        sky.setAlphaf(a)
        c.drawRect(skia.Rect.MakeXYWH(-w / 2, -h / 2, w, h), sky)
        c.drawCircle(w * 0.24, -h * 0.3, w * 0.16, paint(ROJO, a))                      # sun
        far = skia.Path(); far.moveTo(-w * 0.6, h * 0.05)
        for px, py in ((-w * 0.3, -h * 0.12), (-w * 0.1, -h * 0.02), (w * 0.15, -h * 0.16), (w * 0.6, h * 0.04)):
            far.lineTo(px, py)
        far.lineTo(w * 0.6, h); far.lineTo(-w * 0.6, h); far.close()
        c.drawPath(far, paint((88, 146, 176), a))
        near = skia.Path(); near.moveTo(-w * 0.6, h * 0.12); near.lineTo(-w * 0.18, -h * 0.26); near.lineTo(w * 0.06, -h * 0.06)
        near.lineTo(w * 0.22, -h * 0.13); near.lineTo(w * 0.6, h * 0.14); near.lineTo(w * 0.6, h); near.lineTo(-w * 0.6, h); near.close()
        c.drawPath(near, paint(LAGO, a))
        cap = skia.Path(); cap.moveTo(-w * 0.18, -h * 0.26); cap.lineTo(-w * 0.29, -h * 0.13); cap.lineTo(-w * 0.21, -h * 0.15)
        cap.lineTo(-w * 0.15, -h * 0.1); cap.lineTo(-w * 0.08, -h * 0.17); cap.close()
        c.drawPath(cap, paint((250, 248, 240), a))
        slope = skia.Path(); slope.moveTo(-w * 0.6, h * 0.02); slope.quadTo(w * 0.05, h * 0.06, w * 0.6, h * 0.3)
        slope.lineTo(w * 0.6, h); slope.lineTo(-w * 0.6, h); slope.close()
        c.drawPath(slope, paint((250, 248, 240), a))
        # skier carving down the slope, with a spray of snow
        sx, sy = -w * 0.02, h * 0.1
        c.save(); c.translate(sx, sy); c.rotate(18)
        c.drawLine(-w * 0.13, h * 0.05, w * 0.1, h * 0.05, paint(TINTA, a, stroke=w * 0.012))           # skis
        c.drawLine(-w * 0.03, h * 0.045, -w * 0.06, -h * 0.02, paint(TINTA, a, stroke=w * 0.02))       # legs
        c.drawLine(-w * 0.06, -h * 0.02, -w * 0.03, -h * 0.07, paint(ROJO, a, stroke=w * 0.032))       # jacket
        c.drawCircle(-w * 0.02, -h * 0.095, w * 0.022, paint(TINTA, a))
        c.drawLine(-w * 0.04, -h * 0.05, w * 0.05, h * 0.03, paint(TINTA, a, stroke=w * 0.006))         # pole
        c.restore()
        for i, (dx, dy, r) in enumerate(((-0.18, 0.13, 0.02), (-0.22, 0.1, 0.014), (-0.2, 0.16, 0.012), (-0.25, 0.14, 0.009))):
            c.drawCircle(w * dx, h * dy, w * r, paint((255, 255, 255), a))
        # bottom band
        bh = h * 0.25
        c.drawRect(skia.Rect.MakeXYWH(-w / 2, h / 2 - bh, w, bh), paint(ROJO, a))
        by = h / 2 - bh / 2
        la = ramp(t, self.tl, 0.2) * (1 - ramp(t, self.tt - 0.1, 0.15))
        if la > 0:
            draw_text(c, res, "LONDON", 0, by + h * 0.055, h * 0.15, "cond", CREMA, a * la * 0.9, 0.08, "center")
            u = ease_out_cubic(ramp(t, self.tc, 0.3))
            if u > 0:
                tw = text_width(res, "LONDON", h * 0.15, "cond", 0.08)
                c.drawLine(-tw / 2 - 40, by + 10, -tw / 2 - 40 + (tw + 80) * u, by - 20, paint(TINTA, a * la, stroke=h * 0.022))
        ta = ramp(t, self.tt, 0.12)
        if ta > 0:
            sc = 1.45 - 0.45 * ease_out_cubic(ramp(t, self.tt, 0.25))
            c.save(); c.translate(0, by + h * 0.06); c.scale(sc, sc)
            draw_text(c, res, "WHISTLER", 0, 0, h * 0.165, "cond", CREMA, a * ta, 0.06, "center")
            c.restore()
            draw_text(c, res, "¡A ESQUIAR!", 0, h / 2 - bh - h * 0.03, h * 0.06, "cond", TINTA, a * ta, 0.1, "center")
        c.restore()
        c.drawRect(skia.Rect.MakeXYWH(-w / 2, -h / 2, w, h), paint(TINTA, 0.8 * a, stroke=10))
        c.restore()


# ---------------------------------------------------------------- the numbers
class Pitches(Item):
    """A grid of small football pitches that fills in as the hectares count up."""
    z = 30

    def __init__(self, x, y, cols, rows, cell, t_in, dur):
        super().__init__(t_in)
        self.x, self.y, self.cols, self.rows, self.cell, self.dur = x, y, cols, rows, cell, dur

    def bounds(self, res):
        return skia.Rect.MakeXYWH(self.x - self.cols * self.cell, self.y - self.rows * self.cell, 2 * self.cols * self.cell, 2 * self.rows * self.cell)

    def cues(self):
        return [("shimmer", self.t_in, 0.4, {})]

    def draw(self, c, res, t):
        n = self.cols * self.rows
        u = ramp(t, self.t_in, self.dur)
        m = int(n * u)
        if u <= 0:
            return
        cw = self.cell; ch = cw * 0.66
        x0 = self.x - self.cols * cw / 2; y0 = self.y - self.rows * ch / 2
        for i in range(m):
            r, q = divmod(i, self.cols)
            if r % 2:
                q = self.cols - 1 - q
            x, y = x0 + q * cw + cw * 0.06, y0 + r * ch + ch * 0.08
            w, h = cw * 0.88, ch * 0.84
            c.drawRect(skia.Rect.MakeXYWH(x, y, w, h), paint((84, 162, 92)))
            c.drawRect(skia.Rect.MakeXYWH(x, y, w, h), paint((240, 250, 240), 0.9, stroke=max(3, cw * 0.035)))
            c.drawLine(x + w / 2, y, x + w / 2, y + h, paint((240, 250, 240), 0.9, stroke=max(3, cw * 0.03)))


class Snowfall(Item):
    """Snow falling over a region of the desk."""
    z = 80

    def __init__(self, x0, y0, x1, y1, t_in, t_out=None, n=170, seed=4):
        super().__init__(t_in, t_out)
        self.box = (x0, y0, x1, y1)
        rng = np.random.default_rng(seed)
        self.f = [(rng.uniform(x0, x1), rng.uniform(0, y1 - y0), rng.uniform(220, 520), rng.uniform(10, 30), rng.uniform(0, 6.28)) for _ in range(n)]

    def bounds(self, res):
        x0, y0, x1, y1 = self.box
        return skia.Rect.MakeLTRB(x0 - 100, y0 - 100, x1 + 100, y1 + 100)

    def draw(self, c, res, t):
        a = ramp(t, self.t_in, 0.6) * self.fade(t)
        if a <= 0:
            return
        x0, y0, x1, y1 = self.box
        H = y1 - y0; dt = t - self.t_in
        for fx, fy, v, r, ph in self.f:
            y = y0 + (fy + v * dt) % H
            x = fx + 60 * math.sin(dt * 1.3 + ph)
            c.drawCircle(x, y, r, paint((255, 255, 255), 0.9 * a))


class SnowGauge(Item):
    """A 3-storey building beside a ruler that fills with 10.4 m of snow."""
    z = 30

    def __init__(self, x, y, height, t_in, t_fill, metres=10.4):
        super().__init__(t_in)
        self.x, self.y, self.H, self.tf, self.m = x, y, height, t_fill, metres      # (x, y) = ground under the ruler

    def bounds(self, res):
        return skia.Rect.MakeLTRB(self.x - 2400, self.y - self.H - 600, self.x + 1400, self.y + 500)

    def cues(self):
        return [("riser", self.tf, 0.4, {"dur": 1.0})]

    def draw(self, c, res, t):
        a = ramp(t, self.t_in, 0.3)
        if a <= 0:
            return
        x, y, H = self.x, self.y, self.H
        pm = H / 10.4                       # world units per metre (the ruler shows 0-10.4 m)
        # building: 3 storeys of ~3.3 m
        bw, bh = 1100, 3 * 3.3 * pm
        bx = x - 1550
        c.drawRect(skia.Rect.MakeXYWH(bx - bw / 2 + 20, y - bh + 30, bw, bh), paint((0, 0, 0), 0.3 * a, blur=16))
        c.drawRect(skia.Rect.MakeXYWH(bx - bw / 2, y - bh, bw, bh), paint(LAGO, a))
        roof = skia.Path(); roof.moveTo(bx - bw / 2 - 60, y - bh); roof.lineTo(bx, y - bh - 260); roof.lineTo(bx + bw / 2 + 60, y - bh); roof.close()
        c.drawPath(roof, paint(TINTA, a))
        for f in range(3):
            fy = y - (f + 1) * 3.3 * pm
            for wx in (-0.3, 0, 0.3):
                c.drawRect(skia.Rect.MakeXYWH(bx + wx * bw - 90, fy + 0.9 * pm, 180, 1.4 * pm), paint(CREMA, a))
        draw_text(c, res, "EDIFICIO DE 3 PISOS", bx, y + 150, 92, "label", TINTA, a, 0.05, "center")
        # ruler and the snow column filling it
        u = ease_out_cubic(ramp(t, self.tf, 1.1))
        rw = 300
        c.drawRect(skia.Rect.MakeXYWH(x - rw / 2, y - H, rw, H), paint((255, 255, 255), 0.35 * a))
        sh = H * (self.m / 10.4) * u
        if sh > 0:
            c.drawRect(skia.Rect.MakeXYWH(x - rw / 2, y - sh, rw, sh), paint((255, 255, 255), a))
            c.drawCircle(x - rw * 0.25, y - sh, rw * 0.3, paint((255, 255, 255), a))
            c.drawCircle(x + rw * 0.2, y - sh + 10, rw * 0.34, paint((255, 255, 255), a))
        c.drawRect(skia.Rect.MakeXYWH(x - rw / 2, y - H, rw, H), paint(TINTA, a, stroke=16))
        for m in range(0, 11):
            ty = y - m * pm
            L = 120 if m % 5 == 0 else 60
            c.drawLine(x + rw / 2, ty, x + rw / 2 + L, ty, paint(TINTA, a, stroke=12))
            if m % 5 == 0:
                draw_text(c, res, f"{m} m", x + rw / 2 + 160, ty + 40, 110, "label", TINTA, a, 0.02, "left")
        c.drawLine(x - 2300, y, x + 700, y, paint(TINTA, a, stroke=18))


class Gondola(Item):
    """Two peaks, the cable between them, a cabin that hangs over the valley and later crosses,
    a dimension line for the height and a stopwatch for the crossing."""
    z = 30

    def __init__(self, x, y, w, t_in, t_dim, t_cross, cross_dur, t_clock):
        super().__init__(t_in)
        self.x, self.y, self.w = x, y, w            # (x, y): centre of the valley floor
        self.td, self.tc, self.cd, self.tk = t_dim, t_cross, cross_dur, t_clock

    def bounds(self, res):
        return skia.Rect.MakeLTRB(self.x - self.w, self.y - self.w, self.x + self.w, self.y + 600)

    def cues(self):
        return [("whoosh", self.tc, 0.3, {}), ("clock", self.tk, 0.5, {"dur": 2.0})]

    def cable(self, u):
        x, y, w = self.x, self.y, self.w
        ax, ay, bx, by = x - w * 0.42, y - 1280, x + w * 0.42, y - 1200
        cx_, cy_ = x, y - 1080                       # sag
        px = (1 - u) ** 2 * ax + 2 * (1 - u) * u * cx_ + u ** 2 * bx
        py = (1 - u) ** 2 * ay + 2 * (1 - u) * u * cy_ + u ** 2 * by
        return px, py

    def draw(self, c, res, t):
        a = ramp(t, self.t_in, 0.35)
        if a <= 0:
            return
        x, y, w = self.x, self.y, self.w
        for side, top in ((-1, 1300), (1, 1220)):
            px = x + side * w * 0.42
            m = skia.Path(); m.moveTo(px - w * 0.3, y); m.lineTo(px, y - top); m.lineTo(px + w * 0.3, y); m.close()
            c.drawPath(m, paint(LAGO, a))
            cap = skia.Path(); cap.moveTo(px, y - top); cap.lineTo(px - w * 0.08, y - top + 350); cap.lineTo(px, y - top + 280); cap.lineTo(px + w * 0.08, y - top + 350); cap.close()
            c.drawPath(cap, paint((250, 248, 240), a))
        c.drawLine(x - w * 0.75, y, x + w * 0.75, y, paint(TINTA, a, stroke=18))
        draw_text(c, res, "VALLE", x - w * 0.02, y + 130, 90, "label", TINTA, 0.8 * a, 0.2, "center")
        cab = skia.Path(); cab.moveTo(*self.cable(0))
        for i in range(1, 41):
            cab.lineTo(*self.cable(i / 40))
        c.drawPath(cab, paint(TINTA, a, stroke=12))
        if t >= self.tc:            # the crossing: from the left station to the right one
            u = 0.05 + 0.9 * ease_in_out(ramp(t, self.tc, self.cd))
        else:                       # hanging mid-span, then back to the left station just before
            u = 0.5 - 0.45 * ease_in_out(ramp(t, self.tc - 0.6, 0.55))
        cx_, cy_ = self.cable(u)
        sway = 3 * math.sin(t * 2.2)
        c.save(); c.translate(cx_, cy_); c.rotate(sway)
        c.drawLine(0, 0, 0, 140, paint(TINTA, a, stroke=14))
        r = skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(-120, 140, 240, 190), 40, 40)
        c.drawRRect(r, paint(ROJO, a))
        c.drawRect(skia.Rect.MakeXYWH(-85, 175, 170, 70), paint(CREMA, a))
        c.restore()
        # dimension: cable to valley floor at mid-span
        da = ramp(t, self.td, 0.3) * (1 - ramp(t, self.tc - 0.6, 0.3))
        if da > 0:
            mx, my = self.cable(0.5)
            top, bot = my + 360, y - 20
            u2 = ease_out_cubic(ramp(t, self.td, 0.5))
            yb = top + (bot - top) * u2
            dp = paint(ROJO, da, stroke=14)
            c.drawLine(mx, top, mx, yb, dp)
            c.drawLine(mx - 70, top, mx + 70, top, dp)
            if u2 > 0.95:
                c.drawLine(mx - 70, bot, mx + 70, bot, dp)
        # stopwatch
        ka = ramp(t, self.tk, 0.25)
        if ka > 0:
            kx, ky, kr = x + w * 0.56, y - 1900, 230
            c.drawCircle(kx, ky, kr, paint(CREMA, ka))
            c.drawCircle(kx, ky, kr, paint(TINTA, ka, stroke=22))
            c.drawRect(skia.Rect.MakeXYWH(kx - 40, ky - kr - 70, 80, 60), paint(TINTA, ka))
            for i in range(12):
                th = math.radians(i * 30)
                c.drawLine(kx + math.sin(th) * kr * 0.78, ky - math.cos(th) * kr * 0.78, kx + math.sin(th) * kr * 0.9, ky - math.cos(th) * kr * 0.9, paint(TINTA, ka, stroke=10))
            ang = math.radians(66 * ease_out_cubic(ramp(t, self.tk, 1.6)) + 720 * ease_out_cubic(ramp(t, self.tk, 1.6)))
            c.drawLine(kx, ky, kx + math.sin(ang) * kr * 0.75, ky - math.cos(ang) * kr * 0.75, paint(ROJO, ka, stroke=16))
            c.drawCircle(kx, ky, 24, paint(ROJO, ka))


# ---------------------------------------------------------------- end card
class DayCounter(Item):
    """DÍA n rolling up from 1 to today's day in the postmark's day slot, then knocked back to DÍA 1."""
    z = 75

    def __init__(self, x, y, size, days, t_in, dur, t_reset):
        super().__init__(t_in)
        self.x, self.y, self.size, self.days, self.dur, self.tr = x, y, size, days, dur, t_reset

    def bounds(self, res):
        r = self.size * 4
        return skia.Rect.MakeLTRB(self.x - r, self.y - r, self.x + r, self.y + r)

    def cues(self):
        return [("ticks", self.t_in, 0.6, {}), ("snip", self.tr - 0.25, 0.6, {})]

    def draw(self, c, res, t):
        a = ramp(t, self.t_in, 0.2) * (1 - ramp(t, self.tr, 0.12))
        if a <= 0:
            return
        u = ramp(t, self.t_in, self.dur)
        v = 1 + int(round((self.days - 1) * (u ** 2.2)))       # slow at first, racing at the end
        txt = f"DÍA {v:,}".replace(",", ".")
        draw_text(c, res, txt, self.x, self.y, self.size, "cond", ROJO, a, 0.02, "center")
        su = ease_out_cubic(ramp(t, self.tr - 0.3, 0.2))
        if su > 0:
            tw = text_width(res, txt, self.size, "cond", 0.02)
            c.drawLine(self.x - tw / 2 - 40, self.y - self.size * 0.3, self.x - tw / 2 - 40 + (tw + 80) * su, self.y - self.size * 0.42, paint(TINTA, a, stroke=self.size * 0.09))


class StampImg(Img):
    """A logo that slams down like a rubber stamp."""

    def cues(self):
        return [("stamp", self.t_in, 1.0, {})]

    def shakes(self):
        return [(self.t_in + 0.1, 12, 0.3)]

    def draw(self, c, res, t):
        u = ramp(t, self.t_in, 0.16)
        if u <= 0:
            return
        a = min(1, u * 3) * self.fade(t)
        s = 1.6 - 0.6 * ease_out_cubic(u)
        c.save(); c.translate(self.x, self.y); c.rotate(self.rot); c.scale(s, s)
        ip = skia.Paint(AntiAlias=True); ip.setAlphaf(a)
        c.drawImageRect(load(self.rel), skia.Rect.MakeXYWH(-self.w / 2, -self.h / 2, self.w, self.h), SAMPLING, ip)
        c.restore()


class CTA(Item):
    """Platform call to action: a pill button that gets tapped (SÍGUENOS -> SIGUIENDO, SUSCRÍBETE -> SUSCRITO)
    and a 'dale me gusta' line with a beating heart."""
    z = 85

    def __init__(self, x, y, kind, t_in, t_tap):
        super().__init__(t_in)
        self.x, self.y, self.kind, self.tt = x, y, kind, t_tap

    def bounds(self, res):
        return skia.Rect.MakeLTRB(self.x - 2200, self.y - 800, self.x + 2200, self.y + 1200)

    def cues(self):
        return [("pop", self.t_in, 0.8, {}), ("click", self.tt, 0.9, {}), ("pop", self.t_in + 0.5, 0.5, {})]

    @staticmethod
    def heart(c, x, y, r, rgb, a):
        p = skia.Path(); p.moveTo(x, y + r * 0.9)
        p.cubicTo(x - r * 1.6, y - r * 0.1, x - r * 0.9, y - r * 1.25, x, y - r * 0.45)
        p.cubicTo(x + r * 0.9, y - r * 1.25, x + r * 1.6, y - r * 0.1, x, y + r * 0.9)
        c.drawPath(p, paint(rgb, a))

    def draw(self, c, res, t):
        u = ramp(t, self.t_in, 0.35)
        if u <= 0:
            return
        a = min(1, u * 2)
        done = t >= self.tt
        press = 1 - 0.07 * math.sin(math.pi * ramp(t, self.tt - 0.08, 0.2))
        s = (0.6 + 0.4 * ease_out_back(u, 1.8)) * press * 1.35
        label = ("SÍGUENOS", "SIGUIENDO") if self.kind == "seguir" else ("SUSCRÍBETE", "SUSCRITO")
        txt = label[1] if done else label[0]
        bg = (110, 104, 100) if done else ROJO
        size = 270
        tw = text_width(res, txt, size, "cond", 0.06)
        W, H = max(tw + 520, 2100), 460
        c.save(); c.translate(self.x, self.y); c.scale(s, s)
        r = skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(-W / 2, -H / 2, W, H), H / 2, H / 2)
        c.drawRRect(r.makeOffset(14, 26) if hasattr(r, "makeOffset") else r, paint((0, 0, 0), 0.35 * a, blur=22))
        c.drawRRect(r, paint(bg, a))
        ix = -W / 2 + 230
        if self.kind == "seguir":
            # a person-with-plus icon
            c.drawCircle(ix, -50, 62, paint(CREMA, a))
            c.drawArc(skia.Rect.MakeXYWH(ix - 110, 20, 220, 200), 180, 180, True, paint(CREMA, a))
        else:
            # a play-button icon
            c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(ix - 120, -85, 240, 170), 46, 46), paint(CREMA, a))
            tri = skia.Path(); tri.moveTo(ix - 32, -46); tri.lineTo(ix + 50, 0); tri.lineTo(ix - 32, 46); tri.close()
            c.drawPath(tri, paint(bg, a))
        draw_text(c, res, txt, ix + 170, size * 0.36, size, "cond", CREMA, a, 0.06, "left")
        c.restore()
        # the tap: a finger dot with a ripple
        ta = ramp(t, self.tt - 0.45, 0.2) * (1 - ramp(t, self.tt + 0.35, 0.3))
        if ta > 0:
            fx = self.x + W * 0.3 * 1.35; fy = self.y + 60 + 260 * (1 - ease_out_cubic(ramp(t, self.tt - 0.45, 0.4)))
            ph = ramp(t, self.tt, 0.45)
            if ph > 0:
                c.drawCircle(fx, fy, 60 + 260 * ph, paint((255, 255, 255), ta * (1 - ph), stroke=18))
            c.drawCircle(fx, fy, 85, paint((255, 255, 255), 0.85 * ta))
            c.drawCircle(fx, fy, 85, paint(TINTA, 0.5 * ta, stroke=8))
        # second line: dale me gusta, heart beating
        la = ramp(t, self.t_in + 0.5, 0.3)
        if la > 0:
            ly = self.y + 820
            beat = 1 + 0.18 * max(0, math.sin((t - self.t_in) * 7.5)) ** 8
            draw_text(c, res, "Y DALE ME GUSTA", self.x + 110, ly + 75, 220, "cond", TINTA, la, 0.08, "center")
            tw2 = text_width(res, "Y DALE ME GUSTA", 220, "cond", 0.08)
            self.heart(c, self.x + 110 - tw2 / 2 - 170, ly, 105 * beat, ROJO, la)


# ---------------------------------------------------------------- film
class Contador(Counter):
    """Counter with a Spanish thousands separator (3.307, not 3,307), clean ink."""

    def draw(self, c, res, t):
        a = ramp(t, self.t_in, 0.3) * self.fade(t)
        if a <= 0:
            return
        u = ease_out_cubic(ramp(t, self.t_in, self.dur))
        v = int(round(self.start + (self.value - self.start) * u))
        txt = f"{self.prefix}{v:,}{self.suffix}".replace(",", ".")
        draw_text(c, res, txt, self.x, self.y, self.size, self.font, self.rgb, a, 0.03, "center")
        if self.caption:
            ca = ramp(t, self.t_in + self.dur * 0.6, 0.4) * self.fade(t)
            draw_text(c, res, self.caption, self.x, self.y + self.size * 0.42, self.size * 0.2, "label", TINTA, 0.9 * ca, 0.08, "center")


