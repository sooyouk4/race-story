"""Check races/<name>/race.json against the official result and draw it. Run: .venv/bin/python data/check_json.py 2026-monza"""
import json, re
from pathlib import Path
import pandas as pd, numpy as np
import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
from race import pick
H = Path(__file__).parent; RACE, CONFIG = pick(); HERO = CONFIG["hero"]
J = json.loads((RACE/"race.json").read_text()); D = {d["code"]: d for d in J["drivers"]}
off = pd.read_csv(RACE/"full/results.csv").set_index("Abbreviation")
rc = pd.read_csv(RACE/"full/race_control.csv")
num = {str(n): c for c, n in off.DriverNumber.items()}
pen = {}  # seconds added to a car's time by the stewards; a car can cross the line ahead and still be classified behind
for m in rc.Message.dropna():
    if (hit := re.match(r"FIA STEWARDS: (\d+) SECOND TIME PENALTY FOR CAR (\d+)", m)): pen[num[hit[2]]] = pen.get(num[hit[2]], 0) + int(hit[1])
for m in rc.Message.dropna():  # a penalty served in a pit stop no longer counts at the end
    if (hit := re.match(r"FIA STEWARDS: PENALTY SERVED - (\d+) SECOND TIME PENALTY FOR CAR (\d+)", m)): pen[num[hit[2]]] -= int(hit[1])
pen = {c: v for c, v in pen.items() if v}
full = max(d["laps"] for d in D.values())
fails = []
for c, d in D.items():
    if not len(d["end"]) == len(d["pos"]) == len(d["gap"]) == len(d["lap"]): fails.append((c, "length"))
    known = [e for e in d["end"] if e is not None]
    if known != sorted(known): fails.append((c, "time goes backwards"))
    if d["laps"] != off.Laps[c] or (d["finish"] and d["time"] is not None and abs(d["time"] - pd.to_timedelta(off.Time[c]).total_seconds()) > .001): fails.append((c, "result time"))
    if d["grid"] != off.GridPosition[c]: fails.append((c, "grid"))
    if d["finish"] and d["status"] != "Retired" and d["pos"][-1] != d["finish"] and not any(x["added"] for x in D.values()): fails.append((c, "finish", d["pos"][-1], d["finish"]))
    if d["finish"] and d["finish"] > 1 and d["laps"] == full and d["gap"][-1] is not None and abs(d["gap"][-1] + d["added"] - pd.to_timedelta(off.Time[c]).total_seconds()) > .1: fails.append((c, "final gap"))
    if d["stints"][0]["from"] != 1 or d["stints"][-1]["to"] != len(d["end"]) or any(a["to"]+1 != b["from"] for a, b in zip(d["stints"], d["stints"][1:])): fails.append((c, "stints"))
print("cars", len(D), "| fails:", fails or "none", "| time penalties:", pen or "none")
print("pits:", [(c, p["lap"], round(p["out"]-p["in"], 2) if p["out"] else None, p["still_openf1"]) for c, d in D.items() for p in d["pits"]])
win = next(c for c, d in D.items() if d["finish"] == 1)
print("control:", [(round(x["t"]), x["lap"], x["text"][:24]) for x in J["control"]]); print("winner time", D[win]["end"][-1], "official", pd.to_timedelta(off.Time[win]).total_seconds())
top = sorted((d["finish"] or 99, c) for c, d in D.items())[:3]
f, ax = plt.subplots(1, 3, figsize=(19, 6)); C = dict(zip([c for _, c in top] if HERO in [c for _, c in top] else [HERO] + [c for _, c in top][:2], ["#0a84ff", "#111", "#ff9f0a"]))
for c, d in D.items():
    g = [np.nan if v is None else v for v in d["gap"]]; ax[0].plot(range(1, len(g)+1), g, c=C.get(c, "#ccc"), lw=2.4 if c in C else .8, zorder=3 if c in C else 1, label=c if c in C else None)
ax[0].set_ylim(35, -1); ax[0].legend(); ax[0].set_title(f"Gap to leader, s (blank: laps {J['meta']['noGapLaps']})")
o = np.array(J["track"]["outline"]); w = J["windows"]
for i, (k, a, t) in enumerate((("start", ax[1], 20),)):
    a.plot(*o.T, c="#ddd", lw=5, zorder=0); a.set_aspect("equal")
    for n, x, y in J["track"]["corners"]: a.text(x, y, n, fontsize=8)
    for c, xy in w[k]["cars"].items():
        p = np.array(xy).reshape(-1, 2)[int(t*w[k]["hz"])]; a.plot(*p, "o", c=C.get(c, "#999"), ms=7 if c in C else 4)
    a.set_title("Lap 1, 20 s after lights out")
for c in J.get("duel", []):
    (p, a), (q, b) = c["at"].items()
    ax[2].plot(np.arange(len(a)) / c["hz"], np.array(a) - b, label=f"lap {c['lap']}: {p} ahead of {q}, metres")
if "duel" in J: ax[2].axhline(0, c="#999"); ax[2].legend(); ax[2].set_title("The two tries")
plt.tight_layout(); plt.savefig(H/f"out/check-{RACE.name}.png", dpi=80)
