"""Shapes, colours and the app-icon renderer of the logos (pklnx/design-system-legacy#91).

Standard library only: build_logo.py (pklnx) and build_product_logos.py (the products) import
it, so the app icons, the flat marks and the Icon Composer layers have one source.

- colour(value, scope): a logo colour of theme/brand.json resolved to its hex. A colour is
  written there as a hex, as a palette key ("indigo"), as the name of another colour of the same
  scope (an app-icon mode's own keys, or "top", "bottom", "deep" of the tile it is drawn on), or
  as a path into `logo` ("tiles.dokumentum.deep"). Palette colours are always keys.
- env(): the rounded rectangle of the app glyphs (quadratic corners).
- The plate shapes of the pklnx mark: offset outlines of convex polygons (straight lines and
  circular arcs), so every plate is one plain filled path that inlines anywhere.
- The product glyphs of dokumentum (plan of pklnx/design-system-legacy#91, "App glyphs") and
  archivum (plan of #50, concept B "Archive tray"), on the 100-unit grid: one list of parts per
  product (GLYPH_PARTS), drawn by the app icons; dokumentum's parts are also split into its Icon
  Composer layers (icon_layers()). archivum is a web app and has none.
- The flat product marks (100-unit grid) and their small variants (32-unit grid): FLAT and SMALL,
  drawn by flat_mark(): a shape behind another is masked by the shapes above it (a black stroke of
  2 x gap with round joins), inner details are black knockouts in the same mask; the visible
  shapes are fills in one colour.
- app_icon_svg(glyph, tile, mode, title, shape): the app icon after Apple's iOS icons (plan of pklnx/design-system-legacy#91,
  "App-icon tile"): the tile's ground gradient, a highlight, the glyph with a soft shadow, a rim;
  as the full-bleed touch icon and the maskable icon without the rim.
"""
import json
import math
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

with open(os.path.join(ROOT, "theme/brand.json"), encoding="utf-8") as _f:
    BRAND = json.load(_f)
PALETTE = {k: v["hex"].lower() for k, v in BRAND["palette"].items()}
LOGO = BRAND["logo"]


def fmt(v):
    """A number with at most 2 decimals and no trailing zeros."""
    return ("%.2f" % v).rstrip("0").rstrip(".")


def opacity(v):
    """An opacity with up to 3 decimals (the dark frost 0x88 is 0.533)."""
    return ("%.3f" % v).rstrip("0").rstrip(".")


def colour(value, scope=None):
    """A logo colour of brand.json as its lowercase hex (see the module docstring)."""
    seen = []
    while True:
        if not isinstance(value, str):
            raise ValueError(f"not a colour: {value!r}")
        if value.startswith("#"):
            if len(value) != 7:
                raise ValueError(f"colours are #rrggbb: {value}")
            return value.lower()
        if value in seen:
            raise ValueError(f"colour reference loop: {' -> '.join(seen + [value])}")
        seen.append(value)
        if value in PALETTE:
            return PALETTE[value]
        if scope and value in scope:
            value = scope[value]
            continue
        node = LOGO
        for part in value.split("."):
            if not isinstance(node, dict) or part not in node:
                raise ValueError(f"unknown colour {value!r}")
            node = node[part]
        value = node
        scope = None


def theme_colours(theme):
    """ink, ground and star of `logo.light` or `logo.dark`, resolved."""
    return {k: colour(v) for k, v in LOGO[theme].items()}


def tile_colours(product):
    """top, bottom and deep of a product's app-icon tile, resolved."""
    return {k: colour(v) for k, v in LOGO["tiles"][product].items()}


def env(x, y, w, h, r):
    """Rounded rectangle with quadratic corners, as the approved drafts draw it."""
    return (f"M{fmt(x + r)} {fmt(y)} H{fmt(x + w - r)} Q{fmt(x + w)} {fmt(y)} {fmt(x + w)} {fmt(y + r)} "
            f"V{fmt(y + h - r)} Q{fmt(x + w)} {fmt(y + h)} {fmt(x + w - r)} {fmt(y + h)} H{fmt(x + r)} "
            f"Q{fmt(x)} {fmt(y + h)} {fmt(x)} {fmt(y + h - r)} V{fmt(y + r)} Q{fmt(x)} {fmt(y)} {fmt(x + r)} {fmt(y)} Z")


# ---------------------------------------------------------------- plates (offset outlines)

def diamond(cx, cy, hw, hh):
    """The plate: top, right, bottom, left vertex (clockwise on screen, y down)."""
    return [(cx, cy - hh), (cx + hw, cy), (cx, cy + hh), (cx - hw, cy)]


def _normals(pts):
    """Outward unit normal of each edge pts[i] -> pts[i+1] of a clockwise (on screen) polygon."""
    out = []
    for i, a in enumerate(pts):
        b = pts[(i + 1) % len(pts)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        n = math.hypot(dx, dy)
        out.append((dy / n, -dx / n))
    return out


def _off(p, n, r):
    return (p[0] + n[0] * r, p[1] + n[1] * r)


def _pt(p):
    return f"{fmt(p[0])} {fmt(p[1])}"


def _meet(p1, d1, p2, d2):
    """Intersection of the lines p1 + t d1 and p2 + s d2."""
    det = d1[0] * -d2[1] - d1[1] * -d2[0]
    t = ((p2[0] - p1[0]) * -d2[1] - (p2[1] - p1[1]) * -d2[0]) / det
    return (p1[0] + t * d1[0], p1[1] + t * d1[1])


def rounded(pts, r):
    """The convex polygon grown by r: its edges moved out by r, joined by arcs of radius r."""
    ns = _normals(pts)
    d = [f"M{_pt(_off(pts[0], ns[0], r))}"]
    for i in range(len(pts)):
        b = pts[(i + 1) % len(pts)]
        d.append(f"L{_pt(_off(b, ns[i], r))}")
        d.append(f"A{fmt(r)} {fmt(r)} 0 0 1 {_pt(_off(b, ns[(i + 1) % len(pts)], r))}")
    return " ".join(d) + " Z"

def poly(pts):
    """A closed polygon as path data (straight edges, sharp corners)."""
    return "M" + " L".join(_pt(q) for q in pts) + " Z"


def band(pts, t):
    """The open polyline pts drawn as a filled band of thickness t: mitred joins, butt ends."""
    h = t / 2

    def normal(a, b):
        dx, dy = b[0] - a[0], b[1] - a[1]
        n = math.hypot(dx, dy)
        return (-dy / n, dx / n)

    segs = [(pts[i], pts[i + 1], normal(pts[i], pts[i + 1])) for i in range(len(pts) - 1)]

    def side(sign):
        out = []
        for i, p in enumerate(pts):
            if i in (0, len(pts) - 1):
                n = segs[0 if i == 0 else -1][2]
                out.append((p[0] + sign * h * n[0], p[1] + sign * h * n[1]))
            else:
                (a, _, n1), (_, c, n2) = segs[i - 1], segs[i]
                p1 = (a[0] + sign * h * n1[0], a[1] + sign * h * n1[1])
                p2 = (p[0] + sign * h * n2[0], p[1] + sign * h * n2[1])
                out.append(_meet(p1, (p[0] - a[0], p[1] - a[1]), p2, (c[0] - p[0], c[1] - p[1])))
        return out

    return poly(side(1) + side(-1)[::-1])


def flap_area(plate, dip):
    """The closed flap of a lying letter (a diamond: top, right, bottom, left): the part of the
    plate above the chevron from its left vertex to `dip` below its centre and on to its right vertex."""
    T, R, B, L = plate
    return poly([L, T, R, (T[0], (T[1] + B[1]) / 2 + dip)])


def flap(plate, inset, dip, t):
    """The flap chevron of a lying letter: from `inset` inside its left and right vertices to `dip`
    below its centre, as a band of thickness t."""
    T, R, B, L = plate
    cy = (T[1] + B[1]) / 2
    return band([(L[0] + inset, L[1]), (T[0], cy + dip), (R[0] - inset, R[1])], t)


def tray(cx, cy, hw, hh, depth):
    """The open tray of archivum (plan of #50): its rim, its outline and its front faces.

    - rim: the diamond (top, right, bottom, left) centred at (cx, cy), half-width hw, half-height hh;
    - outline: the rim's top and right vertex, the front faces' lower edge (the right, bottom and
      left vertex moved down by depth), the left vertex: the whole tray seen from above, convex;
    - faces: the two front faces as one polygon (L, B, R, R+d, B+d, L+d), CONCAVE at B.

    `faces` goes through rounded(), which is written for convex polygons, on purpose: that is the
    picked shape. At the reflex vertex (the rim's front corner B) the grown outline runs past the
    corner and arcs back, a small self-crossing loop of about 1.3 x 0.5 units. The default nonzero
    fill fills it (winding 2 inside the loop), and the lit overlay draws the same path. Do not add
    fill-rule="evenodd" (it would punch a pinhole there) and do not "fix" the path: the exact path
    strings are pinned by scripts/product-logos.test.mjs."""
    rim = diamond(cx, cy, hw, hh)
    T, R, B, L = rim
    outline = [T, R, (R[0], R[1] + depth), (B[0], B[1] + depth), (L[0], L[1] + depth), L]
    faces = [L, B, R, (R[0], R[1] + depth), (B[0], B[1] + depth), (L[0], L[1] + depth)]
    return rim, outline, faces



def cut_plate(lower, r, upper, g):
    """The visible part of a lower plate: the plate grown by r, minus the plate above grown by g.

    Both are diamonds (top, right, bottom, left) of the same width, the upper one higher, so the
    cut runs along the upper plate's two lower edges and around its bottom vertex. The outline
    starts where the lower plate's upper-left edge meets the cut, runs anticlockwise (on screen)
    round the left, bottom and right vertices to the cut on the right, and back along the cut."""
    n, nu = _normals(lower), _normals(upper)
    T, R, B, L = lower
    Ru, Bu, Lu = upper[1], upper[2], upper[3]
    left = _meet(_off(L, n[3], r), (T[0] - L[0], T[1] - L[1]), _off(Lu, nu[2], g), (Bu[0] - Lu[0], Bu[1] - Lu[1]))
    right = _meet(_off(T, n[0], r), (R[0] - T[0], R[1] - T[1]), _off(Ru, nu[1], g), (Bu[0] - Ru[0], Bu[1] - Ru[1]))
    for p, a, b in ((left, L, T), (right, T, R)):
        # The meeting point must lie on the visible part of the lower plate's upper edge.
        lo, hi = sorted((a[0], b[0]))
        if not lo < p[0] < hi:
            raise ValueError(f"the plates do not overlap as a stack: cut at {p}")
    d = [f"M{_pt(left)}", f"L{_pt(_off(L, n[3], r))}", f"A{fmt(r)} {fmt(r)} 0 0 0 {_pt(_off(L, n[2], r))}",
         f"L{_pt(_off(B, n[2], r))}", f"A{fmt(r)} {fmt(r)} 0 0 0 {_pt(_off(B, n[1], r))}",
         f"L{_pt(_off(R, n[1], r))}", f"A{fmt(r)} {fmt(r)} 0 0 0 {_pt(_off(R, n[0], r))}",
         f"L{_pt(right)}", f"L{_pt(_off(Bu, nu[1], g))}", f"A{fmt(g)} {fmt(g)} 0 0 1 {_pt(_off(Bu, nu[2], g))}", "Z"]
    return " ".join(d)


# The flat pklnx mark on its 64-unit grid (approved 2:1, plan of pklnx/design-system-legacy#91): three plates 52 x 26,
# centres 11 apart and the stack centred on the grid; every plate rounded by 1.2 (the draft's
# stroke 2.4 with round joins), each lower plate cut by the plate above grown by 3.2 (the draft's
# mask stroke 6.4), which leaves a visible gap of 2.0.
PLATE_HW, PLATE_HH = 26, 13
PLATE_CENTRES = (21, 32, 43)  # top, middle, bottom
PLATE_ROUND = 1.2
PLATE_CUT = 3.2


def pklnx_plates():
    """The three plates of the flat pklnx mark as paths: top, middle, bottom."""
    ds = [diamond(32, y, PLATE_HW, PLATE_HH) for y in PLATE_CENTRES]
    return [rounded(ds[0], PLATE_ROUND)] + [cut_plate(ds[i], PLATE_ROUND, ds[i - 1], PLATE_CUT) for i in (1, 2)]


def pklnx_plates_box():
    """The painted box (minx, miny, maxx, maxy) of the flat mark: the outer vertices grown by the rounding."""
    top, bottom = PLATE_CENTRES[0], PLATE_CENTRES[-1]
    return (32 - PLATE_HW - PLATE_ROUND, top - PLATE_HH - PLATE_ROUND, 32 + PLATE_HW + PLATE_ROUND, bottom + PLATE_HH + PLATE_ROUND)


# ---------------------------------------------------------------- product shapes (plan of pklnx/design-system-legacy#91)

def capsule(x, y, w, h):
    """The rect (x, y, w, h) with rx = h / 2 as a path: two half circles joined by straight lines."""
    r = h / 2
    return (f"M{fmt(x + r)} {fmt(y)} H{fmt(x + w - r)} A{fmt(r)} {fmt(r)} 0 0 1 {fmt(x + w - r)} {fmt(y + h)} "
            f"H{fmt(x + r)} A{fmt(r)} {fmt(r)} 0 0 1 {fmt(x + r)} {fmt(y)} Z")


# The shapes of the product glyphs on the 100-unit grid, as the approved draft draws them. A shape
# is ("path", d, transform) or ("rect", x, y, w, h, rx).
DOC_BACK = ("path", "M34 12 H62 L78 28 V80 Q78 85 73 85 H34 Q29 85 29 80 V17 Q29 12 34 12 Z", "rotate(9 55 50)")
DOC_FRONT = ("path", "M27 18 H56 L73 35 V84 Q73 89 68 89 H27 Q22 89 22 84 V23 Q22 18 27 18 Z", None)
DOC_FOLD = ("path", "M56 18 V30 Q56 35 61 35 H73 Z", None)
DOC_FOLD_CUT = "M56 18 V30 Q56 35 61 35 H73 L73 37 H61 Q54 37 54 30 V18 Z"  # the fold as a band (flat mark)
DOC_LINES = tuple(("rect", 31, y, w, 4.5, 2.25) for y, w in ((47, 33), (56, 33), (65, 33), (74, 22)))
DOC_BOOKMARK = ("path", "M31 18 H43 V36 L37 31.5 L31 36 Z", None)

# archivum, concept B "Archive tray" (plan of #50, picked by the maintainer on 2026-12-20): an
# open isometric tray, its rim 68 x 34 centred at (50, 54) with front faces 11 deep, and two
# letters 52 x 26 filed in it with the plates' step of 14; the upper letter is lit and carries the
# envelope flap. Small variant (32-unit grid): rim 24 x 12 centred at (16, 18), faces 4 deep,
# letters 16 x 8 centred at y 16 and 10, no flap.
ARC_RIM, ARC_OUTLINE, ARC_FACES = tray(50, 54, 34, 17, 11)
ARC_LOWER = diamond(50, 49, 26, 13)
ARC_UPPER = diamond(50, 35, 26, 13)
ARC_DIP = 6  # the flap's tip below the upper letter's centre
ARC_ROUND = 1.5  # the rounding of the flat mark's shapes (and of the glyph's front faces)
ARC_TRAY = ("path", poly(ARC_RIM), None)
ARC_LOWER_GLYPH = ("path", rounded(ARC_LOWER, 2), None)
ARC_UPPER_GLYPH = ("path", rounded(ARC_UPPER, 3), None)
ARC_FLAP = ("path", flap_area(ARC_UPPER, ARC_DIP), None)
ARC_EDGE = ("path", flap(ARC_UPPER, 1.5, ARC_DIP, 4), None)
ARC_FACES_GLYPH = ("path", rounded(ARC_FACES, ARC_ROUND), None)
_, ARC_S_OUTLINE, _ = tray(16, 18, 12, 6, 4)
ARC_S_LOWER = diamond(16, 16, 8, 4)
ARC_S_UPPER = diamond(16, 10, 8, 4)
ARC_S_ROUND = 0.5



def shape_d(shape):
    """A shape as path data: a rect as env() (the flat marks' knockouts) unless it is a capsule."""
    if shape[0] == "path":
        return shape[1]
    _, x, y, w, h, r = shape
    return env(x, y, w, h, r)


def shape_element(shape, paint):
    """A shape as an SVG element with the given paint attributes."""
    if shape[0] == "path":
        t = f' transform="{shape[2]}"' if shape[2] else ""
        return f'<path d="{shape[1]}"{t} {paint}/>'
    _, x, y, w, h, r = shape
    return f'<rect x="{fmt(x)}" y="{fmt(y)}" width="{fmt(w)}" height="{fmt(h)}" rx="{fmt(r)}" {paint}/>'


# The parts of each product glyph in drawing order: (name, shapes, paint, opacity, lit). The paint
# is a colour of the app-icon mode: "frost" (the back layer, with the mode's frost opacity),
# "glyph" (the glyph gradient, with the edge light when lit is true), "accent" or "cut". The app
# icons draw these parts; dokumentum's Icon Composer layers are the same parts, one per file.
GLYPH_PARTS = {
    "dokumentum": (
        ("back", (DOC_BACK,), "frost", None, False),
        ("front", (DOC_FRONT,), "glyph", None, True),
        ("fold", (DOC_FOLD,), "accent", 0.2, False),
        ("lines", DOC_LINES, "accent", 0.32, False),
        ("bookmark", (DOC_BOOKMARK,), "accent", None, False),
    ),
    "archivum": (
        ("tray", (ARC_TRAY,), "frost", 0.7, False),
        ("lower", (ARC_LOWER_GLYPH,), "frost", None, False),
        ("upper", (ARC_UPPER_GLYPH,), "glyph", None, True),
        ("flap", (ARC_FLAP,), "accent", 0.2, False),
        ("edge", (ARC_EDGE,), "accent", None, False),
        ("faces", (ARC_FACES_GLYPH,), "glyph", None, True),
    ),
}


def parts_glyph(product):
    """The app glyph of a product, drawn from its GLYPH_PARTS with the paints of app_icon_svg."""
    def draw(p):
        out = []
        for _, shapes, paint, alpha, lit in GLYPH_PARTS[product]:
            fill = {"frost": p["frost"], "glyph": 'fill="url(#glyph)"', "accent": f'fill="{p["accent"]}"', "cut": f'fill="{p["cut"]}"'}[paint]
            if alpha is not None:
                fill += f' opacity="{opacity(alpha)}"'
            for shape in shapes:
                out.append(shape_element(shape, fill))
                if lit:
                    out.append(p["lit"](shape_d(shape)))
        return "".join(out)
    return draw


# The flat product marks (100-unit grid, gap 3) and their small variants (32-unit grid, gap 1):
# per layer, in drawing order, (shape, indices of the layers above that cut it, knockouts), and the
# painted box (minx, miny, maxx, maxy) that the tests check against a render.
FLAT = {
    "dokumentum": {"grid": 100, "gap": 3, "box": (22, 9, 81.2, 89), "layers": (
        (DOC_BACK, (1,), ()),
        (DOC_FRONT, (), tuple(shape_d(s) for s in DOC_LINES) + (DOC_BOOKMARK[1], DOC_FOLD_CUT)),
    )},
    # The tray as one outline (rim and front faces), the letters cut into it. The box: the
    # outline's left, right and bottom vertices and the upper letter's top vertex, grown by the
    # rounding: (14.5, 20.5, 85.5, 83.5).
    "archivum": {"grid": 100, "gap": 3, "box": (ARC_OUTLINE[5][0] - ARC_ROUND, ARC_UPPER[0][1] - ARC_ROUND,
                                                 ARC_OUTLINE[1][0] + ARC_ROUND, ARC_OUTLINE[3][1] + ARC_ROUND), "layers": (
        (("path", rounded(ARC_OUTLINE, ARC_ROUND), None), (1,), ()),
        (("path", rounded(ARC_LOWER, ARC_ROUND), None), (2,), ()),
        (("path", rounded(ARC_UPPER, ARC_ROUND), None), (), (flap(ARC_UPPER, 5, ARC_DIP, 4),)),
    )},
}
SMALL = {
    "dokumentum": {"grid": 32, "gap": 1, "box": (6, 4, 26, 28), "layers": (
        (("path", env(12, 4, 14, 20, 2), None), (1,), ()),
        (("path", "M8 8 H16 L22 14 V26 Q22 28 20 28 H8 Q6 28 6 26 V10 Q6 8 8 8 Z", None), (),
         ("M10 8 H14 V16 L12 14 L10 16 Z", env(10, 18, 8, 2, 1), env(10, 22, 6, 2, 1))),
    )},
    # Box: (3.5, 5.5, 28.5, 28.5), the outline and the upper letter grown by the rounding.
    "archivum": {"grid": 32, "gap": 1, "box": (ARC_S_OUTLINE[5][0] - ARC_S_ROUND, ARC_S_UPPER[0][1] - ARC_S_ROUND,
                                                ARC_S_OUTLINE[1][0] + ARC_S_ROUND, ARC_S_OUTLINE[3][1] + ARC_S_ROUND), "layers": (
        (("path", rounded(ARC_S_OUTLINE, ARC_S_ROUND), None), (1,), ()),
        (("path", rounded(ARC_S_LOWER, ARC_S_ROUND), None), (2,), ()),
        (("path", rounded(ARC_S_UPPER, ARC_S_ROUND), None), (), ()),
    )},
}


def flat_mark(spec, fill, ids):
    """A flat mark of FLAT or SMALL in one colour: its <defs> (one mask per layer that is cut or
    has knockouts) and its body (each layer one filled path, in a group that carries the mask, so
    a turned shape keeps its mask unturned). Mask ids are `ids` plus the layer's index: the same
    for every colour of a mark, so two colours of one mark inlined in one page share equal masks."""
    g, layers = spec["grid"], spec["layers"]
    defs, body = [], []
    for i, (shape, cut_by, holes) in enumerate(layers):
        own = shape_element(shape, f'fill="{fill}"')
        if not cut_by and not holes:
            body.append(own)
            continue
        cuts = "".join(shape_element(layers[j][0], f'fill="#000000" stroke="#000000" stroke-width="{fmt(2 * spec["gap"])}" stroke-linejoin="round"')
                       for j in cut_by)
        knock = "".join(f'<path d="{d}" fill="#000000"/>' for d in holes)
        defs.append(f'<mask id="{ids}{i}" maskUnits="userSpaceOnUse" x="0" y="0" width="{g}" height="{g}">'
                    f'<rect width="{g}" height="{g}" fill="#ffffff"/>{cuts}{knock}</mask>')
        body.append(f'<g mask="url(#{ids}{i})">{own}</g>')
    return f'<defs>{"".join(defs)}</defs>', "".join(body)


def product_colours(product):
    """The flat mark's colour of a product on light and on dark (brand.json `logo.marks`), resolved."""
    return {k: colour(v) for k, v in LOGO["marks"][product].items()}


# ---------------------------------------------------------------- app icons

TILE_RX = 22.5  # corner radius of the 100-unit app-icon tile
FRONT_ROUND = 3  # the front plate of the pklnx glyph: the draft's stroke of 6 with round joins


def pklnx_glyph(p):
    """pklnx: three stacked plates on the 100-unit grid, plate(y) = M50 y L84 y+17 L50 y+34 L16 y+17 Z."""
    def plate(y):
        return diamond(50, y + 17, 34, 17)

    front = rounded(plate(18), FRONT_ROUND)
    return (f'<path d="{poly(plate(48))}" {p["frost"]} opacity="0.7"/>'
            f'<path d="{poly(plate(34))}" {p["frost"]}/>'
            f'<path d="{front}" fill="url(#glyph)"/>{p["lit"](front)}')


GLYPHS = {"pklnx": pklnx_glyph, **{p: parts_glyph(p) for p in GLYPH_PARTS}}


def mode_colours(tile, mode):
    """The colours of an app-icon mode (brand.json `logo.modes`) on a product's tile, resolved."""
    m = LOGO["modes"][mode]
    scope = {**LOGO["tiles"][tile], **m}
    out = {k: colour(v, scope) for k, v in m.items() if not k.endswith("-opacity")}
    out.update({k: v for k, v in m.items() if k.endswith("-opacity")})
    return out


# The maskable icon (plan of pklnx/design-system-legacy#91): a 512 canvas, the glyph centred on its painted box at one scale
# for all products, 3.9 px per unit, fixed by maintainer decision (#19). It is a constant, not
# derived from the boxes, so a new product with a wider glyph does not shrink the existing icons:
# a painted box whose half-diagonal leaves the safe circle (radius 0.4 x 512 = 204.8) fails the
# build instead. The binding limit is the rendered glyph with its shadow, not the box: dokumentum's
# box (half-diagonal 49.76) would fit up to 4.116, but at 4.0 its shadow reaches r 205.2; at 3.9 it
# reaches r 199.3 (the rendered check in scripts/product-logos.test.mjs). archivum's box
# (half-diagonal 47.46) reaches r 185.1; its box corners are not painted, and the rendered glyph
# with its shadow reaches r 157.4 (#50).
MASKABLE = 512
SAFE_RADIUS = 0.4 * MASKABLE
MASKABLE_SCALE = 3.9
for _b in (FLAT[p]["box"] for p in GLYPH_PARTS):
    if math.hypot(_b[2] - _b[0], _b[3] - _b[1]) / 2 * MASKABLE_SCALE > SAFE_RADIUS:
        raise ValueError(f"a painted box {_b} leaves the maskable safe circle at scale {MASKABLE_SCALE}")


def maskable_transform(product):
    """Centres the glyph's painted box on the maskable canvas at MASKABLE_SCALE."""
    x0, y0, x1, y1 = FLAT[product]["box"]
    c = MASKABLE / 2
    return f"translate({fmt(c - (x0 + x1) / 2 * MASKABLE_SCALE)} {fmt(c - (y0 + y1) / 2 * MASKABLE_SCALE)}) scale({fmt(MASKABLE_SCALE)})"


def app_icon_svg(glyph, tile, mode, title, shape="tile"):
    """The app icon of a glyph on a product's tile in one mode (default, dark, tinted).

    Layers, in this order: the ground (rounded tile, vertical gradient), the highlight (radial
    gradient from the top left), the glyph in a group with the drop shadow, the rim. The glyph
    draws its back layers in the frost colour, its front layers in the glyph gradient with the
    edge light ("lit"). Opacities are fill-opacity and opacity attributes; ids are unique per file.

    shape "tile" is the rounded tile with the rim; "touch" the full-bleed square without rim (iOS
    rounds the corners), the glyph at its tile position; "maskable" the full-bleed 512 canvas
    without rim, the glyph scaled into the safe circle (maskable_transform)."""
    c = mode_colours(tile, mode)
    frost = f'fill="{c["frost"]}" fill-opacity="{opacity(c["frost-opacity"])}"'
    parts = {
        "frost": frost,
        "accent": c["accent"],
        "cut": c["cut"],
        "lit": lambda d: f'<path d="{d}" fill="url(#lit)" opacity="0.9"/>',
    }
    rim = shape == "tile"
    defs = (
        f'<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c["ground-top"]}"/>'
        f'<stop offset="1" stop-color="{c["ground-bottom"]}"/></linearGradient>'
        f'<linearGradient id="glyph" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c["glyph-top"]}"/>'
        f'<stop offset="1" stop-color="{c["glyph-bottom"]}"/></linearGradient>'
        f'<radialGradient id="highlight" cx="0.3" cy="0" r="1"><stop offset="0" stop-color="#ffffff" stop-opacity="{opacity(c["highlight-opacity"])}"/>'
        f'<stop offset="0.6" stop-color="#ffffff" stop-opacity="0"/></radialGradient>'
        + ('<linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.7"/>'
           '<stop offset="0.5" stop-color="#ffffff" stop-opacity="0.08"/><stop offset="1" stop-color="#ffffff" stop-opacity="0.35"/></linearGradient>'
           if rim else "")
        + '<linearGradient id="lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/>'
        '<stop offset="0.12" stop-color="#ffffff" stop-opacity="0"/></linearGradient>'
        f'<filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="2.5" stdDeviation="2.6" '
        f'flood-color="{c["shadow"]}" flood-opacity="0.45"/></filter>'
    )
    size = MASKABLE if shape == "maskable" else 100
    rx = f' rx="{fmt(TILE_RX)}"' if shape == "tile" else ""
    glyph_g = f'<g filter="url(#shadow)">{GLYPHS[glyph](parts)}</g>'
    if shape == "maskable":
        glyph_g = f'<g transform="{maskable_transform(glyph)}">{glyph_g}</g>'
    body = (
        f'<rect width="{size}" height="{size}"{rx} fill="url(#ground)"/>'
        f'<rect width="{size}" height="{size}"{rx} fill="url(#highlight)"/>'
        f'{glyph_g}'
        + ('<rect x="0.6" y="0.6" width="98.8" height="98.8" rx="22" fill="none" stroke="url(#rim)" stroke-width="1.2"/>' if rim else "")
    )
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" role="img" aria-label="{title}">'
            f'<title>{title}</title><defs>{defs}</defs>{body}</svg>\n')


def icon_layers(product):
    """The Icon Composer layers of a product's app icon (plan of pklnx/design-system-legacy#91), bottom to top: per part of
    GLYPH_PARTS its name, its shapes as one path (a capsule rect as its exact outline), its flat
    fill (the default mode's paint: frost, glyph top or accent) and the opacity that the app's
    icon.json gives the layer (the frost opacity, 1 or the part's own)."""
    c = mode_colours(product, "default")
    fills = {"frost": c["frost"], "glyph": c["glyph-top"], "accent": c["accent"], "cut": c["cut"]}
    out = []
    for name, shapes, paint, alpha, _ in GLYPH_PARTS[product]:
        for s in shapes:
            if s[0] == "rect" and s[5] * 2 != s[4]:
                raise ValueError(f"{product} {name}: a layer rect must be a capsule (rx = height / 2)")
        d = " ".join(s[1] if s[0] == "path" else capsule(*s[1:5]) for s in shapes)
        turns = {s[2] for s in shapes if s[0] == "path"} - {None}
        if len(turns) > 1 or (turns and len(shapes) > 1):
            raise ValueError(f"{product} {name}: one transform per layer")
        op = c["frost-opacity"] if paint == "frost" else (1 if alpha is None else alpha)
        out.append((name, d, next(iter(turns), None), fills[paint], op))
    return out
