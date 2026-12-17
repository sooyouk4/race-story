"""The two moments that decided the race: where Antonelli and Russell were, ten times a second.

FastF1 position samples are sparse and snapped to one racing line, so how far each car has gone comes from its
speed trace, pulled slowly towards the position samples. `check()` compares the result with the official sector
times, which play no part in the calculation. Sideways position is not in the data at all.
Run: .venv/bin/python races/2026-monza/duel.py
"""
from pathlib import Path
import json
import numpy as np
import pandas as pd
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d

H = Path(__file__).parent; F = H / "full"; HZ = 20
laps = pd.read_pickle(F / "laps.pkl"); ZERO = laps.loc[laps.LapNumber == 1, "LapStartTime"].min().total_seconds()
pos = pd.read_pickle(F / "position.pkl"); car = pd.read_pickle(F / "car.pkl")
for d in (pos, car): d["t"] = d.SessionTime.dt.total_seconds() - ZERO
at = lambda drv, n, k: laps[(laps.Driver == drv) & (laps.LapNumber == n)][k].iloc[0].total_seconds() - ZERO

# One lap of the line, evenly spaced every metre, starting where lap 20 starts
g = pos[(pos.Driver == "ANT") & pos.t.between(at("ANT", 20, "LapStartTime") - 1, at("ANT", 20, "Time") + 1)].drop_duplicates("t")
fine = np.arange(at("ANT", 20, "LapStartTime"), at("ANT", 20, "Time"), .05)
raw = np.column_stack([CubicSpline(g.t, g[c] / 10)(fine) for c in "XY"])
s = np.r_[0, np.cumsum(np.hypot(*np.diff(raw, axis=0).T))]; LAP = s[-1] + np.hypot(*(raw[0] - raw[-1]))
keep = np.r_[True, np.diff(s) > 0]; M = np.arange(0, LAP)
LINE = np.column_stack([np.interp(M, np.r_[s[keep], LAP], np.r_[raw[keep, c], raw[0, c]]) for c in (0, 1)])


def travelled(drv, t0, t1):
    """Metres from the start of the window's first lap, on a steady clock."""
    t = np.arange(t0, t1, 1 / HZ)
    c = car[car.Driver == drv].drop_duplicates("t"); v = np.interp(t, c.t, c.Speed) / 3.6
    d = np.r_[0, np.cumsum((v[1:] + v[:-1]) / 2 / HZ)]
    q = pos[(pos.Driver == drv) & pos.t.between(t0 - 1, t1 + 1)].drop_duplicates("t")
    m = np.array([np.hypot(*(LINE - [x, y]).T).argmin() for x, y in q[["X", "Y"]].to_numpy() / 10], float)
    m = np.unwrap(m, period=LAP)
    err = np.interp(t, q.t, m) - d
    return t, d + gaussian_filter1d(err, 2.0 * HZ, mode="nearest"), v * 3.6


def both(t0, t1):
    t, a, va = travelled("ANT", t0, t1); _, r, vr = travelled("RUS", t0, t1)
    r = r + LAP * np.round((a[len(a) // 2] - r[len(r) // 2]) / LAP)
    return t, a, r, va, vr


def check():
    t, a, r, va, vr = both(at("RUS", 48, "LapStartTime") + 5, at("ANT", 51, "Time"))
    rows = []
    for n in (48, 49, 50, 51):
        for k in ("Sector1SessionTime", "Sector2SessionTime", "Sector3SessionTime"):
            ta, tr = at("ANT", n, k), at("RUS", n, k)
            rows.append((n, k[:7], np.interp(ta, t, a) % LAP, np.interp(tr, t, r) % LAP, ta - tr))
    print(f"lap {LAP:.0f} m. Where each car is when its sector time is taken: the two columns should match")
    for n, k, x, y, gap in rows: print(n, k, f"ANT {x:6.0f}  RUS {y:6.0f}  apart {(x - y + LAP / 2) % LAP - LAP / 2:5.1f} m   official gap {gap:+.3f} s")
    lead = a - r; i = np.where(np.diff(np.sign(lead)))[0]
    print("Antonelli's nose passes Russell's:", [(round(t[j], 1), round(a[j] % LAP), "ahead" if lead[j + 1] > 0 else "behind") for j in i])
    return t, a, r, va, vr


# How each place is framed: the middle of the picture, the direction that points right, and its width in metres
VIEWS = {"corner": ((-58, 860), (0, 1), 420), "straight": (tuple((LINE[3000] + LINE[3620]) / 2), tuple(LINE[3620] - LINE[3000]), 620)}


def project(name):
    c, along, metres = VIEWS[name]; u = np.array(along, float); u /= np.linalg.norm(u); n = np.array([u[1], -u[0]]); k = 1920 / metres
    return lambda p: np.column_stack([960 + (np.atleast_2d(p) - c) @ u * k, 540 + (np.atleast_2d(p) - c) @ n * k])


def beside(side):
    """The line moved sideways, in metres to the left. Drawn, not measured."""
    h = np.gradient(gaussian_filter1d(LINE, 6, axis=0, mode="wrap"), axis=0); h /= np.linalg.norm(h, axis=1)[:, None]
    return LINE + np.column_stack([-h[:, 1], h[:, 0]]) * side[:, None]


def ramp(*points): return gaussian_filter1d(np.interp(M, *zip(*points)), 12)


def clips():
    t, a, r, va, vr = both(at("RUS", 48, "LapStartTime") + 5, at("ANT", 51, "Time"))
    # Antonelli: alongside on the way in, straight on at the corner, back on before the next one
    wide = beside(ramp((0, 0), (640, 0), (760, 4), (840, 4), (5761, 0)))
    px = np.array([[400, 271], [480, 282], [560, 295], [630, 309], [684, 318]]) * 1.92  # along the escape road in the photograph
    via = np.column_stack([-58 + (px[:, 1] - 540) * 420 / 1920, 860 + (px[:, 0] - 960) * 420 / 1920])
    off = CubicSpline([835, 845, 860, 905, 950, 990, 1025, 1072, 1082], np.vstack([wide[835], wide[845], via, LINE[1072], LINE[1082]]))(np.arange(845, 1083))
    corner = LINE.copy(); corner[:845] = wide[:845]; corner[845:1083] = off
    out = []
    for name, lap, t0, t1, m0, m1, ant, rus in (
            ("corner", 49, 6257.8, 6271.4, 600, 1260, corner, beside(ramp((0, 0), (640, 0), (760, -3), (850, -2), (900, 0), (5761, 0)))),
            ("straight", 50, 6387.4, 6394.8, 2900, 3760, beside(ramp((0, 0), (3080, 0), (3180, 4), (3480, 4), (3600, 1), (5761, 0))), beside(ramp((0, 0), (3080, 0), (3180, -3), (5761, -3))))):
        i = (t >= t0) & (t <= t1); i = np.where(i)[0][::2]; f = project(name); base = LAP * np.floor(a[i[0]] / LAP)
        path = lambda q: np.round(f(gaussian_filter1d(q, 2, axis=0)[m0:m1:2]), 1).ravel().tolist()
        out.append({"id": name, "lap": lap, "hz": HZ / 2, "from": m0, "at": {"ANT": np.round(a[i] - base, 1).tolist(), "RUS": np.round(r[i] - base, 1).tolist()},
                    "speed": {"ANT": np.round(va[i]).astype(int).tolist(), "RUS": np.round(vr[i]).astype(int).tolist()}, "path": {"ANT": path(ant), "RUS": path(rus)}})
    return out


if __name__ == "__main__":
    check()
    for c in clips(): g = np.array(c["at"]["ANT"]) - c["at"]["RUS"]; print(c["id"], len(g), "samples, lead from", g.min().round(1), "to", g.max().round(1))
