"""Every overtake on the track that the timing data shows, and where on the lap it happened.

Which places changed comes from FastF1's live timing: two cars swap, and stay swapped for HOLD seconds. Where it happened is
the point at which the distances driven (motion.py) were level. Not counted: places changed while one of the two was in the
pits, behind a safety car, or with a car that was stopping for good.
"""
import numpy as np
import pandas as pd
from motion import STEP, Track, borrowed, path, trusted

HOLD = 2.0; NEAR = 12  # seconds


def distances(F, drivers, outline_from, config):
    """Metres driven by every car, every STEP seconds from lights out, and the track they are measured along."""
    laps = pd.read_pickle(F / "laps.pkl"); zero = laps.loc[laps.LapNumber == 1, "LapStartTime"].min().total_seconds()
    pos, car = (pd.read_pickle(F / f"{k}.pkl") for k in ("position", "car"))
    for k in (pos, car): k["t"] = k.SessionTime.dt.total_seconds() - zero
    gaps = config.get("speed_from", []); car = borrowed(car, gaps); pos = trusted(pos, gaps); who, a, b = outline_from
    h = pos[(pos.Driver == who) & (pos.t > a) & (pos.t <= b)].drop_duplicates("t"); line = Track(h.X.to_numpy() / 10, h.Y.to_numpy() / 10); out = {}
    for d in drivers:
        ends = [e for e in d["end"] if e is not None]
        if not ends: continue
        g, c = (q[q.Driver == d["code"]].drop_duplicates("t").sort_values("t") for q in (pos, car))
        out[d["code"]] = path(line, g.t.to_numpy(), g.X.to_numpy() / 10, g.Y.to_numpy() / 10, c.t.to_numpy(), c.Speed.to_numpy(float), d["end"], ends[-1])[2]
    return line, out


def on_map(line, found, ends, by=None):
    """The placed ones as the page wants them: laps driven by whoever's lap `ends` are given, metres, who passed whom, place taken."""
    out = []
    for t, a, b, m, p in found:
        if m is None or t > ends[-1] or by not in (None, a): continue
        x, y = line.p[int(m / line.L * line.n) % line.n]
        out.append([round(float(np.interp(t, [0, *ends], range(len(ends) + 1))), 2), int(round(x)), int(round(y)), a, b, int(p)])
    return out


def overtakes(F, line, way, drivers, status):
    """[second, who passed, who was passed, metres round the lap, place taken], in order of time."""
    laps = pd.read_pickle(F / "laps.pkl"); zero = laps.loc[laps.LapNumber == 1, "LapStartTime"].min().total_seconds()
    st = pd.read_pickle(F / "stream.pkl"); st["t"] = st.Time.dt.total_seconds() - zero; st = st[(st.t > 0) & st.Position.notna()]
    n = max(map(len, way.values())); t = np.arange(n) * STEP; place = {}; off = {}
    slow = [(a["t"], next((b["t"] for b in status[i + 1:] if b["status"] == "AllClear"), 1e9)) for i, a in enumerate(status) if a["status"] in ("SCDeployed", "VSCDeployed", "Red")]
    for d in drivers:
        c = d["code"]
        if c not in way: continue
        g = st[st.Driver == c].sort_values("t"); place[c] = np.r_[d["grid"], g.Position.to_numpy(float)][np.searchsorted(g.t.to_numpy(), t, side="right")]
        o = t > (len(way[c]) - 1) * STEP
        for p in d["pits"]: o |= (t > p["in"] - 6) & (t < (p["out"] or p["in"] + 40) + 6)
        for a, b in slow: o |= (t > a) & (t < b)
        off[c] = o
    codes = list(way); found = []; hold = int(HOLD / STEP)
    for i, a in enumerate(codes):
        for b in codes[i + 1:]:
            s = np.sign(place[b] - place[a]); edge = np.r_[0, np.flatnonzero(np.diff(s)) + 1, n]
            runs = [(x, y, s[x]) for x, y in zip(edge[:-1], edge[1:]) if s[x] != 0 and y - x >= hold]
            for (x0, y0, was), (x1, _, now) in zip(runs[:-1], runs[1:]):
                if was == now or off[a][max(y0 - 1, 0):x1 + 1].any() or off[b][max(y0 - 1, 0):x1 + 1].any(): continue
                lo, hi = max(x1 - int(NEAR / STEP), 0), min(x1 + int(NEAR / STEP), len(way[a]), len(way[b])); ahead = (way[a][lo:hi] - way[b][lo:hi]) * now
                # The last time the two were level on the way to the new order
                up = np.flatnonzero((ahead[:-1] <= 0) & (ahead[1:] > 0))
                if not len(up): found.append([round(x1 * STEP, 1), *((a, b) if now > 0 else (b, a)), None, 0]); continue
                at = lo + up[np.abs(lo + up - x1).argmin()]; w, l = (a, b) if now > 0 else (b, a)
                found.append([round(at * STEP, 1), w, l, round(float(way[w][at] % line.L)), int(place[w][x1])])
    return sorted(found, key=lambda f: f[0])
