"""Pattern tiles and social images, built from the logo geometry and IBM Plex Mono.

The pattern and the pklnx images carry the stacked plates (pklnx/design-system-legacy#91): the pattern its marks, the
Open Graph image and the banner the lockup. The product images show the product's dark lockup
and keep the pklnx wordmark at the bottom left.

Writes project/assets/Patterns/*.svg and project/assets/Social/*.svg, including the
social images of the products (lockups from build_product_logos.py). Text is converted
to paths, so the files render anywhere without fonts. Run after build_logo.py and
npm run build (reads theme/tokens.json); scripts/render_pngs.mjs renders the PNGs.
"""
import itertools
import json
import math
import os
from build_logo import glyph_path, fmt, ROOT, FONTS
from build_product_logos import lockup, MARK_SCALE
from logo_icons import product_colours, theme_colours, FLAT
from fontTools.ttLib import TTFont

def read_json(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)


geo = read_json("theme/logo-geometry.json")
tokens = read_json("theme/tokens.json")
D, L = tokens["dark"], tokens["light"]


def text_paths(text, size, weight="Regular"):
    font = TTFont(os.path.join(FONTS, f"IBMPlexMono-{weight}.woff2"))
    scale = size / font["head"].unitsPerEm
    cell = font["hmtx"]["zero"][0] * scale
    out, x = [], 0.0
    for ch in text:
        if ch != " ":
            d, _, _ = glyph_path(font, ch, x, scale)
            out.append(d)
        x += cell
    return " ".join(out), x


def plates(fill):
    """The three plates of the flat pklnx mark (64-unit grid) in one colour."""
    return "".join(f'<path fill="{fill}" d="{d}"/>' for d in geo["mark"]["plates"])


def word_paths(ink, star):
    w = geo["word"]
    return f'<path fill="{ink}" d="{w["text"]}"/><path fill="{star}" d="{w["star"]}"/>'


def logo_group(x, y, height, view_box, body):
    """A logo's body scaled to `height` px with its viewBox's top left at (x, y); returns the
    group, its width and the offset of the wordmark's pen (x 0 of the logo) from x."""
    vb = [float(v) for v in view_box.split()]
    s = height / vb[3]
    tx, ty = x - vb[0] * s, y - vb[1] * s
    g = f'<g transform="translate({fmt(tx)} {fmt(ty)}) scale({s:.4f})">{body}</g>'
    return g, vb[2] * s, -vb[0] * s


def wordmark_group(x, y, height, ink, star):
    return logo_group(x, y, height, geo["word"]["viewBox"], word_paths(ink, star))


def lockup_group(x, y, height, ink, star):
    """The pklnx lockup: the plates (in the star colour) in front of the wordmark."""
    lk = geo["lockup"]
    return logo_group(x, y, height, lk["viewBox"], f'<g transform="{lk["transform"]}">{plates(star)}</g>{word_paths(ink, star)}')


# The pattern tile (plan of pklnx/design-system-legacy#91): two plate marks at half size in the line colour, one small
# plate mark in the star colour in the free corner; no star.
PATTERN_MARKS = (("translate(8 8) scale(0.5)", "line"), ("translate(56 56) scale(0.5)", "line"), ("translate(64 12) scale(0.25)", "star"))


def pattern(ground, line, star):
    colours = {"line": line, "star": star}
    marks = "".join(f'<g transform="{t}">{plates(colours[c])}</g>' for t, c in PATTERN_MARKS)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96" role="img" aria-label="Pattern">'
            f'<title>Pattern</title><rect width="96" height="96" fill="{ground}"/>{marks}</svg>\n')


def dots(w, h, pitch, color, r=1):
    # One 2r x 2r dot per pitch cell as a <pattern> fill, centred on every multiple of
    # `pitch` that lies inside the image (the same dots as one <rect> each, at 60 % of the size).
    nx, ny = len(range(pitch, w, pitch)), len(range(pitch, h, pitch))
    if nx == 0 or ny == 0:
        return ""
    o = pitch - r
    return (f'<defs><pattern id="dots" x="{o}" y="{o}" width="{pitch}" height="{pitch}" patternUnits="userSpaceOnUse">'
            f'<rect width="{2 * r}" height="{2 * r}" fill="{color}"/></pattern></defs>'
            f'<rect x="{o}" y="{o}" width="{nx * pitch}" height="{ny * pitch}" fill="url(#dots)"/>')


def social(w, h, mark_h, x, y, tag_size, gap):
    # The lockup where the wordmark stood (pklnx/design-system-legacy#91), mark_h px high; the tagline starts below the
    # wordmark's pen.
    tag, _ = text_paths("infrastructure & cloud engineering", tag_size)
    g, ww, inset = lockup_group(x, y, mark_h, D["text-primary"], D["star"])
    ty = y + mark_h + gap
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="pklnx.space, infrastructure and cloud engineering">'
            f'<title>pklnx.space</title><rect width="{w}" height="{h}" fill="{D["background"]}"/>{dots(w, h, 40, D["border-subtle-00"])}'
            f'{g}<g transform="translate({fmt(x + inset)} {fmt(ty)})"><path fill="{D["text-secondary"]}" d="{tag}"/></g></svg>\n')


# Product social images (GitHub social preview, Open Graph): 1280 x 640.
PRODUCT_SOCIAL = {
    "dokumentum": "A personal document archive for iPhone and Mac, in your private iCloud, with no server and no accounts.",
    "archivum": "An email archive for companies: IMAP import, full-text search, auditor access and retention.",
}
SOCIAL_W, SOCIAL_H = 1280, 640
SOCIAL_X = 96  # left edge of the lockup, the description and the wordmark
# Height in px of the lockup's 100-unit mark box, the same scale for every product (pklnx/design-system-legacy#91).
LOCKUP_BOX = 96
LOCKUP_TOP = 184  # top of the mark box
DESC_SIZE = 28  # description: Plex Mono Regular
DESC_LINE = 40  # line height of the description
DESC_GAP = 72  # mark box bottom to the first baseline of the description
DESC_MAX = math.floor((SOCIAL_W - 2 * SOCIAL_X) / (0.6 * DESC_SIZE))  # 64 characters per line
WORDMARK_H = 28  # the pklnx.space wordmark, bottom left
WORDMARK_BOTTOM = SOCIAL_H - SOCIAL_X


def wrap(text, limit):
    """Breaks text at spaces into as few lines as greedy wrapping needs, each at most limit
    characters, and among those picks the most balanced break (smallest longest line), so
    no short last line is left alone."""
    words = text.split(" ")
    lines, cur = [], ""
    for w in words:
        if len(w) > limit:
            raise ValueError(f"word longer than {limit} characters: {w}")
        if cur and len(cur) + 1 + len(w) > limit:
            lines.append(cur)
            cur = w
        else:
            cur = f"{cur} {w}" if cur else w
    n = len(lines) + 1
    best = None
    for cuts in itertools.combinations(range(1, len(words)), n - 1):
        bounds = (0, *cuts, len(words))
        cand = [" ".join(words[a:b]) for a, b in zip(bounds, bounds[1:])]
        longest = max(len(c) for c in cand)
        if longest <= limit and (best is None or longest < max(len(c) for c in best)):
            best = cand
    return best


def product_social(product, description):
    star, muted = D["star"], D["text-secondary"]
    # The product's dark lockup: the flat mark in its dark colour, the name in logo.dark.ink.
    body, vb, mark_top = lockup(product, product_colours(product)["dark"], theme_colours("dark")["ink"])
    s = LOCKUP_BOX / (FLAT[product]["grid"] * MARK_SCALE)  # px per lockup unit
    lx, ly = SOCIAL_X - vb[0] * s, LOCKUP_TOP - mark_top * s
    lines = wrap(description, DESC_MAX)
    y = LOCKUP_TOP + LOCKUP_BOX + DESC_GAP
    desc = ""
    for i, line in enumerate(lines):
        d, _ = text_paths(line, DESC_SIZE)
        desc += f'<g transform="translate({SOCIAL_X} {fmt(y + i * DESC_LINE)})"><path fill="{muted}" d="{d}"/></g>'
    word, _, _ = wordmark_group(SOCIAL_X, WORDMARK_BOTTOM - WORDMARK_H, WORDMARK_H, muted, star)
    label = f"{product}: {description}"
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SOCIAL_W} {SOCIAL_H}" width="{SOCIAL_W}" height="{SOCIAL_H}" role="img" aria-label="{label}">'
            f'<title>{product}</title><rect width="{SOCIAL_W}" height="{SOCIAL_H}" fill="{D["background"]}"/>'
            f'{dots(SOCIAL_W, SOCIAL_H, 40, D["border-subtle-00"])}'
            f'<g transform="translate({fmt(lx)} {fmt(ly)}) scale({s:.4f})">{body}</g>{desc}{word}</svg>\n')


def write(path, content):
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)


def main():
    pd = os.path.join(ROOT, "project/assets/Patterns")
    sd = os.path.join(ROOT, "project/assets/Social")
    os.makedirs(pd, exist_ok=True)
    os.makedirs(sd, exist_ok=True)
    write(os.path.join(pd, "pattern-dark.svg"), pattern(D["background"], D["border-subtle-00"], D["star"]))
    write(os.path.join(pd, "pattern-light.svg"), pattern(L["background"], L["border-subtle-00"], L["star"]))
    write(os.path.join(sd, "pklnx-og-image.svg"), social(1200, 630, 104, 96, 210, 30, 72))
    write(os.path.join(sd, "pklnx-banner.svg"), social(1280, 320, 64, 80, 72, 22, 44))
    for product, description in PRODUCT_SOCIAL.items():
        write(os.path.join(sd, f"{product}-social.svg"), product_social(product, description))


if __name__ == "__main__":
    main()
