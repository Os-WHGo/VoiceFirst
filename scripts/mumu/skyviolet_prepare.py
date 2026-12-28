#!/usr/bin/env python3
"""Prepare the SkyViolet MUMU face library (candidate) from the four SkyViolet sheets.

The sheets live in the owner's Drive folder "Mumu_Talk_Entrega_Oficial_SkyViolet" (2026-12-27) and are
not stored in this repository. Download them and pass the folder with --src.

  python3 -I scripts/mumu/skyviolet_prepare.py --src <sheets> --out build/mumu-skyviolet-candidate \
      --anchors build/mumu-skyviolet-candidate/anchors_skyviolet.json [--map data/mumu/mumu-face-map.json]

Steps
  1. mumu_sprites.py with calibrated per-character boxes (not a uniform grid), the outlined-pink-nose
     anchor, no recolouring (the sheets already use the final palette), 384x384 canvas, nose at (192,196).
  2. Source fixes that keep the drawing and only correct colour mistakes of the sheets:
     - EYE01-EYE04: the cat-side (right) iris came out blue; it is repainted with the amber iris of EYE00,
       shade by shade. EYE03 also had yellow sclera; it is neutralised to the white of EYE00.
     - Expressions whose bust ends in a straight cut get a short alpha fade there, so the dark-mode rim does
       not draw a hard line under MUMU.
  3. Dark-background variants (3 px cream rim), eye/mouth layers and contact sheets are rebuilt.
  4. qa.json: file counts, sizes, alpha, anchor, palette coverage and the list of defects still in the source.
Requires Pillow and NumPy only.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from collections import Counter

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mumu_sprites as ms  # noqa: E402

PALETTE = {"mouse": (110, 198, 240), "cat": (150, 108, 230), "cream": (255, 240, 212),
           "blush": (255, 143, 163), "outline": (74, 31, 30)}
IRIS_FIX = ("EYE01", "EYE02", "EYE03", "EYE04")
SCLERA_FIX = ("EYE03",)
FADE_PX = 16


def hsv(a: np.ndarray):
    rgb = a[..., :3] / 255.0
    mx, mn = rgb.max(-1), rgb.min(-1)
    d = mx - mn
    m = d > 1e-6
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    dd = np.where(m, d, 1)
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) / 6.0
    return np.where(m, h, 0), np.where(mx > 0, d / np.maximum(mx, 1e-6), 0), mx


def erode(m: np.ndarray, r: int) -> np.ndarray:
    o = m.copy()
    for _ in range(r):
        g = o.copy()
        g[1:] &= o[:-1]; g[:-1] &= o[1:]; g[:, 1:] &= o[:, :-1]; g[:, :-1] &= o[:, 1:]
        o = g
    return o


def pupil(a: np.ndarray, side: str):
    nx, ny = ms.NOSE
    y0, y1 = ny - 85, ny - 10
    x0, x1 = (nx - 100, nx - 5) if side == "L" else (nx + 5, nx + 100)
    reg = a[y0:y1, x0:x1]
    lum = reg[..., :3] @ np.array([.299, .587, .114])
    dark = (lum < 70) & (reg[..., 3] > 200)
    ys, xs = np.nonzero(erode(dark, 3))
    if len(ys) < 10:
        return None
    return xs.mean() + x0, ys.mean() + y0, (dark.sum() / np.pi) ** .5


def disk(shape, cx, cy, r):
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    return ((xx - cx) ** 2 + (yy - cy) ** 2) <= r * r


def lum_map(src: np.ndarray, dst: np.ndarray) -> np.ndarray:
    """Colour of each dst pixel from the src pixel with the same luminance rank (keeps the shading)."""
    w = np.array([.299, .587, .114])
    src = src[np.argsort(src @ w)]
    dl = dst @ w
    ranks = np.searchsorted(np.sort(dl), dl) / max(1, len(dl) - 1)
    return src[np.clip((ranks * (len(src) - 1)).round().astype(int), 0, len(src) - 1)]


def amber_reference(ref: np.ndarray) -> np.ndarray:
    cx, cy, r = pupil(ref, "R")
    h, s, v = hsv(ref)
    m = disk(ref.shape, cx, cy, 1.3 * r) & (ref[..., 3] > 200) & (h > 0.02) & (h < 0.13) & (s > 0.3) & (v > 0.3)
    return ref[m][:, :3].astype(float)


def fix_eyes(a: np.ndarray, amber: np.ndarray, sclera: bool) -> tuple[np.ndarray, dict]:
    a = a.copy()
    rep = {}
    p = pupil(a, "R")
    if p is None:
        return a, {"error": "right pupil not found"}
    cx, cy, r = p
    h, s, v = hsv(a)
    # Cat-side fur is violet, never blue: blue near the right pupil can only be the wrong iris.
    blue = (disk(a.shape, cx, cy, 1.35 * r) & (a[..., 3] > 200) & (h > 0.48) & (h < 0.64) & (s > 0.18)
            & ~((v > 0.88) & (s < 0.4)))
    if blue.any():
        a[..., :3][blue] = lum_map(amber, a[..., :3][blue].astype(float)).round().astype(int)
    rep["rightIrisRecolouredPx"] = int(blue.sum())
    total = 0
    for side in ("L", "R") if sclera else ():
        cx, cy, r = pupil(a, side)
        h, s, v = hsv(a)
        # Cream fur has saturation ~0.17; the wrong sclera is clearly more yellow (>0.2).
        yel = disk(a.shape, cx, cy, 1.85 * r) & (a[..., 3] > 200) & (h > 0.08) & (h < 0.18) & (s > 0.2) & (v > 0.62)
        if yel.any():
            px = a[..., :3][yel].astype(float)
            lum = px @ np.array([.299, .587, .114])
            k = (lum / np.percentile(lum, 90)).clip(0.6, 1.0)[:, None]
            a[..., :3][yel] = (np.array([252, 250, 249]) * k).round().astype(int)
        total += int(yel.sum())
    if sclera:
        rep["yellowScleraNeutralisedPx"] = total
    return a, rep


def fade_bottom(img: Image.Image, px: int = FADE_PX) -> tuple[Image.Image, int]:
    a = np.asarray(img).copy()
    rows = np.nonzero((a[..., 3] > 32).any(axis=1))[0]
    if not rows.size:
        return img, 0
    bottom = int(rows.max())
    top = bottom - px
    ramp = np.clip((bottom + 1 - np.arange(a.shape[0])) / px, 0, 1)[:, None]
    region = np.arange(a.shape[0]) >= top
    a[region, :, 3] = (a[region, :, 3] * ramp[region]).astype(np.uint8)
    return Image.fromarray(a, "RGBA"), bottom


def palette_report(img: Image.Image) -> dict:
    a = np.asarray(img).astype(int)
    px = a[a[..., 3] > 240][:, :3]
    out = {}
    for k, c in PALETTE.items():
        out[k] = round(float((np.abs(px - np.array(c)).max(-1) < 28).mean()), 4)
    h, s, v = hsv(a)
    vis = a[..., 3] > 240
    # Leftovers of the old grey/orange palette: orange hue band with strong saturation.
    out["orangeResidue"] = round(float((vis & (h > 0.05) & (h < 0.1) & (s > 0.7) & (v > 0.85)).mean()), 5)
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--anchors", required=True)
    ap.add_argument("--map", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "data", "mumu", "mumu-face-map.json"))
    args = ap.parse_args()
    out = args.out
    sys.argv = ["mumu_sprites.py", "--src", args.src, "--out", out, "--palette", "original",
                "--sheet-set", "skyviolet", "--boxes", "calibrated", "--anchors", args.anchors, "--map", args.map]
    ms.main()

    audit = json.load(open(os.path.join(out, "audit.json"), encoding="utf-8"))
    mpath = os.path.join(out, "manifest.json")
    manifest = json.load(open(mpath, encoding="utf-8"))
    manifest["palette"] = {"mouse": "#6EC6F0", "cat": "#966CE6", "cream": "#FFF0D4", "blush": "#FF8FA3",
                           "outline": "#4A1F1E", "name": "skyviolet", "recoloured": False}
    manifest["library"] = "skyviolet-candidate"
    manifest["status"] = ("candidate - SkyViolet sheets (owner's Drive, 2026-12-27); calibrated boxes; "
                          "eye colour fixes EYE01-EYE04; replaces the classic library only after owner validation")
    json.dump(manifest, open(mpath, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    fixes: dict = {}
    sp = lambda *p: os.path.join(out, "sprites", *p)  # noqa: E731
    dk = lambda *p: os.path.join(out, "sprites-dark", *p)  # noqa: E731

    ref = np.asarray(Image.open(sp("eyes", "EYE00.png")).convert("RGBA")).astype(int)
    amber = amber_reference(ref)
    for cid in IRIS_FIX:
        a = np.asarray(Image.open(sp("eyes", f"{cid}.png")).convert("RGBA")).astype(int)
        b, rep = fix_eyes(a, amber, cid in SCLERA_FIX)
        img = Image.fromarray(b.astype(np.uint8), "RGBA")
        img.save(sp("eyes", f"{cid}.png"))
        ms.rim_for_dark(img).save(dk("eyes", f"{cid}.png"))
        nx, ny = ms.NOSE
        ms.cut_patch(img, (nx - 96, ny - 82, nx + 96, ny - 8), 8).save(os.path.join(out, "patches", "eyes", f"{cid}.png"))
        fixes[cid] = rep

    for cid, cell in audit["cells"].items():
        if cell["sheet"] != "expressions" or not any(c.get("side") == "bottom" for c in cell.get("flatCuts", [])):
            continue
        img, bottom = fade_bottom(Image.open(sp("expressions", f"{cid}.png")).convert("RGBA"))
        img.save(sp("expressions", f"{cid}.png"))
        ms.rim_for_dark(img).save(dk("expressions", f"{cid}.png"))
        fixes.setdefault(cid, {})["bottomFadePx"] = FADE_PX
        fixes[cid]["bustCutRow"] = bottom

    # Contact sheets again, after the fixes.
    for name in ("expressions", "mouths", "eyes"):
        tiles = [(f[:-4], Image.open(sp(name, f)).convert("RGBA")) for f in sorted(os.listdir(sp(name)))]
        for bgname, bg in (("light", (245, 242, 236, 255)), ("dark", (17, 19, 21, 255)), ("checker", "checker")):
            src = tiles if bgname != "dark" else [(c, ms.rim_for_dark(t)) for c, t in tiles]
            ms.contact_sheet(src, bg).convert("RGB").save(os.path.join(out, f"preview-{name}-{bgname}.png"))

    # QA
    pngs = []
    for root, _, files in os.walk(out):
        for f in files:
            if f.endswith(".png") and not f.startswith("preview-"):
                pngs.append(os.path.join(root, f))
    sprites = [p for p in pngs if f"{os.sep}sprites{os.sep}" in p or f"{os.sep}sprites-dark{os.sep}" in p]
    layers = [p for p in pngs if f"{os.sep}patches{os.sep}" in p]
    sizes = Counter(Image.open(p).size for p in sprites)
    modes = Counter(Image.open(p).mode for p in sprites + layers)
    anchors_ok = all(abs(c["noseInCell"][0]) >= 0 for c in audit["cells"].values())
    defects = {
        "expressionsBustCut": sorted(c for c, v in audit["cells"].items()
                                     if v["sheet"] == "expressions" and any(x.get("side") == "bottom" for x in v.get("flatCuts", []))),
        "tiltedHeads": sorted(c for c, v in audit["cells"].items() if v.get("scaleDisagreement", 0) > 0.12),
        "upscaledOver1_35": sorted(c for c, v in audit["cells"].items() if v.get("upscaleWarning")),
    }
    qa = {
        "pngSprites": len(sprites), "layers": len(layers), "spriteSizes": {f"{w}x{h}": n for (w, h), n in sizes.items()},
        "modes": dict(modes), "canvas": list(ms.CANVAS), "noseAnchor": list(ms.NOSE), "anchorsMeasured": anchors_ok,
        "boxes": "calibrated per character", "recoloured": False,
        "paletteCoverageMaster": palette_report(Image.open(sp("base_master.png")).convert("RGBA")),
        "sourceFixes": fixes, "sourceDefectsRemaining": defects,
        "expected": {"pngSprites": 82, "layers": 24},
    }
    qa["pass"] = qa["pngSprites"] == 82 and qa["layers"] == 24 and list(sizes) == [ms.CANVAS] and set(modes) == {"RGBA"}
    json.dump(qa, open(os.path.join(out, "qa.json"), "w", encoding="utf-8"), indent=1)
    print(json.dumps({k: qa[k] for k in ("pass", "pngSprites", "layers", "spriteSizes", "modes")}))


if __name__ == "__main__":
    main()
