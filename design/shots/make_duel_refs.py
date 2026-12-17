"""Layout references for the two places where the race was decided, from the real line (races/2026-monza/duel.py).

The first corner, and the straight after the two Lesmo corners. Both are drawn empty: the page puts the cars on.
Run: .venv/bin/python design/shots/make_duel_refs.py
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "races/2026-monza"))
from duel import LINE  # one point per metre

OUT = Path(__file__).parent / "ref"; S = 2; W, HT = 1920 * S, 1080 * S
GRASS, ROAD, OFF, WHITE, TREE, GRAVEL, RED = "#6f8446", "#75777a", "#8d8f91", "#f2f2f2", "#2f4a2a", "#c9b78f", "#b5352c"


def view(centre, along, metres):
    """Map metres to the picture: `along` points right, `metres` is the width."""
    u = np.array(along, float); u /= np.linalg.norm(u); n = np.array([u[1], -u[0]]); k = W / metres
    return (lambda p: np.column_stack([W / 2 + (np.atleast_2d(p) - centre) @ u * k, HT / 2 + (np.atleast_2d(p) - centre) @ n * k])), k, u, n


def ribbon(d, pts, w, fill):
    r = w / 2
    for a, b in zip(pts[:-1], pts[1:]):  # overlapping discs leave no cracks between one-metre steps
        for q in np.linspace(a, b, max(2, int(np.hypot(*(b - a)) / 6))): d.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=fill)


# 1. First corner. Screen right is +Y, so up the pit straight; the escape road carries straight on.
f, k, u, n = view((-58, 860), (0, 1), 420)
im = Image.new("RGB", (W, HT), GRASS); d = ImageDraw.Draw(im)
part = LINE[560:1220]
esc = np.array([LINE[800], LINE[845], LINE[845] + (LINE[845] - LINE[800]) / 45 * 45, [-47, 935], LINE[1035], LINE[1060]])
d.polygon([tuple(q) for q in f(np.vstack([LINE[850:1035:3], [[-56, 925], [-62, 880]]]))], fill=OFF)
ribbon(d, f(esc), 15 * k, OFF)
ribbon(d, f(part), 14.5 * k, WHITE); ribbon(d, f(part), 13 * k, ROAD)
d.rectangle([0, 0, W, int(HT * .13)], fill=TREE); d.rectangle([0, int(HT * .88), W, HT], fill=TREE)
im.resize((1920, 1080), Image.LANCZOS).save(OUT / "duel_corner.png")

# 2. The straight before Ascari, turned so the cars run left to right.
a, b = LINE[3000], LINE[3620]
f, k, u, n = view((a + b) / 2, b - a, 620)
im = Image.new("RGB", (W, HT), TREE); d = ImageDraw.Draw(im)
ribbon(d, f(LINE[2900:3720]), 46 * k, GRASS); ribbon(d, f(LINE[2900:3720]), 13.5 * k, WHITE); ribbon(d, f(LINE[2900:3720]), 12 * k, ROAD)
im.resize((1920, 1080), Image.LANCZOS).save(OUT / "duel_straight.png")
print("corner centre", (-58, 860), "width 420 | straight centre", ((a + b) / 2).round(2).tolist(), "along", u.round(5).tolist(), "width 620")
