"""The picture shown when a race's link is shared, and the tab icon.

Run: .venv/bin/python design/share/make_share.py 2026-monza
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

H = Path(__file__).parent; ROOT = H.parents[1]
# Title, line under it, the photograph, and where to cut from it: which side, how far down, how many pixels across
SHARES = {
    "2026-monza": ("Nineteenth to first", "The 2026 Italian Grand Prix, explained", "straight", ("right", 330, 1500)),
    "2026-hungary": ("From first to out", "The 2026 Hungarian Grand Prix, explained", "open", ("right", 90, 2400)),
    "2026-las-vegas": ("352 overtakes", "The 2026 Las Vegas Grand Prix, explained", "open", ("right", 290, 2000)),
    "2026-abu-dhabi": ("One pass to win", "The 2026 Abu Dhabi Grand Prix, explained", "open", ("right", 290, 2000)),
}
RACE = sys.argv[1] if len(sys.argv) > 1 else "2026-monza"
TITLE, LINE, PHOTO, (SIDE, TOP, w) = SHARES[RACE]


def font(size, weight):
    """The typeface of the site's headings: Archivo at its widest."""
    f = ImageFont.truetype(str(H / "archivo.woff2"), size); f.set_variation_by_axes([weight, 125]); return f


def text(d, xy, s, size, weight, fill, track=0.0):
    """Drawn letter by letter so the tracking matches the page."""
    f = font(size, weight); x, y = xy
    for i, c in enumerate(s):
        d.text((x, y), c, font=f, fill=fill, anchor="ls"); x += f.getlength(s[i:i + 2]) - f.getlength(s[i + 1:i + 2]) + track * size


# 1200 x 630, cropped towards the car so that it still reads as a car in a small preview
src = Image.open(ROOT / f"public/races/{RACE}/shots/{PHOTO}.jpg").convert("RGB"); h = round(w * 630 / 1200)
x, y = (max(0, src.width - w - 60) if SIDE == "right" else 60), TOP
im = src.crop((x, y, x + w, y + h)).resize((1200, 630), Image.LANCZOS)
# Darker only at the foot, under the words
shade = Image.linear_gradient("L").resize((1, 630)).point(lambda v: round(max(0, (v - 90) / 165) * 205)).resize((1200, 630))
im.paste((0, 0, 0), (0, 0), shade); d = ImageDraw.Draw(im)
text(d, (60, 84), "Race Story", 26, 700, "#ffffff", -.02)
text(d, (60, 530), TITLE, 74, 700, "#ffffff", -.035)
text(d, (60, 578), LINE, 24, 500, "#e9ecf2", -.01)
im.save(ROOT / f"public/races/{RACE}/share.jpg", quality=90)

# Two staggered starting-grid boxes, the way every race begins
# (left, top, right, bottom) on a 32 grid; all even, so the edges stay sharp at 16 pixels
BOXES = [(4, 6, 8, 18), (4, 6, 14, 10), (18, 14, 22, 26), (18, 14, 28, 18)]
rects = "".join(f'<rect x="{l}" y="{t}" width="{r - l}" height="{b - t}" fill="#fff"/>' for l, t, r, b in BOXES)
(ROOT / "app/icon.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6"/>{rects}</svg>\n')


def icon(n, radius):
    k = 8; s = n * k / 32; im = Image.new("RGBA", (n * k, n * k)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, n * k - 1, n * k - 1], radius * s, fill="#000")
    for l, t, r, b in BOXES: d.rectangle([l * s, t * s, r * s - 1, b * s - 1], fill="#fff")
    return im.resize((n, n), Image.BOX)


icon(180, 0).convert("RGB").save(ROOT / "app/apple-icon.png")
icon(48, 6).save(ROOT / "app/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)], append_images=[icon(16, 6), icon(32, 6)])
