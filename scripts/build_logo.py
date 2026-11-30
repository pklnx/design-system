"""Builds the pklnx wordmark from IBM Plex Mono and writes the pklnx logo SVGs (pklnx/design-system-legacy#91).

The wordmark "pklnx✦space": all ten letters in Plex Mono SemiBold at a pitch of 0.59 em (the
advance of 0.6 em with a letter-spacing of -0.01 em), the star as the dot between "pklnx" and
"space": 0.42 em wide, its centre 0.19 em above the baseline, with 0.04 em on either side.
Text is converted to paths, so the files need no fonts.

The mark: three stacked plates, flat and single-coloured (scripts/logo_icons.py). The lockup:
the plates in front of the wordmark, their 60-unit box 1.6 em wide, centred 0.375 em above the
baseline, the box's right edge 0.5 em before the pen of "p". The app icons (default, dark,
tinted) come from the renderer in scripts/logo_icons.py.

Output: theme/logo-geometry.json (the one source of the pklnx geometry: the component bundle,
the site, the asset scripts and the tests read it) and the SVG files in project/assets/Logos/.
"""
import json
import math
import os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

from logo_icons import ROOT, fmt, theme_colours, tile_colours, pklnx_plates, pklnx_plates_box, app_icon_svg

FONTS = os.path.join(ROOT, "node_modules/@ibm/plex-mono/fonts/complete/woff2")
SIZE = 100  # font size in SVG units

TRACKING = -0.01  # letter-spacing of the wordmark, em
STAR_SIZE = 0.42  # diameter of the star, em
STAR_RISE = 0.19  # centre of the star above the baseline, em
STAR_MARGIN = 0.04  # space on either side of the star, em
MARK_BOX = (2, 62)  # the mark's box on its 64-unit grid (x), centred on (32, 32)
MARK_EM = 1.6  # width of the mark's box in the lockup, em
MARK_RISE = 0.375  # centre of the mark's box above the baseline, em
MARK_GAP = 0.5  # from the mark's box to the pen of "p", em
TITLE = "pklnx.space"


def glyph_path(font, char, x, scale):
    gs = font.getGlyphSet()
    name = font.getBestCmap()[ord(char)]
    pen = SVGPathPen(gs, ntos=lambda v: ("%.2f" % v).rstrip("0").rstrip("."))
    tpen = TransformPen(pen, (scale, 0, 0, -scale, x, 0))
    gs[name].draw(tpen)
    bpen = BoundsPen(gs)
    gs[name].draw(TransformPen(bpen, (scale, 0, 0, -scale, x, 0)))
    return pen.getCommands(), bpen.bounds, gs[name].width * scale


def star_path(cx, cy, r, waist):
    """Four-pointed star with flat tips, as in the original mark."""
    t = r * 0.12  # half width of the flat tip
    w = waist
    pts = [
        (cx - t, cy - r), (cx + t, cy - r), (cx + w, cy - w), (cx + r, cy - t),
        (cx + r, cy + t), (cx + w, cy + w), (cx + t, cy + r), (cx - t, cy + r),
        (cx - w, cy + w), (cx - r, cy + t), (cx - r, cy - t), (cx - w, cy - w),
    ]
    return "M" + " L".join(fmt(x) + " " + fmt(y) for x, y in pts) + " Z"


def outward(box):
    """A box (minx, miny, maxx, maxy) rounded outwards to the 2 decimals of fmt(), as a viewBox."""
    x0, y0 = math.floor(box[0] * 100 + 1e-9) / 100, math.floor(box[1] * 100 + 1e-9) / 100
    x1, y1 = math.ceil(box[2] * 100 - 1e-9) / 100, math.ceil(box[3] * 100 - 1e-9) / 100
    return f"{fmt(x0)} {fmt(y0)} {fmt(x1 - x0)} {fmt(y1 - y0)}"


def wordmark():
    """The word geometry: text path, star path, the tight box (minx, miny, maxx, maxy)."""
    font = TTFont(os.path.join(FONTS, "IBMPlexMono-SemiBold.woff2"))
    scale = SIZE / font["head"].unitsPerEm
    pitch = font["hmtx"]["zero"][0] * scale + TRACKING * SIZE  # 59
    r = STAR_SIZE * SIZE / 2
    star_left = 5 * pitch + STAR_MARGIN * SIZE
    pens = [i * pitch for i in range(5)] + [star_left + 2 * r + STAR_MARGIN * SIZE + i * pitch for i in range(5)]
    paths, box = [], [math.inf, math.inf, -math.inf, -math.inf]
    for ch, x in zip("pklnxspace", pens):
        d, b, _ = glyph_path(font, ch, x, scale)
        paths.append(d)
        box = [min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3])]
    cx, cy = star_left + r, -STAR_RISE * SIZE
    star = star_path(cx, cy, r, r * 0.34)
    box = [min(box[0], cx - r), min(box[1], cy - r), max(box[2], cx + r), max(box[3], cy + r)]
    return " ".join(paths), star, box


def main():
    text, star, word_box = wordmark()
    plates = pklnx_plates()
    k = MARK_EM * SIZE / (MARK_BOX[1] - MARK_BOX[0])  # 8/3
    centre = (MARK_BOX[0] + MARK_BOX[1]) / 2
    tx, ty = -MARK_GAP * SIZE - MARK_BOX[1] * k, -MARK_RISE * SIZE - centre * k
    tx, ty, k = float(fmt(tx)), float(fmt(ty)), round(k, 4)
    px0, py0, px1, py1 = pklnx_plates_box()
    lock_box = [min(word_box[0], tx + px0 * k), min(word_box[1], ty + py0 * k),
                max(word_box[2], tx + px1 * k), max(word_box[3], ty + py1 * k)]
    geo = {
        "word": {"text": text, "star": star, "viewBox": outward(word_box)},
        "mark": {"plates": plates, "viewBox": "0 0 64 64"},
        "lockup": {"transform": f"translate({fmt(tx)} {fmt(ty)}) scale({k:g})", "viewBox": outward(lock_box)},
    }
    with open(os.path.join(ROOT, "theme/logo-geometry.json"), "w", encoding="utf-8") as f:
        json.dump(geo, f, indent=1)
        f.write("\n")

    def svg(view_box, body):
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view_box}" role="img" aria-label="{TITLE}">'
                f'<title>{TITLE}</title>{body}</svg>\n')

    def plates_paths(fill):
        return "".join(f'<path fill="{fill}" d="{d}"/>' for d in plates)

    def word_body(ink, dot):
        return f'<path fill="{ink}" d="{text}"/><path fill="{dot}" d="{star}"/>'

    dark, light, tile = theme_colours("dark"), theme_colours("light"), tile_colours("pklnx")
    # The flat mark is the star colour; single colour: one colour for every path.
    variants = {"dark": (dark["ink"], dark["star"]), "light": (light["ink"], light["star"]),
                "black": ("#000000", "#000000"), "white": ("#ffffff", "#ffffff")}
    files = {}
    for name, (ink, dot) in variants.items():
        files[f"pklnx-wordmark-{name}.svg"] = svg(geo["word"]["viewBox"], word_body(ink, dot))
        files[f"pklnx-mark-{name}.svg"] = svg("0 0 64 64", plates_paths(dot))
        files[f"pklnx-lockup-{name}.svg"] = svg(
            geo["lockup"]["viewBox"], f'<g transform="{geo["lockup"]["transform"]}">{plates_paths(dot)}</g>{word_body(ink, dot)}')
    # Favicon and avatar: flat, the tile's bottom shade with white plates (maintainer, P3 and P4).
    on_tile = f'<g transform="translate(8 8) scale(0.75)">{plates_paths("#ffffff")}</g>'
    files["pklnx-favicon.svg"] = svg("0 0 64 64", f'<rect width="64" height="64" rx="14" fill="{tile["bottom"]}"/>{on_tile}')
    files["pklnx-avatar.svg"] = svg("0 0 64 64", f'<circle cx="32" cy="32" r="32" fill="{tile["bottom"]}"/>{on_tile}')
    for mode in ("default", "dark", "tinted"):
        files[f"pklnx-app-icon-{mode}.svg"] = app_icon_svg("pklnx", "pklnx", mode, TITLE)

    out = os.path.join(ROOT, "project/assets/Logos")
    os.makedirs(out, exist_ok=True)
    for name, content in files.items():
        with open(os.path.join(out, name), "w", encoding="utf-8") as f:
            f.write(content)
    print("word viewBox", geo["word"]["viewBox"], "lockup", geo["lockup"]["transform"], geo["lockup"]["viewBox"])


if __name__ == "__main__":
    main()
