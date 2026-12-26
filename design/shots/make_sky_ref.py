"""Layout reference for a circuit's aerial picture, drawn from the recorded track, and the frame that puts data on it.

The same projection as onFrame in lib/story.ts (turned, never mirrored). Prints the frame to copy into races/<name>/story.ts.
`room` is how much wider than the circuit the picture is: the surroundings, and the dark panel at the foot, need the space.
`right` and `up` move the circuit on the picture, in pixels of 1920 by 1080: the panel with the words is at the lower left.
Run: .venv/bin/python design/shots/make_sky_ref.py 2026-sao-paulo [room] [right] [up] [turn]
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]; OUT = Path(__file__).parent / "ref"; SLUG = sys.argv[1]
ROOM = float(sys.argv[2]) if len(sys.argv) > 2 else 1.5
GRASS, ROAD, WHITE, S = "#8f9a62", "#75777a", "#f2f2f2", 2

o = np.array(json.loads((ROOT / "races" / SLUG / "race.json").read_text())["track"]["outline"], float)


def fit(turn):
    a = np.radians(turn); u = np.cos(a) * o[:, 0] - np.sin(a) * o[:, 1]; v = np.sin(a) * o[:, 0] + np.cos(a) * o[:, 1]
    width = max(np.ptp(u), np.ptp(v) * 1920 / 1080); cu, cv = (u.min() + u.max()) / 2, (v.min() + v.max()) / 2
    return width, (np.cos(a) * cu + np.sin(a) * cv, np.cos(a) * cv - np.sin(a) * cu)


RIGHT, UP = (float(sys.argv[i]) if len(sys.argv) > i else 0 for i in (3, 4))
TURN = int(sys.argv[5]) if len(sys.argv) > 5 else min(range(0, 360, 5), key=lambda t: (fit(t)[0], t))
width, (cx, cy) = fit(TURN); WIDTH = round(width * ROOM, 1)
a = np.radians(TURN); m = WIDTH / 1920
cx, cy = cx - RIGHT * m * np.cos(a) - UP * m * np.sin(a), cy + RIGHT * m * np.sin(a) - UP * m * np.cos(a)


def chaikin(p, rounds=3):
    """Round off the corners the 4 Hz position samples leave, keeping the loop closed."""
    for _ in range(rounds):
        q = np.roll(p, -1, axis=0); p = np.column_stack([0.75 * p + 0.25 * q, 0.25 * p + 0.75 * q]).reshape(-1, 2)
    return p


p = chaikin(o); p = np.vstack([p, p[:1]]); k = 1920 / WIDTH; c, s = np.cos(a), np.sin(a)
dx, dy = p[:, 0] - cx, p[:, 1] - cy; pts = np.column_stack([960 + k * (c * dx - s * dy), 540 - k * (s * dx + c * dy)]) * S
im = Image.new("RGB", (1920 * S, 1080 * S), GRASS); d = ImageDraw.Draw(im)
for w, col in ((15, WHITE), (13, ROAD)): d.line([tuple(q) for q in pts], fill=col, width=max(2, int(w * k * S)), joint="curve")
out = OUT / f"sky_{SLUG}.png"; im.resize((1920, 1080), Image.LANCZOS).save(out)
print(out); print(f"frame: {{ center: [{cx:.1f}, {cy:.1f}], width: {WIDTH}, turn: {TURN} }}")
