"""Follow-up checks: Leclerc's crash, green-flag pit cost, who could pit under the VSC."""
import numpy as np, pandas as pd
from pathlib import Path
F = Path(__file__).parent / "full"
l = pd.read_pickle(F/"laps.pkl"); l["LapNumber"] = l.LapNumber.astype(int); l["LT"] = l.LapTime.dt.total_seconds()
LT = l.pivot(index="LapNumber", columns="Driver", values="LT"); P = l.pivot(index="LapNumber", columns="Driver", values="Position")
T0 = pd.read_pickle(F/"meta.pkl")["t0"]; S = lambda x: (pd.Timestamp("2026-09-06 "+x)-T0).total_seconds(); U = lambda s: (T0+pd.Timedelta(seconds=s)).strftime("%H:%M:%S")
pos = pd.read_pickle(F/"position.pkl"); pos["s"] = pos.SessionTime.dt.total_seconds()
car = pd.read_pickle(F/"car.pkl"); car["s"] = car.SessionTime.dt.total_seconds(); c = pd.read_csv(F/"corners.csv")
k = car[(car.Driver=="LEC") & car.s.between(S("13:06:20"), S("13:07:30"))]; q = pos[pos.Driver=="LEC"]
print("LEC speed trace")
for s in np.arange(S("13:06:20"), S("13:07:30"), 3):
    a = k.iloc[(k.s-s).abs().argmin()]; b = q.iloc[(q.s-s).abs().argmin()]; d = np.hypot(c.X-b.X, c.Y-b.Y); print(U(s), int(a.Speed), f"({b.X:.0f},{b.Y:.0f}) T{c.Number[d.argmin()]} {d.min()/10:.0f}m")
print(l[l.Driver=="LEC"][["LapNumber","Time","LapTime","PitInTime","Position"]].to_string())
print("\npositions L5-L7"); print(P.loc[5:7].T.sort_values(5).astype("Int64").to_string())
print("\nown-pace cost of a stop (two affected laps minus 2x own median of nearby clean laps)")
for d, n, ref in (("ALB",46,[42,43,44,45,48,49,50]), ("ANT",28,[24,25,26,30,31,32]), ("VER",28,[24,25,26,30,31,32]), ("RUS",28,[24,25,26,30,31,32])):
    print(d, round(LT[d][n]+LT[d][n+1]-2*LT[d][ref].median(), 2), "ref", LT[d][ref].round(1).tolist())
# pit entry point = ANT position at PitInTime; when did each front car pass it on that lap?
a = l[(l.Driver=="ANT")&(l.LapNumber==28)].iloc[0]; e = pos[pos.Driver=="ANT"]; e = e.iloc[(e.s-a.PitInTime.total_seconds()).abs().argmin()]
print("\npassed pit entry during VSC (14:17:44-14:19:31)?")
for d in P.loc[27].dropna().sort_values().index[:12]:
    g = pos[(pos.Driver==d)&pos.s.between(S("14:17:44"), S("14:19:50"))]; r = np.hypot(g.X-e.X, g.Y-e.Y); print(d, U(g.s.iloc[r.argmin()]), f"{r.min()/10:.0f}m")
for f,t in (("RUS","14:17:30"),("STR","14:17:30")):
    g=pos[(pos.Driver==f)]; g=g.iloc[(g.s-S(t)).abs().argmin()]; d=np.hypot(c.X-g.X,c.Y-g.Y); print(f,t,"nearest T",c.Number[d.argmin()], round(d.min()/10),"m")
