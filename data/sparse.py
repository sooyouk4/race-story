"""Each car's path through a race whose position record is broken: too few new positions, held values, or a wrong clock.

Three things still hold then: the official moment each car ended each lap, the positions that fit those moments, and how
a lap of this circuit is usually driven. So time is counted along a usual lap ("pace": the second of a usual lap a car has
got to), pinned to the line at every lap end, and corrected by the positions that can be trusted.
"""
import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter
from motion import STEP, capped


def healthy(pos, car, drivers):
    """Whether positions and speeds were renewed often enough, and on time, for motion.path to use them."""
    few = laps = 0
    for d in drivers:
        c = d["code"]; g, v = pos[c], car[c]
        pt = g.t.values[np.r_[True, (np.diff(g.X) != 0) | (np.diff(g.Y) != 0)]]; vt = v.t.values[np.r_[True, np.diff(v.Speed) != 0]]
        e = [x for x in d["end"] if x is not None]
        for a, b in zip(e, e[1:]):
            if b - a > 200: continue
            laps += 1; few += ((pt > a) & (pt <= b)).sum() < 1.5 * (b - a) or ((vt > a) & (vt <= b)).sum() < 1.5 * (b - a)
    return few / max(laps, 1) < 0.03, few / max(laps, 1)


class Field:
    """All cars of one race on one track line. `pos` has each car's frame of t, X, Y (decimetres), `slow` says whether a lap was
    not a racing lap (a pit stop, a flag, the start)."""
    def __init__(self, track, pos, drivers, slow, ref):
        self.T = track; self.L = track.L; self.d = {d["code"]: d for d in drivers}; self.slow = slow
        self.fix = {c: self._fixes(pos[c]) for c in self.d}
        who, a, b = ref; t, s, off = self.fix[who]; m = (t > a) & (t <= b)
        self.lap = b - a
        u = (t[m] - a); q = np.unwrap(s[m], period=self.L); q -= self.L * np.round((q[0] - 0) / self.L)
        q = np.maximum.accumulate(q)
        # The second of a usual lap at each metre. First from one full lap, then from every racing lap there is
        self.m = np.arange(0, self.L + 1, 5.0); self.m[-1] = self.L
        self.sec = np.interp(self.m, np.r_[0, np.clip(q, 1e-3, self.L - 1e-3), self.L], np.r_[0, u, self.lap])
        self._strict()
        for _ in range(3):
            at, res = [], []
            for c, d in self.d.items():
                t, s, _ = self.fix[c]
                for n, a, b in self._laps(d):
                    if slow(c, n): continue
                    k = (t > a) & (t <= b)
                    if k.sum() < 5: continue
                    r = self._res(s[k], (t[k] - a) / (b - a) * self.lap)
                    if np.mean(np.abs(r - np.median(r)) < 1.5) > 0.8 and abs(np.median(r)) < 3: at.append(s[k]); res.append(r - np.median(r))
            at = np.concatenate(at); res = np.concatenate(res); i = np.clip((at / 25).astype(int), 0, int(self.L / 25))
            mid = np.array([np.median(res[i == j]) if (i == j).sum() > 4 else np.nan for j in range(int(self.L / 25) + 1)])
            x = (np.arange(len(mid)) + 0.5) * 25; ok = ~np.isnan(mid); mid = gaussian_filter1d(np.interp(x, x[ok], mid[ok]), 1.5, mode="wrap")
            self.sec = self.sec - np.interp(self.m, x, mid, period=self.L); self.sec -= np.interp(0, self.m, self.sec)
            self.sec[-1] = self.lap; self._strict()
        self.used = len(at)

    def _strict(self):
        """Keep the usual lap one a car can drive: never back, no faster than 98 m/s, no sudden changes of speed."""
        for _ in range(3):
            step = np.maximum(np.diff(self.sec), np.diff(self.m) / 98); step = gaussian_filter1d(step, 5, mode="wrap")
            self.sec = np.r_[0, np.cumsum(step * self.lap / step.sum())]

    def _fixes(self, g):
        """The moments a new position came, where on the line it is, and how far beside it."""
        g = g[np.r_[True, (np.diff(g.X) != 0) | (np.diff(g.Y) != 0)]]; p = np.c_[g.X, g.Y] / 10; s = np.empty(len(p), int)
        for a in range(0, len(p), 2000): s[a:a + 2000] = ((p[a:a + 2000, None] - self.T.p[None, ::4]) ** 2).sum(2).argmin(1) * 4
        off = ((p - self.T.p[s]) * self.T.normal[s]).sum(1); far = np.hypot(*(p - self.T.p[s]).T) < 60
        return g.t.values[far], s[far] * self.L / self.T.n, off[far]

    def _laps(self, d):
        e = [0.0, *d["end"]]
        return [(n, e[n - 1], e[n]) for n in range(1, len(e)) if e[n] is not None and e[n - 1] is not None]

    def _pins(self, d, until):
        """Lap ends with their numbers, with the start as lap 0. A lap whose end was not recorded leaves a gap."""
        return [(0, 0.0)] + [(n, e) for n, e in enumerate(d["end"], 1) if e is not None and e <= until + 0.01]

    def pace(self, s): return np.floor(s / self.L) * self.lap + np.interp(s % self.L, self.m, self.sec)
    def metres(self, u): return np.floor(u / self.lap) * self.L + np.interp(u % self.lap, self.sec, self.m)
    def _res(self, s, u): return (self.pace(s % self.L) - u + self.lap / 2) % self.lap - self.lap / 2

    def path(self, c, until):
        """(t, xy in metres, distance driven) every STEP seconds, as motion.path gives it."""
        d = self.d[c]; T = np.arange(0, until + STEP, STEP); t, s, off = self.fix[c]
        k = (t >= 0) & (t <= until); t, s, off = t[k], s[k], off[k]
        laps = [x for x in self._laps(d) if x[2] <= until + 0.01]
        pin_n, pin_t = map(np.array, zip(*self._pins(d, until))); pin_u = pin_n * self.lap
        # Which lap follows each pin. 0 where that is not one whole lap between two known ends: believed least, like a slow one
        whole = np.array([0] + [int(n) if n == m + 1 else 0 for m, n in zip(pin_n, pin_n[1:])] + [0])
        start = self._res(s[:1], 0.0)[0] if len(s) and t[0] < 3 else -3.0
        pin_u[0] = min(start, 0)
        base = lambda x: np.where(x <= pin_t[-1], np.interp(x, pin_t, pin_u), pin_u[-1] + (x - pin_t[-1]))
        r = self._res(s, base(t)); n_at = whole[np.searchsorted(pin_t, t, side="left")]; about = np.interp(t, pin_t, pin_n)
        is_slow = np.array([n == 0 or self.slow(c, int(n)) for n in n_at], bool)
        # How late positions come, from the racing laps around; a lap whose positions do not agree on it is not believed
        late = {}
        for n, _, _ in laps:
            q = r[n_at == n]
            if not self.slow(c, n) and len(q) > 4 and np.mean(np.abs(q - np.median(q)) < 1.5) > 0.8 and abs(np.median(q)) < 3: late[n] = np.median(q)
        if late:
            ns = np.array(list(late)); v = np.array(list(late.values()))
            lag = lambda n: np.median(v[np.argsort(np.abs(ns - n), kind="stable")[:5]]); near = lambda n: np.abs(ns - n).min() <= 2
        else: lag = lambda n: 0.0; near = lambda n: n <= 2
        about = np.ceil(about).astype(int); shift = {n: lag(n) for n in np.unique(about)}; ok = {n: near(n) for n in np.unique(about)}
        e = r - np.array([shift[n] for n in about]) if len(r) else r
        good = np.array([ok[m] if sl else int(n) in late and abs(x) < 2 for n, m, sl, x in zip(n_at, about, is_slow, e)], bool)
        # On a slow lap the car falls behind a steady pace and must still never go back or faster than a car can
        t, e, off, is_slow = t[good], e[good], off[good], is_slow[good]
        u = base(t) + e; keep = chain(t, u, pin_t, pin_u); t, e, off, is_slow = t[keep], e[keep], off[keep], is_slow[keep]
        at = np.r_[pin_t, t]; val = np.r_[np.zeros(len(pin_t)), e]; o = np.argsort(at, kind="stable"); at, val = at[o], val[o]
        x = np.interp(T, at, val)
        soft = gaussian_filter1d(x, 4 / STEP, mode="nearest"); hard = gaussian_filter1d(x, 1 / STEP, mode="nearest")
        w = np.array([n == 0 or self.slow(c, int(n)) for n in whole], float)[np.searchsorted(pin_t, T, side="left")]
        w = gaussian_filter1d(w, 1 / STEP, mode="nearest")
        pace = np.maximum.accumulate(gaussian_filter1d(base(T), 0.5 / STEP, mode="nearest") * 1.0 + w * hard + (1 - w) * soft)
        dist = capped(self.metres(pace))
        side = np.interp(T, t, median_filter(off, 3, mode="nearest")) if len(t) else np.zeros(len(T))
        side = np.where(w > 0.5, side, np.clip(side, -6, 6)); side = gaussian_filter1d(side, 1 / STEP, mode="nearest")
        return T, self.T.at(dist, side), dist


def chain(t, u, pin_t, pin_u, fast=1.6):
    """The longest run of positions that never goes back, never outruns `fast` times the usual pace, and fits the lap ends."""
    keep = np.zeros(len(t), bool)
    for i in range(len(pin_t)):
        a, ua = pin_t[i], pin_u[i]; last = i + 1 == len(pin_t); b, ub = (np.inf, np.inf) if last else (pin_t[i + 1], pin_u[i + 1])
        k = np.flatnonzero((t > a) & (t <= b)); slack = 0.6
        k = [j for j in k if ua - slack <= u[j] <= ua + fast * (t[j] - a) + slack and (last or ub - fast * (b - t[j]) - slack <= u[j] <= ub + slack)]
        if not k: continue
        best = [1] * len(k); back = [-1] * len(k)
        for x in range(len(k)):
            for y in range(max(0, x - 60), x):
                du = u[k[x]] - u[k[y]]
                if -0.05 <= du <= fast * (t[k[x]] - t[k[y]]) + 0.3 and best[y] + 1 > best[x]: best[x] = best[y] + 1; back[x] = y
        x = int(np.argmax(best))
        while x >= 0: keep[k[x]] = True; x = back[x]
    return keep
