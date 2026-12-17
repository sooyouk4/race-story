"""The road under the cars in the road scenes, from design/shots/road/<land>.png (generated, seen from straight above).

public/road/<land>/still.webp is the road as it is. public/road/<land>/run.webp is the same road as a camera following a car sees it:
smeared along the direction of travel. They line up with each other, and their ends meet, so they can repeat.
Run: .venv/bin/python design/shots/make_road.py dry
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image

HERE = Path(__file__).parent; LAND = sys.argv[1]; OUT = HERE.parents[1] / "public/road" / LAND; OUT.mkdir(parents=True, exist_ok=True)
im = Image.open(HERE / f"road/{LAND}.png").convert("RGB")
W, H = im.size
im = im.crop((0, round(H * 0.04), W, round(H * 0.80)))
a = np.asarray(im).astype(float); w = a.shape[1]; seam = 400
k = np.linspace(0, 1, seam)[None, :, None]
tile = a[:, :w - seam].copy(); tile[:, :seam] = a[:, w - seam:] * (1 - k) + a[:, :seam] * k
sharp = Image.fromarray(tile.clip(0, 255).astype("uint8"))
sharp.resize((2400, 900), Image.LANCZOS).save(OUT / "still.webp", quality=78)
n = 150  # how far the road moves while the shutter is open, in pixels
wrap = np.concatenate([tile[:, -n:], tile, tile[:, :n]], 1).cumsum(1)
blur = (wrap[:, n + n // 2: n + n // 2 + tile.shape[1]] - wrap[:, n - n // 2: n - n // 2 + tile.shape[1]]) / (2 * (n // 2))
run = Image.fromarray(blur.clip(0, 255).astype("uint8"))
run.resize((1600, 600), Image.LANCZOS).save(OUT / "run.webp", quality=82)
for f in OUT.iterdir(): print(f.name, Image.open(f).size, f.stat().st_size // 1024, "KB")
