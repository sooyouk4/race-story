"""Build the whole race, every car, for the replay: public/races/<name>/replay.bin.

Every value comes from FastF1 (races/<name>/full). Positions are worked out by motion.py from the recorded positions,
speeds and lap ends (by sparse.py where a race's positions are mostly missing), and kept every half second; the order and the gaps are the ones FastF1's live timing had at that moment.

Times in the file are replay seconds: seconds since lights out, with any long stop (a red flag) cut out.
The file is gzip over: length of the JSON (uint32), the JSON, then int16 columns, each stored as the change
from one sample to the next. Per driver, in the JSON's order: x, y (decimetres), gap to the leader, gap to the car
ahead (hundredths of a second; -n is n laps down; NONE is unknown).

Run: .venv/bin/python data/replay.py 2026-monza   (after build.py)
"""
import gzip, json, re
import numpy as np
import pandas as pd
import sparse
from motion import Track, borrowed, path, trusted
from race import ROOT, pick

RACE, CONFIG = pick(); F = RACE / "full"
DEST = ROOT / "public" / "races" / RACE.name / "replay.bin"
HZ = 2; GAP_EVERY = 4  # gaps are kept once every 2 s, about as often as they change
NONE = -32000; AFTER = 12  # seconds shown after the last car finishes
KEEP = 4  # seconds left standing at each side of a cut

race = json.loads((RACE / "race.json").read_text()); drivers = race["drivers"]; codes = [d["code"] for d in drivers]
laps = pd.read_pickle(F / "laps.pkl"); pos = pd.read_pickle(F / "position.pkl"); st = pd.read_pickle(F / "stream.pkl")
rc = pd.read_csv(F / "race_control.csv", parse_dates=["Time"]); T0 = pd.read_pickle(F / "meta.pkl")["t0"]
ZERO = laps.loc[laps.LapNumber == 1, "LapStartTime"].min().total_seconds()
pos["t"] = pos.SessionTime.dt.total_seconds() - ZERO; st["t"] = st.Time.dt.total_seconds() - ZERO
rc["t"] = (rc.Time - T0).dt.total_seconds() - ZERO
xy = {c: g.drop_duplicates("t").sort_values("t") for c, g in trusted(pos, CONFIG.get("speed_from", [])).groupby("Driver")}
END = max(d["end"][-1] for d in drivers if d["finish"]) + AFTER


def runs(mask, least):
    """Where `mask` holds for at least `least` samples in a row, as (from, to)."""
    e = np.flatnonzero(np.diff(np.r_[0, mask.astype(int), 0]))
    return [(int(a), int(b)) for a, b in zip(e[::2], e[1::2]) if b - a >= least]


# Speed of every car, second by second: from the car itself, and from how far its position moved
sec = np.arange(0, END, 1.0)
speed = {c: np.hypot(np.diff(np.interp(sec, g.t, g.X)), np.diff(np.interp(sec, g.t, g.Y))) / 10 for c, g in xy.items()}
car = pd.read_pickle(F / "car.pkl"); car["t"] = car.SessionTime.dt.total_seconds() - ZERO; car = borrowed(car, CONFIG.get("speed_from", []))
kmh = {c: g.drop_duplicates("t").sort_values("t") for c, g in car.groupby("Driver")}
pace = {c: np.interp(sec, g.t, g.Speed) / 3.6 for c, g in kmh.items()}
fine, poor = sparse.healthy(xy, kmh, drivers)
for c, v in pace.items() if fine else ():
    # A car's speed can freeze at its last value when the car stops sending: then its position says whether it moves
    for a, b in runs(np.r_[False, (np.abs(np.diff(v)) < 1e-6) & (v[1:] > 0)], 15):
        moved = np.r_[speed[c], 0][a - 1:b]; v[a - 1:b] = np.where(moved < 1, 0, moved)
        k = kmh[c].t.between(sec[a - 1], sec[b - 1]); kmh[c]["Speed"] = kmh[c].Speed.astype(float).mask(k, np.interp(kmh[c].t, sec, v) * 3.6)
field = runs(np.median(np.array(list(pace.values())), axis=0) < 1, 5)  # most of the field is standing
cuts = [(a + KEEP, b - KEEP) for a, b in field if b - a > 60]


def play(t):
    """Seconds since lights out to replay seconds. A moment inside a cut lands on the cut."""
    return t - sum(min(max(t - a, 0), b - a) for a, b in cuts)


def real(p):
    for a, b in cuts:
        p = np.where(p > a, p + (b - a), p)
    return p


P_END = play(END)
p = np.arange(0, P_END, 1 / HZ); t = real(p); tg = t[::GAP_EVERY]

# A car that retired stops being shown where it first stands still after the last lap it finished
out = {}
for d in drivers:
    if d["finish"] is None or d["status"] == "Retired":
        done = max([e for e in d["end"][:d["laps"]] if e is not None], default=0)
        stood = [max(a, done) for a, b in runs((speed[d["code"]] < 1) & (pace[d["code"]][:-1] < 1), 20) if a > 5 and b > done + 5 and not any(x - 2 <= a <= y for x, y in field)]
        out[d["code"]] = round(play(stood[0] if stood else d["end"][-1]), 1)

# The live timing sometimes loses a car that is racing on: within seconds it falls to the back, and a lap later it is where it
# was. Leave the fall out, and give the cars behind it back the places they were said to have gained
def lost():
    for c, g in st[(st.t > 0) & st.Driver.isin(codes)].sort_values("t").groupby("Driver"):
        d = next(d for d in drivers if d["code"] == c); g = g[g.t > (d["end"][0] or 0)]  # places really change that fast on lap one
        t, q = g.t.values, g.Position.values; i = 1
        while i < len(t):
            was, end = q[i - 1], np.searchsorted(t, t[i] + 6); low = q[i:end].max(initial=0)
            if low < was + 5 or q[i] == was: i += 1; continue
            j = next((k for k in range(end, len(t)) if q[k] <= was + 2), None)
            in_pits = any(x["in"] is not None and x["in"] - 30 < t[i] < (x["out"] or x["in"]) + 30 for x in d["pits"])
            if j is None or t[j] - t[i] > 150 or in_pits or t[j] - t[i] < 1: i = end; continue
            yield c, t[i], t[j], was, low; i = j + 1


held = list(lost())
for c, a, b, was, low in held:
    st = st[~((st.Driver == c) & (st.t >= a) & (st.t < b))]
    up = (st.Driver != c) & (st.t >= a) & (st.t < b) & (st.Position >= was) & (st.Position < low); st.loc[up, "Position"] += 1

# The running order, once every time it changes
live = {c: g.sort_values("t") for c, g in st[st.Driver.isin(codes)].groupby("Driver", sort=False)}
place = {d["code"]: d["grid"] for d in drivers}; since = dict.fromkeys(codes, 0.0)
# The live places keep a car that stopped where it was, sometimes to the end. Once it has been out a while it goes to the back
LEFT = 60; gone = {c: float(real(np.float64(o))) + LEFT for c, o in out.items()}; left = {}
row = lambda: [codes.index(c) for c in sorted(codes, key=lambda c: (c in left, -left.get(c, 0), place[c], -since[c]))]
order = [[0, row()]]
news = [(q.t, q.Driver, int(q.Position)) for q in st[(st.t > 0) & (st.t < END) & st.Driver.isin(codes)].itertuples()] + [(g, c, None) for c, g in gone.items() if g < END]
for when, who, to in sorted(news, key=lambda x: x[0]):
    if to is None or place[who] != to:
        if to is None: left[who] = when
        else: place[who] = to; since[who] = when
        now = row(); at = round(play(when), 1)
        if now == order[-1][1]: continue
        # Cars trade places over a few messages: keep the last order of any half second
        if at - order[-1][0] < 0.5 and len(order) > 1: order[-1][1] = now
        else: order.append([at, now])


# The stewards can still move cars after the flag, some of them long after it: the last order is the official one
last = round(play(max(d["end"][-1] for d in drivers if d["finish"] and d["end"][-1] is not None)) + AFTER / 2, 1); order = [o for o in order if o[0] < last]
result = [codes.index(d["code"]) for d in sorted(drivers, key=lambda d: d["finish"] or 99)]; n = sum(1 for d in drivers if d["finish"])
order.append([last, result[:n] + [i for i in order[-1][1] if i not in result[:n]]])


def gaps(c, col):
    """The gap standing at each moment, in hundredths; whole laps as negatives."""
    def read(v):
        v = str(v)
        if m := re.fullmatch(r"\+([\d.]+)", v): return min(int(round(float(m[1]) * 100)), 32000)
        if m := re.fullmatch(r"(\d+) ?L", v): return -int(m[1])
        return 0 if v.startswith("LAP") else NONE
    g = live.get(c)
    if g is None: return np.full(len(tg), NONE)
    v = np.array([read(x) for x in g[col]]); i = np.searchsorted(g.t.values, tg, side="right") - 1
    return np.where((i >= 0) & (g.t.values[np.maximum(i, 0)] > 0), v[np.maximum(i, 0)], NONE)


# The circuit, from the lap build.py drew it from
h = xy[race["track"]["from"][0]]; a, b = race["track"]["from"][1:]
lap = h[(h.t > a) & (h.t <= b)]; line = Track(lap.X.values / 10, lap.Y.values / 10)


# Laps not driven at racing pace: the start, tyre stops, flags. Only sparse.py asks
slowed = [(s["t"], next((n["t"] for n in race["status"][i + 1:] if n["status"] == "AllClear"), END)) for i, s in enumerate(race["status"]) if s["status"] in ("SCDeployed", "VSCDeployed", "Red")]
by = {d["code"]: d for d in drivers}


def slow(c, n):
    d = by[c]; e = [0, *d["end"]]
    if n <= 1 or n >= len(e) or e[n] is None or e[n - 1] is None or any(q["lap"] in (n, n - 1) for q in d["pits"]): return True
    if e[n] - e[n - 1] > 1.12 * np.median([b for b in d["lap"] if b]): return True
    return any(a < e[n] and b + 15 > e[n - 1] for a, b in slowed)


rebuilt = None
columns = []; worst = []
for c in codes:
    g = xy[c]
    d = drivers[codes.index(c)]; stop = float(real(np.float64(out[c]))) if c in out else END
    # A lap end after it stopped, or beyond the laps it is credited with, is not one it drove to
    ends = [e if e is not None and e <= stop and (c not in out or n < d["laps"]) else None for n, e in enumerate(d["end"])]
    if fine: pt, q, _ = path(line, g.t.values, g.X.values / 10, g.Y.values / 10, kmh[c].t.values, kmh[c].Speed.values.astype(float), ends, stop)
    else:
        rebuilt = rebuilt or sparse.Field(line, xy, drivers, slow, race["track"]["from"])
        pt, q, _ = rebuilt.path(c, stop)
    rest = np.interp(g.t, pt, q[:, 0]), np.interp(g.t, pt, q[:, 1]); on = (g.t > 0) & (g.t < stop)
    worst.append(np.hypot(rest[0] - g.X / 10, rest[1] - g.Y / 10)[on].values)
    columns += [np.round(np.interp(t, pt, q[:, 0]) * 10), np.round(np.interp(t, pt, q[:, 1]) * 10), gaps(c, "GapToLeader"), gaps(c, "IntervalToPositionAhead")]

# When the whole field was slowed or stopped
flags = []
names = {"SCDeployed": "sc", "VSCDeployed": "vsc", "Red": "red"}
status = [s for s in race["status"] if s["t"] > 0]
for i, s in enumerate(status):
    if s["status"] not in names: continue
    to = next((n["t"] for n in status[i + 1:] if n["status"] in ("AllClear", "Red", "SCDeployed", "VSCDeployed")), END)
    if s["status"] == "Red":
        # Over when the cars race again: after the last start signal before a long run of racing, once the grid has gone
        again = next((n["t"] for n in status[i + 1:] if n["status"] == "Red"), END)  # a race can be stopped more than once
        go = max((r.t + 60 * r.Message.startswith("EXTRA") for r in rc.itertuples() if s["t"] < r.t < min(s["t"] + 7200, again) and re.match(r"(STANDING|ROLLING) START|EXTRA FORMATION", r.Message)), default=to)
        to = next((b for a, b in field if go < b < go + 240), go)
        back = next((b for a, b in cuts if s["t"] < b < to), None)
        if back: flags.append({"kind": "red", "from": play(s["t"]), "to": play(back)}); flags.append({"kind": "restart", "from": play(back), "to": play(to)}); continue
    flags.append({"kind": names[s["status"]], "from": play(s["t"]), "to": play(to)})
for f in flags: f["from"] = round(f["from"], 1); f["to"] = round(f["to"], 1)

r1 = lambda v: None if v is None else round(play(v), 1)
head = {"hz": HZ, "gapEvery": GAP_EVERY, "samples": len(p), "end": round(float(p[-1]), 1), "none": NONE, "codes": codes, "rebuilt": not fine, "out": out, "order": order, "flags": flags,
        "cuts": [[round(play(a), 1), b - a] for a, b in cuts],
        "ends": {d["code"]: [r1(e) for e in d["end"]] for d in drivers},
        "stops": {d["code"]: [[q["lap"], r1(q["in"]), r1(q["out"])] for q in d["pits"] if q["in"]] for d in drivers}}
if __name__ == "__main__":
    text = json.dumps(head, separators=(",", ":"), allow_nan=False).encode(); text += b" " * (-len(text) % 4)
    body = b"".join(np.diff(c.astype(int), prepend=0).astype("<i2").tobytes() for c in columns)
    back = [np.cumsum(np.diff(c.astype(int), prepend=0).astype("<i2"), dtype=int) for c in columns]
    assert all((b.astype("<i2") == c.astype("<i2")).all() for b, c in zip(back, columns)), "a change did not fit"
    DEST.write_bytes(gzip.compress(len(text).to_bytes(4, "little") + text + body, 9, mtime=0))
    print(f"{poor:.0%} of laps short of positions: {'as recorded' if fine else 'rebuilt by sparse.py'}")
    print(f"{DEST.stat().st_size / 1024:.0f} KB, {p[-1] / 60:.0f} min, {len(order)} orders, cuts {cuts}, out {out}")
    for f in flags: print(f)
    if held: print("lost by the live timing:", [(c, round(a), round(b - a)) for c, a, b, _, _ in held])
    w = np.concatenate(worst); print(f"from the recorded positions: median {np.median(w):.1f} m, 95% within {np.percentile(w, 95):.0f} m, 99.9% within {np.percentile(w, 99.9):.0f} m")
