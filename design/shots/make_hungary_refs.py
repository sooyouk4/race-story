"""Layout reference for the Hungaroring aerial, drawn from the recorded track in the page's own frame.

Uses the same projection as onFrame in lib/story.ts (rotation only, never mirrored), with the frame from
races/2026-hungary/story.ts, so the generated photo lines up with the cars the start map draws on it.
Run: .venv/bin/python design/shots/make_hungary_refs.py
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]; OUT = Path(__file__).parent / "ref"
CENTER, WIDTH, TURN = (-144, 150), 2200, 130  # races/2026-hungary/story.ts
GRASS, ROAD, WHITE, S = "#9a9a5c", "#75777a", "#f2f2f2", 2

o = np.array(json.loads((ROOT / "races/2026-hungary/race.json").read_text())["track"]["outline"], float)
def chaikin(p, rounds=3):
    """Round off the corners the 4 Hz position samples leave, keeping the loop closed."""
    for _ in range(rounds):
        q = np.roll(p, -1, axis=0); p = np.column_stack([0.75 * p + 0.25 * q, 0.25 * p + 0.75 * q]).reshape(-1, 2)
    return p


o = chaikin(o); o = np.vstack([o, o[:1]])
k = 1920 / WIDTH; a = np.radians(TURN); c, s = np.cos(a), np.sin(a)
dx, dy = o[:, 0] - CENTER[0], o[:, 1] - CENTER[1]
pts = np.column_stack([960 + k * (c * dx - s * dy), 540 - k * (s * dx + c * dy)]) * S

im = Image.new("RGB", (1920 * S, 1080 * S), GRASS); d = ImageDraw.Draw(im)
for w, col in ((14, WHITE), (12, ROAD)):
    d.line([tuple(p) for p in pts], fill=col, width=int(w * k * S), joint="curve")
im.resize((1920, 1080), Image.LANCZOS).save(OUT / "hungary_circuit.png")
print("saved", OUT / "hungary_circuit.png")
