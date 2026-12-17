"""Read replay.bin back the way the page does and compare it with the official result.
Run: .venv/bin/python data/check_replay.py 2026-monza
"""
import gzip, json
import numpy as np
from race import ROOT, pick

RACE, _ = pick()
race = json.loads((RACE / "race.json").read_text())
raw = gzip.decompress((ROOT / "public/races" / RACE.name / "replay.bin").read_bytes())
size = int.from_bytes(raw[:4], "little"); h = json.loads(raw[4:4 + size]); v = np.frombuffer(raw[4 + size:], "<i2")
n, hz, every = h["samples"], h["hz"], h["gapEvery"]; slow = -(-n // every); at = 0; cols = {}
for c in h["codes"]:
    cols[c] = []
    for k in (n, n, slow, slow): cols[c].append(np.cumsum(v[at:at + k], dtype=int)); at += k
assert at == len(v), "the file has another length than its columns"
fails = []; p = np.arange(n) / hz
waiting = np.median([np.hypot(np.diff(x), np.diff(y)) / 10 * hz for x, y, _, _ in cols.values()], axis=0) < 0.5  # on the grid
starts = [o[0] for o in h["order"]]
order = lambda t: h["order"][np.searchsorted(starts, t, side="right") - 1][1]

# The final order is the official one, for everyone who finished (stewards' penalties come later)
final = [h["codes"][i] for i in order(h["end"])]; official = [d["code"] for d in race["drivers"] if d["finish"]]
if final[:len(official)] != official: fails.append(f"final order {final} official {official}")

miss = []; seen = wrong = 0; cross = []; push = []
for d in race["drivers"]:
    c = d["code"]; x, y, lead, ahead = cols[c]
    last = h["out"].get(c, h["end"])
    ends = [e for e in h["ends"][c] if e is not None and e <= last]
    for k, (e, q) in enumerate(zip(h["ends"][c], d["pos"])):
        if e is None or e > last or q is None: continue
        # The official place counts the cars that finished this lap; one about to stop can still be ahead on the road.
        # On the last lap the live order already counts penalties, and is compared with the result above
        if k + 1 == d["laps"] and d["finish"]: continue
        did = [x for x in race["drivers"] if k < len(x["pos"]) and x["pos"][k] is not None and h["out"].get(x["code"], 1e9) > e + 60]
        if d not in did: continue
        q = 1 + sum(x["pos"][k] < q for x in did); did = {x["code"] for x in did}
        seen += 1; bad = all([i for i in order(e + w) if h["codes"][i] in did].index(h["codes"].index(c)) + 1 != q for w in (1, 6)); wrong += bad
        if bad: miss.append((c, k + 1))
    cut = [a for a, _ in h["cuts"]]
    clean = [e for e in ends[1:] if not any(f["from"] - 5 < e < f["to"] + 5 for f in h["flags"]) and not any(a - 5 < e < (b or a) + 30 for _, a, b in h["stops"][c])]
    cross += [(np.interp(e, p, x) / 10, np.interp(e, p, y) / 10) for e in clean]
    step = np.hypot(np.diff(x), np.diff(y)) / 10 * hz; live = p[1:] < last
    for a in cut: live &= np.abs(p[1:] - a) > 2
    pull = np.abs(np.diff(step)) * hz; push.append(pull[live[1:] & live[:-1]])
    if step[live].max() > 110: fails.append(f"{c} moves at {step[live].max():.0f} m/s at {p[1:][live][step[live].argmax()]} s")
    for a, b in zip(ends[:-1], ends[1:]):
        m = (p[1:] > a) & (p[1:] < b)
        if not any(f["from"] < b and f["to"] > a for f in h["flags"]) and not any(x - 5 < b and (y or x) + 5 > a for _, x, y in h["stops"][c]) and (step[m & ~waiting] < 0.5).sum() > 60: fails.append(f"{c} stands still in the lap ending {b}")
cross = np.array(cross); mid = np.median(cross, axis=0); off = np.hypot(*(cross - mid).T)
print(f"place at lap ends: {seen - wrong} of {seen} official; at the line when a lap ends: median {np.median(off):.0f} m, 95% within {np.percentile(off, 95):.0f} m, worst {off.max():.0f} m")
push = np.concatenate(push); print(f"change of speed: 99% under {np.percentile(push, 99):.0f} m/s2, worst {push.max():.0f}")
if wrong / seen > 0.01: fails.append(f"places disagree {miss[:12]}")
print("fails:", fails or "none")
