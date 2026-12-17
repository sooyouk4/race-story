"""Layout references for the two passes of lap 14 in Las Vegas, from the recorded line (races/2026-las-vegas/extra.py). Drawn empty: the page puts the cars on.
Run: .venv/bin/python design/shots/make_las_vegas_ref.py
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
ROOT = Path(__file__).resolve().parents[2]; sys.path[:0] = [str(ROOT / "races/2026-las-vegas"), str(ROOT / "data")]
from extra import FRAMES, the_pass

line = the_pass().line; S = 2; W, H = 1920 * S, 1080 * S
for name, (c, along, metres) in FRAMES.items():
    k = W / metres; u = np.array(along, float); u /= np.linalg.norm(u); n = np.array([u[1], -u[0]])
    q = line - c; p = np.column_stack([W / 2 + q @ u * k, H / 2 + q @ n * k])
    im = Image.new("RGB", (W, H), "#2a2c33"); d = ImageDraw.Draw(im)
    near = (np.abs(p[:, 0] - W / 2) < W * 0.7) & (np.abs(p[:, 1] - H / 2) < H * 0.9)
    for width, fill in ((24, "#6b6b6b"), (17, "#f2f2f2"), (15.6, "#4a4c50")):
        r = width * k / 2
        for x, y in p[near]: d.ellipse([x - r, y - r, x + r, y + r], fill=fill)
    out = Path(__file__).parent / f"ref/duel_las_vegas_{name}.png"; im.resize((1920, 1080), Image.LANCZOS).save(out); print(out)
