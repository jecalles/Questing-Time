"""Hand-drawn symbols: trees, houses, towers, ships, and the rest.

Each is a few strokes, drawn the way a cartographer's pen would abbreviate the
thing: a fill, a darker side away from the light, a lighter one toward it, and
an ink line that is heavier on the shadow side. The light is from the
north-west throughout, as it is for the relief.
"""

from __future__ import annotations

import math

import numpy as np
import skia

from .common import INK, col, fill, mix, shade, soft, stroke


def blob(cx: float, cy: float, r: float, rng: np.random.Generator, lobes: int = 7,
         wobble: float = 0.16) -> skia.Path:
    """A lumpy closed curve: a tree crown, a bush, a cloud of spray."""
    pts = []
    start = rng.uniform(0, math.tau)
    for i in range(lobes):
        a = start + i / lobes * math.tau
        rr = r * (1 + rng.uniform(-wobble, wobble))
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
    p = skia.Path()
    n = len(pts)
    p.moveTo((pts[-1][0] + pts[0][0]) / 2, (pts[-1][1] + pts[0][1]) / 2)
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]
        p.quadTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    p.close()
    return p


def tree(c: skia.Canvas, x: float, y: float, r: float, rng: np.random.Generator,
         green="#3f8f3a", ink_w: float = 1.3) -> None:
    """A broadleaf crown seen from above and a little to the south."""
    # Cast shadow, down and to the right.
    c.drawPath(blob(x + r * 0.34, y + r * 0.42, r * 0.95, rng), fill("#1c2a14", 0.30))
    crown = blob(x, y, r, rng)
    c.drawPath(crown, fill(green))
    c.save()
    c.clipPath(crown, True)
    c.drawCircle(x + r * 0.42, y + r * 0.46, r * 0.9, fill(shade(green, 0.66), 0.75))
    c.drawCircle(x - r * 0.34, y - r * 0.38, r * 0.5, fill(shade(green, 1.42), 0.8))
    c.restore()
    c.drawPath(crown, stroke(shade(green, 0.34), ink_w, 0.9))


CANDY = ("#f27bb4", "#ff9fcd", "#9fe3c6", "#ffe07a", "#c9a2ef", "#ff8f7a", "#8fd3ff")


def candy_tree(c: skia.Canvas, x: float, y: float, r: float, rng: np.random.Generator,
               ink_w: float = 1.3) -> None:
    """A tree in a Munchkin candy forest: a lollipop crown with a swirl, or a
    gumdrop, on a striped stick. Seen from a little to the south, like `tree`."""
    colour = CANDY[int(rng.integers(len(CANDY)))]
    # The stick, red and white, below the crown.
    stick = skia.Rect.MakeXYWH(x - r * 0.12, y, r * 0.24, r * 0.95)
    c.drawRect(stick, fill("#fbf3e4"))
    for k in range(3):
        c.drawLine(x - r * 0.12, y + r * (0.18 + k * 0.3), x + r * 0.12, y + r * (0.05 + k * 0.3),
                   stroke("#e2453c", r * 0.1, cap=skia.Paint.kButt_Cap))
    c.drawRect(stick, stroke(INK, ink_w * 0.8, 0.9))
    c.drawCircle(x + r * 0.3, y + r * 0.36, r * 0.92, fill("#3a1a2a", 0.25))
    if rng.random() < 0.6:
        c.drawCircle(x, y, r, fill(colour))
        # The swirl: an Archimedean spiral in white.
        sp = skia.Path()
        turns = 2.2
        n = 40
        for i in range(n + 1):
            t = i / n
            a = t * turns * math.tau + rng.uniform(0, 0.2)
            rr = r * 0.86 * t
            q = (x + math.cos(a) * rr, y + math.sin(a) * rr)
            sp.moveTo(*q) if i == 0 else sp.lineTo(*q)
        c.drawPath(sp, stroke("#fffaf2", r * 0.2, 0.9))
        c.drawCircle(x, y, r, stroke(INK, ink_w))
    else:
        drop = skia.Path()
        drop.moveTo(x - r, y + r * 0.45)
        drop.quadTo(x - r * 1.02, y - r * 0.95, x, y - r * 0.98)
        drop.quadTo(x + r * 1.02, y - r * 0.95, x + r, y + r * 0.45)
        drop.close()
        c.drawPath(drop, fill(colour))
        c.drawCircle(x - r * 0.34, y - r * 0.4, r * 0.26, fill("#ffffff", 0.75))
        for _ in range(5):
            c.drawCircle(x + rng.uniform(-0.6, 0.6) * r, y + rng.uniform(-0.5, 0.3) * r, r * 0.07,
                         fill("#ffffff", 0.9))
        c.drawPath(drop, stroke(INK, ink_w))


def goose(c: skia.Canvas, x: float, y: float, s: float, facing: int = 1) -> None:
    """A giant goose, standing. (x, y) is between its feet; `s` is its height.
    Eleven to fourteen feet tall, with a serrated bill."""
    c.save()
    c.translate(x, y)
    c.scale(facing * s, s)
    ink = stroke(INK, 0.045)
    for dx in (-0.1, 0.08):
        c.drawLine(dx, -0.2, dx, 0.0, stroke("#d9741a", 0.055))
        c.drawLine(dx, 0.0, dx + 0.1, 0.0, stroke("#d9741a", 0.055))
    body = skia.Path()
    body.moveTo(-0.56, -0.5)
    body.quadTo(-0.36, -0.12, 0.04, -0.16)
    body.quadTo(0.34, -0.2, 0.3, -0.48)
    body.quadTo(0.2, -0.66, 0.3, -0.84)
    body.quadTo(0.36, -1.02, 0.2, -1.02)
    body.quadTo(0.04, -1.0, 0.09, -0.8)
    body.quadTo(0.14, -0.62, -0.06, -0.56)
    body.quadTo(-0.3, -0.52, -0.56, -0.5)
    body.close()
    c.drawPath(body, fill("#fbf7ea"))
    c.drawPath(body, ink)
    wing = skia.Path()
    wing.moveTo(-0.46, -0.46)
    wing.quadTo(-0.1, -0.56, 0.14, -0.42)
    wing.quadTo(-0.06, -0.24, -0.46, -0.46)
    wing.close()
    c.drawPath(wing, fill("#b9b3a4"))
    c.drawPath(wing, stroke(INK, 0.03))
    bill = skia.Path()
    bill.moveTo(0.29, -0.99)
    for bx, by in ((0.55, -0.9), (0.48, -0.88), (0.45, -0.85), (0.4, -0.87), (0.36, -0.83), (0.3, -0.86)):
        bill.lineTo(bx, by)
    bill.close()
    c.drawPath(bill, fill("#ee8a1c"))
    c.drawPath(bill, stroke(INK, 0.026))
    c.drawCircle(0.22, -0.94, 0.026, fill(INK))
    c.restore()


def house(c: skia.Canvas, x: float, y: float, w: float, h: float, roof="#c8402f",
          wall="#f1dfb4", ink_w: float = 1.2, gable: bool = True) -> None:
    """A cottage in elevation. (x, y) is the middle of its foot."""
    wall_h = h * 0.48
    c.drawRect(skia.Rect.MakeXYWH(x - w / 2, y - wall_h, w, wall_h), fill(wall))
    c.drawRect(skia.Rect.MakeXYWH(x, y - wall_h, w / 2, wall_h), fill(shade(wall, 0.8), 0.7))
    r = skia.Path()
    if gable:
        r.moveTo(x - w * 0.6, y - wall_h)
        r.lineTo(x, y - h)
        r.lineTo(x + w * 0.6, y - wall_h)
    else:
        r.moveTo(x - w * 0.6, y - wall_h)
        r.lineTo(x - w * 0.36, y - h)
        r.lineTo(x + w * 0.36, y - h)
        r.lineTo(x + w * 0.6, y - wall_h)
    r.close()
    c.drawPath(r, fill(roof))
    out = skia.Path()
    out.addRect(skia.Rect.MakeXYWH(x - w / 2, y - wall_h, w, wall_h))
    c.drawPath(out, stroke(INK, ink_w))
    c.drawPath(r, stroke(INK, ink_w))


def hamlet(c: skia.Canvas, x: float, y: float, s: float, rng: np.random.Generator,
           n: int = 3, roof="#c8402f") -> None:
    """A knot of cottages. `s` is the width of one."""
    spots = [(-0.75, 0.1), (0.7, 0.2), (0.0, -0.45), (-1.3, -0.35), (1.35, -0.3), (0.1, 0.62)][:n]
    for dx, dy in sorted(spots, key=lambda q: q[1]):
        k = rng.uniform(0.85, 1.12)
        house(c, x + dx * s, y + dy * s + s * 0.5, s * k, s * 1.05 * k,
              roof=shade(roof, rng.uniform(0.86, 1.1)), gable=rng.random() < 0.7,
              ink_w=max(0.9, s * 0.075))


def town(c: skia.Canvas, x: float, y: float, s: float, rng: np.random.Generator,
         roof="#c8402f") -> None:
    """A market town: a hamlet, and a tower to see it by."""
    hamlet(c, x, y, s, rng, n=6, roof=roof)
    tower(c, x + s * 0.15, y + s * 0.25, s * 0.62, s * 2.0, roof="#3f5fa8")


def tower(c: skia.Canvas, x: float, y: float, w: float, h: float, wall="#e9dcc0",
          roof="#3f5fa8", ink_w: float = 1.2, flag: str | None = None) -> None:
    """A tower in elevation with a pointed roof. (x, y) is the middle of its foot."""
    body_h = h * 0.62
    c.drawRect(skia.Rect.MakeXYWH(x - w / 2, y - body_h, w, body_h), fill(wall))
    c.drawRect(skia.Rect.MakeXYWH(x, y - body_h, w / 2, body_h), fill(shade(wall, 0.76), 0.75))
    cone = skia.Path()
    cone.moveTo(x - w * 0.68, y - body_h)
    cone.lineTo(x, y - h)
    cone.lineTo(x + w * 0.68, y - body_h)
    cone.close()
    c.drawPath(cone, fill(roof))
    half = skia.Path()
    half.moveTo(x, y - body_h)
    half.lineTo(x, y - h)
    half.lineTo(x + w * 0.68, y - body_h)
    half.close()
    c.drawPath(half, fill(shade(roof, 0.68), 0.7))
    box = skia.Path()
    box.addRect(skia.Rect.MakeXYWH(x - w / 2, y - body_h, w, body_h))
    c.drawPath(box, stroke(INK, ink_w))
    c.drawPath(cone, stroke(INK, ink_w))
    if flag:
        c.drawLine(x, y - h, x, y - h - w * 0.9, stroke(INK, ink_w))
        f = skia.Path()
        f.moveTo(x, y - h - w * 0.9)
        f.lineTo(x + w * 0.95, y - h - w * 0.68)
        f.lineTo(x, y - h - w * 0.42)
        f.close()
        c.drawPath(f, fill(flag))
        c.drawPath(f, stroke(INK, ink_w * 0.8))


def castle(c: skia.Canvas, x: float, y: float, s: float) -> None:
    """The Castle as a mark on a small-scale map: gaudy, and it should be."""
    tower(c, x - s * 0.62, y, s * 0.42, s * 1.25, wall="#efe3c8", roof="#7a3fa8")
    tower(c, x + s * 0.62, y, s * 0.42, s * 1.25, wall="#efe3c8", roof="#7a3fa8")
    c.drawRect(skia.Rect.MakeXYWH(x - s * 0.62, y - s * 0.6, s * 1.24, s * 0.6), fill("#e9dcc0"))
    wall = skia.Path()
    wall.addRect(skia.Rect.MakeXYWH(x - s * 0.62, y - s * 0.6, s * 1.24, s * 0.6))
    c.drawPath(wall, stroke(INK, max(1.0, s * 0.05)))
    tower(c, x, y, s * 0.56, s * 1.9, wall="#f3e8cf", roof="#e0a82a", flag="#d8312c",
          ink_w=max(1.0, s * 0.05))


def marsh(c: skia.Canvas, x: float, y: float, s: float, rng: np.random.Generator,
          colour="#2f6d5c") -> None:
    """Bog: a short water line with reeds standing in it."""
    c.drawLine(x - s, y, x + s, y, stroke(colour, max(1.0, s * 0.16), 0.9))
    for i in range(3):
        dx = (i - 1) * s * 0.5 + rng.uniform(-0.1, 0.1) * s
        c.drawLine(x + dx, y, x + dx + rng.uniform(-0.18, 0.18) * s, y - s * rng.uniform(0.55, 0.95),
                   stroke(colour, max(0.9, s * 0.13), 0.9))


def sparkle(c: skia.Canvas, x: float, y: float, r: float, colour="#ffffff", a: float = 0.95) -> None:
    """A four-pointed glint."""
    p = skia.Path()
    k = 0.22
    for i in range(8):
        ang = i * math.tau / 8 - math.pi / 2
        rr = r if i % 2 == 0 else r * k
        q = (x + math.cos(ang) * rr, y + math.sin(ang) * rr)
        p.moveTo(*q) if i == 0 else p.lineTo(*q)
    p.close()
    c.drawPath(p, soft(fill(colour, a * 0.5), r * 0.35))
    c.drawPath(p, fill(colour, a))


def waves(c: skia.Canvas, x: float, y: float, w: float, colour="#eaf6f4", a: float = 0.7,
          width: float = 1.6) -> None:
    """Two little swells: the open-water mark."""
    p = skia.Path()
    p.moveTo(x - w, y)
    p.quadTo(x - w * 0.5, y - w * 0.42, x, y)
    p.quadTo(x + w * 0.5, y - w * 0.42, x + w, y)
    c.drawPath(p, stroke(colour, width, a))


def ship(c: skia.Canvas, x: float, y: float, s: float) -> None:
    """A small sailing boat, for the coast's fishing and whaling."""
    hull = skia.Path()
    hull.moveTo(x - s, y - s * 0.12)
    hull.quadTo(x - s * 0.6, y + s * 0.42, x, y + s * 0.42)
    hull.quadTo(x + s * 0.7, y + s * 0.42, x + s * 1.1, y - s * 0.2)
    hull.close()
    c.drawPath(hull, fill("#8a5a2c"))
    c.drawPath(hull, stroke(INK, max(1.0, s * 0.07)))
    c.drawLine(x, y - s * 0.1, x, y - s * 1.5, stroke(INK, max(1.0, s * 0.07)))
    sail = skia.Path()
    sail.moveTo(x + s * 0.08, y - s * 1.42)
    sail.quadTo(x + s * 0.95, y - s * 0.85, x + s * 0.08, y - s * 0.24)
    sail.close()
    c.drawPath(sail, fill("#fbf3dc"))
    c.drawPath(sail, stroke(INK, max(1.0, s * 0.06)))
    jib = skia.Path()
    jib.moveTo(x - s * 0.08, y - s * 1.3)
    jib.lineTo(x - s * 0.75, y - s * 0.26)
    jib.lineTo(x - s * 0.08, y - s * 0.26)
    jib.close()
    c.drawPath(jib, fill("#f0e2bd"))
    c.drawPath(jib, stroke(INK, max(1.0, s * 0.06)))
    pen = skia.Path()
    pen.moveTo(x, y - s * 1.5)
    pen.lineTo(x + s * 0.45, y - s * 1.62)
    pen.lineTo(x, y - s * 1.74)
    c.drawPath(pen, fill("#d8312c"))
    waves(c, x - s * 0.1, y + s * 0.66, s * 0.6, width=max(1.0, s * 0.07))


def whale(c: skia.Canvas, x: float, y: float, s: float) -> None:
    """A whale's back and tail breaking the surface. The coast goes whaling."""
    back = skia.Path()
    back.moveTo(x - s, y)
    back.quadTo(x - s * 0.2, y - s * 0.72, x + s * 0.8, y)
    back.close()
    c.drawPath(back, fill("#3a5a78"))
    c.drawPath(back, stroke(INK, max(1.0, s * 0.06)))
    tail = skia.Path()
    tail.moveTo(x + s * 1.3, y)
    tail.quadTo(x + s * 1.38, y - s * 0.5, x + s * 1.05, y - s * 0.78)
    tail.quadTo(x + s * 1.42, y - s * 0.62, x + s * 1.5, y - s * 0.86)
    tail.quadTo(x + s * 1.62, y - s * 0.62, x + s * 1.95, y - s * 0.74)
    tail.quadTo(x + s * 1.62, y - s * 0.46, x + s * 1.62, y)
    tail.close()
    c.drawPath(tail, fill("#3a5a78"))
    c.drawPath(tail, stroke(INK, max(1.0, s * 0.06)))
    spout = skia.Path()
    spout.moveTo(x - s * 0.5, y - s * 0.5)
    spout.quadTo(x - s * 0.62, y - s * 1.1, x - s * 0.95, y - s * 1.2)
    spout.moveTo(x - s * 0.5, y - s * 0.5)
    spout.quadTo(x - s * 0.44, y - s * 1.15, x - s * 0.15, y - s * 1.28)
    c.drawPath(spout, stroke("#f2fbfa", max(1.2, s * 0.09), 0.95))
    waves(c, x - s * 1.25, y + s * 0.2, s * 0.5, width=max(1.0, s * 0.07))
    waves(c, x + s * 2.3, y + s * 0.15, s * 0.45, width=max(1.0, s * 0.07))


def compass(c: skia.Canvas, x: float, y: float, r: float, f_n: skia.Font | None = None) -> None:
    """A sixteen-point rose."""
    c.drawCircle(x, y, r * 1.02, fill("#fbf1d2", 0.9))
    c.drawCircle(x, y, r * 1.02, stroke(INK, max(1.2, r * 0.022)))
    c.drawCircle(x, y, r * 0.86, stroke(INK, max(1.0, r * 0.012)))
    for i in range(32):
        a = i * math.tau / 32
        r0 = r * (0.86 if i % 2 == 0 else 0.93)
        c.drawLine(x + math.cos(a) * r0, y + math.sin(a) * r0, x + math.cos(a) * r * 1.02,
                   y + math.sin(a) * r * 1.02, stroke(INK, max(0.9, r * 0.012)))

    def points(count: int, length: float, width: float, turn: float, light, dark) -> None:
        for i in range(count):
            a = turn + i * math.tau / count - math.pi / 2
            tip = (x + math.cos(a) * length, y + math.sin(a) * length)
            l = (x + math.cos(a - math.pi / 2) * width, y + math.sin(a - math.pi / 2) * width)
            rr = (x + math.cos(a + math.pi / 2) * width, y + math.sin(a + math.pi / 2) * width)
            for side, shadec in ((l, light), (rr, dark)):
                p = skia.Path()
                p.moveTo(x, y)
                p.lineTo(*side)
                p.lineTo(*tip)
                p.close()
                c.drawPath(p, fill(shadec))
                c.drawPath(p, stroke(INK, max(0.9, r * 0.012)))

    points(8, r * 0.5, r * 0.07, math.tau / 16, "#e9c46a", "#b9832a")
    points(4, r * 0.7, r * 0.1, math.tau / 8, "#3f8f8a", "#1f5a60")
    points(4, r * 0.98, r * 0.13, 0.0, "#d8412c", "#8c1f18")
    c.drawCircle(x, y, r * 0.09, fill("#e9c46a"))
    c.drawCircle(x, y, r * 0.09, stroke(INK, max(1.0, r * 0.014)))
    if f_n is not None:
        from .painter import draw_text
        draw_text(c, "N", x, y - r * 1.12, f_n, halo_w=f_n.getSize() * 0.3)


# ------------------------------------------------------------------ emblems --
#
# One for each of the party, for the medallions in the border. They are small,
# and drawn to be read as a shape first and a thing second.

def emblem_moth(c: skia.Canvas, x: float, y: float, r: float) -> None:
    """Bob's moth, under the Moon that answers him."""
    moon = skia.Path()
    moon.addCircle(x + r * 0.34, y - r * 0.42, r * 0.34)
    cut = skia.Path()
    cut.addCircle(x + r * 0.5, y - r * 0.5, r * 0.3)
    c.drawPath(skia.Op(moon, cut, skia.kDifference_PathOp), fill("#f3ecd0"))
    for sx in (-1, 1):
        w = skia.Path()
        w.moveTo(x, y + r * 0.05)
        w.quadTo(x + sx * r * 0.85, y - r * 0.55, x + sx * r * 0.78, y + r * 0.1)
        w.quadTo(x + sx * r * 0.5, y + r * 0.3, x, y + r * 0.2)
        w.close()
        c.drawPath(w, fill("#d9d3c2"))
        c.drawPath(w, stroke(INK, max(1.0, r * 0.05)))
        lo = skia.Path()
        lo.moveTo(x, y + r * 0.18)
        lo.quadTo(x + sx * r * 0.62, y + r * 0.34, x + sx * r * 0.4, y + r * 0.7)
        lo.quadTo(x + sx * r * 0.14, y + r * 0.6, x, y + r * 0.36)
        lo.close()
        c.drawPath(lo, fill("#b9b29c"))
        c.drawPath(lo, stroke(INK, max(1.0, r * 0.05)))
        c.drawCircle(x + sx * r * 0.48, y - r * 0.08, r * 0.09, fill("#5a4a3a"))
    c.drawOval(skia.Rect.MakeXYWH(x - r * 0.08, y - r * 0.12, r * 0.16, r * 0.62), fill("#5a4a3a"))


def emblem_mushroom(c: skia.Canvas, x: float, y: float, r: float) -> None:
    """Iter's: a red cap, for the Red Lady."""
    stem = skia.Path()
    stem.moveTo(x - r * 0.2, y - r * 0.05)
    stem.quadTo(x - r * 0.3, y + r * 0.5, x - r * 0.26, y + r * 0.72)
    stem.lineTo(x + r * 0.26, y + r * 0.72)
    stem.quadTo(x + r * 0.3, y + r * 0.5, x + r * 0.2, y - r * 0.05)
    stem.close()
    c.drawPath(stem, fill("#f3e6c8"))
    c.drawPath(stem, stroke(INK, max(1.0, r * 0.05)))
    cap = skia.Path()
    cap.moveTo(x - r * 0.82, y + r * 0.02)
    cap.quadTo(x - r * 0.78, y - r * 0.78, x, y - r * 0.8)
    cap.quadTo(x + r * 0.78, y - r * 0.78, x + r * 0.82, y + r * 0.02)
    cap.quadTo(x, y - r * 0.16, x - r * 0.82, y + r * 0.02)
    cap.close()
    c.drawPath(cap, fill("#d8312c"))
    c.drawPath(cap, stroke(INK, max(1.0, r * 0.05)))
    for dx, dy, k in ((-0.38, -0.36, 0.13), (0.1, -0.52, 0.15), (0.46, -0.28, 0.1), (-0.08, -0.18, 0.08)):
        c.drawCircle(x + dx * r, y + dy * r, r * k, fill("#fbf3dc"))


def emblem_acorn(c: skia.Canvas, x: float, y: float, r: float) -> None:
    """Lark's, by way of five squirrels."""
    nut = skia.Path()
    nut.moveTo(x - r * 0.46, y - r * 0.12)
    nut.quadTo(x - r * 0.5, y + r * 0.6, x, y + r * 0.82)
    nut.quadTo(x + r * 0.5, y + r * 0.6, x + r * 0.46, y - r * 0.12)
    nut.close()
    c.drawPath(nut, fill("#c98a3c"))
    c.drawPath(nut, stroke(INK, max(1.0, r * 0.05)))
    cup = skia.Path()
    cup.moveTo(x - r * 0.58, y - r * 0.08)
    cup.quadTo(x - r * 0.6, y - r * 0.62, x, y - r * 0.64)
    cup.quadTo(x + r * 0.6, y - r * 0.62, x + r * 0.58, y - r * 0.08)
    cup.close()
    c.drawPath(cup, fill("#7a4a22"))
    c.drawPath(cup, stroke(INK, max(1.0, r * 0.05)))
    c.drawLine(x, y - r * 0.64, x + r * 0.12, y - r * 0.9, stroke(INK, max(1.2, r * 0.07)))
    leaf = skia.Path()
    leaf.moveTo(x + r * 0.12, y - r * 0.84)
    leaf.quadTo(x + r * 0.66, y - r * 1.0, x + r * 0.78, y - r * 0.52)
    leaf.quadTo(x + r * 0.36, y - r * 0.5, x + r * 0.12, y - r * 0.84)
    c.drawPath(leaf, fill("#4f9a3c"))
    c.drawPath(leaf, stroke(INK, max(0.9, r * 0.04)))


def emblem_lens(c: skia.Canvas, x: float, y: float, r: float) -> None:
    """Alistrassa's: a cut lens, lit."""
    c.drawCircle(x, y, r * 0.66, fill("#8fd0e0"))
    c.drawCircle(x - r * 0.2, y - r * 0.2, r * 0.3, fill("#e6f7fa", 0.8))
    c.drawCircle(x, y, r * 0.66, stroke("#b9832a", max(2.0, r * 0.13)))
    c.drawCircle(x, y, r * 0.73, stroke(INK, max(1.0, r * 0.04)))
    c.drawCircle(x, y, r * 0.59, stroke(INK, max(1.0, r * 0.04)))
    for i in range(6):
        a = i * math.tau / 6 + 0.26
        c.drawLine(x, y, x + math.cos(a) * r * 0.5, y + math.sin(a) * r * 0.5,
                   stroke("#1f5a80", max(1.0, r * 0.045)))
    for i in range(8):
        a = i * math.tau / 8
        c.drawLine(x + math.cos(a) * r * 0.82, y + math.sin(a) * r * 0.82,
                   x + math.cos(a) * r * 0.98, y + math.sin(a) * r * 0.98,
                   stroke("#f2c84b", max(1.4, r * 0.07)))


def emblem_shield(c: skia.Canvas, x: float, y: float, r: float) -> None:
    """Pudge's: armour with spines, built to swallow magic."""
    sh = skia.Path()
    sh.moveTo(x - r * 0.62, y - r * 0.62)
    sh.lineTo(x + r * 0.62, y - r * 0.62)
    sh.quadTo(x + r * 0.68, y + r * 0.3, x, y + r * 0.86)
    sh.quadTo(x - r * 0.68, y + r * 0.3, x - r * 0.62, y - r * 0.62)
    sh.close()
    for a in (-2.5, -1.9, -1.25, -0.64):
        tip = (x + math.cos(a) * r * 1.0, y - r * 0.5 + math.sin(a) * r * 0.5)
        spine = skia.Path()
        spine.moveTo(x + math.cos(a - 0.2) * r * 0.55, y - r * 0.62)
        spine.lineTo(*tip)
        spine.lineTo(x + math.cos(a + 0.2) * r * 0.55, y - r * 0.62)
        spine.close()
        c.drawPath(spine, fill("#5d6672"))
        c.drawPath(spine, stroke(INK, max(0.9, r * 0.04)))
    c.drawPath(sh, fill("#7f8a98"))
    c.save()
    c.clipPath(sh, True)
    c.drawRect(skia.Rect.MakeXYWH(x, y - r, r, r * 2), fill("#5d6672", 0.7))
    c.restore()
    c.drawPath(sh, stroke(INK, max(1.0, r * 0.05)))
    c.drawCircle(x, y - r * 0.05, r * 0.2, fill("#3a4250"))
    c.drawCircle(x, y - r * 0.05, r * 0.2, stroke(INK, max(0.9, r * 0.04)))


def emblem_flame(c: skia.Canvas, x: float, y: float, r: float) -> None:
    """Ember's: a spanner, and what she does with powder and copper wire."""
    c.save()
    c.rotate(-38, x, y)
    c.drawRect(skia.Rect.MakeXYWH(x - r * 0.09, y - r * 0.6, r * 0.18, r * 1.35), fill("#8b96a3"))
    jaw = skia.Path()
    jaw.addCircle(x, y - r * 0.66, r * 0.26)
    notch = skia.Path()
    notch.addRect(skia.Rect.MakeXYWH(x - r * 0.1, y - r * 1.0, r * 0.2, r * 0.36))
    j = skia.Op(jaw, notch, skia.kDifference_PathOp)
    c.drawPath(j, fill("#8b96a3"))
    c.drawPath(j, stroke(INK, max(0.9, r * 0.04)))
    handle = skia.Path()
    handle.addRect(skia.Rect.MakeXYWH(x - r * 0.09, y - r * 0.44, r * 0.18, r * 1.19))
    c.drawPath(handle, stroke(INK, max(0.9, r * 0.04)))
    c.restore()
    fl = skia.Path()
    fl.moveTo(x + r * 0.2, y + r * 0.78)
    fl.quadTo(x - r * 0.4, y + r * 0.5, x - r * 0.06, y - r * 0.1)
    fl.quadTo(x + r * 0.02, y + r * 0.2, x + r * 0.22, y + r * 0.05)
    fl.quadTo(x + r * 0.1, y - r * 0.5, x + r * 0.46, y - r * 0.82)
    fl.quadTo(x + r * 0.42, y - r * 0.3, x + r * 0.74, y + r * 0.1)
    fl.quadTo(x + r * 0.92, y + r * 0.55, x + r * 0.2, y + r * 0.78)
    fl.close()
    c.drawPath(fl, fill("#f08a24"))
    c.drawPath(fl, stroke(INK, max(1.0, r * 0.05)))
    inner = skia.Path()
    inner.moveTo(x + r * 0.26, y + r * 0.7)
    inner.quadTo(x - r * 0.02, y + r * 0.46, x + r * 0.24, y + r * 0.22)
    inner.quadTo(x + r * 0.34, y - r * 0.1, x + r * 0.44, y - r * 0.26)
    inner.quadTo(x + r * 0.66, y + r * 0.4, x + r * 0.26, y + r * 0.7)
    inner.close()
    c.drawPath(inner, fill("#fbd94a"))


EMBLEMS = [emblem_moth, emblem_mushroom, emblem_acorn, emblem_lens, emblem_shield, emblem_flame]

__all__ = [
    "blob", "tree", "fir", "house", "hamlet", "town", "tower", "castle", "marsh", "sparkle",
    "waves", "ship", "whale", "compass", "EMBLEMS", "mix", "col",
]
