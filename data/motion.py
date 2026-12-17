"""Each car's smooth path through a race, from three FastF1 records that agree with each other:
the official moment it crossed the line at the end of every lap, its speed, and its recorded positions.

The recorded positions lie on the right line but their clock is off by up to a few tenths of a second, which makes a car
jump. So the distance driven comes from the speed, pinned to the line at every lap end, and is then pulled onto the
recorded positions over several seconds. How far a car was from the usual line (in the pit lane, say) is kept as recorded.
"""
import numpy as np
from scipy.interpolate import splev, splprep
from scipy.ndimage import gaussian_filter1d, median_filter

STEP = 0.1  # seconds between the moments worked out


class Track:
    """The circuit as a closed line, from one lap's recorded positions (metres), starting at the finish line."""
    def __init__(self, x, y, near=250):
        keep = np.r_[True, np.hypot(np.diff(x), np.diff(y)) > 3]; x, y = x[keep], y[keep]
        tck, _ = splprep([np.r_[x, x[0]], np.r_[y, y[0]]], s=len(x) * 0.3, per=True)
        u = np.linspace(0, 1, 40000); q = np.array(splev(u, tck)); d = np.r_[0, np.cumsum(np.hypot(*np.diff(q)))]
        self.L = d[-1]; self.n = int(self.L); s = np.arange(self.n) * self.L / self.n
        self.p = np.array([np.interp(s, d, q[0]), np.interp(s, d, q[1])]).T
        t = np.roll(self.p, -1, 0) - np.roll(self.p, 1, 0); t /= np.hypot(*t.T)[:, None]
        self.normal = np.array([-t[:, 1], t[:, 0]]).T; self.near = near

    def at(self, s, off):
        i = (s % self.L) / self.L * self.n; a = i.astype(int) % self.n; b = (a + 1) % self.n; k = (i - np.floor(i))[:, None]
        return (1 - k) * self.p[a] + k * self.p[b] + off[:, None] * ((1 - k) * self.normal[a] + k * self.normal[b])

    def project(self, x, y, guess):
        """Distance along the line nearest to each point, looked for around a guess, and how far off the line it is."""
        w = np.arange(-self.near, self.near + 1); s = np.empty(len(x)); off = np.empty(len(x))
        for a in range(0, len(x), 4000):
            c = np.round(guess[a:a + 4000] / self.L * self.n).astype(int)[:, None] + w
            q = self.p[c % self.n]; d = (q[..., 0] - x[a:a + 4000, None]) ** 2 + (q[..., 1] - y[a:a + 4000, None]) ** 2
            j = d.argmin(1); r = np.arange(len(j)); k = c[r, j]
            s[a:a + 4000] = k * self.L / self.n
            off[a:a + 4000] = ((np.c_[x[a:a + 4000], y[a:a + 4000]] - self.p[k % self.n]) * self.normal[k % self.n]).sum(1)
        return s, off


def capped(s, fast=95):
    """The same drive no faster than a car can go (m/s): what is cut off is made up within the seconds around it."""
    step = np.diff(s, prepend=s[:1])
    for _ in range(40):
        over = np.maximum(step - fast * STEP, 0)
        if over.max() < 1e-3: break
        step = step - over + gaussian_filter1d(over, 1.5 / STEP, mode="nearest")
    return s[0] + np.cumsum(step)


def borrowed(car, gaps):
    """`car` with the speeds a car stopped sending replaced by those of the car behind it, at the same part of the track.
    `gaps` comes from config.json ("speed_from"): how many seconds behind it was, from the live timing of those moments."""
    for g in gaps:
        its = car[car.Driver == g["like"]].sort_values("t"); k = (car.Driver == g["driver"]) & car.t.between(g["from"], g["to"])
        car["Speed"] = car.Speed.astype(float).mask(k, np.interp(car.t + g["ahead"], its.t, its.Speed))
    return car


def trusted(pos, gaps):
    """`pos` without the positions that came seconds late after such a stop ("late_until"), until they had caught up."""
    for g in gaps: pos = pos[~((pos.Driver == g["driver"]) & pos.t.between(g["from"], g["late_until"]))]
    return pos


def path(track, pos_t, x, y, car_t, kmh, ends, until):
    """(t, xy in metres, distance driven) every STEP seconds from lights out. `ends` are the lap ends, None where missing."""
    t = np.arange(0, until + STEP, STEP); v = np.interp(t, car_t, kmh / 3.6)
    d = np.r_[0, np.cumsum((v[1:] + v[:-1]) / 2 * STEP)]
    # Pin the distance to the line at each lap end; before the first and after the last, the speed stands alone
    known = [(e, (n + 1) * track.L) for n, e in enumerate(ends) if e is not None and e < until]
    if known:
        te, se = np.array(known).T; de = np.interp(te, t, d)
        fix = np.interp(d, de, se - de)
    else:
        # Never finished a lap: it starts where it was recorded on the grid, which may be either side of the line
        i = np.searchsorted(pos_t, 0); near = ((track.p - [x[i], y[i]]) ** 2).sum(1).argmin() * track.L / track.n
        fix = near - track.L if near > track.L / 2 else near
    base = d + fix
    ok = (pos_t >= 0) & (pos_t <= until); pt, x, y = pos_t[ok], x[ok], y[ok]
    # A position that has not been renewed while the car moves says nothing
    new = np.r_[True, (np.diff(x) != 0) | (np.diff(y) != 0)] | (np.interp(pt, t, v) < 1); pt, x, y = pt[new], x[new], y[new]
    s, off = track.project(x, y, np.interp(pt, t, base))
    r = s - np.interp(pt, t, base)
    # Positions that arrived seconds late are far from where the car had got to: leave them out, with their place across the track
    good = (np.abs(r - median_filter(r, 61, mode="nearest")) < 20) & (np.abs(r) < track.near - 5)
    # So are ones that jump to somewhere else on the map for a moment
    good &= np.abs(off - median_filter(off, 61, mode="nearest")) < 40; pt, r, off = pt[good], r[good], off[good]
    r = median_filter(r, 15, mode="nearest")
    r = gaussian_filter1d(np.interp(t, pt, r), 1.0 / STEP, mode="nearest")
    off = gaussian_filter1d(np.interp(t, pt, median_filter(off, 5, mode="nearest")), 0.4 / STEP, mode="nearest")
    s = capped(np.maximum.accumulate(base + r), 100)
    return t, track.at(s, off), s
