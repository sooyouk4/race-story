"""One pass on a straight, ten times a second: what the duel scene needs. Used by a race's extra.py.

FastF1 position samples are sparse and their clock drifts, so how far each car has gone comes from motion.path (speed,
pinned to the official lap ends, pulled onto the positions). `check` compares that with the official sector times, which
play no part in the calculation. Which side of the track a car was on is not in the data: it is drawn.
"""
import numpy as np
import pandas as pd
from scipy.ndimage import gaussian_filter1d
from motion import STEP, Track, path

HZ = 10


class Pass:
    def __init__(self, folder, hero, rival, line_lap):
        F = folder / "full"; self.hero, self.rival = hero, rival
        self.laps = laps = pd.read_pickle(F / "laps.pkl"); self.zero = laps.loc[laps.LapNumber == 1, "LapStartTime"].min().total_seconds()
        pos, car = pd.read_pickle(F / "position.pkl"), pd.read_pickle(F / "car.pkl")
        for d in (pos, car): d["t"] = d.SessionTime.dt.total_seconds() - self.zero
        g = pos[(pos.Driver == hero) & pos.t.between(self.at(hero, line_lap, "LapStartTime"), self.at(hero, line_lap, "Time"))].drop_duplicates("t")
        self.track = Track(g.X.to_numpy() / 10, g.Y.to_numpy() / 10); self.L = self.track.L; self.run = {}
        for d in (hero, rival):
            p, c = (q[q.Driver == d].drop_duplicates("t").sort_values("t") for q in (pos, car))
            ends = [t.total_seconds() - self.zero for t in laps[laps.Driver == d].sort_values("LapNumber").Time]
            t, _, s = path(self.track, p.t.to_numpy(), p.X.to_numpy() / 10, p.Y.to_numpy() / 10, c.t.to_numpy(), c.Speed.to_numpy(float), ends, ends[-1])
            self.run[d] = t, s, np.interp(t, c.t, c.Speed)
        # Metres past the finish line of the official lap end, so that lap n starts at (n - 1) * L
        self.line = self.track.p

    def at(self, drv, n, k):
        g = self.laps[(self.laps.Driver == drv) & (self.laps.LapNumber == n)]; return g[k].iloc[0].total_seconds() - self.zero

    def check(self, lap):
        """The gap worked out where the hero's sector ends, next to the official gap in seconds."""
        (t, a, va), (u, b, _) = self.run[self.hero], self.run[self.rival]
        for n in (lap - 1, lap, lap + 1):
            for k in ("Sector1SessionTime", "Sector2SessionTime", "Sector3SessionTime"):
                try: x, y = self.at(self.hero, n, k), self.at(self.rival, n, k)
                except IndexError: continue
                m = np.interp(x, t, a); print(n, k[:7], f"{m % self.L:6.0f} m", f"official {x - y:+.3f} s", f"worked out {x - np.interp(m, b, u):+.3f} s")
        n = min(len(a), len(b)); lead = a[:n] - b[:n]; i = np.where(np.diff(np.sign(lead)) != 0)[0]
        for j in i: 
            if self.at(self.hero, lap, "LapStartTime") - 5 < t[j] < self.at(self.hero, lap, "Time") + 5: print("level at", round(t[j], 1), round(a[j] % self.L), "m", "then ahead" if lead[j + 1] > 0 else "then behind", "speeds", round(va[j]), round(self.run[self.rival][2][j]))

    def beside(self, side, n):
        return self.line + self.track.normal * side[:, None]

    def clip(self, name, lap, m0, m1, hero_side, rival_side, frame):
        """Both cars from the hero passing metre m0 of the lap to metre m1. The sides are (metre, metres to the left) points."""
        (t, a, va), (_, b, vb) = self.run[self.hero], self.run[self.rival]; base = (lap - 1) * self.L
        i = np.where((a >= base + m0) & (a <= base + m1))[0]; M = np.arange(self.track.n); k = self.track.n / self.L
        (cx, cy), along, width = frame; w = np.array(along, float); w /= np.linalg.norm(w); down = np.array([w[1], -w[0]]); z = 1920 / width
        from_ = m0 - 160; to = m1 + 160
        def line(points):
            side = gaussian_filter1d(np.interp(M, *zip(*points)), 12); q = self.beside(side, None)
            q = q[np.round(np.arange(from_, to, 2) * k).astype(int) % self.track.n] - [cx, cy]
            return np.round(np.column_stack([960 + q @ w * z, 540 + q @ down * z]), 1).ravel().tolist()
        r = lambda v: np.round(v[i] - base, 1).tolist(); n = lambda v: np.round(v[i]).astype(int).tolist()
        return {"id": name, "lap": lap, "hz": round(1 / STEP), "from": from_, "at": {self.hero: r(a), self.rival: r(b)},
                "speed": {self.hero: n(va), self.rival: n(vb)}, "path": {self.hero: line(hero_side), self.rival: line(rival_side)}}
