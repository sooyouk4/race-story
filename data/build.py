"""Build one race's web file, races/<name>/race.json.

Every value comes from FastF1 (races/<name>/full, written by export.py). OpenF1 is
used only for what FastF1 does not have: the stationary time of a pit stop.
Those values sit under keys ending in "_openf1". What only one story needs comes from
races/<name>/extra.py, if there is one.

Times are seconds since lights out. Run: .venv/bin/python data/build.py 2026-monza
"""
import importlib, json, sys
import numpy as np
import pandas as pd
from race import pick

RACE, CONFIG = pick(); F = RACE / "full"; HERO = CONFIG["hero"]
DEST = RACE / "race.json"

laps = pd.read_pickle(F / "laps.pkl"); laps["n"] = laps.LapNumber.astype(int)
res = pd.read_csv(F / "results.csv"); stream = pd.read_pickle(F / "stream.pkl")
pos = pd.read_pickle(F / "position.pkl"); rc = pd.read_csv(F / "race_control.csv", parse_dates=["Time"])
ts = pd.read_csv(F / "track_status.csv"); ts["Time"] = pd.to_timedelta(ts.Time)
corners = pd.read_csv(F / "corners.csv") if (F / "corners.csv").exists() else pd.DataFrame(columns=["Number", "X", "Y"]); META = pd.read_pickle(F / "meta.pkl"); T0 = META["t0"]
ZERO = laps.loc[laps.n == 1, "LapStartTime"].min().total_seconds()
sec = lambda t: None if pd.isna(t) else round(t.total_seconds() - ZERO, 3)
dur = lambda t: None if pd.isna(t) else round(t.total_seconds(), 3)
pos["t"] = pos.SessionTime.dt.total_seconds() - ZERO

# A car that stopped for good near the end can still be classified. A last lap it is not credited with is not one it drove
official = res.set_index("Abbreviation"); quit_ = official.index[official.Status == "Retired"]
classed = [c for c in quit_ if str(official.ClassifiedPosition[c]).removesuffix(".0").isdigit()]
laps = laps[~(laps.Driver.isin(classed) & (laps.n > laps.Driver.map(official.Laps)))].copy()

# In two races FastF1 has moved every car's lap ends but one's to another clock. The time each car left the last sector was
# not moved, so it says by how much
drift = (laps.Sector3SessionTime - laps.Time).dt.total_seconds().groupby(laps.Driver).median(); usual_ = drift.median()
for c, by in drift.fillna(usual_).items():
    if abs(by) > 0.5:
        for k in ("Time", "PitInTime", "PitOutTime"): laps.loc[laps.Driver == c, k] += pd.Timedelta(seconds=by).as_unit("us")
if (drift.abs() > 0.5).any(): print(f"lap ends moved by {usual_:.2f} s, not for {[c for c, v in drift.items() if abs(v) <= 0.5]}")
# A lap end no car could have reached that soon before the next one was never driven to: leave it unknown
for c, g in laps.sort_values("n").groupby("Driver"):
    usual_ = g.LapTime.dt.total_seconds().median(); after = None
    for i, n, t in reversed([(i, n, t) for i, n, t in zip(g.index, g.n, g.Time.dt.total_seconds()) if t == t]):
        if after and t < after[1] and (after[1] - t) / (after[0] - n) < 0.7 * usual_: laps.loc[i, ["Time", "Position"]] = [pd.NaT, np.nan]; print(f"{c}: the end of lap {n} left out"); continue
        after = (n, t)
laps["Position"] = laps.Time.where(laps.Position.notna()).groupby(laps.n).rank()
lead = laps.groupby("n")["Time"].min()

# A red flag, the stop and the slow laps behind the safety car until the race starts again: gaps mean nothing, and tyres
# changed then are not pit stops. The config can name the laps instead
ends = lead.dt.total_seconds() - ZERO; took = ends.diff(); usual = took.median(); NO_GAP = list(CONFIG.get("no_gap_laps", [])); stopped = []
for t, m in zip(ts.Time.dt.total_seconds() - ZERO, ts.Message):
    if m != "Red" or t <= 0: continue
    first = last = min(int((ends < t).sum() + 1), int(META["total_laps"]))
    last = max([n for n in range(first, min(first + 4, int(ends.index.max()) + 1)) if took.get(n, 0) > 1.4 * usual], default=first)
    stopped.append((t, ends[last]))
    if "no_gap_laps" not in CONFIG: NO_GAP += range(first, last + 1)
NO_GAP = sorted(set(NO_GAP)); held = lambda p: p.n in NO_GAP or any(a <= sec(p.PitInTime) <= b for a, b in stopped)

raw = RACE / "openf1" / "raw"; still = {}  # only the hand-written stories use it
if raw.exists():
    code = {d["driver_number"]: d["name_acronym"] for d in json.loads((raw / "drivers.json").read_text())}
    still = {(code[p["driver_number"]], p["lap_number"]): p["stop_duration"] for p in json.loads((raw / "pit.json").read_text())}

# A car that never took the start is in the official list, below everyone, but has no race to show
res = res[res.Abbreviation.isin(laps.Driver)]

# Seconds the stewards added after the flag: the official time against the line, next to the others on the same lap
final = laps.sort_values("n").groupby("Driver").last(); added = {}
for _, g in res[(res.Status != "Retired") & res.Time.notna()].groupby("Laps"):
    k = pd.Series({r.Abbreviation: pd.to_timedelta(r.Time).total_seconds() - (0 if r.Position == 1 else final.Time[r.Abbreviation].total_seconds()) for r in g.itertuples() if r.Position != 1 and final.n[r.Abbreviation] == r.Laps}, dtype=float)
    if len(k) > 2: added |= {c: int(round(v)) for c, v in (k - k.median()).items() if round(v) >= 1}

drivers = []
for r in res.itertuples():
    g = laps[laps.Driver == r.Abbreviation].sort_values("n")
    nxt = g.set_index("n")["PitOutTime"]
    pits = [{"lap": p.n, "in": sec(p.PitInTime), "out": sec(nxt.get(p.n + 1)),
             "still_openf1": still.get((p.Driver, p.n))}
            for p in g[g.PitInTime.notna()].itertuples() if not held(p)]
    stints = [{"tyre": None if pd.isna(q.Compound.iloc[0]) else q.Compound.iloc[0], "from": int(q.n.min()), "to": int(q.n.max()),
               "age": None if pd.isna(q.TyreLife.min()) else int(q.TyreLife.min())} for _, q in g.groupby("Stint")]  # None: FastF1 did not record it
    drivers.append({
        "code": r.Abbreviation, "name": r.FullName, "team": r.TeamName, "grid": int(r.GridPosition),
        "finish": int(r.Position) if str(r.ClassifiedPosition).removesuffix(".0").isdigit() else None, "status": r.Status, "added": added.get(r.Abbreviation, 0), "laps": int(r.Laps), "time": None if pd.isna(r.Time) else round(pd.to_timedelta(r.Time).total_seconds(), 3), "stints": stints, "pits": pits,
        "end": [sec(t) for t in g.Time], "pos": [None if pd.isna(p) else int(p) for p in g.Position],
        "gap": [None if k.n in NO_GAP or pd.isna(k.Position) else round((k.Time - lead[k.n]).total_seconds(), 3) for k in g.itertuples()],
        "lap": [dur(t) for t in g.LapTime]})

st = stream.assign(t=stream.Time.dt.total_seconds() - ZERO)
p1 = st[(st.Position == 1) & (st.t > 0)].sort_values("t"); p1 = p1[p1.Driver != p1.Driver.shift()]
status = [{"t": round(x.Time.total_seconds() - ZERO, 1), "status": x.Message} for x in ts.itertuples()]
control = [{"t": round((x.Time - T0).total_seconds() - ZERO, 1), "lap": int(x.Lap), "text": x.Message} for x in rc.itertuples()
           if any(k in x.Message for k in ("RED FLAG", "VSC", "SAFETY CAR DEPLOYED", "STANDING START", "CHEQUERED"))]

def track(drv, t):
    g = pos[pos.Driver == drv].drop_duplicates("t")
    return np.round(np.interp(t, g.t, g.X) / 10).astype(int), np.round(np.interp(t, g.t, g.Y) / 10).astype(int)


h = laps[laps.Driver == HERO].set_index("n")
a = h["Time"].dt.total_seconds() - ZERO
clean = h[h.PitInTime.isna() & h.PitOutTime.isna() & h.LapTime.notna()]


def seen(lap):
    """How many different places a second the hero was recorded at during a lap. Some races lose most of them part-way.
    By the second, because a slow lap behind the safety car has more of them than a fast one."""
    g = pos[(pos.Driver == HERO) & (pos.t > a[lap - 1]) & (pos.t <= a[lap])]
    return len(g[["X", "Y"]].drop_duplicates()) / (a[lap] - a[lap - 1])


# The hero's fastest clean lap draws the track, among the laps whose positions were recorded in full
full = {n: seen(n) for n in clean.index if n > 1}
ol = CONFIG.get("outline_lap") or int(clean.LapTime[[n for n, k in full.items() if k > 0.9 * max(full.values())]].idxmin())
x, y = track(HERO, np.linspace(a[ol - 1], a[ol], 360))
outline = np.column_stack([x, y]).tolist()


def window(t0, t1, who, hz):
    t = np.arange(t0, t1, 1 / hz); cars = {}
    for d in who:
        x, y = track(d, t); cars[d] = np.column_stack([x, y]).ravel().tolist()
    return {"t0": round(float(t0), 2), "hz": hz, "cars": cars}


def whole_start(t1, hz):
    """The same window for a race whose recorded positions stop and jump in the first laps ("start_from_speed" in config.json):
    each car's speed and lap ends carry it through the moments with no position (motion.py)."""
    from motion import Track, borrowed, path, trusted
    h = pos[(pos.Driver == HERO) & (pos.t > a[ol - 1]) & (pos.t <= a[ol])].drop_duplicates("t"); line = Track(h.X.to_numpy() / 10, h.Y.to_numpy() / 10)
    car = pd.read_pickle(F / "car.pkl"); car["t"] = car.SessionTime.dt.total_seconds() - ZERO; car = borrowed(car, CONFIG.get("speed_from", [])); good = trusted(pos, CONFIG.get("speed_from", [])); t = np.arange(0, t1, 1 / hz); cars = {}
    for d in drivers:
        g, c = (q[q.Driver == d["code"]].drop_duplicates("t").sort_values("t") for q in (good, car))
        u, xy, _ = path(line, g.t.to_numpy(), g.X.to_numpy() / 10, g.Y.to_numpy() / 10, c.t.to_numpy(), c.Speed.to_numpy(float), d["end"], t1 + 30)
        cars[d["code"]] = np.column_stack([np.round(np.interp(t, u, xy[:, k])).astype(int) for k in (0, 1)]).ravel().tolist()
    return {"t0": 0.0, "hz": hz, "cars": cars}


out = {
    "meta": {"race": CONFIG["event"], "year": CONFIG["year"], "circuit": CONFIG["circuit"], "date": str(pd.Timestamp(T0).date()), "laps": int(META["total_laps"]), "source": "FastF1 3.10.0",
             "fallback": "OpenF1, only for keys ending in _openf1" + (f" and laps {json.loads((F / 'filled.json').read_text())['from_lap']} on, which FastF1 does not have" if (F / "filled.json").exists() else ""), "time": "seconds since lights out", "xy": "metres, flat pairs x,y", "noGapLaps": list(NO_GAP)},
    "drivers": drivers, "leader": [{"t": round(q.t, 1), "lap": int((lead.dt.total_seconds() - ZERO < q.t).sum() + 1), "code": q.Driver} for q in p1.itertuples()],
    "status": status, "control": control,
    "track": {"outline": outline, "from": [HERO, round(float(a[ol - 1]), 3), round(float(a[ol]), 3)], "corners": [[int(c.Number), round(c.X / 10), round(c.Y / 10)] for c in corners.itertuples()]},
    "windows": {"start": whole_start(a[2] + CONFIG.get("start_after", 0), 2) if CONFIG.get("start_from_speed") else window(0, a[2], res.Abbreviation, 2)}}
if (RACE / "extra.py").exists():
    sys.path.insert(0, str(RACE)); out |= (lambda x: x.extras(drivers, status, out["track"]["from"]) if x.extras.__code__.co_argcount else x.extras())(importlib.import_module("extra"))
DEST.parent.mkdir(parents=True, exist_ok=True)
DEST.write_text(json.dumps(out, separators=(",", ":"), allow_nan=False))
print(f"{DEST.stat().st_size / 1024:.0f} KB")
