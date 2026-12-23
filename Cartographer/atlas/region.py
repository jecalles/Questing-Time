"""Squishnestashire: the regional sheet.

Painted back to front, the way it would be by hand: the land, the fields on
it, the mountains, the sea, the waters, the woods, the roads and rails, the places, and last
the lettering.

The weights here answer the first proofs. At this scale a real road is a
sixtieth of a pixel wide, so every line is a symbol and can be as heavy as it
needs to be to be found: the Squish is a ribbon, the high roads are cased, and
the rail lines are the heaviest thing on the sheet after the coast.
"""

from __future__ import annotations

import math

import cv2
import numpy as np
import skia
import yaml

from .common import (
    F_BOLD, F_BOLD_ITALIC, F_TITLE, INK, PAPER_LIGHT, ROOT, Sheet, blur, by_layer, col, fill,
    font, mix, offset_line, path_of, polyline_length, resample, ribbon, rgb, shade, smooth_line,
    smooth_path, soft, stroke, text_width,
)
from .furniture import _wrap, border, plate, rose, scale_bar, title_plate
from .painter import (
    Painter, bow, claim_run, draw_text, draw_text_on, place_label, run_is_free,
)
from . import symbols as sym

CROPS = {
    "crop:cereal": "#e3b93e",
    "crop:stubble": "#e6cf80",
    "crop:hay": "#c9cf74",
    "crop:ploughed": "#a0683a",
    "crop:roots": "#4a913c",
    "crop:young": "#8cbf55",
    "crop:pasture": "#68a548",
    "crop:fallow": "#bba168",
}
ROOFS = {
    "the-hill": "#6f7fc4", "whitecourse": "#3f9a8c", "tanners": "#b5743a", "financial": "#8a8fb8",
    "market": "#e0a52c", "millbank": "#d07a3c", "red-line": "#cf3a26", "light-industrial": "#6f7884",
    "station": "#5f6772", "lower-town": "#a8937a", "southbank": "#8fb05a", "south-end": "#c49a5a",
    "outskirts": "#a9b56f",
}
SEA_DEEP, SEA_SHELF, SEA_SHALLOW, SEA_SHORE = "#1b6f9c", "#2788b4", "#3fa6c8", "#7fd0dc"
RIVER, RIVER_EDGE, RIVER_LIGHT = "#2b8fd0", "#12456f", "#a9e2f6"


def heights(sh: Sheet, step: int) -> np.ndarray:
    """The landform, on a coarse grid, from the same control points the web map
    shades by. Inverse-distance weighting; see `src/generate/relief.ts`."""
    spec = yaml.safe_load((ROOT / "data" / "region.yaml").read_text())
    pts = np.array([[r["at"][0], r["at"][1], r["height"]] for r in spec["relief"]], np.float32)
    gh, gw = sh.H // step + 2, sh.W // step + 2
    ys = sh.y0 + (np.arange(gh, dtype=np.float32) * step) / sh.s
    xs = sh.x0 + (np.arange(gw, dtype=np.float32) * step) / sh.s
    X, Y = np.meshgrid(xs, ys)
    num = np.zeros_like(X)
    den = np.zeros_like(X)
    for x, y, h in pts:
        w = 1.0 / ((X - x) ** 2 + (Y - y) ** 2 + 250_000.0)
        num += h * w
        den += w
    return num / den


def paint(ir: dict, dpi: int = 300, seed: int = 11, size: str = "letter") -> Painter:
    sh = Sheet("region", ir, dpi, size)
    p = Painter(sh, seed)
    u = p.u
    L = by_layer(ir)
    rng = np.random.default_rng(seed)
    W, H = sh.W, sh.H

    def px_of(f) -> np.ndarray:
        return sh.P(f["points"])

    # ------------------------------------------------------------------ land --
    step = max(2, int(round(8 * u)))
    hg = heights(sh, step)
    hfull = cv2.resize(hg, (hg.shape[1] * step, hg.shape[0] * step), interpolation=cv2.INTER_CUBIC)[:H, :W]
    # The control points give the lie of the land; the country between them
    # still rolls. A little noise stands in for every hill nobody authored.
    hfull = hfull + (p.n_mid - 0.5) * 46 + (p.n_lo - 0.5) * 60
    # Low ground lush, high ground sage.
    ramp_h = np.array([0, 60, 130, 210, 320], np.float32)
    ramp_c = np.array([rgb(c) for c in ("#7cb357", "#88b856", "#9bb85a", "#aeb264", "#a89f66")], np.float32)
    land = np.stack([np.interp(hfull, ramp_h, ramp_c[:, k]) for k in range(3)], -1)
    # Relief, lit from the north-west. Exaggerated: real farm country is flat.
    gy, gx = np.gradient(blur(hfull, 16 * u))
    slope = (-gx - gy) * sh.s  # metres of rise per metre, toward the light
    lit = np.clip(slope * 46.0, -1, 1)
    land *= (1 + lit * 0.15)[..., None]
    land *= (1 + (p.n_hi - 0.5) * 0.08 + p.grain * 0.02)[..., None]

    # Beyond the farmed Shire the ground is rougher and nobody's.
    settled = p.layer()
    for f in L.get("farmland", []):
        if f["style"] == "farmland":
            settled.c.drawPath(path_of(px_of(f)), fill("#ffffff"))
    m = blur(settled.arr[..., 3].astype(np.float32) / 255, 46 * u)
    wild = land * np.array([0.86, 0.9, 0.8], np.float32) * (1 + (p.n_hi - 0.5) * 0.12)[..., None]
    p.canvas = wild * (1 - m[..., None]) + land * m[..., None]
    del settled, land, wild

    # The moor the Squish rises on: heath, with the wet showing through it.
    Lm = p.layer()
    moor = next((f for f in L.get("farmland", []) if f["style"] == "moor"), None)
    if moor is not None:
        moor_px = px_of(moor)
        Lm.c.drawPath(smooth_path(moor_px, True), fill("#ffffff"))
        m = blur(Lm.arr[..., 3].astype(np.float32) / 255, 26 * u)[..., None] * 0.7
        heath = np.array(rgb("#8a8a4c"), np.float32) * (1 + (p.n_hi - 0.5) * 0.4)[..., None]
        heath = heath + np.array([0.10, -0.02, 0.09], np.float32) * np.clip((p.n_mid - 0.52) * 5, 0, 1)[..., None]
        p.canvas = p.canvas * (1 - m) + heath * m
        del m, heath
    del Lm

    # The mountains stand on their own rough ground, which fades into the Shire.
    peaks = L.get("peak", [])
    rocks = [px_of(f) for f in peaks if f["style"] == "peak"]
    if rocks:
        Lm = p.layer()
        for px in rocks:
            Lm.c.drawCircle(float(px[:, 0].mean()), float(px[:, 1].max()), 62 * u, fill("#ffffff"))
        m = blur(Lm.arr[..., 3].astype(np.float32) / 255, 34 * u)[..., None] * 0.62
        stone = np.array(rgb("#a3946c"), np.float32) * (1 + (p.n_hi - 0.5) * 0.3)[..., None]
        p.canvas = p.canvas * (1 - m) + stone * m
        del Lm, m, stone

    # ---------------------------------------------------------------- fields --
    Lf = p.layer()
    for f in L.get("field", []):
        px = px_of(f)
        if not sh.on_page(px):
            continue
        base = CROPS.get(f["style"], "#c9c07a")
        colour = shade(base, 1 + rng.uniform(-0.09, 0.09))
        path = path_of(px)
        Lf.c.drawPath(path, fill(colour, 0.9))
        # Hedges: every field is bounded by one.
        Lf.c.drawPath(path, stroke("#2f6a2a", 2.0 * u, 0.55))
    p.lay(Lf, opacity=0.92, mottle=0.14, grain=0.05)
    del Lf

    # ------------------------------------------------------------------- sea --
    sea = next((f for f in L.get("sea", [])), None)
    if sea:
        sea_px = px_of(sea)
        sea_path = path_of(sea_px)
        # Sand first, so the water covers the seaward half of it.
        Ls = p.layer()
        Ls.c.drawPath(sea_path, stroke("#f6e6a8", 20 * u))
        p.lay(Ls, mottle=0.1, grain=0.06)
        Ls = p.layer()
        Ls.c.drawPath(sea_path, fill(SEA_DEEP))
        for style, colour in (("shelf", SEA_SHELF), ("shallows", SEA_SHALLOW), ("shore", SEA_SHORE)):
            for f in L.get("shallows", []):
                if f["style"] == style:
                    Ls.c.drawPath(path_of(px_of(f)), fill(colour))
        p.lay(Ls, mottle=0.22, wet=0.3, wet_sigma=12, grain=0.05)
        # Soundings: the depth bands, redrawn as pale contour lines.
        Lw = p.layer()
        Lw.c.save()
        Lw.c.clipPath(sea_path, True)
        for style, a, w in (("shelf", 0.42, 2.4), ("shallows", 0.55, 2.6), ("shore", 0.75, 3.0)):
            for f in L.get("shallows", []):
                if f["style"] == style:
                    Lw.c.drawPath(smooth_path(px_of(f), True),
                                  stroke("#eafaf8", w * u, a, dash=(34 * u, 16 * u), jitter=1.0 * u))
        # Open water: scattered swells, thinning toward the top of the sheet.
        coast_y = float(np.percentile(sea_px[(sea_px[:, 0] > 0) & (sea_px[:, 0] < W), 1], 90))
        for _ in range(int(150)):
            x, y = rng.uniform(sh.inset, W - sh.inset), rng.uniform(sh.inset, coast_y - 60 * u)
            sym.waves(Lw.c, x, y, rng.uniform(13, 22) * u, a=0.5, width=2.2 * u)
        Lw.c.restore()
        p.lay(Lw, grain=0.04)
        # The coast itself.
        Lc = p.layer()
        Lc.c.drawPath(sea_path, stroke(INK, 5.0 * u, jitter=1.1 * u))
        Lc.c.drawPath(sea_path, stroke("#0e3f5c", 2.0 * u, 0.6))
        p.lay(Lc, grain=0.05)
        del Ls, Lw, Lc

    # ------------------------------------------------------------- mountains --
    if peaks:
        Lm = p.layer()
        c = Lm.c
        for f in peaks:
            path = path_of(px_of(f))
            if f["style"] == "peak":
                c.drawPath(path, fill(mix("#c0ab84", "#a8987f", rng.random())))
                c.drawPath(path, stroke(INK, 3.4 * u, jitter=0.7 * u))
            elif f["style"] == "peak-shade":
                c.drawPath(path, fill("#5f5570", 0.72))
            else:
                c.drawPath(path, fill("#fdfbf4", 0.94))
                c.drawPath(path, stroke("#6d7690", 1.4 * u, 0.7))
        p.lay(Lm, mottle=0.14, grain=0.07)
        del Lm

    # ---------------------------------------------------------------- waters --
    Lr = p.layer()
    c = Lr.c
    # The estuary, where the Squish is wide enough to be a shape.
    for f in L.get("water", []):
        if f.get("name"):
            path = path_of(px_of(f))
            c.drawPath(path, fill(RIVER))
            c.drawPath(path, stroke(RIVER_EDGE, 2.2 * u))
    lakes = [f for f in L.get("water", []) if f["style"] == "lake"]
    for f in lakes:
        path = smooth_path(px_of(f), True)
        c.drawPath(path, stroke("#e9dca0", 9 * u))
        c.drawPath(path, fill(RIVER))
        c.drawPath(path, stroke(RIVER_EDGE, 3.4 * u))
    streams = [f for f in L.get("waterline", [])]
    for f in sorted(streams, key=lambda f: f["style"] == "riverline"):
        px = smooth_line(resample(px_of(f), 9 * u), 2)
        main = f["style"] == "riverline"
        t = np.linspace(0, 1, len(px)) ** 1.25
        # Streams are drawn from their mouth upward; the river from its source.
        widths = (9.5 + 15 * t) * u if main else (10.5 - 5.5 * t) * u
        band = ribbon(px, widths)
        c.drawPath(path_of(band), stroke(RIVER_EDGE, 3.4 * u))
        c.drawPath(path_of(band), fill(RIVER))
        c.drawPath(path_of(px, False), stroke(RIVER_LIGHT, widths.mean() * 0.24, 0.75))
    p.lay(Lr, mottle=0.1, grain=0.05)
    del Lr

    # ----------------------------------------------------------------- woods --
    candy = [f for f in L.get("forest", []) if f["style"] == "candy"]
    forests = [f for f in L.get("forest", []) if f["style"] != "candy"]
    Lw = p.layer()
    for f in forests:
        px = px_of(f)
        if not sh.on_page(px):
            continue
        Lw.c.drawPath(smooth_path(px, True), fill("#3c8f3f"))
    p.lay(Lw, mottle=0.2, wet=0.45, wet_sigma=10, grain=0.06)
    del Lw
    # The Munchkin candy forests: sugar-pink ground under lollipops and gumdrops.
    Lw = p.layer()
    for f in candy:
        px = px_of(f)
        if sh.on_page(px):
            Lw.c.drawPath(smooth_path(px, True), fill("#f2a6cc"))
            Lw.c.drawPath(smooth_path(px, True), stroke("#9c2f6a", 3.2 * u, 0.8, jitter=0.8 * u))
    p.lay(Lw, mottle=0.18, wet=0.5, wet_sigma=9, grain=0.06)
    del Lw

    sweets = []
    for f in L.get("canopy", []):
        if f["style"] != "candy-canopy":
            continue
        px = px_of(f)
        cx, cy = float(px[:, 0].mean()), float(px[:, 1].mean())
        r = float(np.hypot(px[:, 0] - cx, px[:, 1] - cy).mean())
        sweets.append((cy, cx, r))
    crowns = []
    for f in L.get("canopy", []):
        if f["style"] == "candy-canopy":
            continue
        px = px_of(f)
        cx, cy = float(px[:, 0].mean()), float(px[:, 1].mean())
        if cx < -40 or cx > W + 40 or cy < -40 or cy > H + 40:
            continue
        r = float(np.hypot(px[:, 0] - cx, px[:, 1] - cy).mean())
        crowns.append((cy, cx, r))
    crowns.sort()
    Lt = p.layer()
    for cy, cx, r in crowns:
        green = mix("#3f9a3a", "#6fbf3f", rng.random())
        sym.tree(Lt.c, cx, cy, r * rng.uniform(0.95, 1.15), rng, green=green, ink_w=1.6 * u)
    p.lay(Lt, mottle=0.06, grain=0.05)
    del Lt
    Lt = p.layer()
    for cy, cx, r in sorted(sweets):
        sym.candy_tree(Lt.c, cx, cy - r * 0.3, r * rng.uniform(0.85, 1.05), rng, ink_w=1.5 * u)
    p.lay(Lt, mottle=0.04, grain=0.04)
    del Lt
    for f in candy:
        px = px_of(f)
        cx, cy = float(px[:, 0].mean()), float(px[:, 1].mean())
        r = float(np.hypot(px[:, 0] - cx, px[:, 1] - cy).mean())
        p.labels.keep_clear(cx, cy, r * 0.9)

    # The goose lake: ripples, reeds round the shore, and the geese.
    for f in lakes:
        px = px_of(f)
        cx, cy = px.mean(0)
        hw, hh = np.ptp(px[:, 0]) / 2, np.ptp(px[:, 1]) / 2
        Lg = p.layer()
        for dx, dy in ((-0.45, -0.3), (0.3, -0.42), (0.02, 0.05), (-0.3, 0.5), (0.5, 0.3)):
            sym.waves(Lg.c, cx + dx * hw, cy + dy * hh, 10 * u, a=0.8, width=2.2 * u)
        for q in px[::7]:
            sym.marsh(Lg.c, q[0] + (q[0] - cx) * 0.1, q[1] + (q[1] - cy) * 0.12, 9 * u, rng, colour="#1f5a3a")
        sym.goose(Lg.c, cx - hw * 0.7, cy + hh * 0.7, 104 * u, 1)
        sym.goose(Lg.c, cx + hw * 0.72, cy + hh * 0.95, 122 * u, -1)
        p.lay(Lg, grain=0.04)
        p.labels.keep_clear(cx, cy, hw)

    # Bog on the moor, thickest where the Squish rises.
    if moor is not None:
        Lb = p.layer()
        for _ in range(900):
            x, y = rng.uniform(sh.inset, W - sh.inset), rng.uniform(H * 0.72, H - sh.inset)
            if cv2.pointPolygonTest(moor_px, (float(x), float(y)), True) > 18 * u and rng.random() < 0.3:
                sym.marsh(Lb.c, x, y, rng.uniform(8, 13) * u, rng, colour="#3f5a34")
        p.lay(Lb, opacity=0.8, grain=0.05)
    river = next((f for f in streams if f["style"] == "riverline"), None)
    if river is not None:
        Lb = p.layer()
        src = px_of(river)[:60]
        for q in src[::6]:
            for _ in range(3):
                sym.marsh(Lb.c, q[0] + rng.normal(0, 80 * u), q[1] + rng.normal(0, 50 * u),
                          rng.uniform(10, 14) * u, rng, colour="#0f4a4a")
        p.lay(Lb, grain=0.04)

    # ----------------------------------------------------------------- roads --
    Lr = p.layer()
    c = Lr.c
    lanes = L.get("laneline", [])
    for f in lanes:
        if f["style"] != "laneline":
            continue
        px = px_of(f)
        if sh.on_page(px):
            c.drawPath(smooth_path(px), stroke("#6b3d16", 3.4 * u, 0.9, jitter=0.9 * u))
    highs = [f for f in lanes if f["style"] == "highroad"]
    for f in highs:
        px = px_of(f)
        if sh.on_page(px):
            c.drawPath(smooth_path(px), stroke("#4a280e", 9.6 * u, jitter=0.8 * u))
    for f in highs:
        px = px_of(f)
        if sh.on_page(px):
            c.drawPath(smooth_path(px), stroke("#f6d68a", 4.4 * u))
    p.lay(Lr, grain=0.06)
    del Lr

    # ------------------------------------------------------------------ rail --
    Lr = p.layer()
    c = Lr.c
    for f in L.get("rail", []):
        path = path_of(px_of(f), False)
        c.drawPath(path, stroke("#f6ecd0", 15.5 * u, 0.85))
        c.drawPath(path, stroke("#1c1420", 11.0 * u))
        c.drawPath(path, stroke("#f6ecd0", 4.6 * u, dash=(9 * u, 9 * u), cap=skia.Paint.kButt_Cap))
    for f in L.get("railstop", []):
        x, y = sh.p(f["points"][0])
        r = (13 if f["style"] != "halt" else 8) * u
        c.drawRect(skia.Rect.MakeXYWH(x - r, y - r, r * 2, r * 2), fill("#fdfbf2"))
        c.drawRect(skia.Rect.MakeXYWH(x - r, y - r, r * 2, r * 2), stroke("#1c1420", 3.4 * u))
        c.drawRect(skia.Rect.MakeXYWH(x - r * 0.42, y - r * 0.42, r * 0.84, r * 0.84), fill("#1c1420"))
    p.lay(Lr, grain=0.04)
    del Lr

    # -------------------------------------------------------------- the City --
    Lc = p.layer()
    c = Lc.c
    for f in L.get("boundary", []):
        path = smooth_path(px_of(f), True)
        c.drawPath(path, fill("#f3dcae"))
        c.drawPath(path, stroke(INK, 3.2 * u))
    for f in L.get("block", []):
        c.drawPath(path_of(px_of(f)), fill(ROOFS.get(f.get("district", ""), "#c0a97f")))
    for f in L.get("roadway", []):
        if f["style"] == "ringway":
            c.drawPath(path_of(px_of(f)), fill("#8f1d12"))
    p.lay(Lc, mottle=0.06, grain=0.05)
    marks = {f["name"]: sh.p(f["points"][0]) for f in L.get("landmark", []) if f.get("name")}
    Lc = p.layer()
    if "Castle" in marks:
        sym.castle(Lc.c, marks["Castle"][0], marks["Castle"][1] + 14 * u, 34 * u)
    p.lay(Lc, grain=0.04)
    city_xy = sh.p((0, 0))
    p.labels.keep_clear(city_xy[0], city_xy[1], 150 * u)
    del Lc

    # ---------------------------------------------------------------- places --
    Lp = p.layer()
    c = Lp.c
    places = L.get("place", [])
    named = {}
    for f in L.get("landmark", []):
        if f.get("canon") and f.get("name") and not f.get("rank"):
            named[f["name"]] = f
        if f.get("canon") and f.get("rank") == "town":
            named[f["name"]] = f
    canon_at = [f["points"][0] for f in named.values()]
    for f in sorted(places, key=lambda f: f["points"][0][1]):
        x, y = sh.p(f["points"][0])
        if not (sh.inset - 20 < x < W - sh.inset + 20 and sh.inset - 20 < y < H - sh.inset + 20):
            continue
        if np.hypot(f["points"][0][0], f["points"][0][1]) < 3200:
            continue
        if f["style"] == "town":
            sym.town(c, x, y, 17 * u, rng)
            p.labels.keep_clear(x, y, 34 * u)
        else:
            is_canon = any(abs(q[0] - f["points"][0][0]) < 5 and abs(q[1] - f["points"][0][1]) < 5 for q in canon_at)
            sym.hamlet(c, x, y, (15 if is_canon else 12.5) * u, rng, n=3)
            p.labels.keep_clear(x, y, 22 * u)
    # Seaside: a harbour mole, and boats out.
    if "Seaside" in marks:
        x, y = marks["Seaside"]
        c.drawLine(x + 30 * u, y - 14 * u, x + 44 * u, y - 60 * u, stroke(INK, 5 * u))
        sym.ship(c, x + 150 * u, y - 150 * u, 30 * u)
        sym.ship(c, x - 250 * u, y - 210 * u, 22 * u)
    # Hamlet: the stone bridge into town, and the shine on the air.
    if "Hamlet" in marks:
        x, y = marks["Hamlet"]
        arch = skia.Path()
        arch.moveTo(x - 30 * u, y + 30 * u)
        arch.quadTo(x - 14 * u, y + 10 * u, x + 2 * u, y + 30 * u)
        c.drawPath(arch, stroke("#efe6cf", 8 * u))
        c.drawPath(arch, stroke(INK, 2 * u))
    # The Squirrel Tree stands alone, and larger than life.
    if "Squirrel Tree" in marks:
        x, y = marks["Squirrel Tree"]
        c.drawLine(x, y + 6 * u, x, y + 36 * u, stroke("#3a2010", 9 * u))
        sym.tree(c, x, y - 12 * u, 32 * u, rng, green="#2f9a3f", ink_w=2.8 * u)
        p.labels.keep_clear(x, y, 30 * u)
    p.lay(Lp, grain=0.04)
    Lp = p.layer()
    if "Hamlet" in marks:
        x, y = marks["Hamlet"]
        for i in range(6):
            a, d = i / 6 * math.tau + rng.uniform(-0.3, 0.3), rng.uniform(52, 92) * u
            sym.sparkle(Lp.c, x + math.cos(a) * d, y + math.sin(a) * d * 0.75, rng.uniform(5, 8) * u)
    p.lay(Lp)
    del Lp

    # ------------------------------------------------------------- furniture --
    wx0, wy0, wx1, wy1 = sh.window()
    th = title_plate(p, wx0 + 40 * u, wy0 + 40 * u, 1330 * u, "Squishnestashire",
                     "The farm country round the City, out to one northern coast", size=122)
    # Whales, because the coast goes whaling.
    Ld = p.layer()
    sym.whale(Ld.c, wx0 + 1700 * u, wy0 + 360 * u, 44 * u)
    p.lay(Ld, grain=0.04)
    rose(p, wx1 - 215 * u, wy0 + 245 * u, 150 * u)
    bar = 20000 * sh.s
    plate(p, wx0 + 40 * u, wy0 + 40 * u + th + 24 * u, bar + 230 * u, 190 * u, notch=20 * u)
    scale_bar(p, wx0 + 110 * u, wy0 + 40 * u + th + 24 * u + 86 * u, 20000, "km", parts=4)
    draw_text(p.letters.c, "Hamlet is a long day's walk from the City",
              wx0 + 40 * u + (bar + 230 * u) / 2, wy0 + 40 * u + th + 24 * u + 156 * u,
              font(F_BOLD_ITALIC, 33 * u), halo=None)
    legend(p, wx0 + 34 * u, wy1 - 34 * u)
    border(p, "vine")

    # -------------------------------------------------------------- lettering --
    letter(p, L, marks, river, highs)
    return p


def legend(p: Painter, x: float, bottom: float) -> None:
    """The key, bottom left, over moor nobody has mapped anyway."""
    u = p.u
    rows = ["Rail line and depot", "High road", "Lane", "Market town", "Village", "Munchkin candy forest"]
    w, rh = 660 * u, 62 * u
    h = 56 * u + rh * len(rows) + 22 * u
    y = bottom - h
    plate(p, x, y, w, h, notch=20 * u)
    c = p.letters.c
    f = font(F_BOLD, 37 * u)
    rng = np.random.default_rng(5)
    for i, row in enumerate(rows):
        cy = y + 62 * u + rh * i
        x0, x1 = x + 44 * u, x + 190 * u
        if i == 0:
            c.drawLine(x0, cy, x1, cy, stroke("#1c1420", 11 * u))
            c.drawLine(x0, cy, x1, cy, stroke("#f6ecd0", 4.6 * u, dash=(9 * u, 9 * u), cap=skia.Paint.kButt_Cap))
            r = 11 * u
            c.drawRect(skia.Rect.MakeXYWH(x1 - r, cy - r, r * 2, r * 2), fill("#fdfbf2"))
            c.drawRect(skia.Rect.MakeXYWH(x1 - r, cy - r, r * 2, r * 2), stroke("#1c1420", 3 * u))
        elif i == 1:
            c.drawLine(x0, cy, x1, cy, stroke("#4a280e", 9.6 * u))
            c.drawLine(x0, cy, x1, cy, stroke("#f6d68a", 4.4 * u))
        elif i == 2:
            c.drawLine(x0, cy, x1, cy, stroke("#6b3d16", 3.4 * u))
        elif i == 3:
            sym.town(c, (x0 + x1) / 2, cy + 2 * u, 12.5 * u, rng)
        elif i == 4:
            sym.hamlet(c, (x0 + x1) / 2, cy, 11.5 * u, rng, n=3)
        else:
            blob = skia.Path()
            blob.addOval(skia.Rect.MakeLTRB(x0 + 6 * u, cy - 20 * u, x1 - 6 * u, cy + 22 * u))
            c.drawPath(blob, fill("#f2a6cc"))
            c.drawPath(blob, stroke("#9c2f6a", 2.6 * u))
            for k, dx in enumerate((-44, 0, 44)):
                sym.candy_tree(c, (x0 + x1) / 2 + dx * u, cy - 4 * u, 12 * u, rng, ink_w=1.4 * u)
        draw_text(c, row, x + 224 * u, cy + 13 * u, f, halo=None, align="left")


def letter(p: Painter, L: dict, marks: dict, river, highs) -> None:
    sh, u = p.sh, p.u
    c = p.letters.c
    W, H = sh.W, sh.H

    # The capital, on a banner so it reads over everything that meets there.
    f = font(F_TITLE, 104 * u)
    name = "NEW SQUISHNESTA"
    tw = text_width(name, f, 6 * u)
    cx, cy = sh.p((0, 0))
    bx, by = cx - tw / 2 - 46 * u, cy + 190 * u
    plate(p, bx, by, tw + 92 * u, 128 * u, notch=22 * u)
    draw_text(c, name, cx, by + 96 * u, f, colour="#3a1208", halo=None, tracking=6 * u)

    # What lies off the sheet: its name, how far, and an arrow the way it lies.
    spec = yaml.safe_load((ROOT / "data" / "region.yaml").read_text())
    for post in spec.get("signposts", []):
        x, y = sh.p(post["at"])
        fs, ft, fn = font(F_BOLD_ITALIC, 46 * u), font(F_TITLE, 78 * u), font(F_BOLD_ITALIC, 36 * u)
        words = post["name"].upper().split(" ")
        rows = [("to the", fs, 0)] + [(t, ft, 4 * u) for t in words]
        rows += [(t, fn, 0) for t in _wrap(post.get("note", ""), fn, 300 * u)]
        top = y
        wide = max(text_width(t, f, k) for t, f, k in rows)
        # The two-page sheet shows less of the west: bring the arrow in with it.
        x = max(x, sh.window()[0] + wide / 2 + 170 * u)
        for t, f, k in rows:
            y += f.getSize() * (0.98 if f is ft else 1.1) + (6 * u if f is fn else 0)
            draw_text(c, t, x, y, f, colour="#0f3d2e", halo=PAPER_LIGHT, halo_w=16 * u, tracking=k)
        p.labels.claim((x - wide / 2, top, x + wide / 2, y + 10 * u))
        a = math.radians(post["bearing"])
        d = np.array([math.sin(a), -math.cos(a)])
        n = np.array([-d[1], d[0]])
        tail = np.array([x - wide / 2 - 12 * u, top + 118 * u])
        tip = tail + d * 150 * u
        shaft = np.array([tail + n * 5 * u, tip - d * 44 * u + n * 11 * u, tip - d * 52 * u + n * 32 * u, tip,
                          tip - d * 52 * u - n * 32 * u, tip - d * 44 * u - n * 11 * u, tail - n * 5 * u])
        path = path_of(shaft.astype(np.float32))
        c.drawPath(path, stroke(PAPER_LIGHT, 15 * u, 0.93))
        c.drawPath(path, fill("#1f7a55"))
        c.drawPath(path, stroke(INK, 3.4 * u))

    # Named places.
    order = [("Seaside", 76, "N"), ("Hamlet", 70, "W"), ("Squirrel Tree", 56, "E"), ("Giant Geese", 50, "S")]
    for name, size, prefer in order:
        if name not in marks:
            continue
        x, y = marks[name]
        place_label(p, name, x, y, font(F_BOLD, size * u), 34 * u, prefer=prefer, lines=False)

    # The candy forests, each named in a sugared plum.
    for f in L.get("forest", []):
        if f["style"] != "candy":
            continue
        px = sh.P(f["points"])
        cx, cy = float(px[:, 0].mean()), float(px[:, 1].mean())
        r = float(np.hypot(px[:, 0] - cx, px[:, 1] - cy).mean())
        place_label(p, "Candy Forest", cx, cy, font(F_BOLD_ITALIC, 48 * u), r * 0.9,
                    colour="#7a1c52", prefer="S", lines=False)

    # The river, named where it has room: in the lower valley, and again above
    # the City under the name old maps give it.
    if river is not None:
        px = smooth_line(resample(sh.P(river["points"]), 30 * u), 6)
        f = font(F_BOLD_ITALIC, 62 * u)
        for text, spots in (("River Squish", (0.8, 0.84, 0.76, 0.88, 0.72)),
                            ("once Brightwater", (0.3, 0.26, 0.34, 0.22, 0.38))):
            for at in spots:
                if run_is_free(p, px, text, f, 3 * u, at, 30 * u):
                    cs = draw_text_on(c, text, px, f, colour="#0c3a66", halo=PAPER_LIGHT,
                                      halo_w=15 * u, tracking=3 * u, at=at, lift=30 * u)
                    claim_run(p, cs, 62 * u)
                    break

    # Rails and roads that have names. Rails first: there is one, and it is
    # the one people will look for.
    f = font(F_BOLD_ITALIC, 48 * u)
    named = [(x, "#1c1420", (0.62, 0.56, 0.68, 0.5, 0.74)) for x in L.get("rail", [])]
    named += [(x, "#4a220a", (0.5, 0.42, 0.58, 0.34, 0.66, 0.74)) for x in highs]
    for feat, colour, spots in named:
        if not feat.get("name"):
            continue
        px = smooth_line(resample(sh.P(feat["points"]), 30 * u), 5)
        for at in spots:
            if run_is_free(p, px, feat["name"], f, 2 * u, at, 24 * u):
                cs = draw_text_on(c, feat["name"], px, f, colour=colour, halo=PAPER_LIGHT,
                                  halo_w=13 * u, tracking=2 * u, at=at, lift=24 * u)
                claim_run(p, cs, 48 * u)
                break
