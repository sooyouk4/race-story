"""Cut the overhead car pictures out of their green background and write public/cars/*.webp.

Every livery is a repaint of top/base-sun.png, so each file is lined up on the same outline.
Run: .venv/bin/python design/shots/make_cars.py
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).parent / "top"
OUT = Path(__file__).parents[2] / "public" / "cars"
OUT.mkdir(exist_ok=True)
W, RATIO, PAD = 640, 2.5, 0.04
LIFT = {"red-bull": 1.25, "aston-martin": 1.2}    # the two darkest liveries


def key(im):
    """Alpha from how much greener a pixel is than its other channels; green spill is taken out of the edges."""
    a = np.asarray(im.convert("RGB")).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    other = np.maximum(r, b)
    alpha = 1 - np.clip((g - other - 70) / 110, 0, 1)
    a[..., 1] = np.where(alpha < 1, np.minimum(g, other), np.where(g > other + 40, other + 40, g))
    return a, alpha


for src in sorted(HERE.glob("sun-*.png")):
    name = src.stem[4:]
    rgb, alpha = key(Image.open(src))
    ys, xs = np.where(alpha > .5)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    lift = LIFT.get(name, 1.0)
    rgb = 255 * (np.clip(rgb, 0, 255) / 255) ** (1 / lift)
    im = Image.fromarray(np.dstack([rgb, alpha * 255]).clip(0, 255).astype("uint8"), "RGBA").crop((x0, y0, x1 + 1, y1 + 1))
    w = round(W * (1 - 2 * PAD)); im = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
    H = round(W / RATIO); at = ((W - im.width) // 2, (H - im.height) // 2)
    shade = Image.new("L", (W, H)); shade.paste(im.getchannel("A"), (at[0] + 7, at[1] + 10))  # sun from the upper left
    shade = shade.filter(ImageFilter.GaussianBlur(5)).point(lambda v: int(v * .8))
    card = Image.new("RGBA", (W, H)); card.putalpha(shade); card.alpha_composite(im, at)
    card.save(OUT / f"{name}.webp", quality=88, method=6)
    print(name, (x0, y0, x1, y1), im.size, (OUT / f"{name}.webp").stat().st_size // 1024, "KB")

# The same cars large, for the screens in a team's colour. No shadow: they lie on flat colour
BIG = OUT / "big"; BIG.mkdir(exist_ok=True)
for src in sorted(HERE.glob("car-*.png")):
    name = src.stem[4:]; a = np.asarray(Image.open(src).convert("RGB")).astype(float)
    green = np.median(a[:12].reshape(-1, 3), 0); most = np.maximum(a[..., 0], a[..., 2]); extra = a[..., 1] - most
    alpha = 1 - np.clip((extra / (green[1] - max(green[0], green[2])) - .08) / .72, 0, 1)
    rgb = np.clip((a - (1 - alpha)[..., None] * green) / np.maximum(alpha, .02)[..., None], 0, 255)
    rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) * (1.15 if name == "aston-martin" else 1))
    if name == "aston-martin": rgb = np.where((alpha >= .98)[..., None], a, rgb)  # this one is green itself
    im = Image.fromarray(np.dstack([rgb, alpha * 255]).round().clip(0, 255).astype("uint8"), "RGBA")
    im.crop(im.getchannel("A").point(lambda v: 255 * (v > 90)).getbbox()).save(BIG / f"{name}.webp", quality=88, method=6)
    print("big", name, (BIG / f"{name}.webp").stat().st_size // 1024, "KB")

# The track surface behind the gap strip: levelled, made to repeat left to right, and darkened to sit on the page
im = Image.open(HERE / "asphalt.png").convert("RGB").rotate(2.1, Image.BICUBIC)
w, h = im.size; im = im.crop((60, round(h * .28), w - 60, round(h * .78)))
im = im.resize((2400, round(2400 * im.height / im.width)), Image.LANCZOS); a = np.asarray(im).astype(float)
n = 400; t = np.linspace(0, 1, n)[None, :, None]
a[:, :n] = a[:, :n] * t + a[:, -n:] * (1 - t); a = a[:, :-n]
a = a.mean() * .88 + (a - a.mean()) * .85
Image.fromarray(a.clip(0, 255).astype("uint8")).save(OUT / "asphalt.webp", quality=80, method=6)
print("asphalt", a.shape, (OUT / "asphalt.webp").stat().st_size // 1024, "KB")
