"""Turn finished sheets into the files we share: full size to print, small to look at.

    atlas/.venv/bin/python -m atlas.pdf out/atlas painted
    atlas/.venv/bin/python -m atlas.pdf out/plain plain

Full size goes to `out/maps/`, which git ignores: a JPEG of each sheet and one
PDF of them all, for the GitHub release the README links to. A release has no
folders, so the set is in each file's name. Small previews go to `Maps/`, at the
top of the vault, and those are committed: everyone who clones the vault
downloads them, in every version there has ever been, so they have to be light.

The sheets are painted as PNG. Their paper grain is close to noise, which
lossless compression cannot shrink, so the full size is JPEG: the same pixels,
still 300 to the inch, at well under half the size. Quality 95 with full colour
resolution keeps small lettering clean. The PDF holds the very same JPEGs, not a
second encoding.

Each page is exactly the sheet's size with the image edge to edge, so printing
"borderless" at 100% (no "fit to page") gives the map at its drawn size.
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image
from reportlab import rl_config
from reportlab.pdfgen import canvas

from .common import ROOT

DPI = 300
QUALITY = 95
PREVIEW_WIDTH = 1650
PREVIEW_QUALITY = 75
FULL = ROOT / "out/maps"
PREVIEWS = ROOT / "../../Maps"
TITLES = {
    "squishnestashire": "Squishnestashire",
    "new-squishnesta": "New Squishnesta",
    "college-of-mages": "the College of Mages",
}


def main() -> None:
    where, kind = sys.argv[1:3] if len(sys.argv) > 2 else ("out/atlas", "painted")
    source, full, previews = ((ROOT / p).resolve() for p in (where, FULL, PREVIEWS / kind))
    full.mkdir(parents=True, exist_ok=True)
    previews.mkdir(parents=True, exist_ok=True)
    # The plain set has no College sheet.
    names = [n for n in TITLES if (source / f"{n}.png").exists()]
    if not names:
        sys.exit(f"no finished sheets in {source}")

    # ReportLab writes images as ASCII by default, which adds a quarter to the size.
    rl_config.useA85 = 0
    out = full / f"squishnesta-maps-{kind}.pdf"
    # invariant: no timestamp, so an unchanged map rebuilds to an unchanged file.
    pdf = canvas.Canvas(str(out), invariant=1)
    titles = [TITLES[n] for n in names]
    pdf.setTitle(" and ".join([", ".join(titles[:-1]), titles[-1]] if len(titles) > 1 else titles))
    for name in names:
        sheet, preview = full / f"{name}-{kind}.jpg", previews / f"{name}.jpg"
        with Image.open(source / f"{name}.png") as im:
            w, h = im.size
            rgb = im.convert("RGB")
        rgb.save(sheet, quality=QUALITY, subsampling=0, optimize=True, dpi=(DPI, DPI))
        small = rgb.resize((PREVIEW_WIDTH, round(h * PREVIEW_WIDTH / w)), Image.Resampling.LANCZOS)
        dpi = round(DPI * PREVIEW_WIDTH / w)
        small.save(preview, quality=PREVIEW_QUALITY, optimize=True, dpi=(dpi, dpi))
        for f in (sheet, preview):
            print(f, f"{f.stat().st_size / 1e6:.1f} MB")
        # 72 points to the inch.
        pw, ph = w / DPI * 72, h / DPI * 72
        pdf.setPageSize((pw, ph))
        pdf.drawImage(str(sheet), 0, 0, width=pw, height=ph)
        pdf.showPage()
    pdf.save()
    print(out, f"{out.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
