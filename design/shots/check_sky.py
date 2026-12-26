"""Draws the recorded track over each aerial picture in design/shots/sky, to see whether the road in the picture lies under the data.
Run: .venv/bin/python design/shots/check_sky.py <out folder> <slug>:<room> ...   (the same room as make_sky_ref.py)"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
ROOT = Path(__file__).resolve().parents[2]; OUT = Path(sys.argv[1]); OUT.mkdir(exist_ok=True, parents=True); frames = {}
for arg in sys.argv[2:]:
    name, room = arg.split(":"); room = float(room)
    o = np.array(json.loads((ROOT / "races" / f"2026-{name}" / "race.json").read_text())["track"]["outline"], float)
    def fit(t):
        a = np.radians(t); u = np.cos(a) * o[:, 0] - np.sin(a) * o[:, 1]; v = np.sin(a) * o[:, 0] + np.cos(a) * o[:, 1]
        return max(np.ptp(u), np.ptp(v) * 1920 / 1080), ((u.min() + u.max()) / 2, (v.min() + v.max()) / 2)
    turn = min(range(0, 360, 5), key=lambda t: (fit(t)[0], t)); w, (cu, cv) = fit(turn); a = np.radians(turn); c, s = np.cos(a), np.sin(a)
    cx, cy = c * cu + s * cv, c * cv - s * cu; width = round(w * room, 1); k = 1920 / width
    frames[name] = {"center": [round(cx, 1), round(cy, 1)], "width": width, "turn": turn}
    f = Path(__file__).parent / "sky" / f"{name}.png"
    if not f.exists(): continue
    im = Image.open(f).convert("RGB").resize((1920, 1080), Image.LANCZOS); d = ImageDraw.Draw(im)
    p = np.vstack([o, o[:1]]); dx, dy = p[:, 0] - cx, p[:, 1] - cy
    pts = [(960 + k * (c * x - s * y), 540 - k * (s * x + c * y)) for x, y in zip(dx, dy)]
    d.line(pts, fill="#ff2bd6", width=2)
    # the first metres of the lap, in yellow: the way the cars go
    d.line(pts[:max(3, len(pts) // 12)], fill="#ffe600", width=5)
    im.save(OUT / f"{name}.jpg", quality=80)
(OUT / "frames.json").write_text(json.dumps(frames, indent=1))
