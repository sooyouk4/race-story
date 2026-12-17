"""Cuts the tyre out of its green background and paints the band on its side in the colour Formula 1 uses for each type.
The band is painted wider than in the picture, so the colour can be read in a table."""
import pathlib
import numpy as np
from PIL import Image
HERE = pathlib.Path(__file__).parent; OUT = HERE.parents[1] / "public/tyres"; OUT.mkdir(exist_ok=True)
COLOURS = {"hard": (244, 244, 242), "medium": (255, 208, 0), "soft": (232, 20, 28), "intermediate": (40, 178, 70)}
a = np.asarray(Image.open(HERE / "tyres/a.png").convert("RGB")).astype(float); n = len(a)
tyre = (a[..., 1] - np.maximum(a[..., 0], a[..., 2])) < 60
ys, xs = np.where(tyre); cx, cy, R = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, (xs.max() - xs.min() + 1) / 2
y, x = np.mgrid[:n, :n]; r = np.hypot(x - cx, y - cy) / R; turn = np.degrees(np.arctan2(y - cy, x - cx)) % 360
near = (r > .80) & (r < .90); white = near & (a.min(-1) > 170)
rs = r[white]; inner, outer = np.percentile(rs, [1, 99]); mid = (inner + outer) / 2
ring = np.abs(r - mid) < .01; bins = (turn * 4).astype(int)
lit = np.bincount(bins[ring], white[ring], 1440) / np.maximum(np.bincount(bins[ring], minlength=1440), 1) > .5
half = (outer - inner) / 2 * 1.75; band = lit[bins] & (np.abs(r - mid) < half)
alpha = np.clip((1 - r) * R / 2, 0, 1)  # the edge is a circle, which is cleaner than the green
grey = a.copy(); grey[..., 1] = np.minimum(grey[..., 1], np.maximum(grey[..., 0], grey[..., 2]))
shade = (.95 + .07 * (cy - y) / R)[..., None]
for name, colour in COLOURS.items():
    im = np.where(band[..., None], np.array(colour) * shade, grey).clip(0, 255)
    im = Image.fromarray(np.dstack([im, alpha * 255]).astype("uint8"), "RGBA").crop((int(cx - R), int(cy - R), int(cx + R) + 1, int(cy + R) + 1)).resize((320, 320), Image.LANCZOS)
    im.save(OUT / f"{name}.webp", quality=90, method=6); print(name, (OUT / f"{name}.webp").stat().st_size // 1024, "KB")
print(inner, outer, lit.sum() / 4, "degrees")
