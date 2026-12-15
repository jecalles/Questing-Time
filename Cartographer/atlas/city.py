"""New Squishnesta: the city sheet.

The first proofs of this sheet had the trouble every whole-city map has: nine
thousand roofs, each a dark shape on a pale street, add up to a texture that
drowns the layout and the lettering both. So the rule here is that a district
is one area of colour. Its ground is painted in a paler mix of its own roof
colour, its blocks a little stronger, its roofs stronger again — three steps of
one hue — and the only light lines on the sheet are the arterial roads, which
are what the layout actually is.
"""

from __future__ import annotations

import math

import cv2
import numpy as np
import skia
import yaml

from .common import (
    F_BOLD, F_BOLD_ITALIC, F_TITLE, INK, PAPER, PAPER_LIGHT, ROOT, Sheet, by_layer, col, fill,
    font, mix, path_of, polyline_length, resample, shade, smooth_line, smooth_path, soft, stroke,
    text_width,
)
from .furniture import border, plate, rose, scale_bar, title_plate
from .painter import (
    Painter, bow, claim_run, draw_text, draw_text_on, place_label, run_is_free,
)
from .region import CROPS, RIVER, RIVER_EDGE, RIVER_LIGHT, ROOFS
from . import symbols as sym

GROUND = "#f3e2b8"       # the street surface, before a district tints it
ROAD = "#fbf0d2"
ROAD_EDGE = "#5a3a1c"
BRICK = "#c5301c"


def paint(ir: dict, dpi: int = 300, seed: int = 23, size: str = "letter") -> Painter:
    sh = Sheet("city", ir, dpi, size)
    p = Painter(sh, seed)
    u = p.u
    L = by_layer(ir)
    rng = np.random.default_rng(seed)
    W, H = sh.W, sh.H
    spec = yaml.safe_load((ROOT / "data" / "city.yaml").read_text())

    def px_of(f) -> np.ndarray:
        return sh.P(f["points"])

    def visible(layer: str):
        for f in L.get(layer, []):
            px = px_of(f)
            if sh.on_page(px):
                yield f, px

    # ----------------------------------------------------------- countryside --
    base = np.array(mix("#8fbf5c", "#a9c868", 0.5), np.float32)
    tone = 1 + (p.n_lo - 0.5) * 0.22 + (p.n_mid - 0.5) * 0.14 + p.grain * 0.02
    p.canvas = base[None, None, :] * tone[..., None]

    Lf = p.layer()
    c = Lf.c
    hatch = {"crop:cereal": 66, "crop:ploughed": 24, "crop:roots": 108}
    for f, px in visible("field"):
        colour = shade(mix(CROPS.get(f["style"], "#c9c07a"), "#b9c98a", 0.42), 1 + rng.uniform(-0.06, 0.06))
        path = path_of(px)
        c.drawPath(path, fill(colour, 0.92))
        if f["style"] in hatch:
            # Furrows, drawn the way the plough went.
            a = math.radians(hatch[f["style"]] + rng.uniform(-8, 8))
            c.save()
            c.clipPath(path, True)
            x0, y0, x1, y1 = px[:, 0].min(), px[:, 1].min(), px[:, 0].max(), px[:, 1].max()
            cx, cy, r = (x0 + x1) / 2, (y0 + y1) / 2, math.hypot(x1 - x0, y1 - y0) / 2
            line = stroke(shade(colour, 0.78), 1.6 * u, 0.6)
            for k in np.arange(-r, r, 13 * u):
                ox, oy = cx - math.sin(a) * k, cy + math.cos(a) * k
                c.drawLine(ox - math.cos(a) * r, oy - math.sin(a) * r,
                           ox + math.cos(a) * r, oy + math.sin(a) * r, line)
            c.restore()
        c.drawPath(path, stroke("#3f7a34", 3.8 * u, 0.55, jitter=1.0 * u))
    p.lay(Lf, opacity=0.94, mottle=0.16, grain=0.05)
    del Lf

    # Country lanes, and the farms along them.
    Ll = p.layer()
    for f, px in visible("lane"):
        path = path_of(px)
        Ll.c.drawPath(path, fill("#ecd9a4"))
        Ll.c.drawPath(path, stroke("#6b4a22", 1.8 * u, 0.9))
    p.lay(Ll, mottle=0.08, grain=0.05)
    del Ll

    # ------------------------------------------------------------- districts --
    Ld = p.layer()
    for f, px in visible("district"):
        roof = ROOFS.get(f.get("district", ""), "#c0a97f")
        Ld.c.drawPath(smooth_path(px, True), fill(mix(roof, GROUND, 0.56)))
    p.lay(Ld, mottle=0.12, wet=0.5, wet_sigma=9, grain=0.05)
    del Ld

    # Open ground: the Commons, the square, the pool under the Falls.
    Lh = p.layer()
    commons = None
    for f, px in visible("hollow"):
        path = smooth_path(px, True)
        if f["style"] == "green":
            Lh.c.drawPath(path, fill("#7cc24a"))
            Lh.c.drawPath(path, stroke("#2f6a2a", 2.4 * u, 0.8))
            commons = px
        elif f["style"] == "square":
            Lh.c.drawPath(path, fill("#f6e7bd"))
            Lh.c.drawPath(path, stroke("#8a6a3a", 2.0 * u, 0.8, dash=(7 * u, 5 * u)))
        elif f["style"] == "marsh":
            Lh.c.drawPath(path, fill("#8fd4d8", 0.9))
        else:
            Lh.c.drawPath(path, fill("#9fb46a"))
    p.lay(Lh, mottle=0.12, wet=0.3, grain=0.05)
    del Lh

    # ----------------------------------------------------------------- water --
    Lw = p.layer()
    c = Lw.c
    river_line = None
    for f, px in visible("water"):
        path = path_of(px)
        c.drawPath(path, fill(RIVER))
        c.drawPath(path, stroke(RIVER_EDGE, 3.4 * u, jitter=0.8 * u))
    for f in L.get("waterline", []):
        if f["style"] == "riverline":
            river_line = px_of(f)
    if river_line is not None:
        # Current lines, broken, down the middle of the stream.
        line = smooth_line(resample(river_line, 16 * u), 2)
        c.drawPath(path_of(line, False), stroke(RIVER_LIGHT, 3.2 * u, 0.85, dash=(34 * u, 22 * u)))
    p.lay(Lw, mottle=0.1, grain=0.05)
    del Lw

    # ------------------------------------------------------------- the scarp --
    falls = next((f for f in L.get("landmark", []) if f.get("kindHint") == "falls"), None)
    Ls = p.layer()
    for f, px in visible("cliff"):
        line = smooth_line(resample(px, 10 * u), 2)
        # The shadow the scarp throws over the low ground at its foot.
        Ls.c.drawPath(path_of(line + np.array([0, -20 * u], np.float32), False),
                      soft(stroke("#2a1808", 46 * u, 0.5), 9 * u))
    p.lay(Ls, multiply=False, grain=0.04)
    Ls = p.layer()
    c = Ls.c
    for f, px in visible("clifftick"):
        a, b = px[0], px[-1]
        d = b - a
        # Hachures taper: a wedge, heavy at the lip.
        n = np.array([-d[1], d[0]], np.float32)
        n /= np.hypot(*n) or 1
        w = 6.5 * u
        b = a + d * 1.25
        wedge = np.array([a + n * w / 2, b, a - n * w / 2], np.float32)
        c.drawPath(path_of(wedge), fill("#3a2412"))
    for f, px in visible("cliff"):
        line = smooth_line(resample(px, 10 * u), 2)
        c.drawPath(path_of(line, False), stroke("#f7ecd0", 11 * u))
        c.drawPath(path_of(line, False), stroke("#2a1808", 6.4 * u, jitter=1.0 * u))
    p.lay(Ls, grain=0.05)
    del Ls

    # --------------------------------------------------------------- fabric --
    Lb = p.layer()
    for f, px in visible("block"):
        roof = ROOFS.get(f.get("district", ""), "#c0a97f")
        Lb.c.drawPath(path_of(px), fill(mix(roof, GROUND, 0.34)))
    p.lay(Lb, mottle=0.1, grain=0.04)
    del Lb

    Lr = p.layer()
    c = Lr.c
    buildings = list(visible("building")) + [
        (dict(f, district="farm"), px) for f, px in visible("settlement")
    ]
    for f, px in buildings:
        d = f.get("district", "")
        roof = "#cf4a30" if d == "farm" else ROOFS.get(d, "#c0a97f")
        colour = shade(roof, 1 + rng.uniform(-0.1, 0.1))
        path = path_of(px)
        c.drawPath(path, fill(colour))
        # A light outline in the roof's own colour, not in ink: the roofs are a
        # grain within the district, not nine thousand separate objects.
        c.drawPath(path, stroke(shade(colour, 0.6), (1.6 if d == "farm" else 1.0) * u, 0.75))
    p.lay(Lr, mottle=0.12, grain=0.05)
    del Lr

    # ----------------------------------------------------------------- roads --
    Lr = p.layer()
    c = Lr.c
    roads = list(visible("roadway"))
    for f, px in roads:
        if f["style"] != "ringway":
            c.drawPath(path_of(px), stroke(ROAD_EDGE, 4.2 * u, 0.9))
    for f, px in roads:
        if f["style"] != "ringway":
            c.drawPath(path_of(px), fill(ROAD))
    p.lay(Lr, mottle=0.06, grain=0.06)
    # The Red Line: "a band of red brick eight or ten bricks deep".
    Lr = p.layer()
    c = Lr.c
    ring = [(f, px) for f, px in roads if f["style"] == "ringway"]
    for f, px in ring:
        c.drawPath(path_of(px), stroke("#4a0d08", 5.0 * u))
    for f, px in ring:
        c.drawPath(path_of(px), fill(BRICK))
    p.lay(Lr, mottle=0.2, grain=0.1)
    del Lr

    # ------------------------------------------------------------- precincts --
    centres = {cmp["id"]: sh.p(cmp["at"]) for cmp in spec.get("compounds", [])}

    def owner(px: np.ndarray) -> str:
        cx, cy = px[:, 0].mean(), px[:, 1].mean()
        return min(centres, key=lambda k: (centres[k][0] - cx) ** 2 + (centres[k][1] - cy) ** 2)

    LOOK = {
        "castle-precinct": dict(ground="#efdcb0", court="#b9dc7a", rng="#b98ad8", keep="#7a3fa8",
                                tower="#e3b02c", wall="#5a4a5e"),
        "college-precinct": dict(ground="#e6dcc0", court="#7cc24a", rng="#4f6fd0", keep="#2c4aa8",
                                 tower="#2c4aa8", wall="#3a3f6a"),
        "garrison": dict(ground="#e4d6a8", court="#c9b878", rng="#7f8c58", keep="#5d6a3f",
                         tower="#5d6a3f", wall="#4a4a3a"),
    }
    Lc = p.layer()
    c = Lc.c
    for f, px in visible("precinct"):
        c.drawPath(path_of(px), fill(LOOK[owner(px)]["ground"]))
    for f, px in visible("court"):
        if f["style"] == "amphitheatre":
            # Charred cobblestone, where the fire wizards practise.
            c.drawPath(path_of(px), fill("#6e5f57"))
            c.drawPath(path_of(px), stroke("#2a1a10", 1.6 * u, 0.8))
            continue
        c.drawPath(path_of(px), fill(LOOK[owner(px)]["court"]))
        c.drawPath(path_of(px), stroke("#2f6a2a", 1.4 * u, 0.7))
    for f, px in visible("wall"):
        c.drawPath(path_of(px), fill(LOOK[owner(px)]["wall"]))
    for f, px in visible("range"):
        look = LOOK[owner(px)]
        c.drawPath(path_of(px), fill(look["rng"]))
        c.drawPath(path_of(px), stroke(INK, 2.2 * u))
    p.lay(Lc, mottle=0.1, grain=0.05)
    Lc = p.layer()
    c = Lc.c
    for f, px in visible("keep"):
        who = owner(px)
        look = LOOK[who]
        cx, cy = float(px[:, 0].mean()), float(px[:, 1].mean())
        r = float(np.hypot(px[:, 0] - cx, px[:, 1] - cy).mean())
        small = len(px) <= 12 and r < 26 * u * 1.4
        colour = look["tower"] if small else look["keep"]
        c.drawPath(path_of(px + np.array([3 * u, 4 * u], np.float32)), fill("#1a0f08", 0.35))
        c.drawPath(path_of(px), fill(colour))
        c.drawPath(path_of(px), stroke(INK, 2.4 * u))
        if small:
            # A conical roof from above: a lit side and a point.
            c.drawCircle(cx - r * 0.22, cy - r * 0.24, r * 0.42, fill(shade(colour, 1.5), 0.85))
            c.drawCircle(cx, cy, max(1.6 * u, r * 0.13), fill(INK))
    p.lay(Lc, mottle=0.06, grain=0.04)
    del Lc

    # ----------------------------------------------------------------- falls --
    Lf = p.layer()
    for f, px in visible("falls"):
        Lf.c.drawPath(path_of(px), fill("#ffffff"))
        Lf.c.drawPath(path_of(px), stroke("#8fc6dc", 1.2 * u))
    if falls is not None:
        fx, fy = sh.p(falls["points"][0])
        Lf.c.drawOval(skia.Rect.MakeLTRB(fx - 14 * u, fy - 44 * u, fx + 24 * u, fy - 20 * u),
                      soft(fill("#ffffff", 0.5), 6 * u))
    p.lay(Lf)
    del Lf

    # ------------------------------------------------------------------ rail --
    Lr = p.layer()
    c = Lr.c
    for f, px in visible("rail"):
        path = path_of(px, False)
        c.drawPath(path, stroke("#f6ecd0", 20 * u, 0.9))
        c.drawPath(path, stroke("#1c1420", 14 * u))
        c.drawPath(path, stroke("#f6ecd0", 5.8 * u, dash=(11 * u, 11 * u), cap=skia.Paint.kButt_Cap))
    p.lay(Lr, grain=0.04)
    del Lr

    # ----------------------------------------------------------------- trees --
    # Trees go where there is room for them: on the Commons, among the big
    # houses, along the river, out in the fields. A mask of everything that is
    # in the way keeps them off the roofs and the roads.
    k = 4
    occ = np.zeros((H // k + 1, W // k + 1), np.uint8)
    for layer in ("building", "roadway", "water", "range", "keep", "wall", "settlement", "lane"):
        for f, px in visible(layer):
            cv2.fillPoly(occ, [np.round(px / k).astype(np.int32)], 255)
    occ = cv2.dilate(occ, np.ones((3, 3), np.uint8), iterations=max(1, int(round(3 * u))))
    town = np.zeros_like(occ)
    for f, px in visible("district"):
        cv2.fillPoly(town, [np.round(px / k).astype(np.int32)], 255)
    leafy = np.zeros_like(occ)
    for f, px in visible("district"):
        if f.get("district") in ("whitecourse", "southbank", "outskirts", "the-hill"):
            cv2.fillPoly(leafy, [np.round(px / k).astype(np.int32)], 255)
    spots: list[tuple[float, float, float, str]] = []

    def scatter(n: int, ok, r0: float, r1: float, greens: tuple[str, str]) -> None:
        tries = 0
        placed = 0
        while placed < n and tries < n * 30:
            tries += 1
            x, y = rng.uniform(sh.inset, W - sh.inset), rng.uniform(sh.inset, H - sh.inset)
            gx, gy = int(x / k), int(y / k)
            if occ[gy, gx] or not ok(gx, gy):
                continue
            r = rng.uniform(r0, r1) * u
            spots.append((y, x, r, mix(greens[0], greens[1], rng.random())))
            cv2.circle(occ, (gx, gy), max(1, int(r / k * 1.3)), 255, -1)
            placed += 1

    scatter(520, lambda gx, gy: leafy[gy, gx] > 0, 7.5, 11.5, ("#3f9a3a", "#6fbf3f"))
    scatter(330, lambda gx, gy: town[gy, gx] == 0, 9, 16, ("#2f8a34", "#63b63c"))
    if commons is not None:
        cx, cy = commons[:, 0].mean(), commons[:, 1].mean()
        cr = float(np.hypot(commons[:, 0] - cx, commons[:, 1] - cy).mean())
        for i in range(15):
            a = i / 15 * math.tau + rng.uniform(-0.1, 0.1)
            spots.append((cy + math.sin(a) * cr * 0.78, cx + math.cos(a) * cr * 0.78,
                          rng.uniform(9, 12) * u, mix("#2f8a34", "#63b63c", rng.random())))
    Lt = p.layer()
    for y, x, r, g in sorted(spots):
        sym.tree(Lt.c, x, y, r, rng, green=g, ink_w=1.5 * u)
    p.lay(Lt, mottle=0.05, grain=0.05)
    del Lt

    # ----------------------------------------------------------------- marks --
    marks = {}
    for f in L.get("landmark", []):
        if f.get("secret") or not f.get("name") or f.get("rank") or not f.get("canon"):
            continue
        # A single page has no room for the closest-in detail.
        if sh.size != "tabloid" and f.get("minZoom", 0) > 2:
            continue
        x, y = sh.p(f["points"][0])
        if sh.inset < x < W - sh.inset and sh.inset < y < H - sh.inset:
            marks[f["name"]] = (x, y, f)
    Lm = p.layer()
    icons(p, Lm.c, marks, rng)
    p.lay(Lm, grain=0.03)
    del Lm

    # ------------------------------------------------------------- furniture --
    wx0, wy0, wx1, wy1 = sh.window()
    if sh.size == "tabloid":
        # Two pages: the frame is slid east, which leaves a column of open
        # country down the right-hand side for everything that is not map.
        pw = 880 * u
        px0 = wx1 - pw - 36 * u
        th = title_plate(p, px0, wy0 + 36 * u, pw, "New Squishnesta",
                         "The City, as of the autumn of the envelope", size=128, lines=["New", "Squishnesta"])
        key_y = wy0 + 36 * u + th + 30 * u
        kh = legend(p, px0, key_y, pw)
        rose(p, px0 + pw / 2, key_y + kh + 250 * u, 170 * u)
        plate(p, px0, wy1 - 36 * u - 150 * u, pw, 150 * u, notch=20 * u)
        scale_bar(p, px0 + 86 * u, wy1 - 36 * u - 70 * u, 800, "m", parts=4)
    else:
        # One page: the City fills it, so the furniture takes the four corners,
        # which are fields.
        title_plate(p, wx0 + 30 * u, wy0 + 30 * u, 700 * u, "New Squishnesta",
                    "The City, as of the autumn of the envelope", size=104, lines=["New", "Squishnesta"])
        rose(p, wx1 - 190 * u, wy0 + 210 * u, 132 * u)
        kh = 50 * u + 62 * u * 4 + 26 * u
        legend(p, wx0 + 30 * u, wy1 - 30 * u - kh, 640 * u)
        bar = 800 * sh.s
        pw = bar + 210 * u
        plate(p, wx1 - 30 * u - pw, wy1 - 30 * u - 140 * u, pw, 140 * u, notch=20 * u)
        scale_bar(p, wx1 - 30 * u - pw + 76 * u, wy1 - 30 * u - 62 * u, 800, "m", parts=4)
    border(p, "brick")

    letter(p, L, marks, river_line, spec)
    return p


def icons(p: Painter, c: skia.Canvas, marks: dict, rng: np.random.Generator) -> None:
    """A mark for each named place. Most get a pin; a few get a picture."""
    u = p.u

    def pin(x: float, y: float, colour="#d8312c", r: float = 12.0) -> None:
        c.drawCircle(x + 2 * u, y + 3 * u, r * u, soft(fill("#1a0f08", 0.5), 3 * u))
        c.drawCircle(x, y, r * u, fill(colour))
        c.drawCircle(x, y, r * u, stroke(INK, 3.0 * u))
        c.drawCircle(x, y, r * 0.36 * u, fill("#fff6d8"))

    for name, (x, y, f) in marks.items():
        kind = f.get("kindHint")
        r = 16 * u
        if kind in ("castle", "college", "fort"):
            continue  # the building is its own mark
        if kind == "falls":
            pass
        elif kind == "cave":
            arch = skia.Path()
            arch.moveTo(x - 17 * u, y + 12 * u)
            arch.quadTo(x - 17 * u, y - 18 * u, x, y - 18 * u)
            arch.quadTo(x + 17 * u, y - 18 * u, x + 17 * u, y + 12 * u)
            arch.close()
            c.drawPath(arch, fill("#160d08"))
            c.drawPath(arch, stroke("#e9dcc0", 4 * u))
            c.drawPath(arch, stroke(INK, 1.6 * u))
        elif kind == "well":
            c.drawCircle(x, y, 15 * u, fill("#bfb39a"))
            c.drawCircle(x, y, 15 * u, stroke(INK, 2.6 * u))
            c.drawCircle(x, y, 8.5 * u, fill("#2b8fd0"))
            c.drawCircle(x, y, 8.5 * u, stroke(INK, 2 * u))
            sym.sparkle(c, x + 13 * u, y - 15 * u, 9 * u)
        elif kind == "school":
            # "Under a red tin roof."
            sym.house(c, x, y + 16 * u, 40 * u, 40 * u, roof="#e02a1c", wall="#f3e6c8", ink_w=2.4 * u)
            r = 24 * u
        elif kind in ("station", "depot"):
            w, h = (58, 34) if kind == "station" else (44, 28)
            body = skia.Rect.MakeXYWH(x - w / 2 * u, y - h / 2 * u, w * u, h * u)
            c.drawRect(skia.Rect.MakeXYWH(body.left() + 3 * u, body.top() + 4 * u, w * u, h * u),
                       fill("#1a0f08", 0.4))
            c.drawRect(body, fill("#e9c46a" if kind == "station" else "#b8703a"))
            c.drawRect(body, stroke(INK, 3 * u))
            for i in range(1, 4):
                c.drawLine(body.left() + w * u * i / 4, body.top(), body.left() + w * u * i / 4,
                           body.bottom(), stroke(INK, 1.4 * u, 0.7))
            if kind == "depot":
                # "The one fence in the Red Line rings it."
                c.drawCircle(x, y, 44 * u, stroke("#5a3a1c", 3.0 * u, dash=(4 * u, 7 * u),
                                                  cap=skia.Paint.kButt_Cap))
            r = 30 * u
        elif kind == "ruin":
            # Something blew up here.
            burst = skia.Path()
            for i in range(16):
                a = i * math.tau / 16
                rr = (20 if i % 2 == 0 else 9) * u
                q = (x + math.cos(a) * rr, y + math.sin(a) * rr)
                burst.moveTo(*q) if i == 0 else burst.lineTo(*q)
            burst.close()
            c.drawPath(burst, fill("#f6a21a"))
            c.drawPath(burst, stroke(INK, 2.2 * u))
            c.drawCircle(x, y, 5 * u, fill("#fff3b0"))
        elif kind == "tavern":
            pin(x, y, "#e9a41a", 13)
        elif kind in ("market", "board", "shop", "guild"):
            pin(x, y, "#e9a41a", 11)
        elif kind in ("library",):
            pin(x, y, "#3f6fd0", 11)
        elif kind in ("civic", "monument"):
            pin(x, y, "#4fa83c", 11)
        else:
            pin(x, y, "#d8312c", 11)
        p.labels.keep_clear(x, y, r)


def legend(p: Painter, x: float, y: float, w: float) -> float:
    u = p.u
    rows = ["Rail line", "The red brick line", "The scarp", "Main road"]
    rh = 62 * u
    h = 50 * u + rh * len(rows) + 26 * u
    plate(p, x, y, w, h, notch=20 * u)
    c = p.letters.c
    f = font(F_BOLD, 40 * u)
    for i, row in enumerate(rows):
        cy = y + 66 * u + rh * i
        x0, x1 = x + 60 * u, x + 250 * u
        if i == 0:
            c.drawLine(x0, cy, x1, cy, stroke("#1c1420", 14 * u))
            c.drawLine(x0, cy, x1, cy, stroke("#f6ecd0", 5.8 * u, dash=(11 * u, 11 * u), cap=skia.Paint.kButt_Cap))
        elif i == 1:
            c.drawLine(x0, cy, x1, cy, stroke("#4a0d08", 17 * u))
            c.drawLine(x0, cy, x1, cy, stroke(BRICK, 11 * u))
        elif i == 2:
            c.drawLine(x0, cy - 9 * u, x1, cy - 9 * u, stroke("#2a1808", 5 * u))
            for q in np.arange(x0 + 6 * u, x1, 13 * u):
                c.drawLine(q, cy - 9 * u, q, cy + (14 if int(q / (13 * u)) % 2 else 4) * u,
                           stroke("#3a2412", 3 * u))
        else:
            c.drawLine(x0, cy, x1, cy, stroke(ROAD_EDGE, 16 * u))
            c.drawLine(x0, cy, x1, cy, stroke(ROAD, 9 * u))
        draw_text(c, row, x + 290 * u, cy + 14 * u, f, halo=None, align="left")
    return h


def letter(p: Painter, L: dict, marks: dict, river_line, spec: dict) -> None:
    sh, u = p.sh, p.u
    c = p.letters.c

    # The three precincts are named across themselves.
    fbig = font(F_BOLD, 60 * u)
    for cmp in spec.get("compounds", []):
        x, y = sh.p(cmp["at"])
        r = cmp["radius"] * sh.s
        name = cmp["name"].replace("The ", "") if cmp["name"] != "The College of Mages" else "College of Mages"
        p.labels.keep_clear(x, y, r * 0.9)
        prefer = {"castle-precinct": "NE", "college-precinct": "SW", "garrison": "N"}.get(cmp["id"], "N")
        place_label(p, name, x, y, fbig, r * 0.9, prefer=prefer)

    # District names: big, spaced, in each district's own colour, darkened.
    fd = font(F_BOLD, 76 * u)
    seen = set()
    for f in L.get("district", []):
        if not f.get("name") or not f.get("canon") or f["name"] in seen:
            continue
        seen.add(f["name"])
        px = sh.P(f["points"])
        cx, cy = float(px[:, 0].mean()), float(px[:, 1].mean())
        text = f["name"].upper()
        colour = shade(ROOFS.get(f.get("district", ""), "#5a4a3a"), 0.36)
        tracking = 11 * u
        rows = [text]
        tw = text_width(text, fd, tracking)
        span = px[:, 0].max() - px[:, 0].min()
        if tw > span * 0.95 and " " in text:
            words = text.split(" ")
            cut = min(range(1, len(words)), key=lambda i: abs(len(" ".join(words[:i])) - len(" ".join(words[i:]))))
            rows = [" ".join(words[:cut]), " ".join(words[cut:])]
        lh = 84 * u
        placed = False
        for dy in (0, -70, 70, -140, 140, -210, 210, -280, 280):
            for dx in (0, -90, 90, -180, 180):
                x, y0 = cx + dx * u, cy + dy * u - lh * (len(rows) - 1) / 2
                boxes = []
                for i, t in enumerate(rows):
                    w = text_width(t, fd, tracking)
                    boxes.append((x - w / 2, y0 + lh * i - 62 * u, x + w / 2, y0 + lh * i + 18 * u))
                if all(p.labels.free(b, pad=6 * u) for b in boxes):
                    for i, t in enumerate(rows):
                        w = text_width(t, fd, tracking)
                        line = bow(x - w / 2, y0 + lh * i, x + w / 2, y0 + lh * i, 0)
                        draw_text_on(c, t, line, fd, colour=colour, halo=PAPER_LIGHT, halo_w=22 * u,
                                     halo_a=0.9, tracking=tracking)
                        p.labels.claim(boxes[i])
                    placed = True
                    break
            if placed:
                break

    # Landmarks, most important first, so they get first choice of ground.
    weight = {"station": 0, "depot": 0, "falls": 1, "school": 1, "civic": 1, "market": 1, "tavern": 1}
    fl = font(F_BOLD, 50 * u)
    for name, (x, y, f) in sorted(marks.items(), key=lambda kv: (weight.get(kv[1][2].get("kindHint"), 2),
                                                               kv[1][2].get("minZoom", 0))):
        kind = f.get("kindHint")
        if kind in ("castle", "college", "fort") or not f.get("canon"):
            continue
        r = {"station": 34, "depot": 46, "school": 26, "ruin": 22, "cave": 20, "well": 18, "falls": 30}.get(kind, 15) * u
        colour = "#0c3a66" if kind == "falls" else INK
        prefer = {"Falls": "E", "The UKaves": "N", "Broken Bridge": "W", "Schoolhouse Library": "W",
                  "Train Station": "N", "Red Line Depot": "S"}.get(name)
        place_label(p, name, x, y, fl, r, colour=colour, prefer=prefer)

    # The river, lettered along itself.
    if river_line is not None:
        wx0, wy0, wx1, wy1 = sh.window()
        on = (river_line[:, 0] > wx0) & (river_line[:, 0] < wx1) & (river_line[:, 1] > wy0) & (river_line[:, 1] < wy1)
        idx = np.flatnonzero(on)
        px = smooth_line(resample(river_line[idx[0] : idx[-1] + 1], 30 * u), 6)
        fr = font(F_BOLD_ITALIC, 62 * u)
        for text, spots in (("River Squish", (0.2, 0.15, 0.25, 0.1, 0.3)), ("River Squish", (0.88, 0.84, 0.92, 0.8))):
            for at in spots:
                if run_is_free(p, px, text, fr, 4 * u, at, 34 * u):
                    cs = draw_text_on(c, text, px, fr, colour="#0c3a66", halo=PAPER_LIGHT, halo_w=16 * u,
                                      tracking=4 * u, at=at, lift=34 * u)
                    claim_run(p, cs, 64 * u)
                    break
