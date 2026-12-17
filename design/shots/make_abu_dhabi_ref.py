"""Layout reference for Verstappen's pass in Abu Dhabi, from the recorded line (races/2026-abu-dhabi/extra.py). Drawn empty: the page puts the cars on.
Run: .venv/bin/python design/shots/make_abu_dhabi_ref.py
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
ROOT = Path(__file__).resolve().parents[2]; sys.path[:0] = [str(ROOT / "races/2026-abu-dhabi"), str(ROOT / "data")]
from extra import FRAME, the_pass

(c, along, metres), S = FRAME, 2; W, H = 1920 * S, 1080 * S; k = W / metres
u = np.array(along, float); u /= np.linalg.norm(u); n = np.array([u[1], -u[0]])
q = the_pass().line - c; p = np.column_stack([W / 2 + q @ u * k, H / 2 + q @ n * k])
im = Image.new("RGB", (W, H), "#c9b78f"); d = ImageDraw.Draw(im)
near = (np.abs(p[:, 0] - W / 2) < W * 0.7) & (np.abs(p[:, 1] - H / 2) < H * 0.9)
for width, fill in ((40, "#8fa9bd"), (15, "#f2f2f2"), (13.4, "#4a4c50")):
    r = width * k / 2
    for x, y in p[near]: d.ellipse([x - r, y - r, x + r, y + r], fill=fill)
out = Path(__file__).parent / "ref/duel_abu_dhabi.png"; im.resize((1920, 1080), Image.LANCZOS).save(out); print(out)
