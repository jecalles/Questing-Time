"""Paint the atlas sheets.

    atlas/.venv/bin/python -m atlas.make                # every sheet, 300 dpi
    atlas/.venv/bin/python -m atlas.make region 100     # a quick proof
    atlas/.venv/bin/python -m atlas.make --two-page     # 11 x 17, for two letter pages

Reads out/ir.json (run `npm run ir` first). Writes, per sheet, into out/atlas/:

    <name>-art.png       the painting, without lettering
    <name>-letters.png   the lettering alone, transparent
    <name>.png           the two together, graded for print
"""

from __future__ import annotations

import sys
import time
from pathlib import Path

import cv2
import numpy as np

from .common import ROOT, load_ir
from .painter import grade

NAMES = {"region": "squishnestashire", "city": "new-squishnesta", "college": "college-of-mages"}


def compose(art: np.ndarray, letters: np.ndarray) -> np.ndarray:
    """Lay lettering (premultiplied RGBA) over a painting (RGB)."""
    a = letters[..., 3:4].astype(np.float32) / 255
    out = art.astype(np.float32) * (1 - a) + letters[..., :3].astype(np.float32)
    return np.clip(out + 0.5, 0, 255).astype(np.uint8)


def save(path: Path, rgb: np.ndarray) -> None:
    code = cv2.COLOR_RGBA2BGRA if rgb.shape[2] == 4 else cv2.COLOR_RGB2BGR
    cv2.imwrite(str(path), cv2.cvtColor(rgb, code), [cv2.IMWRITE_PNG_COMPRESSION, 6])


def main() -> None:
    args = sys.argv[1:]
    kinds = [a for a in args if a in NAMES] or list(NAMES)
    dpi = int(next((a for a in args if a.isdigit()), 300))
    size = "tabloid" if "--two-page" in args else "letter"
    out = ROOT / "out" / ("atlas" if dpi == 300 else f"atlas-{dpi}")
    out.mkdir(parents=True, exist_ok=True)
    ir = load_ir()
    for kind in kinds:
        started = time.time()
        if kind == "region":
            from .region import paint
        elif kind == "college":
            from .college import paint
        else:
            from .city import paint
        # The College sheet is drawn for one letter page only.
        p = paint(ir, dpi, size="letter" if kind == "college" else size)
        p.warp()
        p.tooth()
        art = p.image()
        letters = p.letters.arr
        save(out / f"{NAMES[kind]}-art.png", art)
        save(out / f"{NAMES[kind]}-letters.png", letters)
        save(out / f"{NAMES[kind]}.png", grade(compose(art, letters)))
        print(f"{kind}: {art.shape[1]}x{art.shape[0]} in {time.time() - started:.1f}s → {out / NAMES[kind]}.png")


if __name__ == "__main__":
    main()
