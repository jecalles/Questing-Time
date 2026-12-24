"""The paint engine: paper, layers, lettering and label placement.

Two surfaces are built up. `canvas` is the painted sheet — paper with gouache
laid over it, as floating-point RGB so a wash can be mottled, grained and
darkened at its edges the way wet paint behaves. `letters` is the lettering,
kept separate so that whatever is done to the paint afterwards (warping, the
diffusion pass) never touches a letterform.

Shapes are drawn with Skia into a transparent layer, then *laid* onto the
canvas. Laying is where the hand gets in: the flat vector colour is multiplied
by pigment noise and paper grain, and its boundary is darkened where the wash
would have pooled as it dried.
"""

from __future__ import annotations

import math

import cv2
import numpy as np
import skia

from .common import (
    INK, PAPER, PAPER_LIGHT, Sheet, blur, col, fbm, font, point_at, polyline_length, rgb,
    text_width,
)


class Layer:
    def __init__(self, h: int, w: int):
        self.arr = np.zeros((h, w, 4), np.uint8)
        self.surface = skia.Surface(self.arr)
        self.c = self.surface.getCanvas()


class Painter:
    def __init__(self, sheet: Sheet, seed: int = 11):
        self.sh = sheet
        self.u = sheet.u
        self.seed = seed
        H, W, u = sheet.H, sheet.W, sheet.u
        rng = np.random.default_rng(seed)

        # Three scales of pigment variation, reused by every wash.
        self.n_lo = fbm(H, W, 560 * u, 4, seed + 1)
        self.n_mid = fbm(H, W, 120 * u, 4, seed + 2)
        self.n_hi = fbm(H, W, 22 * u, 3, seed + 3)
        # Paper tooth: fine and isotropic, plus a little horizontal fibre.
        g = rng.standard_normal((H, W)).astype(np.float32)
        tooth = blur(g, 0.8 * u)
        tooth /= tooth.std() + 1e-6
        fibre = cv2.GaussianBlur(rng.standard_normal((H, W)).astype(np.float32), (0, 0),
                                 sigmaX=9 * u, sigmaY=0.7 * u)
        fibre /= fibre.std() + 1e-6
        self.grain = np.clip(tooth * 0.75 + fibre * 0.45, -3, 3)

        base = np.array(rgb(PAPER), np.float32)
        tone = 1 + (self.n_lo - 0.5) * 0.12 + (self.n_mid - 0.5) * 0.07
        self.canvas = base[None, None, :] * tone[..., None]
        # Foxing: the odd warmer stain.
        stain = np.clip((fbm(H, W, 300 * u, 3, seed + 9) - 0.62) * 5, 0, 1)
        self.canvas *= 1 - stain[..., None] * np.array([0.03, 0.06, 0.12], np.float32)
        self.canvas += (self.grain * 0.012)[..., None]

        self.letters = Layer(H, W)
        self.labels = Labels(sheet)

    # ---------------------------------------------------------------- layers --

    def layer(self) -> Layer:
        return Layer(self.sh.H, self.sh.W)

    def lay(self, layer: Layer, opacity: float = 1.0, mottle: float = 0.0, wet: float = 0.0,
            wet_sigma: float = 7.0, grain: float = 0.0, multiply: bool = False,
            soften: float = 0.0) -> None:
        """Composite a drawn layer onto the canvas, as paint rather than as pixels.

        mottle   uneven pigment: the colour drifts lighter and darker across it
        wet      edge darkening, where a wash pools at its boundary as it dries
        grain    paper tooth showing through the paint
        multiply stain what is beneath instead of covering it (a glaze)
        soften   blur the layer first, for a wash with no hard edge at all
        """
        a8 = layer.arr
        rows = np.flatnonzero(a8[..., 3].any(axis=1))
        if not len(rows):
            return
        colsi = np.flatnonzero(a8[..., 3].any(axis=0))
        pad = int(math.ceil(max(soften * 3, 2) * self.u)) + 2
        y0, y1 = max(0, rows[0] - pad), min(a8.shape[0], rows[-1] + 1 + pad)
        x0, x1 = max(0, colsi[0] - pad), min(a8.shape[1], colsi[-1] + 1 + pad)
        sub = a8[y0:y1, x0:x1].astype(np.float32) * (1 / 255.0)
        if soften > 0:
            sub = cv2.GaussianBlur(sub, (0, 0), sigmaX=soften * self.u, borderType=cv2.BORDER_REPLICATE)
        A = sub[..., 3]
        mod = np.ones_like(A)
        if mottle:
            mod *= 1 + (self.n_mid[y0:y1, x0:x1] - 0.5) * 2.0 * mottle
            mod *= 1 + (self.n_lo[y0:y1, x0:x1] - 0.5) * 1.2 * mottle
            mod *= 1 + (self.n_hi[y0:y1, x0:x1] - 0.5) * 0.6 * mottle
        if grain:
            mod *= 1 + self.grain[y0:y1, x0:x1] * grain
        if wet:
            edge = np.clip(A - blur(A, wet_sigma * self.u), 0, 1)
            mod *= 1 - np.minimum(0.6, wet * edge * 2.2)
        dst = self.canvas[y0:y1, x0:x1]
        if multiply:
            dst *= (1 - A * opacity)[..., None] + sub[..., :3] * (opacity * mod)[..., None]
        else:
            dst *= (1 - A * opacity)[..., None]
            dst += sub[..., :3] * (opacity * mod)[..., None]

    def lay_letters(self) -> None:
        """Lettering goes on last and goes on clean."""
        a = self.letters.arr.astype(np.float32) * (1 / 255.0)
        self.canvas *= (1 - a[..., 3:4])
        self.canvas += a[..., :3]

    # --------------------------------------------------------------- finish --

    def warp(self, amount: float = 1.9, wavelength: float = 64.0) -> None:
        """Bend every line on the sheet a little, together.

        A vector edge is straight to within a hundredth of a pixel, and the eye
        reads that as machine-made however it is coloured. Displacing the whole
        painting through one smooth noise field makes every edge wander by a
        pixel or two over a centimetre, and because everything moves together
        nothing comes apart at a shared boundary.
        """
        H, W, u = self.sh.H, self.sh.W, self.u
        dx = (fbm(H, W, wavelength * u, 3, self.seed + 21) - 0.5) * 2 * amount * u * 2.2
        dy = (fbm(H, W, wavelength * u, 3, self.seed + 22) - 0.5) * 2 * amount * u * 2.2
        xs, ys = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
        self.canvas = cv2.remap(self.canvas, xs + dx, ys + dy, cv2.INTER_LINEAR,
                                borderMode=cv2.BORDER_REFLECT)

    def tooth(self, amount: float = 0.035) -> None:
        """Let the paper show through everything that was painted on it."""
        self.canvas *= (1 + self.grain * amount)[..., None]

    def image(self) -> np.ndarray:
        return (np.clip(self.canvas, 0, 1) * 255 + 0.5).astype(np.uint8)


def grade(img: np.ndarray, saturation: float = 1.14, contrast: float = 1.12,
          lift: float = 0.94) -> np.ndarray:
    """Colour for matte card rather than for a screen.

    Uncoated stock soaks ink: colours come out duller and the darks fill in.
    So the file is pushed the other way before it goes to the printer — more
    saturated than looks right on a monitor, more contrast through the
    mid-tones, and the shadows lifted a little so they hold their detail.
    """
    f = img.astype(np.float32) / 255.0
    f = np.power(f, lift)
    f = 0.5 + (f - 0.5) * contrast
    f = np.clip(f, 0, 1)
    f = f + (3 * f * f - 2 * f * f * f - f) * 0.25  # a gentle S through the middle
    luma = (f[..., 0] * 0.299 + f[..., 1] * 0.587 + f[..., 2] * 0.114)[..., None]
    f = luma + (f - luma) * saturation
    return (np.clip(f, 0, 1) * 255 + 0.5).astype(np.uint8)


# ---------------------------------------------------------------- lettering --

def glyph_run(text: str, f: skia.Font, tracking: float = 0.0):
    glyphs = f.textToGlyphs(text)
    widths = f.getWidths(glyphs)
    return glyphs, widths, sum(widths) + tracking * max(0, len(glyphs) - 1)


def _blob_on(text: str, f: skia.Font, place, tracking: float):
    """Build a text blob with every glyph positioned by `place(distance)`."""
    _, widths, total = glyph_run(text, f, tracking)
    xforms = []
    cursor = 0.0
    for w in widths:
        x, y, th = place(cursor + w / 2)
        c, s = math.cos(th), math.sin(th)
        xforms.append(skia.RSXform(c, s, x - c * w / 2, y - s * w / 2))
        cursor += w + tracking
    return skia.TextBlob.MakeFromRSXform(text, xforms, f), total


def _draw_blob(c: skia.Canvas, blob, colour, halo, halo_w: float, halo_a: float) -> None:
    if blob is None:
        return
    if halo is not None and halo_w > 0:
        hp = skia.Paint(AntiAlias=True, Color=col(halo, halo_a), Style=skia.Paint.kStroke_Style,
                        StrokeWidth=float(halo_w))
        hp.setStrokeJoin(skia.Paint.kRound_Join)
        c.drawTextBlob(blob, 0, 0, hp)
    c.drawTextBlob(blob, 0, 0, skia.Paint(AntiAlias=True, Color=col(colour)))


def draw_text(c: skia.Canvas, text: str, x: float, y: float, f: skia.Font, colour=INK,
              halo=PAPER_LIGHT, halo_w: float | None = None, halo_a: float = 0.93,
              tracking: float = 0.0, align: str = "center", angle: float = 0.0) -> float:
    """Straight text. (x, y) is on the baseline; returns the width drawn."""
    total = text_width(text, f, tracking)
    start = {"center": -total / 2, "left": 0.0, "right": -total}[align]
    ca, sa = math.cos(angle), math.sin(angle)

    def place(d: float):
        return x + ca * (start + d), y + sa * (start + d), angle

    blob, _ = _blob_on(text, f, place, tracking)
    _draw_blob(c, blob, colour, halo, f.getSize() * 0.26 if halo_w is None else halo_w, halo_a)
    return total


def draw_text_on(c: skia.Canvas, text: str, px: np.ndarray, f: skia.Font, colour=INK,
                 halo=PAPER_LIGHT, halo_w: float | None = None, halo_a: float = 0.93,
                 tracking: float = 0.0, at: float = 0.5, lift: float = 0.0) -> list[tuple[float, float]]:
    """Text set along a polyline, centred at fraction `at` of its length.

    `lift` moves the baseline off the line, toward the top of the letters, so a
    name can ride above a river instead of in it. Returns glyph centres, for
    the label collision map.
    """
    if px[-1, 0] < px[0, 0]:
        px = px[::-1]  # read left to right, whichever way the river runs
        at = 1 - at    # ...but `at` still counts from the line's own start
    cum = polyline_length(px)
    _, _, total = glyph_run(text, f, tracking)
    start = cum[-1] * at - total / 2
    centres: list[tuple[float, float]] = []

    def place(d: float):
        x, y, th = point_at(px, cum, start + d)
        x += math.sin(th) * lift
        y -= math.cos(th) * lift
        centres.append((x, y))
        return x, y, th

    blob, _ = _blob_on(text, f, place, tracking)
    _draw_blob(c, blob, colour, halo, f.getSize() * 0.26 if halo_w is None else halo_w, halo_a)
    return centres


def arc_points(cx: float, cy: float, r: float, a0: float, a1: float, n: int = 60) -> np.ndarray:
    a = np.linspace(a0, a1, n)
    return np.stack([cx + np.cos(a) * r, cy + np.sin(a) * r], 1).astype(np.float32)


def bow(x0: float, y0: float, x1: float, y1: float, sag: float, n: int = 40) -> np.ndarray:
    """A shallow arc between two points; `sag` > 0 bows it upward."""
    t = np.linspace(0, 1, n)
    x = x0 + (x1 - x0) * t
    y = y0 + (y1 - y0) * t - np.sin(t * math.pi) * sag
    return np.stack([x, y], 1).astype(np.float32)


# ------------------------------------------------------------------- labels --

class Labels:
    """Where lettering has gone, so the next piece can go somewhere else.

    Three rules beyond not overprinting: stay inside the border; stay off the
    seam between the two letter pages, because a word cut in half by a join is
    the first thing anyone will see; and stay off anything registered with
    `keep_clear` — the marks the labels are there to name.
    """

    def __init__(self, sheet: Sheet):
        self.sh = sheet
        self.boxes: list[tuple[float, float, float, float]] = []
        self.soft: list[tuple[float, float, float, float]] = []

    def keep_clear(self, x: float, y: float, r: float) -> None:
        self.soft.append((x - r, y - r, x + r, y + r))

    def claim(self, box: tuple[float, float, float, float]) -> None:
        self.boxes.append(box)

    def crosses_seam(self, box, gap: float | None = None) -> bool:
        if self.sh.seam is None:
            return False
        axis, at = self.sh.seam
        g = (18 * self.sh.u) if gap is None else gap
        lo, hi = (box[0], box[2]) if axis == "x" else (box[1], box[3])
        return lo < at + g and hi > at - g

    def free(self, box, pad: float = 0.0, seam: bool = True, soft: bool = True) -> bool:
        x0, y0, x1, y1 = box
        wx0, wy0, wx1, wy1 = self.sh.window()
        m = 14 * self.sh.u
        if x0 < wx0 + m or y0 < wy0 + m or x1 > wx1 - m or y1 > wy1 - m:
            return False
        if seam and self.crosses_seam(box):
            return False
        for b in self.boxes:
            if x0 - pad < b[2] and x1 + pad > b[0] and y0 - pad < b[3] and y1 + pad > b[1]:
                return False
        if soft:
            for b in self.soft:
                if x0 < b[2] and x1 > b[0] and y0 < b[3] and y1 > b[1]:
                    return False
        return True


def place_label(p: Painter, text: str, x: float, y: float, f: skia.Font, r: float,
                colour=INK, halo=PAPER_LIGHT, tracking: float = 0.0, prefer: str | None = None,
                halo_a: float = 0.93, lines: bool = True) -> tuple[float, float, float, float] | None:
    """Letter a point feature, in the first clear spot around it.

    Tries the eight compass positions, nearest first, then steps outward. A
    long name is broken over two lines when that is what lets it sit beside its
    mark rather than run off across the neighbours.
    """
    u = p.u
    size = f.getSize()
    asc, desc = size * 0.74, size * 0.24
    variants = [[text]]
    words = text.split(" ")
    if lines and len(words) >= 3 and len(text) > 14:
        best = min(range(1, len(words)),
                   key=lambda i: abs(len(" ".join(words[:i])) - len(" ".join(words[i:]))))
        variants.append([" ".join(words[:best]), " ".join(words[best:])])

    order = ["E", "W", "N", "S", "NE", "SE", "NW", "SW"]
    if prefer:
        order = [prefer] + [o for o in order if o != prefer]
    for reach in (1.0, 1.9, 3.0, 4.4):
        for rows in variants:
            widths = [text_width(t, f, tracking) for t in rows]
            w = max(widths)
            lh = size * 1.02
            h = asc + desc + lh * (len(rows) - 1)
            gap = (r + 7 * u) * reach
            for o in order:
                dx = 1 if "E" in o else -1 if "W" in o else 0
                dy = 1 if "S" in o else -1 if "N" in o else 0
                diag = 0.72 if dx and dy else 1.0
                cx = x + dx * (gap * diag + w / 2)
                cy = y + dy * (gap * diag + h / 2)
                box = (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
                if not p.labels.free(box, pad=5 * u):
                    continue
                c = p.letters.c
                for i, t in enumerate(rows):
                    base = box[1] + asc + lh * i
                    ax = cx if dx == 0 else (box[0] if dx > 0 else box[2])
                    draw_text(c, t, ax, base, f, colour, halo, tracking=tracking, halo_a=halo_a,
                              align="center" if dx == 0 else ("left" if dx > 0 else "right"))
                p.labels.claim(box)
                return box
    return None


def claim_run(p: Painter, centres: list[tuple[float, float]], size: float) -> None:
    """Reserve the ground under a curved name, glyph by glyph."""
    for x, y in centres[::2]:
        p.labels.claim((x - size * 0.6, y - size * 0.75, x + size * 0.6, y + size * 0.45))


def run_is_free(p: Painter, px: np.ndarray, text: str, f: skia.Font, tracking: float,
                at: float, lift: float) -> bool:
    """Would a name set along this line overprint anything, or cross the seam?"""
    if px[-1, 0] < px[0, 0]:
        px = px[::-1]
        at = 1 - at
    cum = polyline_length(px)
    total = text_width(text, f, tracking)
    start = cum[-1] * at - total / 2
    if start < 0 or start + total > cum[-1]:
        return False
    size = f.getSize()
    for d in np.arange(0, total + 1, size * 0.8):
        x, y, th = point_at(px, cum, start + d)
        x += math.sin(th) * lift
        y -= math.cos(th) * lift
        if not p.labels.free((x - size * 0.6, y - size * 0.75, x + size * 0.6, y + size * 0.45),
                             seam=False, soft=False):
            return False
    x0, y0, _ = point_at(px, cum, start)
    x1, y1, _ = point_at(px, cum, start + total)
    return not p.labels.crosses_seam((min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)), gap=size * 0.5)


__all__ = [
    "Layer", "Painter", "Labels", "grade", "draw_text", "draw_text_on", "arc_points", "bow",
    "place_label", "claim_run", "run_is_free", "glyph_run", "font",
]
