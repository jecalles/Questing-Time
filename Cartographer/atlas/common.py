"""Shared machinery for the atlas painter.

The atlas is the printed, hand-painted rendering of the map. It reads the same
geometry the web app draws (`out/ir.json`, written by `npm run ir`) and paints
it with a different set of rules: paper, washes, ink, symbols and lettering,
sized for a sheet that will be read at arm's length rather than zoomed.

Everything here is measured in *design pixels at 300 dpi* and multiplied by
`Sheet.u`, so a 100 dpi proof and a 300 dpi print are the same picture.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import cv2
import numpy as np
import skia

ROOT = Path(__file__).resolve().parent.parent
FONTS = Path(__file__).resolve().parent / "fonts"


# ------------------------------------------------------------------ colour --

def rgb(h: str) -> tuple[float, float, float]:
    """'#rrggbb' to floats in 0..1."""
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) / 255 for i in (0, 2, 4))  # type: ignore[return-value]


def col(h, a: float = 1.0) -> int:
    """A skia colour from '#rrggbb' or an (r, g, b) float triple."""
    r, g, b = rgb(h) if isinstance(h, str) else h
    return skia.Color(int(round(r * 255)), int(round(g * 255)), int(round(b * 255)), int(round(a * 255)))


def mix(a, b, t: float) -> tuple[float, float, float]:
    a = rgb(a) if isinstance(a, str) else a
    b = rgb(b) if isinstance(b, str) else b
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))  # type: ignore[return-value]


def shade(c, k: float) -> tuple[float, float, float]:
    """Darken (k < 1) or lighten (k > 1) a colour."""
    c = rgb(c) if isinstance(c, str) else c
    if k <= 1:
        return tuple(v * k for v in c)  # type: ignore[return-value]
    return tuple(v + (1 - v) * (k - 1) for v in c)  # type: ignore[return-value]


INK = "#2a1a10"        # warm black: every outline on the sheet
PAPER = "#f4e5bd"      # what shows where nothing is painted
PAPER_LIGHT = "#fbf1d2"


# ------------------------------------------------------------------- noise --

def fbm(h: int, w: int, scale: float, octaves: int = 4, seed: int = 0, gain: float = 0.5) -> np.ndarray:
    """Smooth fractal noise in roughly 0..1, by upsampling random grids.

    Not Perlin, not simplex, and it does not need to be: this is for mottling
    paint and warping lines, where the only requirement is that it is smooth,
    cheap at 17 megapixels, and repeatable.
    """
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    amp, total = 1.0, 0.0
    for o in range(octaves):
        s = max(2.0, scale / (2**o))
        gh, gw = int(h / s) + 3, int(w / s) + 3
        grid = rng.random((gh, gw), dtype=np.float32)
        up = cv2.resize(grid, (int(gw * s), int(gh * s)), interpolation=cv2.INTER_CUBIC)
        oy, ox = int(rng.integers(0, max(1, int(s)))), int(rng.integers(0, max(1, int(s))))
        out += up[oy : oy + h, ox : ox + w] * amp
        total += amp
        amp *= gain
    out /= total
    return out


def blur(a: np.ndarray, sigma: float) -> np.ndarray:
    if sigma <= 0.05:
        return a
    return cv2.GaussianBlur(a, (0, 0), sigmaX=sigma, sigmaY=sigma, borderType=cv2.BORDER_REFLECT)


# ------------------------------------------------------------------- sheet --

class Sheet:
    """One printed sheet: its size, and the ground it shows.

    The frames match `src/render/print.ts` exactly, so a plain export and a
    painted one of the same sheet register pixel for pixel.
    """

    def __init__(self, kind: str, ir: dict, dpi: int = 300, size: str = "letter"):
        self.kind = kind
        self.dpi = dpi
        self.size = size
        two_page = size == "tabloid"
        # Furniture and lettering are designed for the two-page sheet. On a
        # single letter page the map is two-thirds the size; the type comes
        # down less than that, because it still has to be read.
        self.u = dpi / 300.0 * (1.0 if two_page else 0.8)
        if kind == "region":
            # Landscape: Seaside's line to the south-west, the road to the
            # Sharp Forest to the east-north-east, the City west of centre.
            self.inches = (17, 11) if two_page else (11, 8.5)
            h = 69545.0
            w = h * self.inches[0] / self.inches[1]
            self.x0, self.y0 = 6500.0 - w / 2, -35000.0
            self.x1, self.y1 = 6500.0 + w / 2, self.y0 + h
            self.title = "Squishnestashire"
        elif kind == "city":
            self.inches = (17, 11) if two_page else (11, 8.5)
            b = ir["bounds"]
            pad = 225.0
            bw = b["max"][0] - b["min"][0] + pad * 2
            bh = b["max"][1] - b["min"][1] + pad * 2
            aspect = self.inches[0] / self.inches[1]
            if bw / bh < aspect:
                bw = bh * aspect
            else:
                bh = bw / aspect
            # Two pages: slid east so the seam lies along the river's
            # north-south reach between the Castle and the Market. One page:
            # slid a little west, to keep the Garrison on it.
            cx, cy = (400.0 if two_page else -30.0), (b["min"][1] + b["max"][1]) / 2
            self.x0, self.y0 = cx - bw / 2, cy - bh / 2
            self.x1, self.y1 = cx + bw / 2, cy + bh / 2
            self.title = "New Squishnesta"
        elif kind == "college":
            # The hill at the City's heart, at about 1:1000, on one letter page.
            # The map takes the left of the window and a key the right, so the
            # frame is set from the map's own window, not from the page.
            self.inches = (11, 8.5)
            self.title = "College of Mages"
        else:
            raise ValueError(kind)
        self.W = int(round(self.inches[0] * dpi))
        self.H = int(round(self.inches[1] * dpi))
        self.map_win = None
        self.panel = None
        if kind == "college":
            inset = (78 + 112 + 22) * self.u
            gap, panel_w = 26 * self.u / 0.8, 760 * self.u / 0.8
            map_w = self.W - 2 * inset - panel_w - gap
            mx0, mx1, my0 = -386.0, 372.0, -640.0
            self.s = map_w / (mx1 - mx0)
            self.x0, self.y0 = mx0 - inset / self.s, my0 - inset / self.s
            self.x1, self.y1 = self.x0 + self.W / self.s, self.y0 + self.H / self.s
            self.map_win = (inset, inset, inset + map_w, self.H - inset)
            self.panel = (inset + map_w + gap, inset, self.W - inset, self.H - inset)
        self.s = self.W / (self.x1 - self.x0)  # pixels per metre
        # The join between the two letter pages, in pixels. None on one page.
        self.seam = None
        if two_page:
            self.seam = ("x", self.W / 2) if self.W > self.H else ("y", self.H / 2)
        # Border geometry, outside in. See `furniture.border`.
        self.bleed = 78 * self.u
        self.band = 112 * self.u
        self.inset = self.bleed + self.band + 22 * self.u

    def P(self, pts) -> np.ndarray:
        """World metres to page pixels."""
        a = np.asarray(pts, dtype=np.float32).reshape(-1, 2)
        out = np.empty_like(a)
        out[:, 0] = (a[:, 0] - self.x0) * self.s
        out[:, 1] = (a[:, 1] - self.y0) * self.s
        return out

    def p(self, pt) -> tuple[float, float]:
        return (pt[0] - self.x0) * self.s, (pt[1] - self.y0) * self.s

    def on_page(self, px: np.ndarray, margin: float = 60) -> bool:
        return not (
            px[:, 0].max() < -margin or px[:, 0].min() > self.W + margin
            or px[:, 1].max() < -margin or px[:, 1].min() > self.H + margin
        )

    def window(self) -> tuple[float, float, float, float]:
        """The map window: the page less the border, and less the key panel
        where a sheet has one."""
        if self.map_win is not None:
            return self.map_win
        return self.inset, self.inset, self.W - self.inset, self.H - self.inset


def load_ir(path: Path | None = None) -> dict:
    with open(path or ROOT / "out" / "ir.json") as f:
        return json.load(f)


def by_layer(ir: dict) -> dict[str, list[dict]]:
    out: dict[str, list[dict]] = {}
    for f in ir["features"]:
        out.setdefault(f["layer"], []).append(f)
    return out


# ------------------------------------------------------------ skia helpers --

def path_of(px: np.ndarray, closed: bool = True) -> skia.Path:
    p = skia.Path()
    p.addPoly([skia.Point(float(x), float(y)) for x, y in px], closed)
    return p


def smooth_path(px: np.ndarray, closed: bool = False) -> skia.Path:
    """A path through the points with quadratic midpoint smoothing."""
    p = skia.Path()
    n = len(px)
    if n < 3:
        return path_of(px, closed)
    if closed:
        mx, my = (px[-1] + px[0]) / 2
        p.moveTo(float(mx), float(my))
        for i in range(n):
            a, b = px[i], px[(i + 1) % n]
            p.quadTo(float(a[0]), float(a[1]), float((a[0] + b[0]) / 2), float((a[1] + b[1]) / 2))
        p.close()
    else:
        p.moveTo(float(px[0][0]), float(px[0][1]))
        for i in range(1, n - 1):
            a, b = px[i], px[i + 1]
            p.quadTo(float(a[0]), float(a[1]), float((a[0] + b[0]) / 2), float((a[1] + b[1]) / 2))
        p.lineTo(float(px[-1][0]), float(px[-1][1]))
    return p


def fill(colour, a: float = 1.0) -> skia.Paint:
    return skia.Paint(AntiAlias=True, Color=col(colour, a), Style=skia.Paint.kFill_Style)


def stroke(colour, width: float, a: float = 1.0, jitter: float = 0.0, seed: int = 1,
           dash: tuple[float, float] | None = None, cap=None) -> skia.Paint:
    """An ink stroke. `jitter` roughens it the way a nib on rough paper does."""
    p = skia.Paint(AntiAlias=True, Color=col(colour, a), Style=skia.Paint.kStroke_Style, StrokeWidth=float(width))
    p.setStrokeCap(cap if cap is not None else skia.Paint.kRound_Cap)
    p.setStrokeJoin(skia.Paint.kRound_Join)
    effects = []
    if dash:
        effects.append(skia.DashPathEffect.Make([float(dash[0]), float(dash[1])], 0.0))
    if jitter > 0:
        effects.append(skia.DiscretePathEffect.Make(max(3.0, width * 3.2), float(jitter), seed))
    if len(effects) == 1:
        p.setPathEffect(effects[0])
    elif len(effects) == 2:
        p.setPathEffect(skia.PathEffect.MakeCompose(effects[1], effects[0]))
    return p


def soft(paint: skia.Paint, sigma: float) -> skia.Paint:
    paint.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, float(sigma)))
    return paint


_FACES: dict[str, skia.Typeface] = {}


def face(name: str) -> skia.Typeface:
    if name not in _FACES:
        tf = skia.Typeface.MakeFromFile(str(FONTS / name))
        if tf is None:
            raise FileNotFoundError(name)
        _FACES[name] = tf
    return _FACES[name]


# The lettering. Almendra is a calligraphic book hand with a real bold, which
# is what a map read at arm's length on matte card needs; IM Fell is the
# seventeenth-century type old maps were actually set in.
F_TITLE = "AlmendraSC-Regular.ttf"
F_BOLD = "Almendra-Bold.ttf"
F_BOLD_ITALIC = "Almendra-BoldItalic.ttf"
F_REG = "Almendra-Regular.ttf"
F_ITALIC = "Almendra-Italic.ttf"
F_FELL = "IMFeENrm28P.ttf"
F_FELL_IT = "IMFeENit28P.ttf"
F_FELL_SC = "IMFeENsc28P.ttf"


def font(name: str, size: float) -> skia.Font:
    f = skia.Font(face(name), float(size))
    f.setSubpixel(True)
    f.setEdging(skia.Font.Edging.kAntiAlias)
    return f


def text_width(text: str, f: skia.Font, tracking: float = 0.0) -> float:
    return f.measureText(text) + tracking * max(0, len(text) - 1)


def polyline_length(px: np.ndarray) -> np.ndarray:
    d = np.hypot(np.diff(px[:, 0]), np.diff(px[:, 1]))
    return np.concatenate([[0.0], np.cumsum(d)])


def point_at(px: np.ndarray, cum: np.ndarray, s: float) -> tuple[float, float, float]:
    """Position and heading at arc length `s` along a polyline."""
    s = float(np.clip(s, 0, cum[-1]))
    i = int(np.searchsorted(cum, s, side="right") - 1)
    i = min(max(i, 0), len(px) - 2)
    seg = cum[i + 1] - cum[i] or 1.0
    t = (s - cum[i]) / seg
    x = px[i, 0] + (px[i + 1, 0] - px[i, 0]) * t
    y = px[i, 1] + (px[i + 1, 1] - px[i, 1]) * t
    return float(x), float(y), math.atan2(px[i + 1, 1] - px[i, 1], px[i + 1, 0] - px[i, 0])


def resample(px: np.ndarray, step: float) -> np.ndarray:
    cum = polyline_length(px)
    n = max(2, int(cum[-1] / step) + 1)
    return np.array([point_at(px, cum, s)[:2] for s in np.linspace(0, cum[-1], n)], np.float32)


def smooth_line(px: np.ndarray, passes: int = 2) -> np.ndarray:
    """Chaikin-ish relaxation, keeping the ends."""
    out = px.astype(np.float32).copy()
    for _ in range(passes):
        if len(out) < 3:
            break
        mid = out.copy()
        mid[1:-1] = (out[:-2] + out[1:-1] * 2 + out[2:]) / 4
        out = mid
    return out


def offset_line(px: np.ndarray, d: float) -> np.ndarray:
    """Shift a polyline sideways by `d` pixels (positive is to its left)."""
    t = np.gradient(px, axis=0)
    ln = np.hypot(t[:, 0], t[:, 1])
    ln[ln == 0] = 1
    n = np.stack([t[:, 1] / ln, -t[:, 0] / ln], 1)
    return px + n * d


def ribbon(px: np.ndarray, widths: np.ndarray) -> np.ndarray:
    """A polygon following a polyline, with a width at each vertex."""
    t = np.gradient(px, axis=0)
    ln = np.hypot(t[:, 0], t[:, 1])
    ln[ln == 0] = 1
    n = np.stack([-t[:, 1] / ln, t[:, 0] / ln], 1)
    half = (np.asarray(widths, np.float32) / 2)[:, None]
    return np.concatenate([px + n * half, (px - n * half)[::-1]])
