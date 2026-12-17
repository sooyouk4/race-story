"""NOTE: these drawings are mirrored left to right (Monza runs clockwise). The circuit and pit entry pictures made from
them were flipped afterwards. For new pictures use the projection in races/2026-monza/duel.py, which is the right way round.

Draw layout references from the real FastF1 track coordinates.

Image models follow a reference image's layout more reliably than prose, so
each aerial shot gets a plain top-down diagram with the true Monza geometry.
Run: .venv/bin/python design/shots/make_refs.py
"""
import json
from pathlib import Path
import numpy as np
import pandas as pd
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]; OUT = Path(__file__).parent / "ref"
J = json.loads((ROOT / "races/2026-monza/race.json").read_text())
track = np.array(J["track"]["outline"] + J["track"]["outline"][:1], float)
laps = pd.read_pickle(ROOT / "races/2026-monza/full/laps.pkl"); pos = pd.read_pickle(ROOT / "races/2026-monza/full/position.pkl")
pos["s"] = pos.SessionTime.dt.total_seconds()
a = laps[(laps.Driver == "ANT") & (laps.LapNumber == 28)].iloc[0]; b = laps[(laps.Driver == "ANT") & (laps.LapNumber == 29)].iloc[0]
T = a.PitInTime.total_seconds()
g = pos[(pos.Driver == "ANT") & pos.s.between(T - 9, b.PitOutTime.total_seconds() + 12)]
pit = np.column_stack([g.X, g.Y]) / 10
GRASS, ROAD, LANE, WHITE, TREE, ROOF = "#6f8446", "#75777a", "#8a8c8f", "#f2f2f2", "#2f4a2a", "#c9cbd0"
S = 2  # supersample


def at(drv, t):
    q = pos[pos.Driver == drv]
    return np.array([np.interp(t, q.s, q.X), np.interp(t, q.s, q.Y)]) / 10


def canvas(y0, y1, xmid, w=1920, h=1080):
    """Screen x = data Y, screen y = -data X (the site's track map uses the same turn)."""
    k = w / (y1 - y0)
    f = lambda p: np.column_stack([(np.atleast_2d(p)[:, 1] - y0) * k, h / 2 - (np.atleast_2d(p)[:, 0] - xmid) * k]) * S
    im = Image.new("RGB", (w * S, h * S), GRASS)
    return im, ImageDraw.Draw(im), f, k * S


def ribbon(d, pts, width, fill):
    d.line([tuple(p) for p in pts], fill=fill, width=int(width), joint="curve")
    for p in (pts[0], pts[-1]): d.ellipse([p[0] - width / 2, p[1] - width / 2, p[0] + width / 2, p[1] + width / 2], fill=fill)


def car(d, f, k, p, heading, fill):
    u = np.array(heading, float); u /= np.linalg.norm(u); n = np.array([-u[1], u[0]])
    c = [p + u * 2.8 + n * 1, p + u * 2.8 - n * 1, p - u * 2.8 - n * 1, p - u * 2.8 + n * 1]
    d.polygon([tuple(q) for q in f(np.array(c))], fill=fill)


def save(im, name, meta=None):
    im.resize((im.width // S, im.height // S), Image.LANCZOS).save(OUT / f"{name}.png")
    if meta: (OUT / f"{name}.json").write_text(json.dumps(meta))


# 1. whole circuit
im, d, f, k = canvas(-700, 1710, 478)
ribbon(d, f(track), 13 * k, WHITE); ribbon(d, f(track), 11.5 * k, ROAD); ribbon(d, f(pit), 7 * k, LANE)
save(im, "circuit", {"y0": -700, "y1": 1710, "xmid": 478, "w": 1920, "h": 1080, "note": "sx=(Y-y0)*w/(y1-y0), sy=h/2-(X-xmid)*w/(y1-y0), metres"})

# 2. first chicane, two cars side by side on the way in
im, d, f, k = canvas(650, 1010, -40)
ribbon(d, f(track), 14.5 * k, WHITE); ribbon(d, f(track), 13 * k, ROAD)
i = np.argmin(np.hypot(track[:, 0] + 57, track[:, 1] - 815)) - 6
p, u = track[i], track[i + 1] - track[i]; n = np.array([-u[1], u[0]]) / np.linalg.norm(u)
car(d, f, k, p + n * 2.6 + u / np.linalg.norm(u) * 3, u, "#e9eaec"); car(d, f, k, p - n * 2.6, u, "#1b1d21")
save(im, "chicane")

# 3. pit entry at the moment Antonelli crosses the pit line, cars where the data puts them
im, d, f, k = canvas(-470, 110, -128)
ribbon(d, f(track), 15.5 * k, WHITE); ribbon(d, f(track), 14 * k, ROAD)
dist = np.min(np.hypot(pit[:, None, 0] - track[None, :, 0], pit[:, None, 1] - track[None, :, 1]), axis=1)
far = np.where(dist > 7)[0][0]                      # clearly in the pit lane
start = np.where(dist[:far] < 4.5)[0][-1]           # last sample still on the racing line
sm = pit.copy()
for c in (0, 1): sm[:, c] = np.convolve(np.pad(pit[:, c], 4, mode="edge"), np.ones(9) / 9, mode="valid")
ribbon(d, f(sm[start:]), 8 * k, LANE)
d.rectangle([*f(np.array([[-98, -30]]))[0], *f(np.array([[-112, 110]]))[0]][0:4], fill=ROOF) if False else None
x0, y0 = f(np.array([[-96, -20]]))[0]; x1, y1 = f(np.array([[-110, 120]]))[0]
d.rectangle([min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)], fill=ROOF)
for drv, col in (("RUS", "#e9eaec"), ("ANT", "#e9eaec"), ("VER", "#1f2a44")):
    q = at(drv, T); car(d, f, k, q, at(drv, T + .3) - q, col)
save(im, "pit_entry")
print("pit lane leaves the track at", pit[start].round(), "| RUS", at("RUS", T).round(), "ANT", at("ANT", T).round(), "VER", at("VER", T).round())
