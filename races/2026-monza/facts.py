"""Derive every fact the captions rely on. Run: .venv/bin/python data/facts.py"""
from pathlib import Path
import numpy as np
import pandas as pd
H = Path(__file__).parent; F = H / "full"
l = pd.read_pickle(F / "laps.pkl"); l["LapNumber"] = l.LapNumber.astype(int); l["End"] = l.Time.dt.total_seconds(); l["LT"] = l.LapTime.dt.total_seconds()
T0 = pd.read_pickle(F / "meta.pkl")["t0"]; res = pd.read_csv(F / "results.csv").set_index("Abbreviation")
P = l.pivot(index="LapNumber", columns="Driver", values="Position"); E = l.pivot(index="LapNumber", columns="Driver", values="End"); LT = l.pivot(index="LapNumber", columns="Driver", values="LT")
P.loc[0] = res.GridPosition; P = P.sort_index()
utc = lambda s: (T0 + pd.Timedelta(seconds=s)).strftime("%H:%M:%S")
print("== cars ANT gained/lost per lap (pit = that car pitted this or previous lap) ==")
pit = {(d, n) for d, n in l[l.PitInTime.notna()][["Driver", "LapNumber"]].values}
for n in range(1, 54):
    a0, a1 = P.ANT[n-1], P.ANT[n]
    g = [d for d in P if d != "ANT" and P[d][n-1] < a0 and not P[d][n] < a1]
    s = [d for d in P if d != "ANT" and P[d][n-1] > a0 and P[d][n] < a1]
    if g or s: print(f"L{n}: P{a0:.0f}->P{a1:.0f} passed {[d + (' (pit)' if (d,n) in pit or (d,n-1) in pit else '') + (' (out)' if pd.isna(P[d][n]) else '') for d in g]} lost to {s}")
print("\n== laps 1-7, leader end time / ANT, RUS laptime, trackstatus ==")
for n in range(1, 8): print(n, utc(E.loc[n].min()), LT.ANT[n], LT.RUS[n], l[(l.Driver == "RUS") & (l.LapNumber == n)].TrackStatus.iloc[0])
print("\n== live position changes at P1 (FastF1 stream) ==")
o = pd.read_pickle(F / "stream.pkl"); o = o[(o.Position == 1) & (o.Time.dt.total_seconds() > l.LapStartTime.min().total_seconds())].sort_values("Time"); o = o[o.Driver != o.Driver.shift()]
for r in o.itertuples():
    t = r.Time.total_seconds(); print(utc(t), f"L{(E.min(axis=1) < t).sum() + 1}", r.Driver)
print("\n== who stopped where ==")
pos = pd.read_pickle(F/"position.pkl"); pos["s"] = pos.SessionTime.dt.total_seconds()
car = pd.read_pickle(F/"car.pkl"); car["s"] = car.SessionTime.dt.total_seconds(); c = pd.read_csv(F/"corners.csv")
ant = pos[(pos.Driver == "ANT") & pos.s.between(E.ANT[19], E.ANT[20])]
for d, lo, hi in (("LEC", "13:05:30", "13:07:40"), ("STR", "14:16:30", "14:19:40"), ("ALO", "14:11:30", "14:14:00")):
    a, b = [(pd.Timestamp("2026-09-06 " + x) - T0).total_seconds() for x in (lo, hi)]
    k = car[(car.Driver == d) & car.s.between(a, b)]; mv = k[k.Speed > 30]
    s = mv.s.max(); q = pos[(pos.Driver == d)]; q = q.iloc[(q.s - s).abs().argmin()]
    dist = np.hypot(c.X - q.X, c.Y - q.Y); print(d, "last >30km/h at", utc(s), f"({q.X:.0f},{q.Y:.0f}) nearest corner T{c.Number[dist.argmin()]} ({dist.min()/10:.0f} m), off racing line {np.hypot(ant.X-q.X, ant.Y-q.Y).min()/10:.0f} m")
print("\n== pit cost: gap to RUS before and after =="); G = E.sub(E.RUS, axis=0)
for d, n in (("ANT", 28), ("VER", 28), ("ALB", 46), ("HUL", 27), ("SAI", 27)): print(d, f"L{n}: {G[d][n-1]:.2f} -> {G[d][n+1]:.2f}  cost {G[d][n+1]-G[d][n-1]:.2f}s", "| L%d-%d laps" % (n-1, n+2), LT[d][n-1:n+2].tolist())
print("\n== top 8 at L27 / L29 =="); 
for n in (27, 28, 29): print(n, [(d, round(E[d][n]-E.loc[n].min(), 1), l[(l.Driver==d)&(l.LapNumber==n)].Compound.iloc[0]) for d in P.loc[n].sort_values().index[:8]])
print("\n== chase: lap, ANT time, RUS time, gap ==")
for n in range(29, 54): print(n, LT.ANT[n], LT.RUS[n], round(G.ANT[n], 3))
d = (LT.RUS - LT.ANT)[30:48]; print("mean ANT advantage L30-L48", round(d.mean(), 3))
for a in ("ANT", "RUS", "VER"): print(a, "mean L30-40", LT[a][30:40].mean().round(3), "L41-48", LT[a][41:48].mean().round(3), "L49-53", LT[a][49:53].mean().round(3))
m = pd.read_csv(F/"race_control.csv"); m = m[m.Message.str.contains("RED FLAG|VSC|SAFETY CAR|STANDING|RESUME|LEC|STR\\)|ANT|RUS", na=False) & ~m.Message.str.contains("PRACTICE")]
print("\n" + m[["Time", "Lap", "Message"]].to_string(index=False, max_colwidth=140))
