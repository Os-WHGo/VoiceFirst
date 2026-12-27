#!/usr/bin/env python3
"""MUMU face-library pipeline (audit + sprite extraction).

Input: the four PNG sheets from the "MUMU Biblioteca de Caras" Drive folder.
These are private art and are NOT stored in this repository. Download them
locally and pass the folder with --src.

Outputs (in --out, which is gitignored):
  - audit.json            per-cell measurements: edge contact (clipping), anchors, scale
  - sprites/<sheet>/<id>.png   RGBA sprites on one shared canvas with the same anchor
  - sprites-dark/...      the same sprites with a light outer rim for dark backgrounds
  - patches/mouths/<id>.png    mouth-only layers cut from the lip-sync sheet
  - patches/eyes/<id>.png      eye-only layers cut from the eye sheet
  - preview-*.png         contact sheets on light, dark and checkerboard backgrounds
  Palette: --palette sky-violet (default; mouse side sky blue, cat side violet) or original.

Requires only Pillow and NumPy. Usage:
  python3 -I scripts/mumu/mumu_sprites.py --src <sheets-dir> --out build/mumu [--palette sky-violet|original]
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from collections import deque

import numpy as np
from PIL import Image, ImageFilter

MASTER = "MUMU_00_Cara_Neutral_Maestra.png"
SHEETS = {
    "expressions": ("MUMU_01_Expresiones_4x4.png", 4, 4),
    "mouths": ("MUMU_02_Bocas_LipSync_4x3.png", 4, 3),
    "eyes": ("MUMU_03_Ojos_4x3.png", 4, 3),
}

PREFIX = {"expressions": "EXP", "mouths": "MOU", "eyes": "EYE"}

# Shared output canvas. The nose anchor of every sprite lands on NOSE.
CANVAS = (384, 384)
NOSE = (192, 196)
EDGE_BAND = 2  # px band at each cell border used to detect clipped art
OUTLINE = (74, 31, 30)


def sha256(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 16), b""):
            h.update(chunk)
    return h.hexdigest()


def label(mask: np.ndarray) -> tuple[np.ndarray, list[dict]]:
    """4-connected component labelling (no SciPy dependency)."""
    h, w = mask.shape
    lab = np.zeros((h, w), dtype=np.int32)
    comps: list[dict] = []
    ys, xs = np.nonzero(mask)
    for sy, sx in zip(ys.tolist(), xs.tolist()):
        if lab[sy, sx]:
            continue
        n = len(comps) + 1
        lab[sy, sx] = n
        q = deque([(sy, sx)])
        pts_y: list[int] = []
        pts_x: list[int] = []
        while q:
            y, x = q.popleft()
            pts_y.append(y)
            pts_x.append(x)
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not lab[ny, nx]:
                    lab[ny, nx] = n
                    q.append((ny, nx))
        py = np.asarray(pts_y)
        px = np.asarray(pts_x)
        comps.append({
            "id": n, "area": int(py.size),
            "bbox": [int(px.min()), int(py.min()), int(px.max()) + 1, int(py.max()) + 1],
            "cx": float(px.mean()), "cy": float(py.mean()),
        })
    return lab, comps


def pink_mask(rgba: np.ndarray) -> np.ndarray:
    r, g, b, a = (rgba[..., i].astype(int) for i in range(4))
    return (a > 200) & (r > 215) & (g > 95) & (g < 215) & (b > 105) & (b < 225) & (r - b > 25)


def measure(rgba: np.ndarray, nose_xy: tuple[float, float] | None = None, ear_band: tuple[float, float] | None = None) -> dict:
    """Find the character, its nose anchor and a scale reference in one cell/image."""
    alpha = rgba[..., 3]
    lab, comps = label(alpha > 128)
    if not comps:
        raise ValueError("empty cell")
    main = max(comps, key=lambda c: c["area"])
    body = lab == main["id"]
    x0, y0, x1, y1 = main["bbox"]
    # Nose: the only pink blob whose surrounding ring is almost entirely dark outline.
    # (Cheek blush is crossed by whiskers and sits on fur; inner ears sit on fur too.)
    plab, pcomps = label(pink_mask(rgba) & body)
    lum = rgba[..., :3].astype(np.float32) @ np.asarray([0.299, 0.587, 0.114], dtype=np.float32)
    dark = (lum < 120) & (alpha > 160)
    best, best_score = None, -1.0
    for c in pcomps:
        if c["area"] < 15:
            continue
        bx0, by0, bx1, by1 = c["bbox"]
        pad = 4
        X0, Y0 = max(0, bx0 - pad), max(0, by0 - pad)
        X1, Y1 = min(rgba.shape[1], bx1 + pad), min(rgba.shape[0], by1 + pad)
        cm = (plab[Y0:Y1, X0:X1] == c["id"])
        grown = np.asarray(Image.fromarray((cm * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 0
        ring = grown & ~cm & ~pink_mask(rgba[Y0:Y1, X0:X1])
        if ring.sum() == 0:
            continue
        score = float(dark[Y0:Y1, X0:X1][ring].mean())
        if score > best_score:
            best, best_score = c, score
    if nose_xy is not None:
        best = {"cx": nose_xy[0], "cy": nose_xy[1]}
    if best is None:
        raise ValueError("nose not found")
    nose = best
    nx, ny = nose["cx"], nose["cy"]
    # Scale reference: vertical distance from the top of the round (left) ear to the nose.
    if ear_band is not None:  # only the round ear's columns (paws/effects elsewhere are ignored)
        cols = body[:, max(0, int(nx - ear_band[0])): max(1, int(nx - ear_band[1]))]
    else:
        cols = body[:, : int(nx)]
    rows = np.nonzero(cols.any(axis=1))[0]
    ear_top = int(rows.min()) if rows.size else y0
    # Horizontal reference: outer edge of the round ear above the eyes (whiskers excluded).
    upper = body[ear_top: int(ear_top + (ny - ear_top) * 0.55), :]
    ucols = np.nonzero(upper.any(axis=0))[0]
    ear_left = int(ucols.min()) if ucols.size else x0
    # Ear span: width of the head across both ears (round ear outer edge to pointed ear outer edge),
    # measured in the top 40% between the highest point and the nose. Robust to head tilt and to
    # paws/whiskers, which sit lower.
    top = int(np.nonzero(body.any(axis=1))[0].min())
    band_rows = body[top: max(top + 1, int(top + (ny - top) * 0.40)), :]
    bcols = np.nonzero(band_rows.any(axis=0))[0]
    ear_span = float(bcols.max() - bcols.min() + 1) if bcols.size else float(x1 - x0)
    fx = [c for c in comps if c is not main and c["area"] >= 6]
    return {
        "earSpan": round(ear_span, 2),
        "nose": [round(nx, 2), round(ny, 2)],
        "earTopToNose": round(ny - ear_top, 2),
        "earLeftToNose": round(nx - ear_left, 2),
        "bbox": main["bbox"],
        "fxComponents": len(fx),
        "fxBoxes": [c["bbox"] for c in fx],
    }


def _features(rgba: np.ndarray) -> list[np.ndarray]:
    a = rgba.astype(np.float32)
    al = a[..., 3:4] / 255.0
    rgb = a[..., :3] * al + 255.0 * (1 - al)  # flatten on white so transparent areas are neutral
    lum = rgb @ np.asarray([0.299, 0.587, 0.114], dtype=np.float32)
    pink = rgb[..., 0] - rgb[..., 1]
    return [lum, pink]


def _ncc(img: np.ndarray, tpl: np.ndarray) -> np.ndarray:
    """Normalised cross-correlation (valid region) via FFT; no SciPy."""
    th, tw = tpl.shape
    H, W = img.shape
    t = tpl - tpl.mean()
    tn = np.sqrt((t * t).sum()) + 1e-6
    fs = (H + th, W + tw)
    num = np.fft.irfft2(np.fft.rfft2(img, fs) * np.fft.rfft2(t[::-1, ::-1], fs), fs)
    num = num[th - 1:H, tw - 1:W]
    ii = np.pad(img, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    ii2 = np.pad(img * img, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    def box(S):
        return S[th:, tw:] - S[:-th, tw:] - S[th:, :-tw] + S[:-th, :-tw]
    n = th * tw
    var = box(ii2) - box(ii) ** 2 / n
    out = num / (np.sqrt(np.maximum(var, 1e-6)) * tn)
    out[var < n * 16.0] = -1.0  # flat windows (std < 4) cannot be the nose
    return np.clip(out, -1.0, 1.0)


def find_nose(cell: np.ndarray, tpl_img: Image.Image, center: tuple[float, float],
              scales=np.arange(0.50, 1.36, 0.025), refine_done: bool = False) -> tuple[float, float, float, float]:
    """Multi-scale template match of the master nose. Returns (x, y, scale, score)."""
    feats = _features(cell)
    best = (0.0, 0.0, 1.0, -9.0)
    for sc in scales:
        tw, th = max(8, round(tpl_img.width * sc)), max(8, round(tpl_img.height * sc))
        t = np.asarray(tpl_img.resize((tw, th), Image.LANCZOS))
        tf = _features(t)
        if th >= cell.shape[0] or tw >= cell.shape[1]:
            continue
        score = sum(_ncc(f, g) for f, g in zip(feats, tf)) / 2
        iy, ix = np.unravel_index(int(np.argmax(score)), score.shape)
        v = float(score[iy, ix])
        if v > best[3]:
            best = (ix + tw * center[0], iy + th * center[1], float(sc), v)
    if scales.size > 1 and not refine_done:
        fine = np.arange(best[2] - 0.03, best[2] + 0.0301, 0.005)
        b2 = find_nose(cell, tpl_img, center, fine, refine_done=True)
        if b2[3] >= best[3]:
            best = b2
    return best


def _max_run(row: np.ndarray) -> int:
    best = cur = 0
    for v in row.tolist():
        cur = cur + 1 if v else 0
        best = max(best, cur)
    return best


def flat_cuts(cell: np.ndarray, min_run: int = 12) -> list[dict]:
    """Art clipped by a straight line before the cell border.

    Every intact edge of this art ends in the dark outline. A clipped edge ends in fill colour
    (fur, cream, paw) right next to transparency. Report runs of light, opaque pixels that sit
    directly against transparent pixels (two steps away, to skip one resampled row).
    """
    a = cell[..., 3]
    lum = cell[..., :3].astype(np.float32) @ np.asarray([0.299, 0.587, 0.114], dtype=np.float32)
    fill = (a > 200) & (lum > 120)
    cuts = []
    for side, op, tr in (("bottom", fill[:-2, :], a[2:, :] < 8), ("top", fill[2:, :], a[:-2, :] < 8)):
        m = op & tr
        for y in range(m.shape[0]):
            r = _max_run(m[y])
            if r >= min_run:
                cuts.append({"side": side, "at": int(y), "length": r})
    for side, op, tr in (("right", fill[:, :-2], a[:, 2:] < 8), ("left", fill[:, 2:], a[:, :-2] < 8)):
        m = op & tr
        for x in range(m.shape[1]):
            r = _max_run(m[:, x])
            if r >= min_run:
                cuts.append({"side": side, "at": int(x), "length": r})
    return cuts


def edge_contact(cell_alpha: np.ndarray) -> dict:
    a = cell_alpha > 32
    b = EDGE_BAND
    return {
        "top": int(a[:b, :].sum()), "bottom": int(a[-b:, :].sum()),
        "left": int(a[:, :b].sum()), "right": int(a[:, -b:].sum()),
    }


def drop_bleed(cell: Image.Image) -> tuple[Image.Image, int]:
    """Remove small fragments that touch the cell border (pieces of neighbouring cells)."""
    a = np.asarray(cell).copy()
    lab, comps = label(a[..., 3] > 32)
    if not comps:
        return cell, 0
    main = max(comps, key=lambda c: c["area"])
    h, w = lab.shape
    dropped = 0
    for c in comps:
        x0, y0, x1, y1 = c["bbox"]
        touches = x0 == 0 or y0 == 0 or x1 == w or y1 == h
        if c is not main and touches and c["area"] < main["area"] * 0.03:
            sel = lab == c["id"]
            # grow by 1px to also clear the anti-aliased rim
            sel = np.asarray(Image.fromarray((sel * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
            a[..., 3][sel] = 0
            dropped += 1
    return Image.fromarray(a, "RGBA"), dropped


def place(rgba_img: Image.Image, m: dict, scale: float) -> Image.Image:
    """Resample so the nose lands on NOSE at the given scale (Lanczos, premultiplied)."""
    w, h = rgba_img.size
    # Premultiply to avoid dark/grey fringes from transparent RGB under the alpha.
    arr = np.asarray(rgba_img).astype(np.float32)
    arr[..., :3] *= arr[..., 3:4] / 255.0
    pm = Image.fromarray(arr.clip(0, 255).astype(np.uint8), "RGBA")
    nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    pm = pm.resize((nw, nh), Image.LANCZOS)
    out = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
    ox = round(NOSE[0] - m["nose"][0] * scale)
    oy = round(NOSE[1] - m["nose"][1] * scale)
    out.paste(pm, (ox, oy))
    a = np.asarray(out).astype(np.float32)
    al = a[..., 3:4]
    with np.errstate(divide="ignore", invalid="ignore"):
        a[..., :3] = np.where(al > 0, a[..., :3] * 255.0 / np.maximum(al, 1), 0)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA")


def rim_for_dark(img: Image.Image, color=(255, 240, 212), width=3) -> Image.Image:
    """Dark backgrounds: add a thin cream rim outside the dark outline (no shadow, no glow)."""
    a = img.getchannel("A")
    grown = a.filter(ImageFilter.MaxFilter(2 * width + 1))
    rim = Image.new("RGBA", img.size, color + (0,))
    rim.putalpha(grown)
    rim.alpha_composite(img)
    return rim


def strip_fringe(img: Image.Image) -> Image.Image:
    """Semi-transparent edge pixels keep the sheet's grey background RGB. Pull them toward the outline colour."""
    a = np.asarray(img).astype(np.float32)
    al = a[..., 3]
    edge = (al > 0) & (al < 250)
    for i, c in enumerate(OUTLINE):
        a[..., i] = np.where(edge, c, a[..., i])
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA")


# --- palette variant ---------------------------------------------------------
PALETTES = {
    # Owner-approved VoiceFirst palette (2026-12-27): sky blue on the mouse side, violet on the cat side.
    "sky-violet": {"mouse": (110, 198, 240), "cat": (150, 108, 230)},
    "original": None,  # keep the sheet colours (#8C96A0 grey / #FF8C24 orange)
}


def recolor(img: Image.Image, mouse=(110, 198, 240), cat=(150, 108, 230)) -> Image.Image:
    """Remap the grey (mouse) fur to sky blue and the orange (cat) fur to violet.

    Shading is kept by scaling the target colour with the source brightness. Cream, pink blush,
    nose, eyes (incl. amber/brown irises) and the dark outline are left untouched.
    """
    a = np.asarray(img).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    sat = (mx - mn) / np.maximum(mx, 1)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    d = np.maximum(mx - mn, 1e-3)
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    grey = (sat < 0.22) & (lum > 60) & (lum < 205) & (b >= r - 6)
    orange = (hue >= 16) & (hue <= 36) & (sat > 0.58) & (mx > 140)
    out = a.copy()
    # Only recolour fur regions: small islands (iris reflections, specks) keep their colour.
    lum_all = lum
    def big(mask: np.ndarray, min_area: int = 220) -> np.ndarray:
        """Fur = large regions, or small regions not enclosed by dark pixels (strips between
        whiskers). Small regions inside dark rings (iris reflections) keep their colour."""
        lab, comps = label(mask & (a[..., 3] > 0))
        keep = np.zeros(len(comps) + 1, dtype=bool)
        H, W = mask.shape
        for c in comps:
            if c["area"] >= min_area:
                keep[c["id"]] = True
                continue
            if c["area"] < 4:
                continue
            x0, y0, x1, y1 = c["bbox"]
            X0, Y0, X1, Y1 = max(0, x0 - 4), max(0, y0 - 4), min(W, x1 + 4), min(H, y1 + 4)
            cm = lab[Y0:Y1, X0:X1] == c["id"]
            grown = np.asarray(Image.fromarray((cm * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 0
            ring = grown & ~cm & (a[Y0:Y1, X0:X1, 3] > 128)
            if ring.sum() == 0:
                continue
            dark_frac = float((lum_all[Y0:Y1, X0:X1][ring] < 110).mean())
            keep[c["id"]] = dark_frac < 0.45
        return keep[lab]
    grey, orange = big(grey), big(orange)
    for mask, tgt, ref in ((grey, mouse, 149.0), (orange, cat, 255.0)):
        k = ((lum if ref == 149.0 else mx) / ref)[..., None]
        col = np.asarray(tgt, dtype=np.float32)[None, None, :] * k
        out[..., :3] = np.where(mask[..., None], col, out[..., :3])
    return Image.fromarray(out.clip(0, 255).astype(np.uint8), "RGBA")


def contact_sheet(tiles: list[tuple[str, Image.Image]], bg, cols=4, scale=0.6) -> Image.Image:
    tw, th = round(CANVAS[0] * scale), round(CANVAS[1] * scale)
    rows = (len(tiles) + cols - 1) // cols
    if bg != "checker":
        sheet = Image.new("RGBA", (cols * tw, rows * th), bg)
    else:
        yy, xx = np.indices((rows * th, cols * tw))
        chk = ((xx // 12 + yy // 12) % 2).astype(np.uint8)
        arr = np.where(chk[..., None] == 0, [236, 236, 236, 255], [200, 200, 200, 255]).astype(np.uint8)
        sheet = Image.fromarray(arr, "RGBA")
    for i, (_, t) in enumerate(tiles):
        t2 = t.resize((tw, th), Image.LANCZOS)
        sheet.alpha_composite(t2, ((i % cols) * tw, (i // cols) * th))
        # Anchor cross for visual alignment review.
        ax, ay = (i % cols) * tw + round(NOSE[0] * scale), (i // cols) * th + round(NOSE[1] * scale)
        px = sheet.load()
        for d in range(-4, 5):
            for (x, y) in ((ax + d, ay), (ax, ay + d)):
                if 0 <= x < sheet.width and 0 <= y < sheet.height:
                    px[x, y] = (0, 160, 255, 255)
    return sheet


def cut_patch(img: Image.Image, box: tuple[int, int, int, int], feather: int) -> Image.Image:
    """Keep only an elliptical region around `box` (canvas coords) with a soft edge."""
    w, h = img.size
    yy, xx = np.indices((h, w)).astype(np.float32)
    x0, y0, x1, y1 = box
    cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
    d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    fall = np.clip((1.0 - d) * max(rx, ry) / feather, 0, 1)
    a = np.asarray(img).astype(np.float32)
    a[..., 3] *= fall
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA")


def write_manifest(out: str, fmap: dict, audit: dict) -> None:
    """Merge the hand-authored map with measured QA data into the runtime manifest."""
    def qa(cid: str) -> dict:
        c = audit["cells"][cid]
        return {"row": c["row"], "col": c["col"], "noseInCell": c["noseInCell"],
                "scaleApplied": c["scaleApplied"], "clippedSides": c["clippedSides"],
                "upscaleWarning": c["upscaleWarning"], "noseMatchScore": c["noseMatch"]["score"],
                "bleedFragmentsRemoved": c["bleedFragmentsRemoved"],
                "flatCuts": c["flatCuts"], "needsRedraw": bool(c["clippedSides"] or c["flatCuts"])}
    def entry(e: dict, folder: str, patch: str | None) -> dict:
        d = dict(e)
        d["index"] = int(e["id"][3:])
        d["file"] = f"sprites/{folder}/{e['id']}.png"
        d["darkFile"] = f"sprites-dark/{folder}/{e['id']}.png"
        if patch:
            d["patch"] = f"patches/{patch}/{e['id']}.png"
        d["qa"] = qa(e["id"])
        return d
    visemes: dict[str, list[str]] = {}
    for mth in fmap["mouths"]:
        visemes.setdefault(mth["viseme"], []).append(mth["id"])
    for v in visemes.values():  # primary first
        v.sort(key=lambda i: next(m.get("alternate", False) for m in fmap["mouths"] if m["id"] == i))
    srcs = {}
    for key, meta in fmap["sources"].items():
        a = audit["sources"].get(meta["file"], {})
        srcs[key] = {**meta, "sha256": a.get("sha256"), "size": a.get("size"), "alphaPresent": a.get("alphaPresent", True)}
    manifest = {
        "schema": "voicefirst.mumu-face-manifest.v1",
        "status": "prototype — art generated outside this repo; owner approval and distribution permission pending",
        "palette": {"mouse": "#%02X%02X%02X" % tuple(audit["palette"].get("mouse", (140, 150, 160))),
                    "cat": "#%02X%02X%02X" % tuple(audit["palette"].get("cat", (255, 140, 36))),
                    "cream": "#FFF0D4", "blush": "#FF8FA3", "outline": "#4A1F1E", "name": audit["palette"]["name"]},
        "canvas": {"width": CANVAS[0], "height": CANVAS[1]},
        "anchor": {"name": "nose", "x": NOSE[0], "y": NOSE[1]},
        "reference": {"earSpan": audit["referenceEarSpan"]},
        "sources": srcs,
        "base": {"file": "sprites/base_master.png", "darkFile": "sprites-dark/base_master.png"},
        "expressions": [entry(e, "expressions", None) for e in fmap["expressions"]],
        "mouths": [entry(e, "mouths", "mouths") for e in fmap["mouths"]],
        "eyes": [entry(e, "eyes", "eyes") for e in fmap["eyes"]],
        "visemes": dict(sorted(visemes.items())),
        "blink": fmap["blink"],
        "tutorStates": fmap["tutorStates"],
        "composition": {
            "speaking": "full-frame swap of mouths/<MOUxx> (all share one anchor) + optional eyes patch overlay for blinks",
            "idle": "expressions/<EXPxx> full frame; cross-fade between poses",
            "darkBackground": "use darkFile (thin cream rim outside the outline; no shadow)",
        },
    }
    with open(os.path.join(out, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=1, ensure_ascii=False)
        f.write("\n")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--palette", choices=sorted(PALETTES), default="sky-violet")
    ap.add_argument("--map", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "data", "mumu", "mumu-face-map.json"))
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)

    master_path = os.path.join(args.src, MASTER)
    master = Image.open(master_path).convert("RGBA")
    mm = measure(np.asarray(master))
    audit: dict = {"canvas": CANVAS, "noseAnchor": NOSE, "sources": {}, "cells": {}}
    audit["sources"][MASTER] = {"sha256": sha256(master_path), "size": master.size, "measure": mm}

    # Nose template from the master, brought to sheet scale (ear-to-nose ~ 165 px).
    TPL_REF = 165.0
    k = TPL_REF / mm["earTopToNose"]
    small = master.resize((round(master.width * k), round(master.height * k)), Image.LANCZOS)
    nx0, ny0 = mm["nose"][0] * k, mm["nose"][1] * k
    tb = (round(nx0 - 24), round(ny0 - 15), round(nx0 + 24), round(ny0 + 11))
    tpl = small.crop(tb)
    tpl_center = ((nx0 - tb[0]) / tpl.width, (ny0 - tb[1]) / tpl.height)
    audit["noseTemplate"] = {"box": tb, "refEarTopToNose": TPL_REF}

    measured: dict[str, list] = {}
    for name, (fn, cols, rows) in SHEETS.items():
        p = os.path.join(args.src, fn)
        im = Image.open(p).convert("RGBA")
        W, H = im.size
        cw, ch = W / cols, H / rows
        audit["sources"][fn] = {"sha256": sha256(p), "size": im.size, "grid": [cols, rows],
                                "cell": [cw, ch], "alphaPresent": bool(np.asarray(im)[..., 3].min() < 255)}
        arr = np.asarray(im)
        measured[name] = []
        for r in range(rows):
            for c in range(cols):
                x0, y0, x1, y1 = round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch)
                cell = arr[y0:y1, x0:x1]
                fx_, fy_, fs_, sc_ = find_nose(cell, tpl, tpl_center)
                # The round ear spans roughly 0.35..1.05 of the ear-to-nose distance to the left of the nose.
                band = (TPL_REF * fs_ * 1.05, TPL_REF * fs_ * 0.35)
                m = measure(cell, (fx_, fy_), band)
                m["noseMatch"] = {"scale": round(fs_, 4), "score": round(sc_, 3)}
                est = TPL_REF * fs_
                m["scaleDisagreement"] = round(abs(m["earTopToNose"] - est) / est, 3)
                e = edge_contact(cell[..., 3])
                m["flatCuts"] = flat_cuts(cell)
                cid = f"{PREFIX[name]}{r * cols + c:02d}"
                measured[name].append((cid, r, c, (x0, y0, x1, y1), m, e))

    # Reference scale: median ear-to-nose distance of the lip-sync sheet (least resampling).
    ref = float(np.median([m["earTopToNose"] for (_, _, _, _, m, _) in measured["mouths"]]))
    audit["referenceEarTopToNose"] = ref
    ref_span = float(np.median([m["earSpan"] for (_, _, _, _, m, _) in measured["mouths"]]))
    audit["referenceEarSpan"] = ref_span

    for d in ("sprites", "sprites-dark", "patches/mouths", "patches/eyes"):
        os.makedirs(os.path.join(args.out, d), exist_ok=True)
    tiles: dict[str, list] = {}
    pal = PALETTES[args.palette]
    audit["palette"] = {"name": args.palette, **(pal or {})}
    for name, items in measured.items():
        fn = SHEETS[name][0]
        im = Image.open(os.path.join(args.src, fn)).convert("RGBA")
        os.makedirs(os.path.join(args.out, "sprites", name), exist_ok=True)
        os.makedirs(os.path.join(args.out, "sprites-dark", name), exist_ok=True)
        tiles[name] = []
        for (cid, r, c, box, m, e) in items:
            cell, dropped = drop_bleed(im.crop(box))
            # Tilted heads shorten the ear-to-nose distance; there the nose-size estimate is used.
            use_nose = False
            scale = ref_span / m["earSpan"]
            spr = strip_fringe(place(cell, m, scale))
            if pal:
                spr = recolor(spr, pal["mouse"], pal["cat"])
            # Clip check: art cut by the cell border shows as a straight edge on the canvas.
            clipped = {k: v for k, v in e.items() if v > 0}
            spr.save(os.path.join(args.out, "sprites", name, f"{cid}.png"))
            rim_for_dark(spr).save(os.path.join(args.out, "sprites-dark", name, f"{cid}.png"))
            tiles[name].append((cid, spr))
            audit["cells"][cid] = {
                "sheet": name, "row": r, "col": c, "cellBox": box,
                "noseInCell": [round(m["nose"][0] - 0, 2), round(m["nose"][1] - 0, 2)],
                "earTopToNose": m["earTopToNose"], "earLeftToNose": m["earLeftToNose"],
                "scaleApplied": round(scale, 4), "scaleBasis": "earSpan", "earSpan": m["earSpan"],
                "bleedFragmentsRemoved": dropped, "flatCuts": m["flatCuts"],
                "upscaleWarning": bool(scale > 1.35),
                "edgeContactPx": e, "clippedSides": sorted(clipped),
                "fxComponents": m["fxComponents"],
                "noseMatch": m["noseMatch"], "scaleDisagreement": m["scaleDisagreement"],
            }
            if name == "mouths":
                # Mouth layer: ellipse under the nose (nose itself excluded).
                mb = (NOSE[0] - 46, NOSE[1] + 4, NOSE[0] + 46, NOSE[1] + 52)
                cut_patch(spr, mb, 6).save(os.path.join(args.out, "patches", "mouths", f"{cid}.png"))
            if name == "eyes":
                eb = (NOSE[0] - 96, NOSE[1] - 82, NOSE[0] + 96, NOSE[1] - 8)
                cut_patch(spr, eb, 8).save(os.path.join(args.out, "patches", "eyes", f"{cid}.png"))

    # Master as the base sprite at the same scale/anchor.
    base = strip_fringe(place(master, mm, ref_span / mm["earSpan"]))
    if pal:
        base = recolor(base, pal["mouse"], pal["cat"])
    base.save(os.path.join(args.out, "sprites", "base_master.png"))
    rim_for_dark(base).save(os.path.join(args.out, "sprites-dark", "base_master.png"))

    for name, t in tiles.items():
        for bgname, bg in (("light", (245, 242, 236, 255)), ("dark", (17, 19, 21, 255)), ("checker", "checker")):
            src = t if bgname != "dark" else [(cid, rim_for_dark(s)) for cid, s in t]
            contact_sheet(src, bg).convert("RGB").save(os.path.join(args.out, f"preview-{name}-{bgname}.png"))

    with open(args.map, encoding="utf-8") as f:
        fmap = json.load(f)
    write_manifest(args.out, fmap, audit)

    with open(os.path.join(args.out, "audit.json"), "w", encoding="utf-8") as f:
        json.dump(audit, f, indent=1, ensure_ascii=False)
    print(json.dumps({k: v for k, v in audit.items() if k != "cells"}, indent=1)[:1500])


if __name__ == "__main__":
    main()
