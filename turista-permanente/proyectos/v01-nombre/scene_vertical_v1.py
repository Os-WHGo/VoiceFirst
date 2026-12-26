"""Turista Permanente: Whistler. A postcard desk in the channel's identity:
postal red, cream, lake blue; Bebas Neue for stamps and numbers, DM Sans for text.
Clusters left to right: opening postcard, the name, the marmots, the numbers; then back to the postcard."""
import os
import skia
from engine import Item, BigText, Card, Counter, Film, PenMark, Print, Route, Stamp, draw_text, ramp, ease_out_cubic

ROJO = (217, 72, 59)      # rojo postal #D9483B
CREMA = (244, 235, 221)   # crema #F4EBDD
LAGO = (47, 111, 143)     # azul lago #2F6F8F
TINTA = (34, 30, 28)
VERT = os.environ.get("TP_VERTICAL") == "1"   # 1080x1920 cut for TikTok, Reels and Shorts


class Contador(Counter):
    """Counter with a Spanish thousands separator (3.307, not 3,307)."""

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
            draw_text(c, res, self.caption, self.x, self.y + self.size * 0.42, self.size * 0.2, "label", TINTA, 0.85 * ca, 0.08, "center")


class ColourField(Item):
    """Colour wash over the paper desk: one colour per stop, blended across the desk from left to right
    (multiplied, so the paper grain shows through), plus big soft light blobs for depth."""
    z = -99

    def __init__(self, stops, blobs=()):
        super().__init__(-1)
        self.stops, self.blobs = stops, blobs

    def draw(self, c, res, t):
        xs = [x for x, _ in self.stops]
        span = xs[-1] - xs[0]
        cols = [skia.Color(*rgb) for _, rgb in self.stops]
        pos = [(x - xs[0]) / span for x in xs]
        p = skia.Paint(Shader=skia.GradientShader.MakeLinear([skia.Point(xs[0], 0), skia.Point(xs[-1], 0)], cols, pos))
        p.setBlendMode(skia.BlendMode.kMultiply)
        c.drawRect(res.view, p)
        for x, y, r, rgb, a in self.blobs:
            q = skia.Paint(Shader=skia.GradientShader.MakeRadial(skia.Point(x, y), r,
                           [skia.Color(*rgb, int(255 * a)), skia.Color(*rgb, 0)]))
            q.setBlendMode(skia.BlendMode.kScreen)
            c.drawCircle(x, y, r, q)


def build_film(doc):
    L, E, W = doc.L, doc.E, doc.W
    film = Film(doc.duration, fps=30, look="paper")
    film.look["dim"] = (95, 115, 160)          # the spotlight fades to a soft blue, not black
    if VERT:
        film.look["vignette"] = 0.22           # a tall frame has far corners: a lighter vignette keeps the colour
    NS = 1.22 if VERT else 1.0                 # figures read bigger on a phone
    # a colour per chapter: glacier turquoise, gold for the history, meadow green for the marmots,
    # sky blue under the red hectares, peach under the blue snow figure, aqua under the gondola
    film.add(ColourField(
        stops=[(-3000, (120, 205, 215)), (0, (120, 205, 215)), (6200, (255, 210, 110)), (12600, (165, 220, 130)),
               (18600, (150, 195, 250)), (20600, (240, 175, 220)), (22600, (255, 185, 140)), (24800, (250, 228, 140)), (27000, (140, 220, 225)), (31000, (140, 220, 225))],
        blobs=[(-1800, -1600, 2600, (255, 255, 255), 0.35), (2200, 1500, 2200, (255, 240, 200), 0.3),
               (4300, -1800, 2400, (255, 255, 255), 0.3), (8300, 1900, 2600, (255, 250, 220), 0.35),
               (10200, -1700, 2200, (255, 255, 255), 0.3), (14800, 1600, 2600, (255, 255, 230), 0.32),
               (16800, -1700, 2400, (255, 255, 255), 0.3), (20600, 1700, 2400, (255, 245, 235), 0.3),
               (24800, -1600, 2400, (255, 255, 255), 0.3), (29200, 1700, 2600, (255, 255, 255), 0.32)]))

    def txt(text, x, y, size, t_in, rgb=TINTA, font="cond", **kw):
        return film.add(BigText(text, x, y, size, t_in, rgb=rgb, font=font, shadow=False, grunge=False, **kw))

    # ---- 1. opening postcard: Green Lake and Whistler Mountain
    X1 = 0
    film.add(Print("P01", X1, 0, 3400, rot=-1.5, t_in=0.15, pin=False, sfx=False))
    film.add(Stamp("TURISTA PERMANENTE", X1 + 600, 700, size=250, rot=-7, t_in=W(1, "llegar") - 0.05, rgb=ROJO))

    # ---- 2-3. the name: London Mountain, the fog, the mining claim
    X2 = 6200
    film.add(Print("P02", X2, -350, 3000, rot=1.2, t_in=L(2) - 0.2, pin=False,
                   label="LONDON MOUNTAIN", label_t=W(2, "London") - 0.05, label_rgb=ROJO))
    txt("HASTA 1965", X2, -1520, 260, L(2) + 0.2, rgb=LAGO)
    # vertical: the fog and the mining card stack under the photo instead of sitting side by side
    NX, NY, CX, CY = (X2, 1250, X2, 2250) if VERT else (X2 - 900, 1700, X2 + 1350, 1750)
    txt("NIEBLA", NX, NY, 360, W(3, "niebla") - 0.1)
    film.add(PenMark("strike", NX, NY - 110, 1500, 120, t_in=W(3, "registro") - 0.1, dur=0.35, width=40, rgb=ROJO))
    film.add(Card(CX, CY, 2100, 1050, W(3, "concesi") - 0.15, title="MINA LONDON, 1903",
                  lines=["Concesión minera junto", "a la montaña", "Registro de nombres de BC"],
                  accent=ROJO, rgb=(252, 248, 240), title_size=170, body_size=105))

    # ---- 4-5. the marmots win
    X3 = 12600
    film.add(Route((X2 + 1700, -350), (X3 - 1700, -350), t_in=L(4) - 0.5, dur=0.7, bend=-0.12, width=26, rgb=LAGO))
    film.add(Print("P03", X3, -300, 3100, rot=-1.0, t_in=L(4) - 0.15, pin=False,
                   label="MARMOTA CANOSA", label_t=W(4, "marmotas") - 0.05, label_rgb=LAGO))
    film.add(Stamp("APROBADO", X3 + 650, 250, size=330, rot=-9, t_in=W(5, "ganaron") - 0.05, rgb=ROJO))
    film.add(Stamp("27 AGO 1965", X3 + 800, 600, size=170, rot=-9, t_in=W(5, "ganaron") + 0.3, rgb=ROJO, shake=False))

    # ---- 6-9. the numbers
    X4, X5, X6 = 18600, 22600, 27000
    film.add(Route((X3 + 1800, -300), (X4 - 1600, -300), t_in=L(6) - 0.5, dur=0.6, bend=0.12, width=26, rgb=LAGO))
    film.add(Print("P04", X4, -520, 2500, rot=1.4, t_in=L(6) - 0.15, pin=False))
    film.add(Contador(X4, 1000 + 120 * (NS - 1) / 0.22, int(560 * NS), 3307, W(6, "tres") - 0.1, dur=1.1, suffix=" HA", caption="TERRENO ESQUIABLE", rgb=ROJO))

    film.add(Print("P05", X5, -520, 2500, rot=-1.2, t_in=L(7) - 0.2, pin=False))
    txt("10,4 M", X5, 1000 + 120 * (NS - 1) / 0.22, int(560 * NS), W(7, "diez") - 0.1, rgb=LAGO, hit=0.5)
    txt("DE NIEVE AL AÑO EN LA CIMA", X5, 1300 + 200 * (NS - 1) / 0.22, int(115 * NS), W(7, "nieve"), font="label")

    film.add(Print("P06", X6, -600, 3000, rot=0.8, t_in=L(8) - 0.2, pin=False,
                   label="PEAK 2 PEAK", label_t=W(8, "góndola") - 0.05, label_rgb=LAGO))
    film.add(Contador(X6, 1300 + 120 * (NS - 1) / 0.22, int(560 * NS), 436, W(8, "cuatrocientos") - 0.1, dur=1.0, suffix=" M", caption="SOBRE EL VALLE", rgb=ROJO))
    film.add(Stamp("11 MIN", X6 + 1350, 500, size=230, rot=8, t_in=W(9, "once") - 0.05, rgb=LAGO, shake=False))
    txt("SUFICIENTE PARA ARREPENTIRSE", X6, 1740 + 230 * (NS - 1) / 0.22, int(115 * NS), W(9, "Suficiente"), font="label", rgb=ROJO)

    # ---- 11. back to the postcard: VISITADO
    film.add(Stamp("VISITADO", X1 - 700, -700, size=330, rot=6, t_in=W(11, "permanente") - 0.05, rgb=LAGO))

    # ---- camera
    if VERT:
        return vertical_camera(film, doc, X1, X2, X3, X4, X5, X6)
    # every framing is pulled back 16% and lifted 7.5% of the frame, so the bottom band stays clear for burned-in captions
    def shot(t, x, y, z, **kw):
        z2 = z * 0.84
        film.shot(t, x, y + 0.075 * 2160 / z2, z2, **kw)
    shot(0.0, X1, 0, 0.62, rot=-0.6)
    shot(L(1) + 0.4, X1, 100, 0.78, rot=-0.3)
    shot(E(1) + 0.2, X1 + 300, 400, 0.9)
    # whip to the mountain
    shot(L(2) + 0.35, X2, -450, 0.76, rot=0.5)
    shot(E(2), X2, -400, 0.8, rot=0.3)
    shot(W(3, "niebla") + 0.2, X2 - 300, 1300, 0.95)
    shot(W(3, "concesi") + 0.3, X2 + 500, 1450, 0.88, rot=-0.3)
    shot(E(3), X2 + 500, 1450, 0.86)
    # along the route to the marmot
    shot(L(4) + 0.4, X3, -300, 0.82, rot=-0.4)
    shot(E(4), X3, -150, 0.8)
    shot(W(5, "ganaron") + 0.3, X3 + 400, 300, 1.0, rot=-0.6)
    shot(E(5) + 0.4, X3 + 450, 350, 1.04)
    # the numbers
    shot(L(6) + 0.35, X4, 0, 0.74, rot=0.4)
    shot(E(6), X4, 100, 0.8)
    shot(L(7) + 0.35, X5, 0, 0.74, rot=-0.4)
    shot(E(7), X5, 100, 0.8)
    shot(L(8) + 0.35, X6, 0, 0.7, rot=0.3)
    shot(W(8, "cuatrocientos") + 0.3, X6, 400, 0.76)
    shot(W(9, "once") + 0.3, X6 + 400, 450, 0.78, rot=-0.3)
    shot(E(9) + 0.3, X6 + 200, 720, 0.76)
    # pull back over the whole desk, then return to the postcard
    MID = (X1 + X6) / 2
    shot(L(10) + 0.5, MID + 300, 300, 0.115, radius=30000, strength=0.1)
    shot(E(10) + 0.3, MID - 300, 300, 0.118, radius=30000, strength=0.1)
    shot(L(11) + 0.9, X1 - 200, -100, 0.62)
    shot(W(11, "permanente") + 0.4, X1 - 300, -200, 0.72, rot=-0.4)
    shot(film.duration, X1 - 250, -150, 0.66, rot=-0.6)
    return film


def vertical_camera(film, doc, X1, X2, X3, X4, X5, X6):
    """9:16 camera. Each shot names the box of world it must show (centre, width, height); the box is fitted
    into the phone's safe zone: clear of the top bar, the right-hand buttons and, from 64% down,
    the captions and the app's own text."""
    L, E, W = doc.L, doc.E, doc.W

    def vshot(t, cx, cy, w, h, **kw):
        z = min(3530 / w, 3550 / h)          # safe zone: 92% of the width, 52% of the height
        rot = kw.pop("rot", 0.0)
        film.cam(t, cx, cy + 819 / z, z, rot)
        # the light sits on the box itself (not the frame centre, which is below it) and dims gently
        film.focus(t, cx, cy, kw.pop("radius", 0.62 * max(w, h)), kw.pop("strength", 0.35))

    vshot(0.0, X1, 0, 3800, 2700, rot=-0.6)
    vshot(L(1) + 0.4, X1, 0, 3500, 2400, rot=-0.3)
    vshot(E(1) + 0.2, X1 + 100, 150, 3500, 2350)
    # whip to the mountain
    vshot(L(2) + 0.35, X2, -450, 3300, 2600, rot=0.5)
    vshot(E(2), X2, -400, 3100, 2500, rot=0.3)
    vshot(W(3, "niebla") + 0.2, X2, 900, 2800, 2200)
    vshot(W(3, "concesi") + 0.3, X2, 1550, 2700, 2700, rot=-0.3)
    vshot(E(3), X2, 1550, 2600, 2650)
    # along the route to the marmot
    vshot(L(4) + 0.4, X3, -250, 3300, 2500, rot=-0.4)
    vshot(E(4), X3, -200, 3200, 2400)
    vshot(W(5, "ganaron") + 0.3, X3 + 300, 200, 2700, 2000, rot=-0.6)
    vshot(E(5) + 0.4, X3 + 350, 250, 2600, 1900)
    # the numbers: photo on top, figure underneath
    vshot(L(6) + 0.35, X4, -100, 2900, 2950, rot=0.4)
    vshot(E(6), X4, -50, 2700, 2850)
    vshot(L(7) + 0.35, X5, -20, 2900, 3050, rot=-0.4)
    vshot(E(7), X5, 30, 2700, 3000)
    vshot(L(8) + 0.35, X6, -450, 3300, 2000, rot=0.3)
    vshot(W(8, "cuatrocientos") + 0.3, X6, 300, 3300, 3200)
    vshot(W(9, "once") + 0.3, X6 + 200, 300, 3400, 3200, rot=-0.3)
    vshot(E(9) + 0.3, X6 + 150, 350, 3400, 3250)
    # a fast pan back across the whole desk, then the postcard again
    vshot(L(10) + 0.5, X6 - 2500, 0, 7500, 5000, radius=9000, strength=0.15)
    vshot(E(10) + 0.3, X2 + 1500, 0, 7500, 5000, radius=9000, strength=0.15)
    vshot(L(11) + 0.9, X1, 0, 3700, 2600)
    vshot(W(11, "permanente") + 0.4, X1 - 50, -50, 3650, 2500, rot=-0.4)
    vshot(film.duration, X1, 0, 3800, 2600, rot=-0.6)
    return film
