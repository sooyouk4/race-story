"""Where FastF1's recording of a race stops before the race does, add the rest from OpenF1. Does nothing for a complete race.

What FastF1 recorded is never changed: rows are only added after its last one, and the files as they were are kept in
races/<name>/full/as_fetched. Run after export.py: .venv/bin/python data/fill.py 2026-mexico-city
"""
import json, shutil
import numpy as np
import pandas as pd
import openf1
from race import pick

RACE, CONFIG = pick(); F = RACE / "full"; RAW = RACE / "openf1" / "fill"; KEEP = F / "as_fetched"
META = pd.read_pickle(F / "meta.pkl"); T0 = META["t0"]
FILES = ("laps.pkl", "position.pkl", "car.pkl", "stream.pkl", "race_control.csv", "track_status.csv")


def get(name, query=""):
    RAW.mkdir(parents=True, exist_ok=True); path = RAW / f"{name}{query.replace('&', '-').replace('=', '')}.json"
    if not path.exists(): path.write_text(json.dumps(openf1.get(f"{openf1.BASE}/{name}?session_key={KEY}{query}")))
    d = pd.DataFrame(json.loads(path.read_text()))
    for c in ("date", "date_start"):
        if c in d: d["at"] = (pd.to_datetime(d[c], format="ISO8601").dt.tz_localize(None) - T0)
    return d


def later(old, new, time):
    """The rows of `new` after the last one of `old`, in old's columns and types."""
    new = new[new[time] > old[time].max()].reindex(columns=old.columns)
    for c in old.columns:
        if new[c].isna().any() and old[c].dtype.kind in "bi": new[c] = new[c].fillna(0)
    return pd.concat([old, new.astype(old.dtypes.to_dict())], ignore_index=True)


laps = pd.read_pickle(F / "laps.pkl")
if int(laps.LapNumber.max()) >= META["total_laps"]: raise SystemExit(print("complete"))
had = int(laps.LapNumber.max()); KEY = openf1.session_key()
KEEP.mkdir(exist_ok=True)
for f in FILES: shutil.copy2(F / f, KEEP / f)
code = dict(zip(laps.DriverNumber.astype(int), laps.Driver)); sec = lambda s: pd.to_timedelta(s, unit="s")

# Laps: each one starts where the last one ended, so the times add up the way FastF1's do
new = []; got = get("laps"); stints = get("stints"); pits = get("pit")
for n, g in got.groupby("driver_number"):
    mine = laps[laps.DriverNumber.astype(int) == n].sort_values("LapNumber")
    if mine.empty: continue
    last = mine.iloc[-1]; g = g.set_index("lap_number").sort_index(); end = last.Time; tyres = None
    for k in range(int(last.LapNumber) + 1, int(g.index.max()) + 1):
        if k not in g.index or pd.isna(end): break
        took = g.lap_duration[k]; start = end
        if pd.notna(took): end = start + sec(took)
        elif k + 1 in g.index and pd.notna(g["at"][k + 1]): end = g["at"][k + 1]
        else: break
        s = stints[(stints.driver_number == n) & (stints.lap_start <= k) & (stints.lap_end >= k)]; s = s.iloc[-1] if len(s) else None
        p = pits[(pits.driver_number == n)].set_index("lap_number"); row = last.copy()
        row["LapNumber"], row["LapStartTime"], row["Time"], row["LapTime"] = k, start, end, end - start
        row["PitInTime"] = p["at"][k] if k in p.index else pd.NaT
        row["PitOutTime"] = p["at"][k - 1] + sec(p.lane_duration[k - 1]) if k - 1 in p.index else pd.NaT
        if s is not None: row["Stint"], row["Compound"], row["TyreLife"] = s.stint_number, s.compound, s.tyre_age_at_start + k - s.lap_start + 1
        row["FastF1Generated"] = False; row["IsAccurate"] = False; new.append(row)
more = pd.DataFrame(new).reset_index(drop=True).astype(laps.dtypes.to_dict())
for c in laps:
    if c.startswith("Sector"): more[c] = np.full(len(more), np.timedelta64("NaT", "us"))
# OpenF1 counts sets of tyres its own way: go on from FastF1's count
for d, g in more.groupby("Driver"):
    before = laps[laps.Driver == d].sort_values("LapNumber").iloc[-1]; change = g.PitOutTime.notna().cumsum(); more.loc[g.index, "Stint"] = before.Stint + change
    stay = g.index[change == 0]; more.loc[stay, "Compound"] = before.Compound; more.loc[stay, "TyreLife"] = before.TyreLife + np.arange(1, len(stay) + 1)
laps = pd.concat([laps, more], ignore_index=True)
late = laps.LapNumber >= had; laps.loc[late, "Position"] = laps[late].groupby("LapNumber").Time.rank()
laps.to_pickle(F / "laps.pkl")

for name, what, cols in (("position", "location", {"x": "X", "y": "Y", "z": "Z"}), ("car", "car_data", {"speed": "Speed", "rpm": "RPM", "throttle": "Throttle"})):
    old = pd.read_pickle(F / f"{name}.pkl"); full = []
    for n, c in code.items():
        g = get(what, f"&driver_number={n}").rename(columns=cols); g["SessionTime"] = g["Time"] = g["at"]; g["Date"] = T0 + g["at"]; g["Driver"] = c
        full.append(later(old[old.Driver == c], g, "SessionTime"))
    pd.concat(full, ignore_index=True).to_pickle(F / f"{name}.pkl")

# Live places and gaps, written the way FastF1 writes them
old = pd.read_pickle(F / "stream.pkl"); gap = get("intervals"); place = get("position")
say = lambda v: "" if v is None or (isinstance(v, float) and np.isnan(v)) else (v.replace("+", "").replace(" LAP", "L").rstrip("S") if isinstance(v, str) else "LAP" if v == 0 else f"+{v:.3f}")
both = pd.concat([gap.assign(GapToLeader=gap.gap_to_leader.map(say), IntervalToPositionAhead=gap.interval.map(say)), place]).sort_values("at")
both["Driver"] = both.driver_number.map(code); both["Time"] = both["at"]; both = both[both.Driver.notna()]
both["Position"] = both.groupby("Driver").position.ffill()
for c in ("GapToLeader", "IntervalToPositionAhead"): both[c] = both.groupby("Driver")[c].ffill().fillna("")
later(old, both[both.Position.notna()], "Time").to_pickle(F / "stream.pkl")

old = pd.read_csv(F / "race_control.csv"); rc = get("race_control"); rc["Time"] = pd.to_datetime(rc.date, format="ISO8601").dt.tz_localize(None).dt.strftime("%Y-%m-%d %H:%M:%S")
rc = rc.rename(columns={"category": "Category", "message": "Message", "flag": "Flag", "scope": "Scope", "sector": "Sector", "lap_number": "Lap"})
rc = rc[rc.Time > old.Time.max()]; pd.concat([old, rc.reindex(columns=old.columns)], ignore_index=True).to_csv(F / "race_control.csv", index=False)

# Whether the field was slowed, from what race control said
said = {"SAFETY CAR DEPLOYED": ("4", "SCDeployed"), "VSC DEPLOYED": ("6", "VSCDeployed"), "VIRTUAL SAFETY CAR DEPLOYED": ("6", "VSCDeployed"), "VSC ENDING": ("7", "VSCEnding"), "TRACK CLEAR": ("1", "AllClear"), "GREEN LIGHT": ("1", "AllClear")}
ts = pd.read_csv(F / "track_status.csv"); rows = [{"Time": t, "Status": said[m][0], "Message": said[m][1]} for t, m in zip(rc["at"], rc.Message) if m in said]
if any(str(m).startswith("RED FLAG") for m in rc.Message): raise SystemExit("a red flag in the missing part: add it by hand")
pd.concat([ts, pd.DataFrame(rows)], ignore_index=True).to_csv(F / "track_status.csv", index=False)
(F / "filled.json").write_text(json.dumps({"from_lap": had + 1, "source": "OpenF1"}))
print(f"laps {had + 1} to {int(laps.LapNumber.max())} from OpenF1, {len(more)} of them")
