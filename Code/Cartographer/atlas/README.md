# The atlas

A second renderer for the same map: it paints the geometry as a hand-drawn,
hand-coloured fantasy map for print, where the web app draws it as vectors for
a screen.

```bash
npm run atlas                                   # ir → paint → out/maps/, previews in Maps/
atlas/.venv/bin/python -m atlas.make region 150 # one sheet, as a quick proof
atlas/.venv/bin/python -m atlas.make --two-page # 11 x 17, for two letter pages
```

Setup, once: `uv venv --python 3.12 atlas/.venv` and `uv pip install --python
atlas/.venv/bin/python numpy scipy pillow opencv-python-headless scikit-image
skia-python pyyaml reportlab`.

## How it paints

| File | What it does |
|---|---|
| `common.py` | Sheet geometry (the same frames as `src/render/print.ts`), colour, noise, Skia helpers |
| `painter.py` | The paint engine: paper, laying a layer as paint, lettering, label placement, the print grade |
| `symbols.py` | Trees, geese, cottages, towers, the Castle, signposts, the compass rose, the six emblems |
| `furniture.py` | Border, title cartouche, scale bar, plates |
| `region.py` | Squishnestashire sheet |
| `city.py` | The City sheet |
| `college.py` | The College of Mages sheet: the College in plan, the Castle in roof view, a key |
| `make.py`, `pdf.py` | Command line: paint the sheets; save them full size, as a PDF, and as previews |

Shapes are drawn with Skia into a transparent layer and then *laid* onto a
floating-point canvas. Laying is where the hand gets in: the flat colour is
multiplied by three scales of pigment noise and by paper tooth, and darkened at
its boundary where a wash would have pooled. At the end the whole painting is
warped through one smooth noise field, so every edge wanders a pixel or two
together, and then graded.

Lettering is kept on its own layer and goes on last, unwarped.

## Decisions worth knowing

- **Designed for matte card.** Uncoated stock soaks ink and dulls colour, so
  `painter.grade` pushes saturation and mid-tone contrast past what looks right
  on a monitor, and lifts the shadows so they hold. Tune it there.
- **Full bleed.** The outermost band of the border is plain and dark: it is what
  a borderless printer is allowed to trim.
- **Districts are areas, not roofs.** Ground, blocks and roofs are three steps
  of one hue per district; only the arterial roads are light.
- **The border is the subject's.** Red brick for the City, which is ringed by
  it; a fruiting vine for Squishnestashire. The six medallions are the party: a moth,
  a mushroom, an acorn, a lens, a spined shield, a spanner and flame.
- **Canon names only**, and without the article unless it is part of the name.

## Not done

`fetch_models.py` downloads SDXL and a tile ControlNet into `atlas/.models/`
(about 9 GB) for a diffusion texture pass over the painting. The pass itself is
not written: the painter is entirely procedural. Delete `atlas/.models/` if you
are not going to pursue it.

Fonts in `fonts/` are Almendra and IM Fell English, both under the SIL Open
Font License; the licences are alongside them.
