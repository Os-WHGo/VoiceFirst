"""Turista Permanente: Whistler, vertical cut (9:16) for TikTok, Reels and Shorts.

The world is two columns of clusters on a coloured paper desk; the camera rides them like a feed.
  column A (x=0, rising):    satellite route map -> village -> the mountain -> the official map (1932)
                             -> the mining claim (1903) -> Alta Lake in the 1920s -> the marmots -> the ski poster
  line 9 whips back down to the official map: LONDON MTN is struck out, WHISTLER MTN written in.
  column B (x=5200, rising): the marmots win -> hectares -> snow -> the gondola -> the postcard -> end card.
Env: TP_CTA=seguir (TikTok/Instagram, default) | suscribir (YouTube Shorts); TP_FECHA=YYYY-MM-DD publish date."""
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
PROJ = pathlib.Path(__file__).resolve().parent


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


def build_film(doc):
    L, E, W = doc.L, doc.E, doc.W
    END0 = E(16) + 0.45
    film = Film(END0 + 6.6, fps=30, look="paper")
    film.fade_out = 0.7
    film.fade_in = 0.25                     # a short starts bright: no slow fade from black
    film.look["dim"] = (95, 115, 160)
    film.look["vignette"] = 0.2 if VERT else 0.35

    def txt(text, x, y, size, t_in, rgb=TINTA, font="cond", **kw):
        return film.add(BigText(text, x, y, size, t_in, rgb=rgb, font=font, shadow=False, grunge=False, **kw))

    XA, XB = 0, 5600
    Y_VIL, Y_MTN, Y_MAP, Y_CLAIM, Y_ALTA, Y_MAR1, Y_MAR2, Y_POST = -7200, -11200, -15400, -19900, -24300, -28700, -32700, -37200
    Y_WIN, Y_HA, Y_SNOW, Y_GON, Y_POSTAL, Y_END = -15400, -19900, -24300, -28900, -33300, -39000

    film.add(ColourField(
        base=(236, 232, 224),
        pools=[(XA, -1500, 6500, (120, 205, 215)), (XA, Y_VIL, 4200, (150, 195, 250)), (XA, Y_MTN, 4200, (160, 200, 250)),
               (XA, Y_MAP, 4600, (255, 210, 110)), (XA, Y_CLAIM, 4400, (255, 185, 140)), (XA, Y_ALTA, 4400, (240, 205, 150)),
               (XA, Y_MAR1, 4400, (165, 220, 130)), (XA, Y_MAR2, 4400, (170, 225, 150)), (XA, Y_POST, 4800, (240, 175, 220)),
               (XB, Y_WIN, 4200, (165, 220, 130)), (XB, Y_HA, 4400, (150, 195, 250)), (XB, Y_SNOW, 4400, (190, 190, 250)),
               (XB, Y_GON, 4600, (140, 220, 225)), (XB, Y_POSTAL, 4400, (250, 228, 140)), (XB, Y_END, 4600, (250, 196, 170))],
        lights=[(XA - 1800, Y_VIL + 2000, 2600, 0.3), (XA + 1800, Y_MAP + 1800, 2600, 0.28), (XA - 1700, Y_ALTA - 1500, 2400, 0.28),
                (XA + 1700, Y_POST + 1500, 2600, 0.3), (XB - 1800, Y_HA - 1200, 2600, 0.3), (XB + 1700, Y_GON + 1600, 2600, 0.28),
                (XB - 1700, Y_END - 1600, 2600, 0.3)]))

    # ================= 1. the drive up: Vancouver -> Sea to Sky -> Whistler, over the satellite map
    ruta = film.add(GeoImg("sat/ruta_z12.jpg", XA, 0, 3600, t_in=-1, border=0.012, sfx=False, z=5))
    stops = [(49.2827, -123.1207), (49.3150, -123.1400), (49.3480, -123.2350), (49.3735, -123.2724), (49.4560, -123.2370),
             (49.5300, -123.2280), (49.6250, -123.2040), (49.7016, -123.1558), (49.7800, -123.1400), (49.8700, -123.1450),
             (49.9600, -123.1100), (50.0300, -123.0700), (50.0750, -123.0300), (50.0950, -122.9900), (50.1163, -122.9574)]
    pts = [ruta.geo(*p) for p in stops]
    R0, RD = 0.1, 1.3                       # the dot reaches Whistler as the word is said (~1.4 s)
    route = film.add(GeoRoute(pts, R0, RD))
    VAN, SQU, WHI = pts[0], pts[7], pts[-1]
    film.add(Pin(*VAN, "VANCOUVER", R0 - 0.1, side="right", size=1.3))
    film.add(Pin(*SQU, "SQUAMISH", route.time_at(SQU), side="right", size=1.3))
    film.add(Pin(*WHI, "WHISTLER", route.time_at(WHI) - 0.05, side="right", size=1.5))
    film.add(Ghost("SEA TO SKY", XA - 2500, (VAN[1] + WHI[1]) / 2, 1000, 0.0, a=0.4, rot=-90))
    film.add(Ghost("B.C. · CANADÁ", XA + 2500, (VAN[1] + WHI[1]) / 2, 1000, 0.0, a=0.4, rot=90))
    vil = film.add(Img("photos/P09.jpg", XA + 150, Y_VIL, 3200, rot=1.5, t_in=W(1, "mirándolo") - 0.12,
                       label="VIVO AQUÍ", label_t=W(1, "mirándolo") + 0.3, label_rgb=LAGO))
    film.add(Ghost("WHISTLER", XA, Y_VIL + 2900, 1100, vil.t_in, a=0.35))

    # ================= 2. this mountain
    mtn = film.add(Img("photos/P02.jpg", XA - 100, Y_MTN, 3400, rot=-1.2, t_in=L(2) - 0.2, crop=(0.12, 0.0, 0.88, 1.0),
                       label="WHISTLER MOUNTAIN", label_t=L(2) + 0.35, label_rgb=LAGO))
    txt("?", XA + 1350, Y_MTN - 1050, 900, W(2, "siempre") - 0.05, rgb=ROJO, font="hand")
    film.add(Ghost("¿SIEMPRE?", XA, Y_MTN + 2700, 1000, mtn.t_in, a=0.35))

    # ================= 3 + 9. the official map: LONDON MTN (1932) ... struck out (1965)
    mapa = film.add(GeoImg("sat/whistler_z14.jpg", XA, Y_MAP, 3500, rot=0.8, t_in=L(3) - 0.25, border=0.025, sfx=True))
    peak = mapa.geo(50.0589, -122.9569)
    film.add(Stamp("MAPA OFICIAL · 1932", XA - 300, Y_MAP - 2050, size=230, rot=-6, t_in=W(3, "mil") - 0.05, rgb=ROJO))
    film.add(Pin(*peak, None, W(3, "London") - 0.25, size=1.3))
    film.add(MapTag("LONDON MTN", peak[0], peak[1] - 330, 190, W(3, "London") - 0.1))
    tl = W(9, "London") - 0.05
    tagw = text_width(doc.res(), "LONDON MTN", 190, "label", 0.08)
    film.add(PenMark("strike", peak[0], peak[1] - 390, tagw + 140, 70, t_in=tl, dur=0.3, width=48, rgb=ROJO, seed=3))
    film.add(MapTag("WHISTLER MTN", peak[0], peak[1] + 420, 190, W(9, "Whistler") - 0.1, rgb=CREMA, bg=ROJO))
    film.add(Stamp("27 AGO 1965", XA + 700, Y_MAP + 2150, size=240, rot=7, t_in=W(9, "mil") - 0.05, rgb=LAGO))
    film.add(Ghost("1932", XA, Y_MAP + 2900, 1300, mapa.t_in, a=0.35))

    # ================= 4. why London: the 1903 mining claim
    film.add(Claim(XA + 100, Y_CLAIM + 1200, W(4, "mina") - 0.35, size=1.0))
    film.add(Card(XA, Y_CLAIM - 1350, 3000, 900, W(4, "concesi") - 0.2, title="LONDON MINERAL CLAIM",
                  lines=["Registrada en 1903 junto a la montaña", "London & British North America Mining Co."],
                  accent=ROJO, rgb=(252, 248, 240), title_size=170, body_size=100))
    txt("¿POR QUÉ LONDON?", XA, Y_CLAIM - 2150, 330, L(4) - 0.05, rgb=TINTA)
    film.add(Ghost("1903", XA, Y_CLAIM + 2900, 1300, L(4), a=0.35))

    # ================= 5. the neighbours: Alta Lake, 1920s
    alta = film.add(Img("photos/P07.jpg", XA - 150, Y_ALTA - 500, 3300, rot=-1.5, t_in=L(5) - 0.2, sepia=True,
                        label="ALTA LAKE · 1925", label_t=L(5) + 0.3, label_rgb=TINTA))
    film.add(Img("photos/P08.jpg", XA + 900, Y_ALTA - 2000, 1900, rot=5, t_in=W(5, "nunca") - 0.1, sepia=True))
    txt("WHISTLER", XA, Y_ALTA + 1500, 560, W(5, "Whistler") - 0.1, rgb=ROJO, hit=0.5)
    txt("= LA QUE SILBA", XA, Y_ALTA + 1900, 200, W(5, "silba") - 0.1, rgb=TINTA)
    film.add(Ghost("ALTA LAKE", XA, Y_ALTA + 3100, 900, alta.t_in, a=0.35))

    # ================= 6. who whistles: the marmots
    has10 = (PROJ / "assets" / "prep" / "photos" / "P10.jpg").exists()
    if has10:
        m1 = film.add(Img("photos/P10.jpg", XA, Y_MAR1, 3200, rot=1.5, t_in=W(6, "marmotas") - 0.25, crop=(0.08, 0.0, 0.92, 1.0),
                          label="MARMOTA CANOSA", label_t=W(6, "marmotas") + 0.1, label_rgb=LAGO))
    txt("¿QUIÉN SILBA?", XA, Y_MAR1 - 1700, 380, L(6) - 0.05, rgb=TINTA)
    m2 = film.add(Img("photos/P03.jpg", XA, Y_MAR2, 3300, rot=-1.2, t_in=W(6, "Cuando") - 0.2, crop=(0.25, 0.0, 1.0, 1.0)))
    mouth = m2.at(0.50, 0.30)
    tw_ = W(6, "silbido") - 0.1
    film.add(Waves(mouth[0] - 120, mouth[1], tw_, E(6) + 0.3, direction=200, spread=90, r0=150, r1=2600, n=4, period=1.0, width=46))
    txt("¡FIIIU!", XA - 700, Y_MAR2 - 1700, 460, tw_, rgb=ROJO, hit=0.4)
    film.add(Ghost("MARMOTAS", XA, Y_MAR2 + 2900, 950, m2.t_in, a=0.35))

    # ================= 7-8. the 1960s ski resort and its adverts
    txt("AÑOS 60", XA, Y_POST - 2350, 520, W(7, "sesenta") - 0.1, rgb=ROJO, hit=0.4)
    film.add(Poster(XA, Y_POST + 250, 2700, 3700, W(7, "estación") - 0.2, W(8, "London") - 0.1, W(8, "Decían", 1) - 0.15,
                    W(8, "Whistler") - 0.08))
    film.add(Ghost("PUBLICIDAD", XA, Y_POST + 3000, 850, W(7, "estación"), a=0.35))

    # ================= 10. the marmots won
    has11 = (PROJ / "assets" / "prep" / "photos" / "P11.jpg").exists()
    win = film.add(Img("photos/P11.jpg" if has11 else "photos/P03.jpg", XB, Y_WIN, 3400, rot=-1.5, t_in=L(10) - 0.35,
                       crop=(0.1, 0.0, 0.9, 1.0)))
    film.add(Stamp("APROBADO", XB + 500, Y_WIN + 650, size=380, rot=-9, t_in=W(10, "Ganaron") - 0.05, rgb=ROJO))
    film.add(Ghost("1965", XB, Y_WIN + 2900, 1300, win.t_in, a=0.35))

    # ================= 11. hectares
    film.add(Img("photos/P04.jpg", XB, Y_HA - 1050, 3000, rot=1.2, t_in=L(11) - 0.25, crop=(0.0, 0.08, 1.0, 0.92)))
    film.add(Contador(XB, Y_HA + 950, 560, 3307, W(11, "tres") - 0.1, dur=1.1, suffix=" HA", caption="PARA ESQUIAR", rgb=ROJO))
    film.add(Pitches(XB, Y_HA + 1950, 22, 6, 135, W(11, "hect") - 0.05, 1.3))
    txt("≈ 4.600 CANCHAS DE FÚTBOL", XB, Y_HA + 2420, 150, W(11, "esquiar") - 0.1, rgb=TINTA, font="label")
    film.add(Ghost("3.307", XB, Y_HA + 3300, 1100, L(11), a=0.3))

    # ================= 12. snow
    film.add(Img("photos/P05.jpg", XB, Y_SNOW - 1100, 2900, rot=-1.4, t_in=L(12) - 0.25, crop=(0.0, 0.0, 1.0, 0.86)))
    film.add(SnowGauge(XB + 350, Y_SNOW + 1950, 1500, L(12) + 0.1, W(12, "diez") - 0.1))
    txt("10,4 M", XB + 1250, Y_SNOW + 1150, 380, W(12, "diez") + 0.6, rgb=LAGO, hit=0.4)
    txt("DE NIEVE AL AÑO EN LA CIMA", XB, Y_SNOW + 2450, 120, W(12, "nieve") - 0.05, rgb=TINTA, font="label")
    film.add(Snowfall(XB - 2600, Y_SNOW - 2800, XB + 2600, Y_SNOW + 2900, L(12) - 0.2, t_out=E(12) + 0.8))
    film.add(Ghost("NIEVE", XB, Y_SNOW + 3300, 1300, L(12), a=0.3))

    # ================= 13-14. the gondola
    film.add(Img("photos/P06.jpg", XB, Y_GON - 1250, 3200, rot=1.0, t_in=L(13) - 0.25, crop=(0.08, 0.0, 0.92, 1.0),
                 label="PEAK 2 PEAK", label_t=W(13, "góndola") - 0.05, label_rgb=LAGO))
    gx, gy = XB, Y_GON + 2050
    tc = W(14, "Cruzar") - 0.05
    film.add(Gondola(gx, gy, 3300, W(13, "góndola") - 0.1, W(13, "cuatrocientos") - 0.15, tc, E(14) - tc + 0.2, W(14, "once") - 0.15))
    film.add(Contador(gx + 520, gy - 600, 300, 436, W(13, "cuatrocientos") - 0.1, dur=1.0, suffix=" M", rgb=ROJO, t_out=tc - 0.6))
    film.add(Contador(gx + 1850, gy - 1500, 230, 11, W(14, "once") - 0.1, dur=1.4, suffix=" MIN", rgb=TINTA))
    txt("SUFICIENTE PARA ARREPENTIRSE", gx, gy + 360, 175, W(14, "Suficiente") - 0.05, rgb=ROJO, font="label")
    if (PROJ / "assets" / "prep" / "photos" / "P12.jpg").exists():
        film.add(Img("photos/P12.jpg", XB - 1150, Y_GON - 1900, 1500, rot=-5, t_in=W(14, "Suficiente") - 0.2, z=12))
    film.add(Ghost("436 M", XB, Y_GON + 3300, 1300, L(13), a=0.3))

    # ================= 15-16. living here: the postcard, stamped
    film.add(Img("photos/P01.jpg", XB, Y_POSTAL, 3300, rot=-1.0, t_in=L(15) - 0.25, crop=(0.08, 0.0, 0.92, 1.0)))
    film.add(Stamp("TURISTA", XB - 600, Y_POSTAL - 650, size=330, rot=-8, t_in=W(16, "turista") - 0.05, rgb=ROJO))
    film.add(Stamp("PERMANENTE", XB + 350, Y_POSTAL + 450, size=330, rot=-8, t_in=W(16, "permanente") - 0.05, rgb=LAGO))
    film.add(Ghost("SIEMPRE", XB, Y_POSTAL + 2900, 1200, L(15), a=0.35))

    # ================= end card: the postmark, the day counter, the CTA
    SW = 3000
    sello = film.add(StampImg("brand/sello_sin_dia.png", XB, Y_END - 700, SW, rot=-4, t_in=END0 + 0.15, border=0, shadow=False, z=70))
    r = SW * 0.46                        # postmark radius in world units (0.46 of the image side)
    dx, dy = rot_point(0, 0, 0, 0.475 * r + 0.0, -4)
    days = dia_actual()
    film.add(DayCounter(XB + dx, Y_END - 700 + dy, 0.34 * r, days, END0 + 0.75, 1.7, END0 + 2.75))
    film.add(Stamp("DÍA 1", XB + dx, Y_END - 700 + dy - 0.12 * r, size=0.3 * r, rot=-4, t_in=END0 + 2.75, rgb=ROJO))
    txt(f"{days} DÍAS EN CANADÁ… Y SIGO EN EL DÍA 1", XB, Y_END + 1100, 165, END0 + 3.1, rgb=TINTA, font="label")
    film.add(CTA(XB, Y_END + 1700, CTA_KIND if CTA_KIND in ("seguir", "suscribir") else "seguir", END0 + 3.4, END0 + 5.3))

    # ---------------------------------------------------------------- camera
    def frame(t, cx, cy, w, h, rot=0.0, radius=None, strength=0.42):
        if VERT:
            z = min(3530 / w, 3550 / h)           # safe zone: 92% of the width, 12%-64% of the height
            film.cam(t, cx, cy + 819 / z, z, rot)
        else:
            z = min(3500 / w, 1750 / h)
            film.cam(t, cx, cy + 0.06 * 2160 / z, z, rot)
        film.focus(t, cx, cy, radius or 0.62 * max(w, h), strength)

    # 1: ride the route up the map, land on the village
    # the whole Sea-to-Sky map fills the frame while the route draws, then the camera dives onto Whistler
    my = (VAN[1] + WHI[1]) / 2
    for t_, z_ in ((0.0, 0.6), (R0 + RD, 0.63)):
        film.cam(t_, XA, my + 250, z_, -0.3)
        film.focus(t_, XA, my, 8000, 0.1)
    frame(R0 + RD + 0.55, WHI[0] - 200, WHI[1] - 200, 2600, 2500)
    frame(vil.t_in + 0.4, XA + 100, Y_VIL + 100, 3600, 3300, rot=0.4)
    frame(E(1) + 0.2, XA + 150, Y_VIL + 150, 3450, 3200)
    # 2: the mountain
    frame(L(2) + 0.3, XA - 50, Y_MTN - 150, 3700, 3200, rot=-0.4)
    frame(E(2), XA - 50, Y_MTN - 100, 3550, 3100)
    # 3: the official map, then in on the label
    frame(L(3) + 0.3, XA, Y_MAP - 200, 3700, 3900, rot=0.3)
    frame(W(3, "London") + 0.1, peak[0] - 200, peak[1] - 100, 2900, 2600)
    frame(E(3) + 0.1, peak[0] - 200, peak[1] - 100, 2800, 2500)
    # 4: the claim
    frame(L(4) + 0.3, XA, Y_CLAIM - 1500, 3500, 2300)
    frame(W(4, "mina") + 0.2, XA, Y_CLAIM - 250, 3600, 4100, rot=-0.3)
    frame(E(4), XA, Y_CLAIM - 300, 3500, 4000)
    # 5: Alta Lake
    frame(L(5) + 0.3, XA, Y_ALTA - 1000, 3700, 3400, rot=0.4)
    frame(W(5, "Whistler") + 0.1, XA, Y_ALTA + 300, 3600, 3700)
    frame(E(5) + 0.1, XA, Y_ALTA + 350, 3500, 3600)
    # 6: marmots
    frame(L(6) + 0.25, XA, Y_MAR1 - 1100, 3500, 2200)
    if has10:
        frame(W(6, "marmotas") + 0.2, XA, Y_MAR1 - 100, 3500, 3600, rot=-0.3)
    frame(W(6, "Cuando") + 0.3, XA, Y_MAR2 - 200, 3600, 3300, rot=0.3)
    frame(W(6, "silbido") + 0.3, XA - 300, Y_MAR2 - 300, 4600, 4200, strength=0.2)
    frame(E(6) + 0.3, XA - 300, Y_MAR2 - 300, 4800, 4300, strength=0.2)
    # 7-8: the poster
    frame(L(7) + 0.3, XA, Y_POST - 2000, 3400, 2000)
    frame(W(7, "estación") + 0.3, XA, Y_POST - 300, 3600, 4800)
    frame(W(8, "London") + 0.1, XA, Y_POST + 1500, 3000, 2300, rot=-0.4)
    frame(E(8) + 0.1, XA, Y_POST + 1400, 3200, 2600)
    # 9: whip back down the column to the official map
    frame(L(9) - 0.05, XA, (Y_POST + Y_MAP) / 2, 9000, 12000, strength=0.1)
    frame(L(9) + 0.55, XA, Y_MAP - 100, 3700, 3900, rot=0.3)
    frame(W(9, "London") - 0.2, peak[0] - 100, peak[1] + 100, 2900, 2700)
    frame(E(9) + 0.1, XA + 200, Y_MAP + 700, 3700, 3600)
    # 10: across to the winners
    frame(L(10) + 0.15, XB, Y_WIN, 3700, 3000, rot=-0.5)
    frame(E(10) + 0.3, XB + 100, Y_WIN + 100, 3500, 2900)
    # 11-14: the numbers, rising
    frame(L(11) + 0.25, XB, Y_HA - 700, 3500, 3100)
    frame(W(11, "hect") + 0.2, XB, Y_HA + 600, 3500, 3900, rot=0.3)
    frame(E(11) + 0.2, XB, Y_HA + 650, 3400, 3800)
    frame(L(12) + 0.25, XB, Y_SNOW - 900, 3500, 3000, rot=-0.3)
    frame(W(12, "diez") + 0.2, XB, Y_SNOW + 600, 3600, 4300)
    frame(E(12) + 0.2, XB, Y_SNOW + 650, 3500, 4200)
    frame(L(13) + 0.25, XB, Y_GON - 1100, 3500, 2600, rot=0.3)
    frame(W(13, "cuatrocientos") + 0.1, XB, Y_GON + 1100, 3700, 3600)
    frame(W(14, "once") + 0.2, XB, Y_GON + 700, 3900, 4200, rot=-0.2)
    frame(E(14) + 0.2, XB, Y_GON + 400, 3900, 4400)
    # 15-16: the postcard
    frame(L(15) + 0.25, XB, Y_POSTAL, 3700, 3200, rot=-0.4)
    frame(W(16, "turista") + 0.2, XB - 100, Y_POSTAL - 100, 3500, 3000)
    frame(E(16) + 0.2, XB, Y_POSTAL, 3450, 2950, rot=-0.3)
    # end card
    frame(END0 + 0.15, XB, Y_END - 400, 3500, 3600)
    frame(END0 + 2.9, XB, Y_END - 250, 3400, 3500)
    frame(END0 + 3.4, XB, Y_END + 450, 3700, 4800)
    frame(film.duration, XB, Y_END + 450, 3600, 4700, rot=-0.3)
    return film
