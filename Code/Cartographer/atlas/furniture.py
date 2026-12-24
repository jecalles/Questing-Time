"""The parts of a sheet that are not map: border, title, scale, key, compass.

The sheets are printed borderless, on two letter pages each, so the border is
built outside-in around what a printer does at the edge of a page:

    bleed   a plain dark band. A borderless printer enlarges the image and
            throws away a few millimetres; this is what it is allowed to eat.
    band    the ornament. Red brick for the City, which is ringed by it; a
            fruiting vine for Squishnestashire.
    fillet  a gold line and an ink line, and then the map.

Six medallions sit in the border, one for each of the party. Four are in the
corners and two are in the middle of the short sides — never the long sides,
because the middle of a long side is where the two pages join.
"""

from __future__ import annotations

import math

import numpy as np
import skia

from .common import (
    F_BOLD, F_BOLD_ITALIC, F_ITALIC, F_TITLE, INK, PAPER_LIGHT, col, fill, font, shade, soft,
    stroke, text_width,
)
from .painter import Painter, draw_text
from .symbols import EMBLEMS, compass

GOLD = "#e2ae35"
GOLD_DARK = "#9a6a14"


# ------------------------------------------------------------------- border --

def _bricks(c: skia.Canvas, x0: float, y0: float, length: float, depth: float, vertical: bool,
            rng: np.random.Generator, u: float) -> None:
    """A run of red brick, four courses deep, in running bond."""
    courses = 4
    ch = depth / courses
    bl = ch * 2.55
    mortar = max(1.6, 3.2 * u)
    for k in range(courses):
        offset = -(bl / 2) if k % 2 else 0.0
        s = offset
        while s < length:
            a, b = max(0.0, s), min(length, s + bl)
            s += bl
            if b - a < mortar * 2:
                continue
            base = rng.choice(["#b8371f", "#c4452a", "#a82c18", "#cf5a34", "#b23a26", "#9c2a1a", "#c94f2e"])
            colour = shade(base, rng.uniform(0.9, 1.12))
            if vertical:
                r = skia.Rect.MakeLTRB(x0 + k * ch + mortar / 2, y0 + a + mortar / 2,
                                       x0 + (k + 1) * ch - mortar / 2, y0 + b - mortar / 2)
            else:
                r = skia.Rect.MakeLTRB(x0 + a + mortar / 2, y0 + k * ch + mortar / 2,
                                       x0 + b - mortar / 2, y0 + (k + 1) * ch - mortar / 2)
            rr = skia.RRect.MakeRectXY(r, 2.2 * u, 2.2 * u)
            c.drawRRect(rr, fill(colour))
            # A lit top-left edge and a shadowed bottom-right, so the bricks sit proud.
            c.drawLine(r.left() + 2 * u, r.top() + 1.6 * u, r.right() - 2 * u, r.top() + 1.6 * u,
                       stroke(shade(colour, 1.35), 1.5 * u, 0.6))
            c.drawLine(r.left() + 2 * u, r.bottom() - 1.4 * u, r.right() - 2 * u, r.bottom() - 1.4 * u,
                       stroke(shade(colour, 0.6), 1.7 * u, 0.6))


def _vine(c: skia.Canvas, x0: float, y0: float, length: float, depth: float, vertical: bool,
          rng: np.random.Generator, u: float) -> None:
    """A stem that winds along the band, in leaf and in fruit."""
    period = depth * 1.9
    n = max(2, int(round(length / period)))
    period = length / n
    amp = depth * 0.2
    mid = depth / 2

    def at(s: float, off: float = 0.0) -> tuple[float, float]:
        v = mid + math.sin(s / period * math.tau) * amp + off
        return (x0 + v, y0 + s) if vertical else (x0 + s, y0 + v)

    stem = skia.Path()
    steps = n * 24
    for i in range(steps + 1):
        q = at(length * i / steps)
        stem.moveTo(*q) if i == 0 else stem.lineTo(*q)
    c.drawPath(stem, stroke("#17341c", 7.5 * u, 0.9))
    c.drawPath(stem, stroke("#8fc24a", 4.2 * u))

    def leaf(s: float, side: int) -> None:
        bx, by = at(s)
        slope = math.cos(s / period * math.tau) * amp * math.tau / period
        ang = math.atan2(slope, 1.0) + side * rng.uniform(0.75, 1.05)
        if vertical:
            ang = math.pi / 2 - ang
        ln = depth * rng.uniform(0.3, 0.38)
        wd = ln * 0.44
        tx, ty = bx + math.cos(ang) * ln, by + math.sin(ang) * ln
        nx, ny = -math.sin(ang), math.cos(ang)
        mx, my = (bx + tx) / 2, (by + ty) / 2
        p = skia.Path()
        p.moveTo(bx, by)
        p.quadTo(mx + nx * wd, my + ny * wd, tx, ty)
        p.quadTo(mx - nx * wd, my - ny * wd, bx, by)
        p.close()
        green = rng.choice(["#6fb53f", "#8ccf4d", "#5aa23a", "#a3d95c"])
        c.drawPath(p, fill(green))
        half = skia.Path()
        half.moveTo(bx, by)
        half.quadTo(mx - nx * wd, my - ny * wd, tx, ty)
        half.close()
        c.drawPath(half, fill(shade(green, 0.72), 0.7))
        c.drawPath(p, stroke("#17341c", 1.6 * u))
        c.drawLine(bx, by, tx, ty, stroke("#17341c", 1.1 * u, 0.8))

    def berries(s: float, side: int) -> None:
        bx, by = at(s, side * depth * 0.24)
        for dx, dy in ((0, 0), (0.9, 0.25), (0.35, 0.95)):
            r = depth * 0.062
            qx, qy = bx + dx * r * 1.7, by + dy * r * 1.7 * side
            c.drawCircle(qx, qy, r, fill("#ec5f8f"))
            c.drawCircle(qx - r * 0.3, qy - r * 0.3, r * 0.34, fill("#fbd0de", 0.9))
            c.drawCircle(qx, qy, r, stroke("#5a1230", 1.3 * u))

    for i in range(n * 2):
        s = (i + 0.5) * period / 2
        side = 1 if i % 2 else -1
        leaf(s - period * 0.06, side)
        leaf(s + period * 0.1, -side)
        if i % 2 == 0:
            berries(s + period * 0.2, side)


def _rune(c: skia.Canvas, x: float, y: float, h: float, rng: np.random.Generator, ink, w: float) -> float:
    """One glyph of a made-up script, `h` tall, its foot at (x, y). Returns its width."""
    gw = h * rng.uniform(0.42, 0.62)
    paint = stroke(ink, w, cap=skia.Paint.kRound_Cap)
    stem = rng.integers(0, 3)
    xs = [x + gw * 0.5] if stem == 0 else [x + gw * 0.15, x + gw * 0.85] if stem == 1 else [x + gw * 0.5]
    for sx in xs:
        c.drawLine(sx, y, sx, y - h, paint)
    for _ in range(int(rng.integers(1, 3))):
        k = rng.integers(0, 6)
        a, b = y - h * rng.uniform(0.15, 0.85), y - h * rng.uniform(0.15, 0.85)
        if k == 0:
            c.drawLine(x, a, x + gw, b, paint)
        elif k == 1:
            c.drawCircle(x + gw * 0.5, y - h * rng.uniform(0.3, 0.7), gw * 0.26, paint)
        elif k == 2:
            arc = skia.Path()
            arc.moveTo(x, a)
            arc.quadTo(x + gw * 0.5, a - h * 0.35, x + gw, a)
            c.drawPath(arc, paint)
        elif k == 3:
            c.drawLine(x + gw * 0.5, y - h, x + gw, y - h * 0.62, paint)
            c.drawLine(x + gw * 0.5, y - h, x, y - h * 0.62, paint)
        elif k == 4:
            c.drawCircle(x + gw * rng.uniform(0.1, 0.9), a, w * 0.9, fill(ink))
        else:
            c.drawLine(x, a, x + gw, a, paint)
    return gw


def _runes(c: skia.Canvas, x0: float, y0: float, length: float, depth: float, vertical: bool,
           rng: np.random.Generator, u: float) -> None:
    """A line of runes in the College's ink, blue drying to a shimmer, between rules."""
    c.save()
    if vertical:
        # Draw it as a horizontal run and turn it into place.
        c.translate(x0 + depth, y0)
        c.rotate(90)
        x0, y0 = 0.0, 0.0
    ink, shine = "#1d3f9e", "#8fb6ff"
    for d, wd in ((depth * 0.16, 2.6 * u), (depth * 0.84, 2.6 * u)):
        c.drawLine(x0, y0 + d, x0 + length, y0 + d, stroke("#7a5a24", wd))
    h = depth * 0.44
    base = y0 + depth / 2 + h / 2
    x = x0 + depth * 0.3
    while x < x0 + length - depth * 0.6:
        if rng.random() < 0.12:
            # A word break: a lozenge of gold.
            d = skia.Path()
            cx, cy = x + depth * 0.12, y0 + depth / 2
            d.moveTo(cx, cy - depth * 0.1)
            d.lineTo(cx + depth * 0.08, cy)
            d.lineTo(cx, cy + depth * 0.1)
            d.lineTo(cx - depth * 0.08, cy)
            d.close()
            c.drawPath(d, fill(GOLD))
            c.drawPath(d, stroke(INK, 1.2 * u))
            x += depth * 0.3
            continue
        state = rng.bit_generator.state
        gw = _rune(c, x, base, h, rng, shine, 6.2 * u)
        rng.bit_generator.state = state
        _rune(c, x, base, h, rng, ink, 3.4 * u)
        x += gw + depth * 0.16
    c.restore()


def border(p: Painter, style: str) -> None:
    """Paint the border over the edges of the map."""
    sh, u = p.sh, p.u
    W, H = sh.W, sh.H
    b0, b1 = sh.bleed, sh.bleed + sh.band
    rng = np.random.default_rng(p.seed + 77)
    dark = {"brick": "#3b1510", "vine": "#122b22", "runes": "#141d3d"}[style]
    ground = {"brick": "#e9d8b4", "vine": "#1f5236", "runes": "#f1e3bf"}[style]

    L = p.layer()
    c = L.c
    # Everything outside the window, in one piece.
    outer = skia.Path()
    outer.addRect(skia.Rect.MakeWH(W, H))
    inner = skia.Path()
    inner.addRect(skia.Rect.MakeLTRB(sh.inset, sh.inset, W - sh.inset, H - sh.inset))
    frame = skia.Op(outer, inner, skia.kDifference_PathOp)
    c.drawPath(frame, fill(dark))
    band = skia.Op(
        skia.Path().addRect(skia.Rect.MakeLTRB(b0, b0, W - b0, H - b0)),
        skia.Path().addRect(skia.Rect.MakeLTRB(b1, b1, W - b1, H - b1)),
        skia.kDifference_PathOp,
    )
    c.drawPath(band, fill(ground))
    p.lay(L, mottle=0.16, grain=0.05)

    L = p.layer()
    c = L.c
    draw = {"brick": _bricks, "vine": _vine, "runes": _runes}[style]
    c.save()
    c.clipPath(band, True)
    draw(c, b0, b0, W - 2 * b0, sh.band, False, rng, u)                 # top
    draw(c, b0, H - b1, W - 2 * b0, sh.band, False, rng, u)             # bottom
    draw(c, b0, b1, H - 2 * b1, sh.band, True, rng, u)                  # left
    draw(c, W - b1, b1, H - 2 * b1, sh.band, True, rng, u)              # right
    c.restore()
    p.lay(L, mottle=0.14, grain=0.07)

    L = p.layer()
    c = L.c
    # Fillets either side of the band, and the neat line against the map.
    for d, w, colour in (
        (b0, 4.5 * u, INK), (b0 + 7 * u, 5.5 * u, GOLD),
        (b1, 4.5 * u, INK), (b1 + 9 * u, 8 * u, GOLD), (sh.inset - 1.5 * u, 4.5 * u, INK),
    ):
        c.drawRect(skia.Rect.MakeLTRB(d, d, W - d, H - d), stroke(colour, w, jitter=0.5 * u, seed=int(d)))

    # Medallions: the four corners, and the middle of each short side.
    mid = b0 + sh.band / 2 + 4 * u
    r = sh.band * 0.74
    spots = [(mid, mid), (W - mid, mid), (W - mid, H - mid), (mid, H - mid)]
    if W > H:
        spots[1:1] = []
        spots += [(mid, H / 2), (W - mid, H / 2)]
    else:
        spots += [(W / 2, mid), (W / 2, H - mid)]
    order = [0, 1, 2, 3, 4, 5]
    for i, (mx, my) in enumerate(spots):
        c.drawCircle(mx + 3 * u, my + 4 * u, r * 1.04, soft(fill("#000000", 0.45), 5 * u))
        c.drawCircle(mx, my, r, fill(GOLD))
        c.drawCircle(mx, my, r, stroke(INK, 4 * u))
        c.drawCircle(mx, my, r * 0.86, fill(GOLD_DARK))
        c.drawCircle(mx, my, r * 0.8, fill("#1d3557" if style == "brick" else "#f6ebc8"))
        c.drawCircle(mx, my, r * 0.8, stroke(INK, 3 * u))
        if style in ("brick", "runes"):
            c.drawCircle(mx, my, r * 0.8, fill("#f6ebc8"))
            c.drawCircle(mx, my, r * 0.8, stroke(INK, 3 * u))
        # Beading round the rim.
        for k in range(20):
            a = k * math.tau / 20
            c.drawCircle(mx + math.cos(a) * r * 0.93, my + math.sin(a) * r * 0.93, 3.2 * u, fill("#fff1b8"))
        EMBLEMS[order[i % len(EMBLEMS)]](c, mx, my, r * 0.6)
    p.lay(L, mottle=0.08, grain=0.04)


# ------------------------------------------------------------------- plates --

def plate_path(x: float, y: float, w: float, h: float, notch: float) -> skia.Path:
    """A panel with scooped corners — the standard cartouche silhouette."""
    p = skia.Path()
    p.moveTo(x + notch, y)
    p.lineTo(x + w - notch, y)
    p.quadTo(x + w - notch, y + notch, x + w, y + notch)
    p.lineTo(x + w, y + h - notch)
    p.quadTo(x + w - notch, y + h - notch, x + w - notch, y + h)
    p.lineTo(x + notch, y + h)
    p.quadTo(x + notch, y + h - notch, x, y + h - notch)
    p.lineTo(x, y + notch)
    p.quadTo(x + notch, y + notch, x + notch, y)
    p.close()
    return p


def plate(p: Painter, x: float, y: float, w: float, h: float, notch: float | None = None,
          tint="#fbf0cf") -> None:
    """Paint a parchment panel and reserve its ground against labels."""
    u = p.u
    notch = 26 * u if notch is None else notch
    L = p.layer()
    c = L.c
    shape = plate_path(x, y, w, h, notch)
    c.save()
    c.translate(5 * u, 7 * u)
    c.drawPath(shape, soft(fill("#1a0f08", 0.42), 7 * u))
    c.restore()
    c.drawPath(shape, fill(tint))
    p.lay(L, mottle=0.1, wet=0.25, wet_sigma=10, grain=0.05)
    L = p.layer()
    c = L.c
    c.drawPath(shape, stroke(INK, 5 * u, jitter=0.5 * u))
    c.drawPath(plate_path(x + 11 * u, y + 11 * u, w - 22 * u, h - 22 * u, notch * 0.8),
               stroke(GOLD_DARK, 2.6 * u))
    c.drawPath(plate_path(x + 17 * u, y + 17 * u, w - 34 * u, h - 34 * u, notch * 0.7),
               stroke(INK, 1.5 * u))
    p.lay(L, grain=0.04)
    p.labels.claim((x - 8 * u, y - 8 * u, x + w + 8 * u, y + h + 14 * u))


def title_plate(p: Painter, x: float, y: float, w: float, title: str, subtitle: str,
                size: float = 118, lines: list[str] | None = None) -> float:
    """The cartouche. Returns its height."""
    u = p.u
    rows = lines or [title]
    f = font(F_TITLE, size * u)
    tracking = 5 * u
    # Shrink to fit rather than let a long name touch the frame.
    widest = max(text_width(t.upper(), f, tracking) for t in rows)
    if widest > w - 110 * u:
        size *= (w - 110 * u) / widest
        f = font(F_TITLE, size * u)
    fs = font(F_ITALIC, 38 * u)
    sub_rows = _wrap(subtitle, fs, w - 120 * u)
    h = 62 * u + len(rows) * size * u * 1.0 + 26 * u + len(sub_rows) * 46 * u + 30 * u
    plate(p, x, y, w, h, notch=34 * u)
    c = p.letters.c
    cy = y + 62 * u + size * u * 0.68
    for t in rows:
        draw_text(c, t.upper(), x + w / 2, cy, f, colour="#3a1208", halo=None, tracking=tracking)
        cy += size * u * 1.0
    # A rule with a diamond in it.
    ry = cy - size * u * 0.56
    c.drawLine(x + 90 * u, ry, x + w / 2 - 20 * u, ry, stroke(INK, 2 * u))
    c.drawLine(x + w / 2 + 20 * u, ry, x + w - 90 * u, ry, stroke(INK, 2 * u))
    d = skia.Path()
    d.moveTo(x + w / 2, ry - 10 * u)
    d.lineTo(x + w / 2 + 12 * u, ry)
    d.lineTo(x + w / 2, ry + 10 * u)
    d.lineTo(x + w / 2 - 12 * u, ry)
    d.close()
    c.drawPath(d, fill("#c0392b"))
    c.drawPath(d, stroke(INK, 1.5 * u))
    sy = ry + 50 * u
    for t in sub_rows:
        draw_text(c, t, x + w / 2, sy, fs, colour=INK, halo=None)
        sy += 46 * u
    return h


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


def scale_bar(p: Painter, x: float, y: float, metres: float, label: str, parts: int = 4,
              walk: tuple[float, str] | None = None) -> None:
    """A chequered scale. `walk` adds a second bar in a unit people use."""
    u = p.u
    c = p.letters.c
    length = metres * p.sh.s
    seg = length / parts
    h = 15 * u
    for i in range(parts):
        r = skia.Rect.MakeXYWH(x + seg * i, y, seg, h)
        c.drawRect(r, fill(INK if i % 2 == 0 else "#fbf0cf"))
    c.drawRect(skia.Rect.MakeXYWH(x, y, length, h), stroke(INK, 2.4 * u))
    fn = font(F_BOLD, 34 * u)
    unit = 1000 if metres >= 2000 else 1
    for i in range(parts + 1):
        v = metres / parts * i / unit
        c.drawLine(x + seg * i, y - 7 * u, x + seg * i, y, stroke(INK, 2.2 * u))
        draw_text(c, f"{v:g}", x + seg * i, y - 14 * u, fn, halo=None)
    draw_text(c, label, x + length + 16 * u, y + h * 0.95, font(F_BOLD_ITALIC, 34 * u), halo=None, align="left")
    if walk:
        wy = y + 62 * u
        wl = walk[0] * p.sh.s
        c.drawLine(x, wy, x + wl, wy, stroke(INK, 3 * u, dash=(14 * u, 9 * u)))
        for ex in (x, x + wl):
            c.drawLine(ex, wy - 9 * u, ex, wy + 9 * u, stroke(INK, 3 * u))
        draw_text(c, walk[1], x + wl / 2, wy + 40 * u, font(F_BOLD_ITALIC, 33 * u), halo=None)


def rose(p: Painter, x: float, y: float, r: float) -> None:
    L = p.layer()
    L.c.drawCircle(x + 5 * p.u, y + 7 * p.u, r * 1.05, soft(fill("#1a0f08", 0.4), 8 * p.u))
    compass(L.c, x, y, r)
    p.lay(L, mottle=0.08, grain=0.05)
    draw_text(p.letters.c, "N", x, y - r * 1.13, font(F_TITLE, r * 0.34), colour=INK,
              halo=PAPER_LIGHT, halo_w=r * 0.1)
    p.labels.claim((x - r * 1.15, y - r * 1.5, x + r * 1.15, y + r * 1.15))


__all__ = ["border", "plate", "title_plate", "scale_bar", "rose", "GOLD", "GOLD_DARK", "col"]
