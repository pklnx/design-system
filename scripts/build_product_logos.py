"""Builds the logos of the products dokumentum (pklnx/design-system-legacy#91, part 2) and archivum (#50) and writes their SVGs.

The shapes and the renderers are in scripts/logo_icons.py, shared with the pklnx logos:

- dokumentum: two sheets, the back one turned, with text lines and a bookmark on the front one
  (the approved app-icon draft).
- archivum: an open tray with two letters filed in it, the upper one with a flap (concept B
  "Archive tray" of #50, in orchid).
- The flat marks (100-unit grid) and their small variants (32-unit grid, used below 48 px and on
  the favicon) in one colour per file: `logo.marks` of theme/brand.json on light and dark
  grounds, black or white in single colour.
- The lockup: the flat mark at 1.6 lockup units per mark unit (its 100-unit box 1.6 em wide, as
  the pklnx mark), its painted box centred 0.375 em above the baseline, the name 0.575 em after
  the painted right edge, in IBM Plex Mono SemiBold at a pitch of 0.59 em, converted to paths.
- The favicon: a flat 32-unit tile in the tile's bottom colour with the small variant in white.
- The app icons (default, dark, tinted), the full-bleed touch icon and the maskable icon, from
  app_icon_svg(); dokumentum's Icon Composer layers, one part of its glyph per file, flat
  (archivum is a web app and has none).

Output: project/assets/Logos/products/*.svg. The PNGs and manifest.json come from
scripts/render_pngs.mjs; the social images from scripts/build_assets.py.
"""
import os

from build_logo import glyph_path, fmt, outward, FONTS, ROOT
from logo_icons import (theme_colours, tile_colours, product_colours, flat_mark, app_icon_svg, icon_layers, opacity,
                        FLAT, SMALL, GLYPH_PARTS)
from fontTools.ttLib import TTFont

COLORS = {theme: theme_colours(theme) for theme in ("dark", "light")}
OUT = os.path.join(ROOT, "project/assets/Logos/products")
PRODUCTS = tuple(GLYPH_PARTS)  # dokumentum, archivum
ICON_LAYERS = {"dokumentum"}  # products with Icon Composer layers (a native app)

FONT_SIZE = 100  # name size in lockup units
TRACKING = -0.01  # letter-spacing of the name, em (as the pklnx wordmark)
MARK_SCALE = 1.6  # lockup units per mark unit: the 100-unit box is 1.6 em wide
MARK_RISE = 0.375  # centre of the mark's painted box above the baseline, em
NAME_GAP = 0.575  # from the mark's painted right edge to the pen of the name, em
FAVICON = 32  # side of the favicon tile, in small-variant units
FAVICON_RX = 7
ICON_SIZE = 1024  # canvas of an Icon Composer layer
ICON_SCALE = ICON_SIZE / 100  # the 100-unit tile on the canvas: the glyph keeps its tile position


def svg(view_box, title, body, size=None):
    wh = f' width="{size[0]}" height="{size[1]}"' if size else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view_box}"{wh} role="img" aria-label="{title}">'
            f'<title>{title}</title>{body}</svg>\n')


def mark_ids(product, small=False):
    """The mask id prefix of a product's flat mark: one per mark, the same in every colour."""
    return f"{product}-{'small' if small else 'mark'}-"


def lockup(product, mark, ink):
    """The lockup's body (masks, the mark's group, the name's group), its tight viewBox (x, y, w, h)
    and the top of the mark's 100-unit box, in lockup units (name on baseline 0)."""
    font = TTFont(os.path.join(FONTS, "IBMPlexMono-SemiBold.woff2"))
    scale = FONT_SIZE / font["head"].unitsPerEm
    pitch = font["hmtx"]["zero"][0] * scale + TRACKING * FONT_SIZE  # 59
    x0, y0, x1, y1 = FLAT[product]["box"]
    k = MARK_SCALE
    tx, ty = -x0 * k, -MARK_RISE * FONT_SIZE - (y0 + y1) / 2 * k
    pen = (x1 - x0) * k + NAME_GAP * FONT_SIZE
    paths, box = [], [0, ty + y0 * k, (x1 - x0) * k, ty + y1 * k]  # the painted mark
    for i, ch in enumerate(product):
        d, b, _ = glyph_path(font, ch, i * pitch, scale)
        paths.append(d)
        box = [min(box[0], pen + b[0]), min(box[1], b[1]), max(box[2], pen + b[2]), max(box[3], b[3])]
    defs, marks = flat_mark(FLAT[product], mark, mark_ids(product))
    body = (f'{defs}<g transform="translate({fmt(tx)} {fmt(ty)}) scale({fmt(k)})">{marks}</g>'
            f'<g transform="translate({fmt(pen)} 0)"><path fill="{ink}" d="{" ".join(paths)}"/></g>')
    return body, [float(v) for v in outward(box).split()], ty


def layer_svg(d, transform, fill):
    """An Icon Composer layer: a bare root (exactly viewBox, width and height, as pklnx/dokumentum's
    check expects), one group that maps the 100-unit tile onto the canvas, one filled path."""
    t = f' transform="{transform}"' if transform else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ICON_SIZE} {ICON_SIZE}" width="{ICON_SIZE}" height="{ICON_SIZE}">'
            f'<g transform="scale({fmt(ICON_SCALE)})"><path d="{d}"{t} fill="{fill}"/></g></svg>\n')


def files(product):
    dark, light = COLORS["dark"], COLORS["light"]
    mark = product_colours(product)
    tile = tile_colours(product)
    big, small = FLAT[product], SMALL[product]
    out = {}
    themes = {"dark": (mark["dark"], dark["ink"]), "light": (mark["light"], light["ink"]),
              "black": ("#000000", "#000000"), "white": ("#ffffff", "#ffffff")}
    for name, (fill, _) in themes.items():
        out[f"{product}-mark-{name}.svg"] = svg(f"0 0 {big['grid']} {big['grid']}", product, "".join(flat_mark(big, fill, mark_ids(product))))
    for name in ("dark", "light"):
        out[f"{product}-mark-small-{name}.svg"] = svg(
            f"0 0 {small['grid']} {small['grid']}", product, "".join(flat_mark(small, mark[name], mark_ids(product, True))))
    for name, (fill, ink) in themes.items():
        body, vb, _ = lockup(product, fill, ink)
        out[f"{product}-lockup-{name}.svg"] = svg(" ".join(fmt(v) for v in vb), product, body)
    # The favicon: flat, the tile's bottom colour with the small variant in white (maintainer, P3).
    defs, marks = flat_mark(small, "#ffffff", mark_ids(product, True))
    out[f"{product}-favicon.svg"] = svg(
        f"0 0 {FAVICON} {FAVICON}", product, f'{defs}<rect width="{FAVICON}" height="{FAVICON}" rx="{FAVICON_RX}" fill="{tile["bottom"]}"/>{marks}')
    for mode in ("default", "dark", "tinted"):
        out[f"{product}-app-icon-{mode}.svg"] = app_icon_svg(product, product, mode, product)
    out[f"{product}-apple-touch-icon.svg"] = app_icon_svg(product, product, "default", product, "touch")
    out[f"{product}-icon-maskable.svg"] = app_icon_svg(product, product, "default", product, "maskable")
    if product in ICON_LAYERS:
        for name, d, transform, fill, _ in icon_layers(product):
            out[f"{product}-icon-layer-{name}.svg"] = layer_svg(d, transform, fill)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    for product in PRODUCTS:
        for name, content in files(product).items():
            with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
                f.write(content)
        print(product, "lockup viewBox", " ".join(fmt(v) for v in lockup(product, "", "")[1]))
        if product in ICON_LAYERS:
            print(product, "icon.json opacities", ", ".join(f"{n} {opacity(o)}" for n, _, _, _, o in icon_layers(product)))


if __name__ == "__main__":
    main()
