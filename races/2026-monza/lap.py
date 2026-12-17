"""Why Antonelli was catching Russell: one lap each, averaged over laps 38 to 45, when both had a clear road.

Both laps are laid along the same line (races/2026-monza/duel.py), so they can be compared metre by metre.
Time gained is the mean of the eight laps. Speed and pedals are the median, so one odd lap cannot bend them.
Run: .venv/bin/python races/2026-monza/lap.py
"""
import numpy as np
from scipy.ndimage import gaussian_filter1d
from duel import LAP, LINE, at, car, travelled

LAPS, STEP, AFTER = range(38, 46), 10, 150
G = np.arange(0, LAP, STEP)
CORNERS = [("1 and 2", 900), ("4 and 5", 2120), ("6", 2520), ("7", 2840), ("8 to 10", 3920), ("11", 5160)]


def trace(drv, n):
    """Seconds since the lap began, speed, accelerator and brake, every STEP metres."""
    t0, t1 = at(drv, n, "LapStartTime"), at(drv, n, "Time"); t, d, _ = travelled(drv, t0 - 5, t1 + 5)
    d = np.maximum.accumulate(d + np.arange(len(d)) * 1e-6); d = d - np.interp(t0, t, d); d *= LAP / np.interp(t1, t, d)
    T = np.interp(G, d, t); c = car[car.Driver == drv].drop_duplicates("t"); on = lambda k: np.interp(T, c.t, c[k].astype(float))
    return np.array([T - t0, on("Speed"), np.clip(on("Throttle"), 0, 100), on("Brake") * 100])


def compare():
    raw = {d: np.array([trace(d, n) for n in LAPS]) for d in ("ANT", "RUS")}
    each = raw["RUS"][:, 0] - raw["ANT"][:, 0]; gain = each.mean(axis=0)
    end = np.mean([(at("RUS", n, "Time") - at("RUS", n, "LapStartTime")) - (at("ANT", n, "Time") - at("ANT", n, "LapStartTime")) for n in LAPS])
    m = {d: np.median(raw[d], axis=0) for d in raw}
    lifted = (m["ANT"][2] < 98) | (m["RUS"][2] < 98); zones = []
    for name, x in CORNERS:  # from where either lifts off, to AFTER metres past where both are flat out again
        i = int(x / STEP); a = b = i
        while not lifted[a]: a += 1
        b = a
        while lifted[a - 1]: a -= 1
        while lifted[b + 1] or lifted[b + 2:b + 8].any(): b += 1
        zones.append((name, a, min(b + AFTER // STEP, len(G) - 1)))
    return raw, each, gain, end, m, zones


def export():
    _, _, gain, end, m, zones = compare(); r = lambda a, k=0: np.round(a, k).tolist() if k else np.round(a).astype(int).tolist()
    return {"laps": [LAPS[0], LAPS[-1]], "step": STEP, "length": round(LAP), "gain": r(np.r_[gain, end], 3), "path": np.round(LINE[::STEP]).astype(int).ravel().tolist(),
            "traces": {d: {"speed": r(m[d][1], 1), "throttle": r(m[d][2]), "brake": r(m[d][3])} for d in m},
            "corners": [{"name": n, "from": a * STEP, "to": b * STEP, "gain": round(float(gain[b] - gain[a]), 3)} for n, a, b in zones]}


if __name__ == "__main__":
    raw, each, gain, end, m, zones = compare(); total = 0
    print(f"official gain a lap {end:.3f} s, at the last point {gain[-1]:.3f} s")
    for n, a, b in zones:
        g = each[:, b] - each[:, a]; total += g.mean(); lo = {d: raw[d][:, 1, a:b].min(axis=1) for d in raw}
        back = {d: [G[a + np.where(x[2, a:b] < 98)[0].max()] for x in raw[d]] for d in raw}; off = {d: [G[a - 5 + np.where(x[2, a - 5:b] < 98)[0].min()] for x in raw[d]] for d in raw}
        print(f"{n:8} {a*STEP}-{b*STEP} m  gain {g.mean():+.3f} s, positive in {(g > 0).sum()}/8 | slowest {np.median(lo['ANT']):.0f} vs {np.median(lo['RUS']):.0f}, higher in {(lo['ANT'] > lo['RUS']).sum()}/8"
              f" | off the accelerator {np.median(off['ANT']):.0f} vs {np.median(off['RUS']):.0f} m | flat out again {np.median(back['ANT']):.0f} vs {np.median(back['RUS']):.0f} m")
    print(f"corners {total:+.3f} s, everywhere else {end - total:+.3f} s")
