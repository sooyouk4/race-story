"""Cross-check the full FastF1 export against OpenF1 and against itself.

Run:  .venv/bin/python data/verify.py   -> prints and writes data/out/verification.txt
"""
import json
from pathlib import Path
import numpy as np
import pandas as pd

H = Path(__file__).parent
F, RAW, OUT = H / "full", H / "openf1" / "raw", H / "out"
L = []


def say(*a):
    t = " ".join(str(x) for x in a)
    L.append(t); print(t)


def check(name, ok, detail=""):
    say(f"[{'PASS' if ok else 'LOOK'}] {name}" + (f": {detail}" if detail else ""))


def raw(n):
    d = pd.DataFrame(json.loads((RAW / f"{n}.json").read_text()))
    for c in ("date", "date_start"):
        if c in d:
            d[c] = pd.to_datetime(d[c], format="ISO8601").dt.tz_localize(None)
    if "driver_number" in d:
        d["Driver"] = d["driver_number"].map(CODE)
    return d


CODE = {d["driver_number"]: d["name_acronym"] for d in json.loads((RAW / "drivers.json").read_text())}
laps = pd.read_pickle(F / "laps.pkl")
laps["LapNumber"] = laps["LapNumber"].astype(int)
laps["End"] = laps["Time"].dt.total_seconds()
res = pd.read_csv(F / "results.csv")
meta = pd.read_pickle(F / "meta.pkl")
T0 = meta["t0"]

say("== 1. LAPS ==")
m = laps.groupby("Driver")["LapNumber"].max()
r = res.set_index("Abbreviation")
bad = {d: (int(m[d]), int(r.loc[d, "Laps"])) for d in m.index if m[d] != r.loc[d, "Laps"]}
check("lap count equals official result", not bad, f"(recorded, official) {bad}")
holes = [d for d, g in laps.groupby("Driver") if list(g["LapNumber"]) != list(range(1, len(g) + 1))]
check("no missing or repeated lap numbers", not holes, holes or "")
o = raw("laps")
j = laps.merge(o, left_on=["Driver", "LapNumber"], right_on=["Driver", "lap_number"], how="outer", indicator=True)
check("same laps in both sources", (j["_merge"] == "both").all(),
      j.loc[j["_merge"] != "both", ["Driver", "LapNumber", "lap_number", "_merge"]].values.tolist())
dt = (j["LapTime"].dt.total_seconds() - j["lap_duration"]).abs()
check("lap times agree within 0.01s", (dt.dropna() <= .01).all(),
      f"{dt.notna().sum()} compared, {(dt > .01).sum()} differ; " + str(j.loc[dt > .01, ["Driver", "LapNumber"]].values.tolist()[:20]))

say("\n== 2. POSITIONS ==")
pos = laps.pivot(index="LapNumber", columns="Driver", values="Position")
bad = [int(k) for k, row in pos.iterrows() if sorted(row.dropna()) != list(range(1, row.notna().sum() + 1))]
check("each lap is 1..n with no gap or duplicate", not bad, f"laps {bad}" if bad else "")
opos = pd.read_csv(H / "openf1" / "positions_for_check.csv", index_col=0)
a, b = pos.align(opos, join="inner")
d = (a != b) & a.notna() & b.notna()
dd = d.stack(); dd = dd[dd].index.tolist()
check("positions match OpenF1", not dd, f"{int((a.notna() & b.notna()).sum().sum())} compared, differ {[(int(l), x, int(a.loc[l, x]), int(b.loc[l, x])) for l, x in dd]}")
rank = laps.groupby("LapNumber")["End"].rank(method="first")
x = laps[(rank != laps["Position"]) & laps["Position"].notna()]
check("positions match order across the line", x.empty, x[["LapNumber", "Driver", "Position"]].values.tolist()[:20])

say("\n== 3. GAPS ==")
lead = laps.groupby("LapNumber")["End"].min()
laps["Gap"] = laps["End"] - laps["LapNumber"].map(lead)
fin = laps[laps["LapNumber"] == 53].set_index("Driver")["Gap"]
off = pd.to_timedelta(r["Time"]).dt.total_seconds()
off["ANT"] = 0
e = (fin - off.reindex(fin.index)).round(3)
check("final gaps match official result", (e.abs() < .05).all(), f"differ {e[e.abs() >= .05].to_dict()}")
iv = raw("intervals"); iv["g"] = pd.to_numeric(iv["gap_to_leader"], errors="coerce")
mk = laps.dropna(subset=["Time"]).assign(t=lambda q: T0 + q["Time"])[["Driver", "LapNumber", "t", "Gap"]].sort_values("t")
iv = iv.dropna(subset=["g"]).sort_values("date")
for nm in (mk, iv):
    k = "t" if "t" in nm else "date"
    nm[k] = nm[k].astype("datetime64[ns]")
q = pd.merge_asof(mk, iv[["date", "Driver", "g"]], left_on="t", right_on="date", by="Driver", direction="nearest", tolerance=pd.Timedelta("6s"))
q = q[q["LapNumber"] > 5]
q["e"] = (q["Gap"] - q["g"]).abs()
say(f"lap-end gap vs OpenF1 (L6+): n={q['e'].notna().sum()} median={q['e'].median():.3f}s p95={q['e'].quantile(.95):.2f}s max={q['e'].max():.2f}s")
say("worst:", q.nlargest(6, "e")[["Driver", "LapNumber", "Gap", "g"]].round(2).values.tolist())

say("\n== 4. TYRES ==")
st = raw("stints")
rows = [(s.Driver, n, s.compound, n - s.lap_start + s.tyre_age_at_start + 1) for s in st.itertuples() for n in range(int(s.lap_start), int(s.lap_end) + 1)]
t = laps[["Driver", "LapNumber", "Compound", "TyreLife", "Stint"]].merge(pd.DataFrame(rows, columns=["Driver", "LapNumber", "c", "life"]), how="left")
bad = t[(t["Compound"] != t["c"])]
check("compound matches OpenF1 on every lap", bad.empty, f"{len(bad)} of {len(t)}: {bad[['Driver','LapNumber','Compound','c']].values.tolist()[:20]}")
bad = t[(t["TyreLife"] != t["life"]) & t["life"].notna()]
check("tyre age matches OpenF1", bad.empty, f"{len(bad)} differ, drivers {bad.groupby('Driver').size().to_dict()}")
say(laps.groupby(["Driver", "Stint"]).agg(c=("Compound", "first"), a=("LapNumber", "min"), b=("LapNumber", "max"), life0=("TyreLife", "min")).reset_index().assign(s=lambda z: z.c + " L" + z.a.astype(str) + "-" + z.b.astype(str) + " (from age " + z.life0.astype(int, errors="ignore").astype(str) + ")").groupby("Driver")["s"].agg(" | ".join).to_string())

say("\n== 5. PIT STOPS ==")
p = raw("pit")
fp = set(map(tuple, laps[laps["PitInTime"].notna()][["Driver", "LapNumber"]].values.tolist()))
op = set(map(tuple, p[["Driver", "lap_number"]].values.tolist()))
check("same pit stops in both sources", fp == op, f"fastf1 only {sorted(fp - op)}; openf1 only {sorted(op - fp)}")
pi = laps[laps["PitInTime"].notna()][["Driver", "LapNumber", "PitInTime"]]
po = laps[laps["PitOutTime"].notna()][["Driver", "LapNumber", "PitOutTime"]].assign(LapNumber=lambda z: z.LapNumber - 1)
pp = pi.merge(po, how="left"); pp["lane"] = (pp["PitOutTime"] - pp["PitInTime"]).dt.total_seconds()
pp["in_utc"] = (T0 + pp["PitInTime"]).dt.strftime("%H:%M:%S")
say(pp[pp.LapNumber > 4].sort_values("PitInTime")[["Driver", "LapNumber", "in_utc", "lane"]].round(2).to_string(index=False))

say("\n== 6. TRACK STATUS (UTC, leader lap) ==")
ts = pd.read_csv(F / "track_status.csv"); ts["Time"] = pd.to_timedelta(ts["Time"])
for s in ts.itertuples():
    n = (lead < s.Time.total_seconds()).sum() + 1
    say((T0 + s.Time).strftime("%H:%M:%S"), "leader on L%d" % n, s.Message)
w = pd.read_csv(F / "weather.csv")
check("dry race in both sources", not w["Rainfall"].any() and not raw("weather")["rainfall"].astype(bool).any())

say("\n== 7. CAR COORDINATES AND TELEMETRY ==")
start = laps["LapStartTime"].min().total_seconds()
for name, cols in (("position", ["X", "Y"]), ("car", ["Speed"])):
    df = pd.read_pickle(F / f"{name}.pkl"); df["s"] = df["SessionTime"].dt.total_seconds()
    out = []
    for drv, g in df.groupby("Driver"):
        end = laps.loc[laps.Driver == drv, "End"].max()
        g = g[(g.s >= start) & (g.s <= end)]
        real = g[g["Source"] != "interpolation"] if "Source" in g else g
        gap = real.s.diff()
        zero = ((g[cols] == 0).all(axis=1)).mean() if name == "position" else np.nan
        offt = (g["Status"] == "OffTrack").mean() if "Status" in g else np.nan
        out.append((drv, len(real), round(gap.median(), 2), round(gap.max(), 1), int((gap > 2).sum()), round(zero * 100, 1), round(offt * 100, 1)))
    say(name); say(pd.DataFrame(out, columns=["drv", "samples", "median_dt", "max_gap", "gaps>2s", "zero%", "offtrack%"]).to_string(index=False))

(OUT / "verification.txt").write_text("\n".join(L))
