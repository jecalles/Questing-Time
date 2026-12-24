"""Turn finished sheets into the files we keep: a JPEG each, and one PDF of them all.

    atlas/.venv/bin/python -m atlas.pdf out/atlas ../../Maps/painted
    atlas/.venv/bin/python -m atlas.pdf out/plain ../../Maps/plain

The sheets are painted as PNG. Their paper grain is close to noise, which
lossless compression cannot shrink, so what goes in `Maps/`, at the top of the
vault, is JPEG: the same pixels, still 300 to the inch, at well under half the
size. Quality 95 with full colour resolution keeps small lettering clean. The
PDF holds the very same JPEGs, not a second encoding.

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
TITLES = {
    "squishnestashire": "Squishnestashire",
    "new-squishnesta": "New Squishnesta",
    "college-of-mages": "the College of Mages",
}


def main() -> None:
    args = sys.argv[1:3] if len(sys.argv) > 2 else ("out/atlas", "../../Maps/painted")
    source, folder = ((ROOT / a).resolve() for a in args)
    folder.mkdir(parents=True, exist_ok=True)
    # The plain set has no College sheet.
    names = [n for n in TITLES if (source / f"{n}.png").exists()]
    if not names:
        sys.exit(f"no finished sheets in {source}")

    # ReportLab writes images as ASCII by default, which adds a quarter to the size.
    rl_config.useA85 = 0
    out = folder / "squishnesta-maps.pdf"
    # invariant: no timestamp, so an unchanged map rebuilds to an unchanged file.
    pdf = canvas.Canvas(str(out), invariant=1)
    titles = [TITLES[n] for n in names]
    pdf.setTitle(" and ".join([", ".join(titles[:-1]), titles[-1]] if len(titles) > 1 else titles))
    for name in names:
        sheet = folder / f"{name}.jpg"
        with Image.open(source / f"{name}.png") as im:
            w, h = im.size
            im.convert("RGB").save(sheet, quality=QUALITY, subsampling=0, optimize=True, dpi=(DPI, DPI))
        print(sheet, f"{sheet.stat().st_size / 1e6:.1f} MB")
        # 72 points to the inch.
        pw, ph = w / DPI * 72, h / DPI * 72
        pdf.setPageSize((pw, ph))
        pdf.drawImage(str(sheet), 0, 0, width=pw, height=ph)
        pdf.showPage()
    pdf.save()
    print(out, f"{out.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
