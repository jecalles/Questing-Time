"""The College of Mages and the Castle: the detail sheet.

The hill at the City's heart at about 1:1000, on one letter page, with a key.

Two buildings are drawn two ways, on purpose. The College is drawn in plan —
walls, rooms, stairs — because the party has walked it for months and the vault
says what is in it. The Castle is drawn as roofs, because nobody at the table
has been inside: it is "aristocratic, gaudy, insular", and the map keeps it
shut. Everything around them is the same generated town as the City sheet, at
five times the scale, so the two sheets agree street for street.

Shapes come from `data/city.yaml` (the College's ring, wing and amphitheatre)
and `out/ir.json` (the town, the Castle, the scarp and the river). What is
lettered and keyed, and which of it is a guess, is in `data/college.yaml`.
"""

from __future__ import annotations

import math

import cv2
import numpy as np
import skia
import yaml

from .common import (
    F_BOLD, F_BOLD_ITALIC, F_ITALIC, F_REG, F_TITLE, INK, PAPER_LIGHT, ROOT, Sheet, by_layer,
    fill, font, mix, path_of, resample, rgb, shade, smooth_line, smooth_path, soft, stroke, text_width,
)
from .furniture import GOLD, GOLD_DARK, border, plate
from .painter import Layer, Painter, claim_run, draw_text, draw_text_on, place_label, run_is_free
from .region import RIVER, RIVER_EDGE, RIVER_LIGHT, ROOFS
from . import symbols as sym

TAU = math.tau
STREET = "#efe1bf"       # cobbles: every street and lane on the hill
YARD = "#d8cf9c"         # behind the houses
LAWN = "#9ccc62"
GROUNDS = "#c9d995"
PARCH = "#f4e9cc"        # the College's floors
CORRIDOR = "#fbf3dc"
OFFICE = "#ddd2bb"       # the bureaucracy is not a school, and its floors say so
CHAR = "#5f514a"         # the amphitheatre's cobblestone, burnt
TILE = "#c8775a"         # the townhouses on the hill: clay tile, calm, so the two big houses carry the sheet
TILE_LOW = "#b98a66"
POOL = "#3f9fd8"
CRATER = (-16.0, -311.0)


class Frame:
    """The College's own frame. u runs from the hexagon's centre toward the
    Evocation corner and the Castle; v is a right angle clockwise of it."""

    def __init__(self, spec: dict):
        self.c = np.array(spec["at"], np.float64)
        self.R = float(spec["radius"])
        t = math.radians(spec["angle"])
        self.turn = t
        self.uh = np.array([math.cos(t), math.sin(t)])
        self.vh = np.array([-math.sin(t), math.cos(t)])
        self.wing = spec["wing"]
        self.spires = spec["spires"]
        self.depth = self.R * 0.27
        self.r_in = self.R - self.depth / math.cos(TAU / 12)

    def w(self, u: float, v: float) -> np.ndarray:
        return self.c + self.uh * u + self.vh * v

    def polar(self, r: float, deg: float) -> np.ndarray:
        a = math.radians(deg)
        return self.w(r * math.cos(a), r * math.sin(a))

    def corner(self, i: int, r: float | None = None) -> np.ndarray:
        return self.polar(self.R if r is None else r, 60 * i)

    def where(self, item: dict) -> np.ndarray:
        if "uv" in item:
            return self.w(*item["uv"])
        if "polar" in item:
            return self.polar(*item["polar"])
        return np.array(item["at"], np.float64)


def paint(ir: dict, dpi: int = 300, seed: int = 31, size: str = "letter") -> Painter:
    sh = Sheet("college", ir, dpi, "letter")
    p = Painter(sh, seed)
    u = p.u
    L = by_layer(ir)
    rng = np.random.default_rng(seed)
    W, H = sh.W, sh.H
    city = yaml.safe_load((ROOT / "data" / "city.yaml").read_text())
    sheet = yaml.safe_load((ROOT / "data" / "college.yaml").read_text())
    cmp = {c["id"]: c for c in city["compounds"]}
    F = Frame(cmp["college-precinct"])
    castle_at = np.array(cmp["castle-precinct"]["at"], np.float64)
    schools = sheet["schools"]
    wx0, wy0, wx1, wy1 = sh.window()

    def P(pts) -> np.ndarray:
        return sh.P(pts)

    def visible(layer: str):
        for f in L.get(layer, []):
            px = P(f["points"])
            if not (px[:, 0].max() < wx0 - 40 or px[:, 0].min() > wx1 + 40
                    or px[:, 1].max() < wy0 - 40 or px[:, 1].min() > wy1 + 40):
                yield f, px

    def whose(px: np.ndarray) -> str:
        """Which precinct a precinct part belongs to: the nearer centre."""
        m = px.mean(0)
        dc = np.hypot(*(m - sh.p(F.c)))
        dk = np.hypot(*(m - sh.p(castle_at)))
        return "college" if dc < dk else "castle"

    # ---------------------------------------------------------------- ground --
    Lg = p.layer()
    for f, px in visible("district"):
        tone = ROOFS.get(f.get("district", ""), "#c0a97f")
        Lg.c.drawPath(smooth_path(px, True), fill(mix(tone, STREET, 0.84)))
    p.lay(Lg, mottle=0.1, grain=0.05)
    Lg = p.layer()
    for f, px in visible("hollow"):
        if f["style"] == "marsh":
            # The pool under the Falls: water, painted with the river.
            continue
        else:
            Lg.c.drawPath(smooth_path(px, True), fill(LAWN))
    p.lay(Lg, mottle=0.12, wet=0.3, grain=0.05)

    # ----------------------------------------------------------------- water --
    Lw = p.layer()
    water = skia.Path()
    pools = [px for f, px in visible("hollow") if f["style"] == "marsh"]
    for px in pools:
        Lw.c.drawPath(smooth_path(px, True), fill(POOL))
        water.addPath(smooth_path(px, True))
    for f, px in visible("water"):
        Lw.c.drawPath(path_of(px), fill(RIVER))
        water.addPath(path_of(px))
    for px in pools:
        Lw.c.drawPath(smooth_path(px, True), stroke(RIVER_EDGE, 4.4 * u, jitter=1.0 * u))
        # Foam, in rings spreading from where the Falls come down.
        fx, fy = px[np.argmax(px[:, 1])]
        Lw.c.save()
        Lw.c.clipPath(smooth_path(px, True), True)
        for r in (14, 26, 40, 56, 74):
            Lw.c.drawCircle(fx, fy, r * sh.s, stroke("#e8f7fb", 3.2 * u, 0.75 - r / 140, dash=(18 * u, 12 * u)))
        Lw.c.restore()
    for f, px in visible("water"):
        Lw.c.drawPath(path_of(px), stroke(RIVER_EDGE, 4.4 * u, jitter=1.0 * u))
    river_line = None
    for f in L.get("waterline", []):
        if f["style"] == "riverline":
            river_line = P(f["points"])
    if river_line is not None:
        line = smooth_line(resample(river_line, 14 * u), 2)
        for off in (-0.28, 0.0, 0.28):
            Lw.c.drawPath(path_of(line + off * 34 * sh.s * np.array([0.7, 0.7], np.float32), False),
                          stroke(RIVER_LIGHT, 3.4 * u, 0.8, dash=(44 * u, 30 * u)))
    p.lay(Lw, mottle=0.1, grain=0.05)

    # -------------------------------------------------------------- the scarp --
    Ls = p.layer()
    for f, px in visible("cliff"):
        line = smooth_line(resample(px, 10 * u), 2)
        Ls.c.drawPath(path_of(line + np.array([0, -34 * u], np.float32), False),
                      soft(stroke("#2a1808", 80 * u, 0.45), 16 * u))
    p.lay(Ls, grain=0.04)
    # Hachures: a stroke for every few metres of the drop, down the fall
    # line, long and short in turn, thinning toward the foot.
    Ls = p.layer()
    c = Ls.c
    c.save()
    c.clipPath(water, skia.ClipOp.kDifference, True)
    for f, px in visible("cliff"):
        line = smooth_line(resample(px, 8 * u), 2)
        for i in range(1, len(line) - 1):
            d = line[i + 1] - line[i - 1]
            n = np.array([d[1], -d[0]], np.float32)
            n /= np.hypot(*n) or 1
            if n[1] > 0:
                n = -n  # the scarp falls to the north
            length = (66 if i % 2 else 38) * u * rng.uniform(0.8, 1.15)
            a = line[i] + n * 4 * u
            path = skia.Path()
            path.moveTo(a[0] - n[1] * 3 * u, a[1] + n[0] * 3 * u)
            path.lineTo(a[0] + n[0] * length, a[1] + n[1] * length)
            path.lineTo(a[0] + n[1] * 3 * u, a[1] - n[0] * 3 * u)
            path.close()
            c.drawPath(path, fill("#4a2e18", 0.9))
    c.restore()
    for f, px in visible("cliff"):
        line = smooth_line(resample(px, 10 * u), 2)
        c.drawPath(path_of(line, False), stroke("#f7ecd0", 13 * u))
        c.drawPath(path_of(line, False), stroke("#2a1808", 7.5 * u, jitter=1.2 * u))
    p.lay(Ls, grain=0.05)

    # ------------------------------------------------------------ the town --
    Lb = p.layer()
    for f, px in visible("block"):
        tone = ROOFS.get(f.get("district", ""), "#c0a97f")
        Lb.c.drawPath(path_of(px), fill(mix(tone, YARD, 0.78)))
        Lb.c.drawPath(path_of(px), stroke(shade(mix(tone, YARD, 0.6), 0.7), 2.0 * u, 0.7))
    p.lay(Lb, mottle=0.1, grain=0.05)

    crater_px = np.array(sh.p(CRATER), np.float32)
    houses = []
    burnt = []
    for f, px in visible("building"):
        lower = f.get("district", "") == "lower-town"
        base = TILE_LOW if lower else TILE
        colour = shade(base, 1 + rng.uniform(-0.07, 0.07))
        if np.hypot(*(px.mean(0) - crater_px)) < 24 * sh.s:
            # The townhouses that burned the night the road was blown.
            colour = mix(colour, "#2a1a14", 0.72)
            burnt.append(px)
        houses.append((px, colour))
    Lr = hipped(p, houses)
    c = Lr.c
    for px, colour in houses:
        party_walls(c, px, shade(colour, 0.45), 6.5 * sh.s, 8.5 * sh.s, 1.1 * u)
        c.drawPath(path_of(px), stroke(shade(colour, 0.42), 1.5 * u, 0.9))
    for px in burnt:
        m = px.mean(0)
        for _ in range(3):
            c.drawCircle(m[0] + rng.normal(0, 6 * u), m[1] + rng.normal(0, 6 * u), rng.uniform(3, 6) * u,
                         fill("#f08a2a", 0.55))
    p.lay(Lr, mottle=0.08, grain=0.05)

    # ----------------------------------------------------------------- roads --
    Lr = p.layer()
    c = Lr.c
    roads = list(visible("roadway"))
    for f, px in roads:
        c.drawPath(path_of(px), stroke("#8a6a3a", 3.4 * u, 0.85))
    for f, px in roads:
        c.drawPath(path_of(px), fill(STREET))
    # Bridges: where a street crosses the river it is a deck between parapets.
    c.save()
    c.clipPath(water, True)
    for f, px in roads:
        c.drawPath(path_of(px), fill("#e2cfa4"))
        c.drawPath(path_of(px), stroke("#5a4632", 7 * u))
    c.restore()
    p.lay(Lr, mottle=0.06, grain=0.06)

    # The broken bridge: "a fifteen-foot gap in it now".
    bb = next((l for l in city["landmarks"] if l["id"] == "broken-bridge"), None)
    if bb is not None:
        bx, by = sh.p(bb["at"])
        if wx0 < bx < wx1 and wy0 < by < wy1:
            Lx = p.layer()
            gap = 4.6 * sh.s  # "a fifteen-foot gap"
            t = np.array([0.0, 1.0])
            if river_line is not None:
                i = int(np.argmin(np.hypot(river_line[:, 0] - bx, river_line[:, 1] - by)))
                a, b = river_line[max(0, i - 3)], river_line[min(len(river_line) - 1, i + 3)]
                t = (b - a) / (np.hypot(*(b - a)) or 1)
            n = np.array([-t[1], t[0]])
            hl = 16 * sh.s
            ctr = np.array([bx, by])
            quad = np.array([ctr - t * hl - n * gap / 2, ctr + t * hl - n * gap / 2,
                             ctr + t * hl + n * gap / 2, ctr - t * hl + n * gap / 2], np.float32)
            Lx.c.save()
            Lx.c.clipPath(water, True)
            deck = skia.Path()
            for f, px in roads:
                deck.addPath(path_of(px))
            Lx.c.clipPath(deck, True)
            Lx.c.drawPath(path_of(quad), fill(RIVER))
            for side in (-1, 1):
                e0 = ctr - t * hl + n * side * gap / 2
                e1 = ctr + t * hl + n * side * gap / 2
                Lx.c.drawLine(*e0, *e1, stroke("#2a1a14", 3.4 * u, jitter=2.4 * u, seed=7 + side))
            Lx.c.restore()
            for _ in range(7):
                q = ctr + t * rng.uniform(-hl * 0.8, hl * 0.8) + n * rng.uniform(-gap, gap)
                Lx.c.drawPath(sym.blob(q[0], q[1], rng.uniform(0.6, 1.2) * sh.s, rng, 5), fill("#8a7a62"))
            p.lay(Lx, grain=0.04)

    # ------------------------------------------------------- the precincts --
    precinct = {"college": None, "castle": None}
    for f, px in visible("precinct"):
        precinct[whose(px)] = px
    Lp = p.layer()
    c = Lp.c
    if precinct["college"] is not None:
        c.drawPath(path_of(precinct["college"]), fill(GROUNDS))
    if precinct["castle"] is not None:
        c.drawPath(path_of(precinct["castle"]), fill("#e8d6ab"))
    p.lay(Lp, mottle=0.12, grain=0.05)

    college(p, F, schools, sheet, rng)
    castle(p, L, visible, whose, castle_at, rng)

    # ------------------------------------------------------------- trees --
    trees(p, L, visible, F, rng)

    # --------------------------------------------------------- the crater --
    Lx = p.layer()
    c = Lx.c
    x, y = crater_px
    c.drawCircle(x, y, 13 * sh.s, soft(fill("#1a0f08", 0.55), 5 * sh.s))
    c.drawPath(sym.blob(x, y, 4.2 * sh.s, rng, 9), fill("#3b2a22"))
    c.drawPath(sym.blob(x, y, 4.2 * sh.s, rng, 9), stroke("#c9b48c", 2.4 * u))
    # A fallen beam across the lane.
    c.save()
    c.translate(x + 5 * sh.s, y - 2 * sh.s)
    c.rotate(-24)
    c.drawRect(skia.Rect.MakeXYWH(-6 * sh.s, -0.6 * sh.s, 12 * sh.s, 1.2 * sh.s), fill("#6b4423"))
    c.drawRect(skia.Rect.MakeXYWH(-6 * sh.s, -0.6 * sh.s, 12 * sh.s, 1.2 * sh.s), stroke(INK, 1.6 * u))
    c.restore()
    for _ in range(26):
        a, d = rng.uniform(0, TAU), rng.uniform(4, 13) * sh.s
        c.drawCircle(x + math.cos(a) * d, y + math.sin(a) * d, rng.uniform(1, 2.6) * u, fill("#4a3a30"))
    p.lay(Lx, grain=0.04)

    # ------------------------------------------------------ the cave mouth --
    cave = next((l for l in city["landmarks"] if l["id"] == "cave-mouth"), None)
    falls = next((l for l in city["landmarks"] if l["id"] == "the-falls"), None)
    Lx = p.layer()
    c = Lx.c
    if cave is not None:
        x, y = sh.p(cave["at"])
        # The City sheet's point is in the pool at this scale; the mouth is
        # in the scarp face behind it.
        cliffs = [px for f, px in visible("cliff")]
        if cliffs:
            line = np.concatenate(cliffs)
            q = line[np.argmin(np.hypot(line[:, 0] - x, line[:, 1] - y))]
            x, y = float(q[0]), float(q[1]) - 3 * sh.s
        s = 9 * sh.s
        arch = skia.Path()
        arch.moveTo(x - s, y + s * 0.5)
        arch.quadTo(x - s, y - s * 1.1, x, y - s * 1.1)
        arch.quadTo(x + s, y - s * 1.1, x + s, y + s * 0.5)
        arch.close()
        c.drawPath(arch, fill("#120a06"))
        c.drawPath(arch, stroke("#d9ccb0", 6 * u))
        c.drawPath(arch, stroke(INK, 2.4 * u))
        p.labels.keep_clear(x, y - s * 0.3, s * 1.2)
    if falls is not None:
        bars = [px for f, px in visible("falls")]
        if bars:
            allp = np.concatenate(bars)
            hull = cv2.convexHull(allp.astype(np.float32)).reshape(-1, 2)
            c.save()
            c.clipPath(path_of(hull), True)
            c.drawPath(path_of(hull), fill("#cfeaf6"))
            x0_, y0_ = allp.min(0)
            x1_, y1_ = allp.max(0)
            for _ in range(70):
                xx = rng.uniform(x0_, x1_)
                ya = rng.uniform(y0_, y1_)
                c.drawLine(xx, ya, xx + rng.normal(0, 1) * u, ya - rng.uniform(8, 26) * u,
                           stroke("#5aa8d6" if rng.random() < 0.5 else "#ffffff", rng.uniform(1.6, 3.4) * u, 0.9))
            c.restore()
            # The lip of each drop, where the water goes over.
            for px in bars:
                lo = px[np.argsort(px[:, 1])[-2:]]
                c.drawLine(*lo[0], *lo[1], stroke("#1d5f8a", 2.6 * u, 0.9))
            c.drawPath(path_of(hull), stroke(RIVER_EDGE, 2.6 * u, jitter=0.8 * u))
            # Foam where it lands.
            top = hull[np.argmin(hull[:, 1])]
            for _ in range(16):
                q = np.array([rng.uniform(x0_, x1_), top[1] + rng.normal(0, 4 * u)])
                c.drawPath(sym.blob(q[0], q[1], rng.uniform(4, 9) * u, rng, 6), fill("#ffffff", 0.9))
        fx, fy = sh.p(falls["at"])
        for k in range(5):
            c.drawOval(skia.Rect.MakeXYWH(fx - 30 * u + rng.normal(0, 14 * u), fy - 120 * u + k * 22 * u,
                                          70 * u, 34 * u), soft(fill("#ffffff", 0.45), 12 * u))
        p.labels.keep_clear(fx, fy - 40 * u, 40 * u)
    p.lay(Lx)

    # --------------------------------------------------------- lettering --
    keyed = marks(sheet, F, schools)
    letter(p, F, schools, sheet, city, river_line, castle_at, keyed)
    underneath(p)
    panel(p, sheet, schools, keyed)
    border(p, "runes")
    return p


# ------------------------------------------------------------------- roofs --

LIGHT = np.array([-0.62, -0.78])  # from the north-west, as on the other sheets


def hipped(p: Painter, items: list[tuple[np.ndarray, object]], pitch: float = 7.0, k: float = 0.3,
           ridge: float = 0.3) -> Layer:
    """Roofs seen from above, every footprint hipped whatever its shape.

    Inside each footprint the distance to its nearest edge is the height of
    the roof over that spot, up to `pitch` metres in from the eaves, where the
    roof goes flat. Each plane is shaded by how squarely it faces the light,
    and the ridges, where two planes meet, are darkened a little. It gives an
    L, a T or a ragged terrace end the roof a builder would have put on it.
    """
    sh, u = p.sh, p.u
    L = p.layer()
    if not items:
        return L
    allpx = np.concatenate([px for px, _ in items])
    x0 = max(0, int(allpx[:, 0].min()) - 4)
    y0 = max(0, int(allpx[:, 1].min()) - 4)
    x1 = min(sh.W, int(allpx[:, 0].max()) + 5)
    y1 = min(sh.H, int(allpx[:, 1].max()) + 5)
    if x1 <= x0 or y1 <= y0:
        return L
    ids = np.zeros((y1 - y0, x1 - x0), np.uint16)
    lut = np.zeros((len(items) + 1, 3), np.float32)
    for i, (px, colour) in enumerate(items, 1):
        cv2.fillPoly(ids, [np.round(px - [x0, y0]).astype(np.int32)], i)
        lut[i] = rgb(colour) if isinstance(colour, str) else colour
    inside = ids > 0
    # A one-pixel gutter between neighbours, so each roof slopes to its own eaves.
    edge = np.zeros_like(inside)
    edge[:, :-1] |= ids[:, :-1] != ids[:, 1:]
    edge[:-1, :] |= ids[:-1, :] != ids[1:, :]
    dt = cv2.distanceTransform((inside & ~edge).astype(np.uint8), cv2.DIST_L2, 5)
    d = cv2.GaussianBlur(np.minimum(dt, pitch * sh.s), (0, 0), 0.7 * max(1.0, u * 1.25))
    gx = cv2.Sobel(d, cv2.CV_32F, 1, 0, ksize=3) / 8
    gy = cv2.Sobel(d, cv2.CV_32F, 0, 1, ksize=3) / 8
    mag = np.hypot(gx, gy) + 1e-6
    face = (-gx * LIGHT[0] - gy * LIGHT[1]) / np.maximum(mag, 0.35)
    tone = 1 + k * face - 0.05
    if ridge:
        nx, ny = -gx / mag, -gy / mag
        div = cv2.Sobel(nx, cv2.CV_32F, 1, 0, ksize=3) / 8 + cv2.Sobel(ny, cv2.CV_32F, 0, 1, ksize=3) / 8
        tone *= 1 - ridge * np.clip((div - 0.25) * 1.6, 0, 1) * (mag > 0.2)
    col = lut[ids] * tone[..., None]
    a = inside.astype(np.float32)
    sub = L.arr[y0:y1, x0:x1]
    sub[..., :3] = np.clip(col * a[..., None] * 255 + 0.5, 0, 255).astype(np.uint8)
    sub[..., 3] = (a * 255).astype(np.uint8)
    return L


def party_walls(c: skia.Canvas, px: np.ndarray, colour, depth: float, step: float, w: float) -> None:
    """The walls between townhouses, run in from the street front."""
    poly = px.astype(np.float64)
    area = 0.5 * np.sum(poly[:, 0] * np.roll(poly[:, 1], -1) - np.roll(poly[:, 0], -1) * poly[:, 1])
    sgn = 1 if area > 0 else -1
    path = path_of(px)
    c.save()
    c.clipPath(path, True)
    for a, b in zip(poly, np.roll(poly, -1, 0)):
        d = b - a
        length = float(np.hypot(*d))
        if length < step * 1.4:
            continue
        t = d / length
        n = np.array([-t[1], t[0]]) * sgn
        count = int(length // step)
        for j in range(1, count + 1):
            q = a + t * (length * j / (count + 1))
            c.drawLine(q[0], q[1], q[0] + n[0] * depth, q[1] + n[1] * depth, stroke(colour, w, 0.75))
    c.restore()


# ----------------------------------------------------------------- College --

def tint(colour, k: float = 0.72):
    return mix(colour, PARCH, k)


def college(p: Painter, F: Frame, schools: dict, sheet: dict, rng: np.random.Generator) -> None:
    """The College in plan: ranges of small rooms round the quad, a spire at
    each corner, Evocation's hallway to the front range, and the amphitheatre."""
    sh, u = p.sh, p.u
    P = lambda pts: sh.P(np.asarray(pts, np.float64))  # noqa: E731
    s = sh.s
    R, wing = F.R, F.wing
    names = F.spires
    colour = {n: schools[n]["colour"] for n in names}
    end = R + wing["length"]
    ww = wing["width"]
    side = wing["frontSide"]
    front = wing["front"]

    outer = [P([F.corner(i)])[0] for i in range(6)]
    inner = [P([F.corner(i, F.r_in)])[0] for i in range(6)]
    lerp = lambda a, b, t: a + (b - a) * t  # noqa: E731

    # The quad, and the forecourt.
    Lq = p.layer()
    c = Lq.c
    quad = np.array(inner, np.float32)
    c.drawPath(path_of(quad), fill(LAWN))
    centre = P([F.c])[0]
    for i in range(6):
        c.drawLine(*inner[i], *centre, stroke("#e9dcb4", 5.2 * s, cap=skia.Paint.kButt_Cap))
    c.drawCircle(*centre, 14 * s, fill("#e9dcb4"))
    c.drawCircle(*centre, 8 * s, fill(LAWN))
    c.drawCircle(*centre, 8 * s, stroke("#5f8a3a", 1.4 * u))
    fc = [F.w(R - 6, side * (ww / 2 + 5)), F.w(end - ww - 5, side * (ww / 2 + 5)),
          F.w(end - ww - 5, side * (front - 5)), F.w(R - (front - 5) / math.sin(TAU / 6) / 2 - 8, side * (front - 5))]
    c.drawPath(path_of(P(fc)), fill(LAWN))
    m = P([F.w(end - ww - 30, side * front * 0.5)])[0]
    c.drawCircle(*m, 5 * s, fill("#7fc6e6"))
    c.drawCircle(*m, 5 * s, stroke(INK, 2 * u))
    c.drawCircle(*m, 7 * s, stroke("#e9dcb4", 2.4 * s))
    p.lay(Lq, mottle=0.12, grain=0.05)

    # The amphitheatre: tiers of charred cobblestone round a scorched floor,
    # open toward the hallway door.
    A = wing["amphitheatre"]
    ac = P([F.w(R + wing["length"] * 0.52, -side * (ww / 2 + A + 7))])[0]
    door = P([F.w(end - ww / 2, -side * ww / 2)])[0]
    face = math.atan2(door[1] - ac[1], door[0] - ac[0])
    La = p.layer()
    c = La.c
    c.drawCircle(*ac, (A + 2) * s, fill("#b9ab92"))
    for k, rr in enumerate(np.linspace(A, 11, 5)):
        arc = skia.Path()
        rect = skia.Rect.MakeLTRB(ac[0] - rr * s, ac[1] - rr * s, ac[0] + rr * s, ac[1] + rr * s)
        arc.addArc(rect, math.degrees(face) + 50, 260)
        c.drawPath(arc, stroke(shade(CHAR, 1.12 if k % 2 else 0.95), 2.7 * s, cap=skia.Paint.kButt_Cap))
    for a in np.arange(face + math.radians(50), face + math.radians(310), math.radians(16)):
        c.drawLine(ac[0] + math.cos(a) * 9.6 * s, ac[1] + math.sin(a) * 9.6 * s,
                   ac[0] + math.cos(a) * (A + 1.4) * s, ac[1] + math.sin(a) * (A + 1.4) * s,
                   stroke("#2c221d", 1.2 * u, 0.8))
    c.drawCircle(*ac, 9.2 * s, fill("#4a3c36"))
    for _ in range(9):
        a = rng.uniform(0, TAU)
        c.drawLine(ac[0], ac[1], ac[0] + math.cos(a) * 8.5 * s, ac[1] + math.sin(a) * 8.5 * s,
                   stroke("#1d1410", rng.uniform(2, 5) * u, 0.7))
    c.drawCircle(*ac, 3 * s, fill("#f08a2a", 0.8))
    c.drawCircle(*ac, 9.2 * s, stroke(INK, 2.2 * u))
    c.drawCircle(*ac, (A + 2) * s, stroke(INK, 2.6 * u))
    # The cold plunge.
    plunge = next((k for k in sheet["key"] if k.get("name") == "Cold plunge"), None)
    if plunge is not None:
        q = P([F.where(plunge)])[0]
        r = skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(q[0] - 6 * s, q[1] - 3.5 * s, 12 * s, 7 * s), 2 * s, 2 * s)
        c.drawRRect(r, fill("#6fc3e0"))
        c.drawRRect(r, stroke(INK, 2.2 * u))
    p.lay(La, mottle=0.12, grain=0.06)

    Lf = p.layer()
    c = Lf.c
    wall_o, wall_i, wall_r = 7.5 * u, 6 * u, 2.6 * u

    # The six ranges, each half the wing of the spire at its end.
    for i in range(6):
        j = (i + 1) % 6
        a, b, d, e = outer[i], outer[j], inner[i], inner[j]

        def pt(t: float, k: float) -> np.ndarray:
            return lerp(lerp(a, b, t), lerp(d, e, t), k)

        for (t0, t1), n in (((0, 0.5), names[i]), ((0.5, 1), names[j])):
            half = np.array([pt(t0, 0), pt(t1, 0), pt(t1, 1), pt(t0, 1)], np.float32)
            c.drawPath(path_of(half), fill(tint(colour[n])))
        band = np.array([pt(0, 0.43), pt(1, 0.43), pt(1, 0.57), pt(0, 0.57)], np.float32)
        c.drawPath(path_of(band), fill(CORRIDOR))
        rooms = 9
        for k in range(1, rooms):
            t = k / rooms
            c.drawLine(*pt(t, 0), *pt(t, 0.43), stroke(INK, wall_r))
            t2 = (k + 0.5) / rooms
            if t2 < 1:
                c.drawLine(*pt(t2, 0.57), *pt(t2, 1), stroke(INK, wall_r))
        # Corridor walls, broken for a door into every room.
        for kk in (0.43, 0.57):
            for k in range(rooms):
                t0, t1 = k / rooms, (k + 1) / rooms
                mid = (t0 + t1) / 2 + (0.25 / rooms if kk > 0.5 else 0)
                gap = 0.16 / rooms
                c.drawLine(*pt(t0, kk), *pt(mid - gap, kk), stroke(INK, wall_r))
                c.drawLine(*pt(mid + gap, kk), *pt(t1, kk), stroke(INK, wall_r))
        c.drawLine(*pt(0.5, 0), *pt(0.5, 1), stroke(INK, wall_r * 1.6))
        c.drawLine(*a, *b, stroke(INK, wall_o))
        # The court wall, with a door onto the quad from the middle of each side.
        c.drawLine(*d, *pt(0.46, 1), stroke(INK, wall_i))
        c.drawLine(*pt(0.54, 1), *e, stroke(INK, wall_i))

    # Evocation's hallway, on past its spire, and the front range it meets.
    hall = P([F.w(R * 0.86, -ww / 2), F.w(end - ww, -ww / 2), F.w(end - ww, ww / 2), F.w(R * 0.86, ww / 2)])
    c.drawPath(path_of(hall), fill(tint(colour[names[0]], 0.62)))
    c.drawLine(*hall[0], *hall[1], stroke(INK, wall_o))
    c.drawLine(*hall[3], *hall[2], stroke(INK, wall_o))
    for t in (0.35, 0.7):
        q0, q1 = lerp(hall[0], hall[1], t), lerp(hall[3], hall[2], t)
        c.drawLine(*q0, *lerp(q0, q1, 0.3), stroke(INK, wall_r))
        c.drawLine(*lerp(q0, q1, 0.7), *q1, stroke(INK, wall_r))
    v_near, v_far = -side * ww / 2, side * front
    fr = P([F.w(end - ww, v_near), F.w(end, v_near), F.w(end, v_far), F.w(end - ww, v_far)])
    c.drawPath(path_of(fr), fill(OFFICE))
    junction = P([F.w(end - ww, v_near), F.w(end, v_near), F.w(end, ww / 2 * side), F.w(end - ww, ww / 2 * side)])
    c.drawPath(path_of(junction), fill(tint(colour[names[0]], 0.55)))
    # Room walls along the front range: reading room, then the three offices.
    cuts = [ww / 2, 40, 58, 74]
    for v in cuts:
        a, b = P([F.w(end - ww, side * v), F.w(end, side * v)])
        c.drawLine(*a, *lerp(a, b, 0.38), stroke(INK, wall_r * 1.2))
        c.drawLine(*lerp(a, b, 0.62), *b, stroke(INK, wall_r * 1.2))
    # The stair down, in the reception: treads, and an arrow.
    st = P([F.w(end - ww + 2.5, side * 1), F.w(end - ww + 2.5, side * 7.5)])
    st_b = P([F.w(end - ww + 7.5, side * 1), F.w(end - ww + 7.5, side * 7.5)])
    for k in range(7):
        t = k / 6
        c.drawLine(*lerp(st[0], st[1], t), *lerp(st_b[0], st_b[1], t), stroke(INK, 1.6 * u))
    c.drawLine(*st[0], *st[1], stroke(INK, 2 * u))
    c.drawLine(*st_b[0], *st_b[1], stroke(INK, 2 * u))
    # The outer walls: the archway goes out on the axis, a door toward the
    # amphitheatre on the other side.
    o = P([F.w(end, v_near), F.w(end, -3.6), F.w(end, 3.6), F.w(end, v_far)])
    if side < 0:
        o = o[::-1]
    c.drawLine(*P([F.w(end, v_far)])[0], *P([F.w(end, side * 3.6)])[0], stroke(INK, wall_o))
    c.drawLine(*P([F.w(end, -side * 3.6)])[0], *P([F.w(end, v_near)])[0], stroke(INK, wall_o))
    c.drawLine(*fr[2], *fr[3], stroke(INK, wall_o))
    c.drawLine(*P([F.w(end - ww, v_far)])[0], *P([F.w(end - ww, side * ww / 2)])[0], stroke(INK, wall_o))
    dn = P([F.w(end - ww, v_near), F.w(end - ww * 0.62, v_near), F.w(end - ww * 0.3, v_near), F.w(end, v_near)])
    c.drawLine(*dn[0], *dn[1], stroke(INK, wall_o))
    c.drawLine(*dn[2], *dn[3], stroke(INK, wall_o))
    # The College steps, out in front of the arch.
    for k in range(4):
        a, b = P([F.w(end + 1.2 + k * 1.4, -5.5), F.w(end + 1.2 + k * 1.4, 5.5)])
        c.drawLine(*a, *b, stroke("#6a5638", 2.2 * u))
    p.lay(Lf, mottle=0.06, grain=0.05)

    # The spires: towers on the corners, a spiral stair in each, and the
    # floating stones that queue in the busy stairwells.
    Lt = p.layer()
    c = Lt.c
    rs = R * 0.2 * s
    for i in range(6):
        col = colour[names[i]]
        x, y = P([F.corner(i, R * 0.93)])[0]
        octa = np.array([[x + math.cos(F.turn + TAU / 16 + k * TAU / 8) * rs,
                          y + math.sin(F.turn + TAU / 16 + k * TAU / 8) * rs] for k in range(8)], np.float32)
        c.drawPath(path_of(octa + np.array([4 * u, 6 * u], np.float32)), soft(fill("#1a0f08", 0.4), 5 * u))
        c.drawPath(path_of(octa), fill(mix(col, PARCH, 0.42)))
        c.drawCircle(x, y, rs * 0.46, fill(mix(col, "#fff4dc", 0.68)))
        for k in range(14):
            a = F.turn + k * TAU / 14
            c.drawLine(x + math.cos(a) * rs * 0.1, y + math.sin(a) * rs * 0.1,
                       x + math.cos(a) * rs * 0.46, y + math.sin(a) * rs * 0.46, stroke(INK, 1.3 * u, 0.85))
        c.drawCircle(x, y, rs * 0.46, stroke(INK, 2 * u))
        c.drawCircle(x, y, rs * 0.1, fill(INK))
        for k in range(3):
            a = F.turn + TAU * (k / 3 + 0.08 * i)
            qx, qy = x + math.cos(a) * rs * 0.72, y + math.sin(a) * rs * 0.72
            c.drawOval(skia.Rect.MakeXYWH(qx - rs * 0.11, qy - rs * 0.07, rs * 0.22, rs * 0.14), fill("#9fb0c8"))
            c.drawOval(skia.Rect.MakeXYWH(qx - rs * 0.11, qy - rs * 0.07, rs * 0.22, rs * 0.14), stroke(INK, 1.2 * u))
            sym.sparkle(c, qx + rs * 0.12, qy - rs * 0.1, rs * 0.09)
        c.drawPath(path_of(octa), stroke(INK, 8 * u))
        p.labels.keep_clear(x, y, rs * 0.7)

    # Transmutation's glass furnaces, glowing.
    t = names.index("Transmutation")
    for r, deg in ((96, 60 * t - 16), (106, 60 * t - 24), (96, 60 * t + 16)):
        x, y = P([F.polar(r, deg)])[0]
        c.drawCircle(x, y, 3.2 * s, fill("#3a2a22"))
        c.drawCircle(x, y, 2.1 * s, fill("#ff8a2a"))
        c.drawCircle(x, y, 1.0 * s, fill("#ffe08a"))
    # Restoration's fey wellspring, under the spire.
    rr = names.index("Restoration")
    x, y = P([F.corner(rr, R * 0.86)])[0]
    for k in range(5):
        a = k * TAU / 5
        sym.sparkle(c, x + math.cos(a) * rs * 0.66, y + math.sin(a) * rs * 0.66, rs * 0.13, colour="#c8fff0")
    # The stone plug where Ra's beam went in, and Bob's last body beside it.
    plug = next((k for k in sheet["key"] if k.get("name") == "Stone plug"), None)
    if plug is not None:
        x, y = P([F.where(plug)])[0]
        c.drawPath(sym.blob(x, y, 4 * s, rng, 7), fill("#9a958e"))
        c.drawPath(sym.blob(x, y, 4 * s, rng, 7), stroke(INK, 2 * u))
        c.drawLine(x - 2 * s, y - 1 * s, x + 1.5 * s, y + 1.2 * s, stroke("#5a5650", 1.2 * u))
        bx, by = x + 8 * s, y - 1 * s
        for dx in (-0.9, 0.9):
            c.drawLine(bx + dx * s, by + 1 * s, bx + dx * s, by + 4.4 * s, stroke("#7a4a2a", 1.4 * s))
        c.drawRect(skia.Rect.MakeXYWH(bx - 1.6 * s, by - 0.2 * s, 3.2 * s, 1.4 * s), fill("#5a3a8a"))
        c.drawLine(bx, by - 0.2 * s, bx, by - 4.6 * s, stroke("#f4ecd8", 0.7 * s))
        for k in range(3):
            c.drawLine(bx - 1.3 * s, by - 1.4 * s - k * s, bx + 1.3 * s, by - 1.4 * s - k * s,
                       stroke("#f4ecd8", 0.5 * s))
        c.drawCircle(bx, by - 5.4 * s, 1.1 * s, fill("#f4ecd8"))
        c.drawCircle(bx, by - 5.4 * s, 1.1 * s, stroke(INK, 1 * u))
    p.lay(Lt, mottle=0.06, grain=0.04)


# ------------------------------------------------------------------ Castle --

def castle(p: Painter, L: dict, visible, whose, castle_at, rng: np.random.Generator) -> None:
    """The Castle from above: gilt and purple, and shut."""
    sh, u, s = p.sh, p.u, p.sh.s
    PURPLE, LILAC = "#7a3fa8", "#c49be0"
    Lc = p.layer()
    c = Lc.c
    # The gardens, on the cliff side of the keep: a parterre, as gaudy as they come.
    pre = next((px for f, px in visible("precinct") if whose(px) == "castle"), None)
    keep = next((px for f, px in visible("keep") if whose(px) == "castle" and len(px) > 20), None)
    if pre is not None and keep is not None:
        c.save()
        c.clipPath(path_of(pre), True)
        ky = float(keep[:, 1].min())
        top = float(pre[:, 1].min())
        x0, x1 = float(pre[:, 0].min()), float(pre[:, 0].max())
        c.drawRect(skia.Rect.MakeLTRB(x0, top, x1, ky - 6 * s), fill("#e0c77a"))
        cols = 9
        bw = (x1 - x0) / cols
        for k in range(cols):
            for row, (yy0, yy1) in enumerate(((top + 4 * s, (top + ky) / 2 - 4 * s), ((top + ky) / 2 + 1 * s, ky - 10 * s))):
                if yy1 - yy0 < 4 * s:
                    continue
                r = skia.Rect.MakeLTRB(x0 + k * bw + 2.5 * s, yy0, x0 + (k + 1) * bw - 2.5 * s, yy1)
                c.drawRect(r, fill("#4f9a3f"))
                c.drawRect(r.makeInset(1.6 * s, 1.6 * s), fill(PURPLE if (k + row) % 2 else "#e9b52c"))
                c.drawRect(r, stroke("#1f4a1a", 1.6 * u))
        fx, fy = (x0 + x1) / 2, (top + ky) / 2 - 1.5 * s
        c.drawCircle(fx, fy, 5 * s, fill("#7fc6e6"))
        c.drawCircle(fx, fy, 5 * s, stroke(GOLD_DARK, 3 * u))
        c.restore()
    p.lay(Lc, mottle=0.08, grain=0.05)

    # The curtain wall, with a wall-walk and merlons.
    Lc = p.layer()
    c = Lc.c
    for f, px in visible("wall"):
        if whose(px) != "castle":
            continue
        c.drawPath(path_of(px), fill("#c9bcc8"))
        c.drawPath(path_of(px), stroke("#3b2f45", 2.6 * u))
    if pre is not None:
        ring = resample(np.concatenate([pre, pre[:1]]), 5.5 * s)
        for k, q in enumerate(ring[:-1]):
            if k % 2 == 0:
                c.drawRect(skia.Rect.MakeXYWH(q[0] - 1.4 * s, q[1] - 1.4 * s, 2.8 * s, 2.8 * s), fill("#8f7f96"))
    p.lay(Lc, mottle=0.06, grain=0.05)

    # The ranges and the keep: lilac and purple roofs, gilt along every ridge.
    ranges = [px for f, px in visible("range") if whose(px) == "castle"]
    roofs = [(px, shade(LILAC, 1 + rng.uniform(-0.05, 0.05))) for px in ranges]
    if keep is not None:
        Ls = p.layer()
        Ls.c.drawPath(path_of(keep + np.array([5 * u, 8 * u], np.float32)), soft(fill("#1a0f08", 0.45), 7 * u))
        p.lay(Ls)
        roofs.append((keep, PURPLE))
    Lc = hipped(p, roofs, pitch=60.0, k=0.34, ridge=0.0)
    c = Lc.c
    for px in ranges:
        (cx, cy), (w, h), a = cv2.minAreaRect(px.astype(np.float32))
        ang = math.radians(a if w >= h else a + 90)
        hl = (max(w, h) - min(w, h)) / 2
        dx, dy = math.cos(ang), math.sin(ang)
        box = cv2.boxPoints(((cx, cy), (w, h), a))
        r0, r1 = np.array([cx - dx * hl, cy - dy * hl]), np.array([cx + dx * hl, cy + dy * hl])
        c.save()
        c.clipPath(path_of(px), True)
        for q in box:
            near = r0 if np.hypot(*(q - r0)) < np.hypot(*(q - r1)) else r1
            c.drawLine(q[0], q[1], near[0], near[1], stroke(GOLD_DARK, 1.6 * u, 0.9))
        c.restore()
        c.drawLine(*r0, *r1, stroke(GOLD, 3 * u))
        c.drawPath(path_of(px), stroke("#3b2f45", 2.2 * u))
    if keep is not None:
        (cx, cy), (w, h), a = cv2.minAreaRect(keep.astype(np.float32))
        ang = math.radians(a if w >= h else a + 90)
        hl = (max(w, h) - min(w, h)) / 2
        dx, dy = math.cos(ang), math.sin(ang)
        r0, r1 = np.array([cx - dx * hl, cy - dy * hl]), np.array([cx + dx * hl, cy + dy * hl])
        c.save()
        c.clipPath(path_of(keep), True)
        for q in cv2.boxPoints(((cx, cy), (w, h), a)):
            near = r0 if np.hypot(*(q - r0)) < np.hypot(*(q - r1)) else r1
            c.drawLine(q[0], q[1], near[0], near[1], stroke(GOLD, 3.2 * u))
        c.restore()
        c.drawLine(*r0, *r1, stroke(GOLD, 4 * u))
        c.drawPath(path_of(keep), stroke(INK, 3 * u))
        for q in (r0, r1):
            c.drawCircle(*q, 4 * u, fill(GOLD))
            c.drawCircle(*q, 4 * u, stroke(INK, 1.2 * u))
    p.lay(Lc, mottle=0.06, grain=0.04)

    Lc = p.layer()
    c = Lc.c
    # Towers and turrets: gold cones from above, every one of them.
    for f, px in visible("keep"):
        if whose(px) != "castle" or len(px) > 20:
            continue
        x, y = px.mean(0)
        r = float(np.hypot(*(px - [x, y]).T).mean())
        c.drawCircle(x + 3 * u, y + 5 * u, r, soft(fill("#1a0f08", 0.4), 4 * u))
        c.drawCircle(x, y, r, fill("#e3b02c"))
        for k in range(10):
            a = k * TAU / 10
            if k % 2:
                wedge = skia.Path()
                wedge.moveTo(x, y)
                wedge.lineTo(x + math.cos(a) * r, y + math.sin(a) * r)
                wedge.lineTo(x + math.cos(a + TAU / 10) * r, y + math.sin(a + TAU / 10) * r)
                wedge.close()
                c.drawPath(wedge, fill("#b9851a", 0.8))
        c.drawCircle(x, y, r, stroke(INK, 2.4 * u))
        c.drawCircle(x, y, r * 0.16, fill(PURPLE))
    p.lay(Lc, mottle=0.06, grain=0.04)

    # The gate, where the alley meets the wall.
    road = next((px for f, px in visible("roadway") if f.get("name") == "Castle Road"), None)
    if pre is not None and road is not None:
        # The end of the alley nearest the Castle is the gate.
        kx, ky = sh.p(castle_at)
        q = road[np.argmin(np.hypot(road[:, 0] - kx, road[:, 1] - ky))]
        d = np.array([kx, ky]) - q
        d /= np.hypot(*d) or 1
        n = np.array([-d[1], d[0]])
        Lg = p.layer()
        c = Lg.c
        g = q + d * 4 * s
        passage = np.array([g - n * 3 * s - d * 6 * s, g + n * 3 * s - d * 6 * s,
                            g + n * 3 * s + d * 6 * s, g - n * 3 * s + d * 6 * s], np.float32)
        c.drawPath(path_of(passage), fill("#3b2f45"))
        for j in range(4):
            a_ = g - d * 5 * s + d * j * 3.3 * s
            c.drawLine(*(a_ - n * 3 * s), *(a_ + n * 3 * s), stroke("#c9a24a", 1.4 * u))
        for side in (-1, 1):
            t = g + n * side * 7.5 * s
            c.drawCircle(t[0] + 3 * u, t[1] + 5 * u, 6 * s, soft(fill("#1a0f08", 0.4), 4 * u))
            c.drawCircle(*t, 6 * s, fill("#e3b02c"))
            for kk in range(10):
                if kk % 2:
                    a0 = kk * TAU / 10
                    wedge = skia.Path()
                    wedge.moveTo(*t)
                    wedge.lineTo(t[0] + math.cos(a0) * 6 * s, t[1] + math.sin(a0) * 6 * s)
                    wedge.lineTo(t[0] + math.cos(a0 + TAU / 10) * 6 * s, t[1] + math.sin(a0 + TAU / 10) * 6 * s)
                    wedge.close()
                    c.drawPath(wedge, fill("#b9851a", 0.8))
            c.drawCircle(*t, 6 * s, stroke(INK, 2.4 * u))
            c.drawCircle(*t, 1.1 * s, fill("#7a3fa8"))
        p.lay(Lg, grain=0.04)


# ------------------------------------------------------------------- trees --

def trees(p: Painter, L: dict, visible, F: Frame, rng: np.random.Generator) -> None:
    """Trees in the yards behind the houses and on the College's grounds."""
    sh, u, s = p.sh, p.u, p.sh.s
    H, W = sh.H, sh.W
    k = 4
    occ = np.zeros((H // k + 1, W // k + 1), np.uint8)
    for layer in ("building", "roadway", "water", "range", "keep", "wall", "court", "hollow"):
        for f, px in visible(layer):
            cv2.fillPoly(occ, [np.round(px / k).astype(np.int32)], 255)
    # The College's buildings, which are not in the IR at this detail.
    for i in range(6):
        ring = sh.P([F.corner(i), F.corner((i + 1) % 6), F.corner((i + 1) % 6, F.r_in), F.corner(i, F.r_in)])
        cv2.fillPoly(occ, [np.round(ring / k).astype(np.int32)], 255)
    quad = sh.P([F.corner(i, F.r_in) for i in range(6)])
    cv2.fillPoly(occ, [np.round(quad / k).astype(np.int32)], 255)
    # The Castle's bailey is paved, and its garden is a parterre.
    for f, px in visible("precinct"):
        if "Castle" in (f.get("name") or ""):
            cv2.fillPoly(occ, [np.round(px / k).astype(np.int32)], 255)
    occ = cv2.dilate(occ, np.ones((3, 3), np.uint8), iterations=max(1, int(round(2 * u))))
    ok = np.zeros_like(occ)
    for layer in ("block", "precinct"):
        for f, px in visible(layer):
            cv2.fillPoly(ok, [np.round(px / k).astype(np.int32)], 255)
    wx0, wy0, wx1, wy1 = sh.window()
    spots = []
    tries = 0
    while len(spots) < 900 and tries < 30000:
        tries += 1
        x, y = rng.uniform(wx0, wx1), rng.uniform(wy0, wy1)
        gx, gy = int(x / k), int(y / k)
        if occ[gy, gx] or not ok[gy, gx]:
            continue
        r = rng.uniform(2.6, 4.4) * s
        spots.append((y, x, r))
        cv2.circle(occ, (gx, gy), max(1, int(r / k * 1.25)), 255, -1)
    Lt = p.layer()
    for y, x, r in sorted(spots):
        sym.tree(Lt.c, x, y, r, rng, green=mix("#3f9a3a", "#6fbf3f", rng.random()), ink_w=1.4 * u)
    p.lay(Lt, mottle=0.05, grain=0.05)


# --------------------------------------------------------------- lettering --

QUAD_STONE = "#7a7468"   # the Quad and the mess hall belong to no school


def marks(sheet: dict, F: Frame, schools: dict) -> list[tuple[dict, int, str, str]]:
    """Each keyed place, numbered, with the mark it gets on the map and in the key.

    The section decides the shape — round in the College, a shield in the
    Castle, square in the streets — so a reader looking for a name in the key
    already knows what shape to hunt for. In the College the colour is the
    school whose wing the place is in, read off where it stands: Evocation's
    hallway and front range are Evocation's, a room in a range is the school
    of the nearer spire, and the Quad is everyone's.
    """
    out = []
    shape, colour = "circle", INK
    n = 0
    for item in sheet["key"]:
        if "section" in item:
            shape = item.get("mark", "circle")
            colour = item.get("colour")
            continue
        n += 1
        c = item.get("colour", colour)
        if c is None:
            if "polar" in item:
                r, deg = item["polar"]
            else:
                uu, vv = item["uv"] if "uv" in item else (0.0, 0.0)
                r, deg = math.hypot(uu, vv), math.degrees(math.atan2(vv, uu))
                if uu > F.R * 0.9:
                    deg = 0.0
            if r < F.r_in * 0.95:
                c = QUAD_STONE
            else:
                c = schools[F.spires[int(round(deg / 60)) % 6]]["colour"]
        out.append((item, n, shape, c))
    return out


def mark_path(shape: str, x: float, y: float, r: float) -> skia.Path:
    path = skia.Path()
    if shape == "shield":
        w, h = r * 0.94, r
        path.moveTo(x - w, y - h * 0.86)
        path.quadTo(x, y - h * 1.04, x + w, y - h * 0.86)
        path.lineTo(x + w, y + h * 0.02)
        path.quadTo(x + w, y + h * 0.78, x, y + h * 1.16)
        path.quadTo(x - w, y + h * 0.78, x - w, y + h * 0.02)
        path.close()
    elif shape == "square":
        k = r * 0.9
        path.addRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(x - k, y - k, x + k, y + k), r * 0.26, r * 0.26))
    elif shape == "diamond":
        k = r * 1.16
        path.moveTo(x, y - k)
        path.lineTo(x + k, y)
        path.lineTo(x, y + k)
        path.lineTo(x - k, y)
        path.close()
    else:
        path.addCircle(x, y, r)
    return path


def marker(c: skia.Canvas, x: float, y: float, n: int, u: float, r: float | None = None,
           shape: str = "circle", colour=INK) -> None:
    """A numbered mark: a thick band in the wing's colour round a pale face."""
    r = r or 30 * u
    outer = mark_path(shape, x, y, r)
    c.save()
    c.translate(1.6 * u, 2.4 * u)
    c.drawPath(outer, soft(fill("#1a0f08", 0.5), 2.4 * u))
    c.restore()
    c.drawPath(outer, fill(colour))
    c.drawPath(mark_path(shape, x, y, r * 0.7), fill(mix(colour, "#fff8e0", 0.84)))
    c.drawPath(outer, stroke(INK, max(1.2, r * 0.08)))
    if n <= 0:
        return
    f = font(F_BOLD, r * (1.04 if n < 10 else 0.86))
    cy = y + (r * 0.06 if shape == "shield" else 0.0)
    draw_text(c, str(n), x, cy + f.getSize() * 0.33, f, colour=INK, halo=None)


def letter(p: Painter, F: Frame, schools: dict, sheet: dict, city: dict, river_line, castle_at,
           keyed: list) -> None:
    sh, u, s = p.sh, p.u, p.sh.s
    c = p.letters.c
    R = F.R

    # Number every keyed place first, so the names keep off the numbers.
    spots = []
    for item, n, shape, colour in keyed:
        x, y = sh.p(F.where(item))
        spots.append((x, y, n, shape, colour))
        p.labels.claim((x - 33 * u, y - 33 * u, x + 33 * u, y + 33 * u))

    # The six schools, lettered round the ring like the legend on a seal.
    fs = font(F_TITLE, 46 * u)
    cx, cy = sh.p(F.c)
    rr = (R + 33) * s
    for i, name in enumerate(F.spires):
        deg = 60 * i + {0: -29, 5: -8}.get(i, 0)
        a = F.turn + math.radians(deg)
        text = name.upper()
        span = (text_width(text, fs, 5 * u) / rr) * 1.06
        bottom = math.sin(a) > 0.15
        ts = np.linspace(a - span / 2, a + span / 2, 60)
        if bottom:
            ts = ts[::-1]
        line = np.stack([cx + np.cos(ts) * rr, cy + np.sin(ts) * rr], 1).astype(np.float32)
        colour = shade(schools[name]["colour"], 0.55)
        cs = draw_text_on(c, text, line, fs, colour=colour, halo=PAPER_LIGHT, halo_w=14 * u,
                          tracking=5 * u, lift=-16 * u)
        claim_run(p, cs, 46 * u)

    # The College's name across its own quad.
    ft = font(F_TITLE, 66 * u)
    for k, t in enumerate(("COLLEGE", "OF MAGES")):
        draw_text(c, t, cx, cy - 40 * u + k * 70 * u, ft, colour="#2a2250", halo=PAPER_LIGHT, halo_w=16 * u,
                  tracking=6 * u)
    draw_text(c, "the Quad", cx, cy + 82 * u, font(F_BOLD_ITALIC, 44 * u), colour="#24401f", halo=PAPER_LIGHT,
              halo_w=12 * u)
    p.labels.claim((cx - 220 * u, cy - 104 * u, cx + 220 * u, cy + 96 * u))

    # The Castle, across its own bailey, between the keep and the south range.
    kx, ky = sh.p((120.0, -322.0))
    fc = font(F_TITLE, 84 * u)
    w = draw_text(c, "CASTLE", kx, ky, fc, colour="#4a1a6a", halo=PAPER_LIGHT, halo_w=16 * u, tracking=12 * u)
    p.labels.claim((kx - w / 2, ky - 64 * u, kx + w / 2, ky + 14 * u))

    # Named places, then the river.
    for item in sheet["names"]:
        x, y = sh.p(F.where(item))
        wx0, wy0, wx1, wy1 = sh.window()
        if not (wx0 < x < wx1 and wy0 < y < wy1):
            continue
        f = font(F_BOLD_ITALIC if item.get("guess") else F_BOLD, item.get("size", 44) * u)
        colour = item.get("colour", INK)
        if item.get("on"):
            draw_text(c, item["name"], x, y + 14 * u, f, colour=colour, halo=PAPER_LIGHT, halo_w=12 * u)
            continue
        prefer = {"Falls": "W", "The UKaves": "N", "Crater": "S", "Broken Bridge": "W"}.get(item["name"])
        place_label(p, item["name"], x, y, f, 22 * u, colour=colour, prefer=prefer, lines=False)
    if river_line is not None:
        wx0, wy0, wx1, wy1 = sh.window()
        on = (river_line[:, 0] > wx0) & (river_line[:, 0] < wx1) & (river_line[:, 1] > wy0) & (river_line[:, 1] < wy1)
        idx = np.flatnonzero(on)
        if len(idx) > 4:
            px = smooth_line(resample(river_line[idx[0]: idx[-1] + 1], 30 * u), 6)
            fr = font(F_BOLD_ITALIC, 60 * u)
            for at in (0.3, 0.2, 0.4, 0.62, 0.7):
                if run_is_free(p, px, "River Squish", fr, 4 * u, at, 0):
                    cs = draw_text_on(c, "River Squish", px, fr, colour="#0c3a66", halo=PAPER_LIGHT,
                                      halo_w=16 * u, tracking=4 * u, at=at, lift=-20 * u)
                    claim_run(p, cs, 60 * u)
                    break

    for x, y, k, shape, colour in spots:
        marker(c, x, y, k, u, shape=shape, colour=colour)


# ------------------------------------------------------- beneath the College --

def underneath(p: Painter) -> None:
    """An inset, not to scale: what the party found under the College."""
    sh, u = p.sh, p.u
    wx0, wy0, wx1, wy1 = sh.window()
    k = u / 0.8
    x, y, w, h = wx0 + 26 * k, wy0 + 26 * k, 640 * k, 610 * k
    plate(p, x, y, w, h, notch=22 * k, tint="#f6ead0")
    c = p.letters.c
    draw_text(c, "BENEATH THE COLLEGE", x + w / 2, y + 66 * k, font(F_TITLE, 40 * k), colour="#2a2250", halo=None,
              tracking=3 * k)
    draw_text(c, "as the party walked it, or Martha told it; not to scale", x + w / 2, y + 98 * k,
              font(F_ITALIC, 22 * k), halo=None)
    small = font(F_BOLD, 24 * k)
    note = font(F_ITALIC, 22 * k)
    ink = stroke(INK, 2.4 * k)

    def hexagon(cx, cy, r, paint):
        pts = np.array([[cx + math.cos(i * TAU / 6) * r, cy + math.sin(i * TAU / 6) * r * 0.55] for i in range(6)],
                       np.float32)
        c.drawPath(path_of(pts), paint)
        return pts

    # The College, and a second hexagon under the first.
    hx, hy = x + 150 * k, y + 180 * k
    top = hexagon(hx, hy, 92 * k, stroke("#7a6a4a", 2.4 * k, dash=(8 * k, 6 * k)))
    low = hexagon(hx, hy + 92 * k, 92 * k, fill("#2c2a44", 0.85))
    hexagon(hx, hy + 92 * k, 92 * k, stroke(INK, 2.4 * k))
    for a, b in zip(top, low):
        c.drawLine(*a, *b, stroke("#7a6a4a", 1.6 * k, dash=(3 * k, 5 * k)))
    draw_text(c, "the College", hx, hy + 8 * k, small, halo=PAPER_LIGHT, halo_w=6 * k)
    draw_text(c, "the dungeons", hx, hy + 100 * k, small, colour="#f1e6c8", halo=None)
    draw_text(c, "a stair to each school's own", hx, hy + 168 * k, note, halo=None)
    draw_text(c, "Conjuration's: trapped things", hx, hy + 192 * k, note, halo=None)

    # Reception, down the stairs, along the numbered hall, to what was
    # Thornbush's office until he was removed.
    rx, ry = x + 268 * k, y + 150 * k
    ev = top[0]
    c.drawLine(*ev, rx - 6 * k, ry + 10 * k, stroke(INK, 2 * k, dash=(6 * k, 5 * k)))
    c.drawRect(skia.Rect.MakeXYWH(rx, ry - 4 * k, 120 * k, 40 * k), fill("#fbf3dc"))
    c.drawRect(skia.Rect.MakeXYWH(rx, ry - 4 * k, 120 * k, 40 * k), ink)
    draw_text(c, "Reception", rx + 60 * k, ry + 24 * k, small, halo=None)
    c.drawCircle(rx + 108 * k, ry + 6 * k, 5 * k, fill("#111111"))
    for i in range(6):
        c.drawLine(rx + 40 * k + i * 6 * k, ry + 40 * k + i * 9 * k, rx + 80 * k + i * 6 * k, ry + 40 * k + i * 9 * k,
                   stroke(INK, 2 * k))
    hy2 = ry + 108 * k
    c.drawRect(skia.Rect.MakeXYWH(rx + 40 * k, hy2, 190 * k, 34 * k), fill("#e9dcc0"))
    c.drawRect(skia.Rect.MakeXYWH(rx + 40 * k, hy2, 190 * k, 34 * k), ink)
    for i, (tag, struck) in enumerate((("N0288/A", False), ("N0241", True), ("N0008", False))):
        tx = rx + 50 * k + i * 60 * k
        c.drawRect(skia.Rect.MakeXYWH(tx, hy2 + 7 * k, 52 * k, 20 * k), fill("#c9a46a"))
        c.drawRect(skia.Rect.MakeXYWH(tx, hy2 + 7 * k, 52 * k, 20 * k), stroke(INK, 1.4 * k))
        draw_text(c, tag, tx + 26 * k, hy2 + 22 * k, font(F_BOLD, 14 * k), halo=None)
        if struck:
            c.drawLine(tx + 2 * k, hy2 + 9 * k, tx + 50 * k, hy2 + 25 * k, stroke("#c0392b", 2.4 * k))
            c.drawLine(tx + 2 * k, hy2 + 25 * k, tx + 50 * k, hy2 + 9 * k, stroke("#c0392b", 2.4 * k))
    draw_text(c, "the numbered hall", rx + 135 * k, hy2 + 58 * k, note, halo=None)
    # The tube room, on the same floor: every chit in the College runs through.
    bx, by = rx + 20 * k, hy2 + 74 * k
    c.drawLine(rx + 47 * k, hy2 + 34 * k, rx + 47 * k, by, stroke(INK, 2 * k, dash=(5 * k, 4 * k)))
    c.drawRect(skia.Rect.MakeXYWH(bx, by, 112 * k, 34 * k), fill("#fbf3dc"))
    c.drawRect(skia.Rect.MakeXYWH(bx, by, 112 * k, 34 * k), ink)
    draw_text(c, "tube room", bx + 56 * k, by + 24 * k, small, halo=None)
    for i in range(4):
        px = bx + (17 + i * 26) * k
        c.drawLine(px, by + 35 * k, px, by + (50 + (i % 2) * 8) * k, stroke("#8a5a2c", 6 * k))
        c.drawLine(px, by + 35 * k, px, by + (50 + (i % 2) * 8) * k, stroke("#e0a85a", 2.4 * k))
    draw_text(c, "chits, by tube", bx + 56 * k, by + 82 * k, note, halo=None)
    tx, ty = rx + 238 * k, hy2 - 22 * k
    c.drawRect(skia.Rect.MakeXYWH(tx, ty, 86 * k, 78 * k), fill("#fbf3dc"))
    c.drawRect(skia.Rect.MakeXYWH(tx, ty, 86 * k, 78 * k), ink)
    c.drawRect(skia.Rect.MakeXYWH(tx + 24 * k, ty + 26 * k, 34 * k, 22 * k), stroke(INK, 1.6 * k))
    for i in range(3):
        c.drawRect(skia.Rect.MakeXYWH(tx + 8 * k + i * 24 * k, ty + 6 * k, 18 * k, 12 * k), stroke(INK, 1.4 * k))
    draw_text(c, "Thornbush's", tx + 43 * k, ty + 96 * k, small, halo=None)
    draw_text(c, "old office", tx + 43 * k, ty + 118 * k, small, halo=None)
    # The metal-framed door, and the stair that takes hours.
    dx, dy = tx + 43 * k, ty + 130 * k
    c.drawRect(skia.Rect.MakeXYWH(dx - 12 * k, dy, 24 * k, 12 * k), fill("#6f7480"))
    c.drawRect(skia.Rect.MakeXYWH(dx - 12 * k, dy, 24 * k, 12 * k), stroke(INK, 1.6 * k))
    coil = skia.Path()
    turns, depth = 5.5, 150 * k
    for i in range(121):
        t = i / 120
        a = t * turns * TAU
        q = (dx + math.sin(a) * 22 * k, dy + 16 * k + t * depth + math.cos(a) * 5 * k)
        coil.moveTo(*q) if i == 0 else coil.lineTo(*q)
    c.drawPath(coil, stroke(INK, 2.2 * k))
    for i, t in enumerate(("a stair that", "takes hours;", "cold halfway,", "warm below")):
        draw_text(c, t, dx - 40 * k, dy + 44 * k + i * 25 * k, note, halo=None, align="right")
    # The hall: bigger than anything it should hold, and its edges not found.
    gx, gy = x + 236 * k, y + h - 100 * k
    for r, a in ((215, 0.18), (185, 0.35), (155, 0.6), (125, 0.9)):
        c.drawOval(skia.Rect.MakeLTRB(gx - r * k, gy - r * 0.26 * k, gx + r * k, gy + r * 0.26 * k),
                   soft(fill("#0d0b18", a), 10 * k))
    for side in (-1, 1):
        cxh = gx + side * 26 * k
        c.drawRect(skia.Rect.MakeXYWH(cxh - 7 * k, gy - 6 * k, 14 * k, 12 * k), fill("#cbbf9f"))
        c.drawRect(skia.Rect.MakeXYWH(cxh + (side * 4 - 3) * k, gy - 16 * k, 6 * k, 22 * k), fill("#cbbf9f"))
    draw_text(c, "THE HALL", gx, gy - 22 * k, font(F_TITLE, 28 * k), colour="#efe3c4", halo=None, tracking=3 * k)
    draw_text(c, "it stretches; the chair is empty", gx, gy + 34 * k, font(F_ITALIC, 20 * k), colour="#efe3c4",
              halo=None)
    p.labels.claim((x, y, x + w, y + h))


# ------------------------------------------------------------------- panel --

def panel(p: Painter, sheet: dict, schools: dict, keyed: list) -> None:
    """The key, down the right of the window."""
    sh, u = p.sh, p.u
    k = u / 0.8
    x0, y0, x1, y1 = sh.panel
    # A solid ground first, so no map shows round the plate's scooped corners.
    L = p.layer()
    L.c.drawRect(skia.Rect.MakeLTRB(x0 - 26 * k, y0, x1, y1), fill("#1b2447"))
    p.lay(L, mottle=0.1, grain=0.04)
    plate(p, x0, y0, x1 - x0, y1 - y0, notch=28 * k, tint="#f8eccc")
    c = p.letters.c
    w = x1 - x0
    cx = x0 + w / 2
    pad = 44 * k

    y = y0 + 92 * k
    ft = font(F_TITLE, 74 * k)
    for t in ("COLLEGE", "OF MAGES"):
        draw_text(c, t, cx, y, ft, colour="#2a2250", halo=None, tracking=4 * k)
        y += 74 * k
    y -= 20 * k
    c.drawLine(x0 + 90 * k, y, cx - 18 * k, y, stroke(INK, 2 * k))
    c.drawLine(cx + 18 * k, y, x1 - 90 * k, y, stroke(INK, 2 * k))
    d = skia.Path()
    d.moveTo(cx, y - 10 * k)
    d.lineTo(cx + 12 * k, y)
    d.lineTo(cx, y + 10 * k)
    d.lineTo(cx - 12 * k, y)
    d.close()
    c.drawPath(d, fill("#2f86c8"))
    c.drawPath(d, stroke(INK, 1.5 * k))
    y += 44 * k
    fsub = font(F_ITALIC, 28 * k)
    rows = _wrap(sheet["subtitle"], fsub, w - 2 * pad)
    # Even lines, not a long one and a widow.
    rows = _wrap(sheet["subtitle"], fsub, text_width(sheet["subtitle"], fsub) / len(rows) * 1.12) if len(rows) > 1 else rows
    for t in rows:
        draw_text(c, t, cx, y, fsub, halo=None)
        y += 34 * k
    y += 12 * k

    # The key: canon upright, guesses in italic.
    fh = font(F_TITLE, 34 * k)
    fn = font(F_BOLD, 32 * k)
    fg = font(F_BOLD_ITALIC, 32 * k)
    fo = font(F_ITALIC, 26 * k)
    lh = 36 * k
    mark = {id(item): (n, shape, colour) for item, n, shape, colour in keyed}
    for item in sheet["key"]:
        if "section" in item:
            y += 16 * k
            draw_text(c, item["section"].upper(), x0 + pad, y + 22 * k, fh, colour="#4a1a6a", halo=None,
                      align="left", tracking=2 * k)
            c.drawLine(x0 + pad, y + 32 * k, x1 - pad, y + 32 * k, stroke(GOLD_DARK, 1.6 * k))
            y += 52 * k
            continue
        n, shape, colour = mark[id(item)]
        marker(c, x0 + pad + 17 * k, y + 1 * k, n, u, r=20 * k, shape=shape, colour=colour)
        tx = x0 + pad + 48 * k
        name = item["name"]
        fname = fg if item.get("guess") else fn
        nw = draw_text(c, name, tx, y + 11 * k, fname, halo=None, align="left")
        if item.get("note"):
            rest = w - pad - (tx - x0) - nw - 14 * k
            words = _wrap(item["note"], fo, rest)
            if words and text_width(words[0], fo) <= rest:
                first = words[0]
                draw_text(c, first, tx + nw + 12 * k, y + 11 * k, fo, colour="#4a3a2a", halo=None, align="left")
                tail = item["note"][len(first):].strip()
            else:
                tail = item["note"]
            for t in _wrap(tail, fo, w - pad - (tx - x0)) if tail else []:
                y += 30 * k
                draw_text(c, t, tx, y + 11 * k, fo, colour="#4a3a2a", halo=None, align="left")
        y += lh + 4 * k

    # The schools' colours, which are the colours of the marks in the College.
    y += 16 * k
    draw_text(c, "THE SIX SCHOOLS", x0 + pad, y + 22 * k, fh, colour="#4a1a6a", halo=None, align="left",
              tracking=2 * k)
    c.drawLine(x0 + pad, y + 32 * k, x1 - pad, y + 32 * k, stroke(GOLD_DARK, 1.6 * k))
    y += 62 * k
    col_w = (w - 2 * pad) / 2
    names = list(schools)
    for i, name in enumerate(names):
        cx_ = x0 + pad + (i % 2) * col_w
        cy_ = y + (i // 2) * 44 * k
        sw = 14 * k
        octa = np.array([[cx_ + sw + math.cos(TAU / 16 + j * TAU / 8) * sw,
                          cy_ + math.sin(TAU / 16 + j * TAU / 8) * sw] for j in range(8)], np.float32)
        c.drawPath(path_of(octa), fill(schools[name]["colour"]))
        c.drawPath(path_of(octa), stroke(INK, 1.6 * k))
        draw_text(c, name, cx_ + sw * 2 + 12 * k, cy_ + 10 * k, fn, colour=shade(schools[name]["colour"], 0.62),
                  halo=None, align="left")
    y += 3 * 44 * k
    sx_ = x0 + pad
    marker(c, sx_ + 14 * k, y + 8 * k, 0, u, r=14 * k, shape="circle", colour=QUAD_STONE)
    draw_text(c, "shared by all six", sx_ + 40 * k, y + 18 * k, fo, colour="#4a3a2a", halo=None, align="left")
    y += 10 * k

    # Scale, in the feet the table uses and the metres the map is drawn in.
    y = max(y + 30 * k, y1 - 210 * k)
    sx = x0 + pad + 10 * k
    for i, (metres, label, parts) in enumerate(((100.0, "100 m", 4), (91.44, "300 ft", 3))):
        by = y + i * 62 * k
        length = metres * sh.s
        seg = length / parts
        for j in range(parts):
            c.drawRect(skia.Rect.MakeXYWH(sx + seg * j, by, seg, 13 * k), fill(INK if j % 2 == 0 else "#fbf0cf"))
        c.drawRect(skia.Rect.MakeXYWH(sx, by, length, 13 * k), stroke(INK, 2 * k))
        draw_text(c, label, sx + length + 14 * k, by + 13 * k, font(F_BOLD_ITALIC, 26 * k), halo=None, align="left")
        draw_text(c, "0", sx, by - 8 * k, font(F_BOLD, 22 * k), halo=None)
    # North.
    nx, ny = x1 - pad - 50 * k, y + 20 * k
    arrow = skia.Path()
    arrow.moveTo(nx, ny - 50 * k)
    arrow.lineTo(nx + 20 * k, ny + 30 * k)
    arrow.lineTo(nx, ny + 16 * k)
    arrow.lineTo(nx - 20 * k, ny + 30 * k)
    arrow.close()
    c.drawPath(arrow, fill("#c0392b"))
    c.drawPath(arrow, stroke(INK, 2 * k))
    draw_text(c, "N", nx, ny - 60 * k, font(F_TITLE, 36 * k), halo=None)
    foot = font(F_ITALIC, 21 * k)
    fy = y1 - 64 * k
    for t in ("Italic: the vault names it but does not place it;", "placed here by guess."):
        draw_text(c, t, cx, fy, foot, colour="#4a3a2a", halo=None)
        fy += 25 * k


def _wrap(text: str, f: skia.Font, width: float) -> list[str]:
    words, rows, cur = text.split(" "), [], ""
    for wd in words:
        trial = (cur + " " + wd).strip()
        if cur and text_width(trial, f) > width:
            rows.append(cur)
            cur = wd
        else:
            cur = trial
    if cur:
        rows.append(cur)
    return rows
