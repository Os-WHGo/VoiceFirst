"""Turista Permanente: plantilla vertical (9:16). La escena sale de guion.json; no se escribe a mano.

Cada línea del guion es un racimo en una columna que sube: una foto sobre papel (con etiqueta opcional),
y debajo, opcionalmente, un número que cuenta, una palabra grande o un sello, que caen en la palabra dicha.
La cámara se posa en la foto al empezar la línea, se abre al racimo completo en la palabra clave y sigue.
Termina con el matasellos, el contador de días que vuelve a DÍA 1 y el CTA.
Env: TP_CTA=seguir (TikTok/Instagram) | suscribir (YouTube Shorts); TP_FECHA=AAAA-MM-DD fecha de publicación.

guion.json:
{"id": "v02", "titulo": "...",
 "lineas": [{"id": 1, "text": "lo que se lee", "spoken": "lo que se dice",
             "foto": "P01", "crop": [l, t, r, b], "etiqueta": "PEAK 2 PEAK", "etiqueta_en": "góndola",
             "contador": {"valor": 436, "sufijo": " M", "en": "cuatrocientos", "color": "rojo", "pie": "SOBRE EL VALLE"},
             "grande": {"texto": "11 MIN", "en": "once", "color": "tinta"},
             "sello": {"texto": "RÉCORD", "en": "récord", "color": "rojo"},
             "fondo": "PALABRA TENUE DETRÁS"}]}
"""
import json
import os
import pathlib
import sys

sys.path.insert(0, os.environ.get("TP_PLANTILLA", str(pathlib.Path.home() / "claude-video" / "plantilla")))
from tp_items import *  # noqa: F401,F403
from tp_items import (ROJO, CREMA, LAGO, TINTA, VERT, CTA_KIND, PROJ, dia_actual, Img, ColourField, Ghost,
                      DayCounter, StampImg, CTA, Contador, aspect_of, rot_point)
from engine import Film, BigText, Stamp

G = json.loads((PROJ / "guion.json").read_text())
COL = {"rojo": ROJO, "lago": LAGO, "tinta": TINTA, "crema": CREMA,
       "verde": (52, 150, 70), "azul": (22, 100, 185), "negro": (24, 24, 24)}
PAL = [(150, 195, 250), (255, 210, 110), (165, 220, 130), (240, 175, 220), (140, 220, 225),
       (255, 185, 140), (190, 190, 250), (250, 228, 140)]
ROTS = [1.2, -1.0, 0.6, -1.4, 0.9, -0.6]


def build_film(doc):
    L, E = doc.L, doc.E

    def W(i, word):
        try:
            return doc.W(i, word)
        except (ValueError, KeyError):
            return L(i) + 0.3

    lines = G["lineas"]
    last = lines[-1]["id"]
    END0 = E(last) + 0.45
    film = Film(END0 + 6.6, fps=30, look="paper")
    film.fade_out = 0.7
    film.fade_in = 0.25
    film.look["dim"] = (95, 115, 160)
    film.look["vignette"] = 0.2 if VERT else 0.35

    def txt(text, x, y, size, t_in, rgb=TINTA, font="cond", **kw):
        return film.add(BigText(text, x, y, size, t_in, rgb=rgb, font=font, shadow=False, grunge=False, **kw))

    STEP = 4600
    X = 0
    ys = {l["id"]: -STEP * (k + 1) for k, l in enumerate(lines)}
    Y_END = -STEP * (len(lines) + 1) - 600
    off = G.get("paleta", 0)
    pools = [(X + (300 if k % 2 else -300), ys[l["id"]], 4600, PAL[(k + off) % len(PAL)]) for k, l in enumerate(lines)]
    pools.append((X, Y_END, 4600, (250, 196, 170)))
    lights = [(X + (1800 if k % 2 else -1800), ys[l["id"]] + 1500, 2600, 0.28) for k, l in enumerate(lines) if k % 2 == 0]
    film.add(ColourField(base=(236, 232, 224), pools=pools, lights=lights))

    # ---------------------------------------------------------------- racimos
    shots = []          # (id, foco de la foto, encuadre de la foto, encuadre del racimo, tiempo clave)
    for k, l in enumerate(lines):
        i, y = l["id"], ys[l["id"]]
        x = X + (220 if k % 2 else -220)
        rot = ROTS[k % len(ROTS)]
        t0 = L(i) - 0.25 if k else 0.05
        top, bottom = y - 1400, y + 600
        ph_box = None
        if l.get("foto"):
            rel = f"photos/{l['foto']}.jpg"
            asp = aspect_of(rel, tuple(l["crop"]) if l.get("crop") else None)
            w = min(3300, 2900 * asp)
            h = w / asp
            py = y - 300 - h / 2 + 900
            lt = W(i, l["etiqueta_en"]) if l.get("etiqueta_en") else None
            film.add(Img(rel, x, py, w, rot=rot, t_in=t0, crop=tuple(l["crop"]) if l.get("crop") else None,
                         label=l.get("etiqueta"), label_t=lt, label_rgb=LAGO))
            top, bottom = py - h / 2, py + h / 2 + (420 if l.get("etiqueta") else 0)
            ph_box = (x, py, w + 400, h + 500)
        below = bottom + 650
        key_t = None
        if l.get("icono"):                       # símbolo (p. ej. círculo verde) que cae como sello
            ic = l["icono"]
            tw = ic.get("tam", 1100)
            ti = W(i, ic["en"]) - 0.05
            rel = f"iconos/{ic['img']}.png"
            film.add(StampImg(rel, x, below + tw * 0.25, tw * aspect_of(rel), rot=0, t_in=ti, border=0, shadow=False, z=60))
            below += tw * 0.5 + 650
            key_t = ti
        if l.get("contador"):
            c = l["contador"]
            tc = W(i, c["en"]) - 0.1
            film.add(Contador(x, below, c.get("tam", 640), c["valor"], tc, dur=c.get("dur", 1.1), prefix=c.get("prefijo", ""),
                              suffix=c.get("sufijo", ""), caption=c.get("pie"), rgb=COL[c.get("color", "rojo")]))
            bottom, key_t = below + 400, (key_t or tc)
        elif l.get("grande"):
            g = l["grande"]
            tg = W(i, g["en"]) - 0.05
            txt(g["texto"], x, below, g.get("tam", 520), tg, rgb=COL[g.get("color", "tinta")])
            bottom, key_t = below + 250, (key_t or tg)
        if l.get("sello"):
            s = l["sello"]
            ts = W(i, s["en"]) - 0.05
            sx, sy = (x + 700, top + 700) if ph_box else (x, below)
            film.add(Stamp(s["texto"], sx, sy, size=s.get("tam", 340), rot=-8, t_in=ts, rgb=COL[s.get("color", "rojo")]))
            key_t = key_t or ts
        if l.get("icono") and not (l.get("contador") or l.get("grande")):
            bottom = below
        if l.get("fondo"):
            film.add(Ghost(l["fondo"], x, bottom + 900, 1100, L(i), a=0.32))
        shots.append((i, ph_box, (x, (top + bottom) / 2, 3600, bottom - top + 900), key_t, rot))

    # ---------------------------------------------------------------- cierre: matasellos, contador de días, CTA
    SW = 3000
    film.add(StampImg("brand/sello_sin_dia.png", X, Y_END - 700, SW, rot=-4, t_in=END0 + 0.15, border=0, shadow=False, z=70))
    r = SW * 0.46
    dx, dy = rot_point(0, 0, 0, 0.475 * r, -4)
    days = dia_actual()
    film.add(DayCounter(X + dx, Y_END - 700 + dy, 0.34 * r, days, END0 + 0.75, 1.7, END0 + 2.75))
    film.add(Stamp("DÍA 1", X + dx, Y_END - 700 + dy - 0.12 * r, size=0.3 * r, rot=-4, t_in=END0 + 2.75, rgb=ROJO))
    txt(f"{days} DÍAS EN CANADÁ… Y SIGO EN EL DÍA 1", X, Y_END + 1100, 165, END0 + 3.1, rgb=TINTA, font="label")
    film.add(CTA(X, Y_END + 1700, CTA_KIND if CTA_KIND in ("seguir", "suscribir") else "seguir", END0 + 3.4, END0 + 5.3))

    # ---------------------------------------------------------------- cámara
    def frame(t, cx, cy, w, h, rot=0.0, strength=0.42):
        z = min(3530 / w, 3550 / h)
        film.cam(t, cx, cy + 819 / z, z, rot)
        film.focus(t, cx, cy, 0.62 * max(w, h), strength)

    for n, (i, ph, clus, key_t, rot) in enumerate(shots):
        t_on = 0.0 if n == 0 else L(i) + 0.2
        lean = 0.35 if n % 2 else -0.35
        if ph:
            frame(t_on, ph[0], ph[1], ph[2], ph[3], rot=lean)
        else:
            frame(t_on, *clus[:4], rot=lean)
        if key_t and key_t > t_on + 0.3:
            frame(key_t + 0.15, *clus[:4])
        frame(E(i) + 0.15, clus[0], clus[1], clus[2] * 0.97, clus[3] * 0.97, rot=-lean * 0.5)
    frame(END0 + 0.15, X, Y_END - 400, 3500, 3600)
    frame(END0 + 2.9, X, Y_END - 250, 3400, 3500)
    frame(END0 + 3.4, X, Y_END + 450, 3700, 4800)
    frame(film.duration, X, Y_END + 450, 3600, 4700, rot=-0.3)
    return film
