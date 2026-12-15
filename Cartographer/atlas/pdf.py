"""Bind finished sheets into one print-ready PDF, a page per sheet, full bleed.

    atlas/.venv/bin/python -m atlas.pdf maps/painted

Each page is exactly the sheet's size with the image edge to edge, so printing
"borderless" at 100% (no "fit to page") gives the map at its drawn size.
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image
from reportlab.pdfgen import canvas

from .common import ROOT


def main() -> None:
    folder = ROOT / (sys.argv[1] if len(sys.argv) > 1 else "maps/painted")
    files = [folder / "squishnestashire.png", folder / "new-squishnesta.png", folder / "college-of-mages.png"]
    out = folder / "squishnesta-maps.pdf"
    pdf = canvas.Canvas(str(out))
    pdf.setTitle("Squishnestashire, New Squishnesta and the College of Mages")
    for f in files:
        with Image.open(f) as im:
            w, h = im.size
        # 300 pixels to the inch, 72 points to the inch.
        pw, ph = w / 300 * 72, h / 300 * 72
        pdf.setPageSize((pw, ph))
        pdf.drawImage(str(f), 0, 0, width=pw, height=ph)
        pdf.showPage()
    pdf.save()
    print(out, f"{out.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
