"""Draft marks of the product archivum: three concepts for the maintainer's pick (throwaway).

Not part of the build: nothing in scripts/ imports this file, and the drafts are deleted with the
drafts pull request once a concept is picked. The chosen concept's shape data is copied from here
into the plan and then into scripts/logo_icons.py.

It reuses the real renderers, so a draft looks exactly like a finished file:

- scripts/logo_icons.py: diamond(), rounded(), env(), capsule(), flat_mark(), app_icon_svg();
- scripts/build_product_logos.py: files() (marks, small variants, lockups, favicon, app icons),
  called once per concept with that concept's shapes put in place of the product "archivum".

The colours are the tentative `logo.tiles.archivum` and `logo.marks.archivum` of theme/brand.json;
this file holds no colour of its own.

Concepts (100-unit grid for the glyph and the flat mark, 32-unit grid for the small variant):

- A "Mail stack": the three plates of the pklnx mark; the top plate is a letter with a flap
  chevron from its left and right vertices to just below its centre.
- B "Archive tray": the bottom plate is an open isometric tray (the diamond with two front faces);
  two plates lie filed in it with the plates' step, the top one with a small flap chevron.
- C "Front-view envelopes": three envelopes seen from the front with the plates' vertical step,
  built like dokumentum's sheets: the rear one turned, the front one lit with the flap and one
  label capsule.

Writes, per concept, drafts/archivum/<A|B|C>/ (marks, small variants, favicon, app icons,
lockups), the maskable icons for the safe-circle check to drafts/archivum/.render/ (not tracked),
drafts/archivum/contact-sheet.svg and drafts/archivum/shapes.json (boxes and checks for
render_drafts.mjs). Then run `node drafts/archivum/render_drafts.mjs`.

    python3 drafts/archivum/archivum_drafts.py   # Python 3.13 with scripts/requirements-logo.txt
"""
import json
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, "scripts"))

import logo_icons as li  # noqa: E402
import build_product_logos as bpl  # noqa: E402
from build_logo import glyph_path, FONTS  # noqa: E402
from fontTools.ttLib import TTFont  # noqa: E402

fmt = li.fmt
PRODUCT = "archivum"


# ---------------------------------------------------------------- geometry helpers

def poly(pts):
    """A closed polygon as path data."""
    return "M" + " L".join(f"{fmt(x)} {fmt(y)}" for x, y in pts) + " Z"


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
            if i == 0:
                n = segs[0][2]
                out.append((p[0] + sign * h * n[0], p[1] + sign * h * n[1]))
            elif i == len(pts) - 1:
                n = segs[-1][2]
                out.append((p[0] + sign * h * n[0], p[1] + sign * h * n[1]))
            else:
                (a, _, n1), (_, c, n2) = segs[i - 1], segs[i]
                p1 = (a[0] + sign * h * n1[0], a[1] + sign * h * n1[1])
                p2 = (p[0] + sign * h * n2[0], p[1] + sign * h * n2[1])
                out.append(li._meet(p1, (p[0] - a[0], p[1] - a[1]), p2, (c[0] - p[0], c[1] - p[1])))
        return out

    return poly(side(1) + side(-1)[::-1])


def along(a, b, f):
    """The point at fraction f of the way from a to b."""
    return (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)


def path(d, transform=None):
    return ("path", d, transform)


def flap_area(plate, dip, inset=0):
    """The closed flap of a lying letter: the part of the plate above the chevron, from its left
    vertex over the top vertex to its right vertex and back to `dip` below its centre."""
    T, R, B, L = plate
    cy = (T[1] + B[1]) / 2
    return poly([(L[0] + inset, L[1]), T, (R[0] - inset, R[1]), (T[0], cy + dip)])


def flap(plate, inset, dip, t):
    """The flap chevron of a lying letter (diamond top, right, bottom, left): from just inside its
    left and right vertices to `dip` below its centre, as a band of thickness t."""
    T, R, B, L = plate
    cy = (T[1] + B[1]) / 2
    return band([(L[0] + inset, L[1]), (T[0], cy + dip), (R[0] - inset, R[1])], t)


# ---------------------------------------------------------------- concept A: "Mail stack"

A_DIP = 8  # the flap's tip below the top plate's centre


def concept_a():
    # The pklnx app glyph's plates: plate(y) = diamond(50, y + 17, 34, 17), y = 18, 34, 48.
    top, mid, bot = (li.diamond(50, y + 17, 34, 17) for y in (18, 34, 48))
    front = li.rounded(top, 3)
    parts = (
        ("bottom", (path(poly(bot)),), "frost", 0.7, False),
        ("middle", (path(poly(mid)),), "frost", None, False),
        ("top", (path(front),), "glyph", None, True),
        ("flap", (path(flap_area(top, A_DIP)),), "accent", 0.2, False),
        ("edge", (path(flap(top, 1.5, A_DIP, 4)),), "accent", None, False),
    )
    r = 2
    flat = {"grid": 100, "gap": 3, "box": (16 - r, 18 - r, 84 + r, 82 + r), "layers": (
        (path(li.rounded(bot, r)), (1,), ()),
        (path(li.rounded(mid, r)), (2,), ()),
        (path(li.rounded(top, r)), (), (flap(top, 6, A_DIP, 4.5),)),
    )}
    # Small: plates 24 x 12 on even units (whole pixels at 16 px), step 6, gap 1.
    s_top, s_mid, s_bot = (li.diamond(16, cy, 12, 6) for cy in (10, 16, 22))
    sr = 0.5
    small = {"grid": 32, "gap": 1, "box": (4 - sr, 4 - sr, 28 + sr, 28 + sr), "anchors": (16, 10, 16, 22, 12, 6), "layers": (
        (path(li.rounded(s_bot, sr)), (1,), ()),
        (path(li.rounded(s_mid, sr)), (2,), ()),
        (path(li.rounded(s_top, sr)), (), (flap(s_top, 3, 2, 2),)),
    )}
    return parts, flat, small


# ---------------------------------------------------------------- concept B: "Archive tray"

def tray(cx, cy, hw, hh, depth):
    """The open tray: its rim (a diamond), its outline (rim and front faces) and the front faces."""
    rim = li.diamond(cx, cy, hw, hh)
    T, R, B, L = rim
    outline = [T, R, (R[0], R[1] + depth), (B[0], B[1] + depth), (L[0], L[1] + depth), L]
    faces = [L, B, R, (R[0], R[1] + depth), (B[0], B[1] + depth), (L[0], L[1] + depth)]
    return rim, outline, faces


def concept_b():
    # The tray: rim 68 x 34 centred at (50, 54), front faces 11 deep; the letters 52 x 26 lie in
    # it with the plates' step of 14, the upper one lit with the flap.
    rim, outline, faces = tray(50, 54, 34, 17, 11)
    low = li.diamond(50, 49, 26, 13)
    up = li.diamond(50, 35, 26, 13)
    parts = (
        ("tray", (path(poly(rim)),), "frost", 0.7, False),
        ("lower", (path(li.rounded(low, 2)),), "frost", None, False),
        ("upper", (path(li.rounded(up, 3)),), "glyph", None, True),
        ("flap", (path(flap_area(up, 6)),), "accent", 0.2, False),
        ("edge", (path(flap(up, 1.5, 6, 4)),), "accent", None, False),
        ("faces", (path(li.rounded(faces, 1.5)),), "glyph", None, True),
    )
    # Flat: the tray as one outline (rim and front faces), the letters cut into it.
    r = 1.5
    flat = {"grid": 100, "gap": 3, "box": (16 - r, 22 - r, 84 + r, 82 + r), "layers": (
        (path(li.rounded(outline, r)), (1,), ()),
        (path(li.rounded(low, r)), (2,), ()),
        (path(li.rounded(up, r)), (), (flap(up, 5, 6, 4),)),
    )}
    # Small (32 grid): rim 24 x 12 at (16, 18), faces 4 deep; letters 16 x 8 at y 16 and 10.
    s_rim, s_outline, _ = tray(16, 18, 12, 6, 4)
    s_low = li.diamond(16, 16, 8, 4)
    s_up = li.diamond(16, 10, 8, 4)
    sr = 0.5
    small = {"grid": 32, "gap": 1, "box": (4 - sr, 6 - sr, 28 + sr, 28 + sr), "anchors": (16, 18, 12, 6, 4, 16, 10, 8, 4), "layers": (
        (path(li.rounded(s_outline, sr)), (1,), ()),
        (path(li.rounded(s_low, sr)), (2,), ()),
        (path(li.rounded(s_up, sr)), (), ()),
    )}
    return parts, flat, small


# ---------------------------------------------------------------- concept C: "Front-view envelopes"

C_ENV = (20, 60, 40, 5)  # x, width, height, corner of the three envelopes
C_REAR_Y, C_MID_Y, C_FRONT_Y = 17, 29, 43
C_TURN = (-6, 50, 38)  # the rear envelope's turn: degrees, centre


def concept_c():
    # Three envelopes 60 x 40 with the plates' vertical step: rear (turned, like dokumentum's back
    # sheet), middle, front; the front one lit with the flap (0.2), its edge (0.32) and one label
    # capsule (solid), dokumentum's accent opacities.
    x, w, h, rx = C_ENV
    rear = path(li.env(x, C_REAR_Y, w, h, rx), "rotate(%s %s %s)" % tuple(fmt(v) for v in C_TURN))
    mid = path(li.env(x, C_MID_Y, w, h, rx))
    fy = C_FRONT_Y
    front = path(li.env(x, fy, w, h, rx))
    tip = (50, fy + 21)
    ly = fy + h - 12  # the label capsule's top
    flap_area = path(poly([(x + 3, fy + 1.5), (x + w - 3, fy + 1.5), tip]))
    flap_edge = band([(x + 4, fy + 2), tip, (x + w - 4, fy + 2)], 4)
    capsule = ("rect", x + 8, ly, 20, 5, 2.5)
    parts = (
        ("rear", (rear,), "frost", 0.7, False),
        ("middle", (mid,), "frost", None, False),
        ("front", (front,), "glyph", None, True),
        ("flap", (flap_area,), "accent", 0.2, False),
        ("edge", (path(flap_edge),), "accent", 0.32, False),
        ("label", (capsule,), "accent", None, False),
    )
    flat = {"grid": 100, "gap": 3, "box": None, "layers": (
        (rear, (1,), ()),
        (mid, (2,), ()),
        (front, (), (band([(x + 4, fy + 2), tip, (x + w - 4, fy + 2)], 5), li.env(x + 8, ly, 20, 5, 2.5))),
    )}
    # Small (32 grid): envelopes 24 x 14 / 20 x 12 / 16 x 10, step 4, no turn (whole pixels).
    s_front = path(li.env(4, 14, 24, 14, 2))
    s_mid = path(li.env(6, 10, 20, 12, 2))
    s_rear = path(li.env(8, 6, 16, 10, 2))
    small = {"grid": 32, "gap": 1, "box": (4, 6, 28, 28), "anchors": (4, 14, 24, 14, 6, 10, 20, 12, 8, 6, 16, 10), "layers": (
        (s_rear, (1,), ()),
        (s_mid, (2,), ()),
        (s_front, (), (band([(6, 15), (16, 22), (26, 15)], 2),)),
    )}
    return parts, flat, small


def env_points(x, y, w, h, r, steps=24):
    """Points on the outline of env(x, y, w, h, r): the straight sides and the quadratic corners."""
    pts = []
    corners = (((x + w - r, y), (x + w, y), (x + w, y + r)), ((x + w, y + h - r), (x + w, y + h), (x + w - r, y + h)),
               ((x + r, y + h), (x, y + h), (x, y + h - r)), ((x, y + r), (x, y), (x + r, y)))
    for p0, p1, p2 in corners:
        for i in range(steps + 1):
            t = i / steps
            pts.append(((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
                        (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]))
    return pts


def turn(pts, deg, cx, cy):
    a = math.radians(deg)
    return [(cx + (px - cx) * math.cos(a) - (py - cy) * math.sin(a), cy + (px - cx) * math.sin(a) + (py - cy) * math.cos(a)) for px, py in pts]


def c_box():
    """The painted box of concept C's flat mark: the turned rear's outline where the middle envelope
    does not mask it, and the middle and front envelopes."""
    x, w, h, rx = C_ENV
    g = 3  # the flat gap: the middle envelope masks the rear one up to g outside its outline
    rear = [p for p in turn(env_points(x, C_REAR_Y, w, h, rx), *C_TURN)
            if not (x - g <= p[0] <= x + w + g and C_MID_Y - g <= p[1] <= C_MID_Y + h + g)]
    pts = rear + env_points(x, C_MID_Y, w, h, rx) + env_points(x, C_FRONT_Y, w, h, rx)
    return (min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts))


CONCEPTS = {
    "A": ("Mail stack", concept_a),
    "B": ("Archive tray", concept_b),
    "C": ("Front-view envelopes", concept_c),
}


def install(parts, flat, small):
    """Puts a concept's shapes in place of the product archivum in the shared tables."""
    li.GLYPH_PARTS[PRODUCT] = parts
    li.FLAT[PRODUCT] = flat
    li.SMALL[PRODUCT] = small
    li.GLYPHS[PRODUCT] = li.parts_glyph(PRODUCT)


def details(parts):
    """The number of glyph parts (HIG: few details)."""
    return sum(len(p[1]) for p in parts)


# ---------------------------------------------------------------- contact sheet

def prefix_ids(svg, pre):
    """An SVG file's ids made unique, so several files inline in one sheet."""
    svg = re.sub(r'id="([^"]+)"', lambda m: f'id="{pre}{m.group(1)}"', svg)
    svg = re.sub(r"url\(#([^)]+)\)", lambda m: f"url(#{pre}{m.group(1)})", svg)
    return svg


_n = [0]


def place(svg, x, y, w, h):
    """An SVG file placed as a nested <svg> at (x, y) with size w x h (the sheet's px)."""
    _n[0] += 1
    s = prefix_ids(svg.strip(), f"s{_n[0]}-")
    s = re.sub(r"<title>.*?</title>", "", s)
    head = re.match(r"<svg\b[^>]*>", s).group(0)
    root = re.sub(r'\s(width|height|role|aria-label)="[^"]*"', "", head)
    root = root.replace("<svg ", f'<svg x="{fmt(x)}" y="{fmt(y)}" width="{fmt(w)}" height="{fmt(h)}" ', 1)
    return root + s[len(head):]


FONT = TTFont(os.path.join(FONTS, "IBMPlexMono-SemiBold.woff2"))
FONT_REG = TTFont(os.path.join(FONTS, "IBMPlexMono-Regular.woff2"))


def label(text, x, y, size, fill, font=FONT, alpha=1):
    """Text as paths (no font lookup in resvg): IBM Plex Mono, baseline at y."""
    scale = size / font["head"].unitsPerEm
    pitch = font["hmtx"]["zero"][0] * scale
    ds = []
    for i, ch in enumerate(text):
        if ch == " ":
            continue
        d, _, _ = glyph_path(font, ch, i * pitch, scale)
        ds.append(d)
    op = f' fill-opacity="{alpha}"' if alpha != 1 else ""
    return f'<g transform="translate({fmt(x)} {fmt(y)})"><path fill="{fill}"{op} d="{" ".join(ds)}"/></g>'


def lockup_size(svg, height):
    vb = [float(v) for v in re.search(r'viewBox="([^"]+)"', svg).group(1).split()]
    return vb[2] / vb[3] * height


SHEET_W = 2400
ROW_H = 236
HEAD_H = 120


def sheet(rows, light, dark):
    """The contact sheet: one row per set of files, the columns of the plan, all at 1:1 pixels."""
    ink, ground, dground, dink = light["ink"], light["ground"], dark["ground"], dark["ink"]
    muted = ink  # drawn at reduced opacity
    out = []
    cols = []  # (x, header)
    x0 = 300
    body = []
    for r, (name, sub, f) in enumerate(rows):
        y = HEAD_H + r * ROW_H
        mid = y + ROW_H / 2
        body.append(label(name, 32, mid - 6, 30, ink))
        if sub:
            body.append(label(sub, 32, mid + 30, 18, muted, FONT_REG, 0.6))
        x = x0
        hdr = []

        def put(svg, w, h, header, bg=None, pad=0, gap=28):
            nonlocal x
            if bg:
                body.append(f'<rect x="{fmt(x - pad)}" y="{fmt(mid - h / 2 - pad)}" width="{fmt(w + 2 * pad)}" height="{fmt(h + 2 * pad)}" rx="12" fill="{bg}"/>')
            if svg:
                body.append(place(svg, x, round(mid - h / 2), w, h))
            hdr.append((x + w / 2, header))
            x += w + 2 * pad + gap

        put(f["app-default"], 180, 180, "app 180")
        put(f["app-default"], 64, 64, "app 64")
        put(f["app-dark"], 64, 64, "dark 64")
        put(f["app-tinted"], 64, 64, "tinted 64")
        x += 12
        put(f["mark-light"], 96, 96, "mark 96", ground, 14)
        put(f["mark-dark"], 96, 96, "on dark", dground, 14)
        x += 12
        for s in (32, 24, 16):
            put(f["small-light"], s, s, str(s) if s != 32 else "small 32", ground, 6, 40 if s == 32 else 28)
        x += 8
        for s in (32, 24, 16):
            put(f["small-dark"], s, s, str(s) if s != 32 else "dark 32", dground, 6, 40 if s == 32 else 28)
        x += 12
        put(f["favicon"], 32, 32, "fav 32", None, 0, 40)
        put(f["favicon"], 16, 16, "16")
        x += 12
        lw = lockup_size(f["lockup-light"], 48)
        put(f["lockup-light"], lw, 48, "lockup 48", ground, 14)
        lw = lockup_size(f["lockup-dark"], 48)
        put(f["lockup-dark"], lw, 48, "on dark", dground, 14)
        cols = hdr
        out.append(f'<line x1="24" y1="{y + ROW_H}" x2="{SHEET_W - 24}" y2="{y + ROW_H}" stroke="{muted}" stroke-opacity="0.35"/>')
    heads = [label(h, cx - len(h) * 0.6 * 16 / 2, HEAD_H - 24, 16, muted, FONT_REG, 0.6) for cx, h in cols]
    title = label("archivum: draft marks, A / B / C, with pklnx and dokumentum (1:1 px)", 32, 56, 28, ink)
    height = HEAD_H + len(rows) * ROW_H + 24
    # The light page holds the light cells; the dark cells carry their own ground.
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SHEET_W} {height}" width="{SHEET_W}" height="{height}">'
            f'<rect width="{SHEET_W}" height="{height}" fill="{ground}"/>'
            f'<rect width="{SHEET_W}" height="{height}" fill="{ink}" fill-opacity="0.04"/>'
            + title + "".join(heads) + "".join(out) + "".join(body) + "</svg>\n")


def read(p):
    with open(os.path.join(ROOT, p), encoding="utf-8") as fh:
        return fh.read()


def write(p, text):
    full = os.path.join(HERE, p)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as fh:
        fh.write(text)


KEEP = ("mark-light", "mark-dark", "mark-small-light", "mark-small-dark", "favicon",
        "app-icon-default", "app-icon-dark", "app-icon-tinted", "lockup-light", "lockup-dark")


def main():
    shapes = {}
    rows = []
    for key, (name, make) in CONCEPTS.items():
        parts, flat, small = make()
        if flat["box"] is None:
            flat["box"] = c_box()
        install(parts, flat, small)
        b = flat["box"]
        half_diag = math.hypot(b[2] - b[0], b[3] - b[1]) / 2
        reach = half_diag * li.MASKABLE_SCALE
        if reach > li.SAFE_RADIUS:
            raise SystemExit(f"{key}: painted box {b} reaches r {reach:.1f} > {li.SAFE_RADIUS} on the maskable icon")
        odd = [v for v in small.get("anchors", ()) if v % 2]
        if odd:
            raise SystemExit(f"{key}: small variant off the 16 px pixel grid (odd units {odd})")
        files = bpl.files(PRODUCT)
        for k in KEEP:
            write(f"{key}/{PRODUCT}-{k}.svg", files[f"{PRODUCT}-{k}.svg"])
        write(f".render/{key}-icon-maskable.svg", files[f"{PRODUCT}-icon-maskable.svg"])
        shapes[key] = {
            "name": name,
            "box": [round(v, 2) for v in b],
            "smallBox": list(small["box"]),
            "halfDiagonal": round(half_diag, 2),
            "boxReach": round(reach, 1),
            "glyphParts": details(parts),
            "glyph": [[n, [list(s) for s in sh], paint, alpha, lit] for n, sh, paint, alpha, lit in parts],
            "flat": [[list(sh), list(cut), list(holes)] for sh, cut, holes in flat["layers"]],
            "small": [[list(sh), list(cut), list(holes)] for sh, cut, holes in small["layers"]],
        }
        print(f"{key} {name}: box {shapes[key]['box']}, half-diagonal {half_diag:.2f}, x {li.MASKABLE_SCALE} = r {reach:.1f} "
              f"(safe {li.SAFE_RADIUS}), {details(parts)} glyph parts")
        rows.append((f"{key}", name, {
            "app-default": files[f"{PRODUCT}-app-icon-default.svg"], "app-dark": files[f"{PRODUCT}-app-icon-dark.svg"],
            "app-tinted": files[f"{PRODUCT}-app-icon-tinted.svg"], "mark-light": files[f"{PRODUCT}-mark-light.svg"],
            "mark-dark": files[f"{PRODUCT}-mark-dark.svg"], "small-light": files[f"{PRODUCT}-mark-small-light.svg"],
            "small-dark": files[f"{PRODUCT}-mark-small-dark.svg"], "favicon": files[f"{PRODUCT}-favicon.svg"],
            "lockup-light": files[f"{PRODUCT}-lockup-light.svg"], "lockup-dark": files[f"{PRODUCT}-lockup-dark.svg"],
        }))
    lg, pd = "project/assets/Logos/", "project/assets/Logos/products/dokumentum-"
    rows.append(("pklnx", "reference", {
        "app-default": read(lg + "pklnx-app-icon-default.svg"), "app-dark": read(lg + "pklnx-app-icon-dark.svg"),
        "app-tinted": read(lg + "pklnx-app-icon-tinted.svg"), "mark-light": read(lg + "pklnx-mark-light.svg"),
        "mark-dark": read(lg + "pklnx-mark-dark.svg"), "small-light": read(lg + "pklnx-mark-light.svg"),
        "small-dark": read(lg + "pklnx-mark-dark.svg"), "favicon": read(lg + "pklnx-favicon.svg"),
        "lockup-light": read(lg + "pklnx-lockup-light.svg"), "lockup-dark": read(lg + "pklnx-lockup-dark.svg"),
    }))
    rows.append(("dokumentum", "reference", {
        "app-default": read(pd + "app-icon-default.svg"), "app-dark": read(pd + "app-icon-dark.svg"),
        "app-tinted": read(pd + "app-icon-tinted.svg"), "mark-light": read(pd + "mark-light.svg"),
        "mark-dark": read(pd + "mark-dark.svg"), "small-light": read(pd + "mark-small-light.svg"),
        "small-dark": read(pd + "mark-small-dark.svg"), "favicon": read(pd + "favicon.svg"),
        "lockup-light": read(pd + "lockup-light.svg"), "lockup-dark": read(pd + "lockup-dark.svg"),
    }))
    light, dark = li.theme_colours("light"), li.theme_colours("dark")
    write("contact-sheet.svg", sheet(rows, light, dark))
    write("shapes.json", json.dumps({"maskableScale": li.MASKABLE_SCALE, "safeRadius": li.SAFE_RADIUS, "concepts": shapes}, indent=1) + "\n")
    print("wrote drafts/archivum/{A,B,C}/, contact-sheet.svg, shapes.json")


if __name__ == "__main__":
    main()
