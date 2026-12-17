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
starts = [o[0] for o in h["order"]]
order = lambda t: h["order"][np.searchsorted(starts, t, side="right") - 1][1]

# The final order is the official one, for everyone who finished (stewards' penalties come later)
final = [h["codes"][i] for i in order(h["end"])]; official = [d["code"] for d in race["drivers"] if d["finish"]]
if final[:len(official)] != official: fails.append(f"final order {final} official {official}")

seen = wrong = 0; cross = []; push = []
for d in race["drivers"]:
    c = d["code"]; x, y, lead, ahead = cols[c]
    last = h["out"].get(c, h["end"])
    ends = [e for e in h["ends"][c] if e is not None and e <= last]
    for e, q in zip(ends, d["pos"]):
        if q is not None: seen += 1; wrong += h["codes"][order(e + 1)[q - 1]] != c
    cut = [a for a, _ in h["cuts"]]
    clean = [e for e in ends[1:] if not any(f["from"] - 5 < e < f["to"] + 5 for f in h["flags"]) and not any(a - 5 < e < (b or a) + 30 for _, a, b in h["stops"][c])]
    cross += [(np.interp(e, p, x) / 10, np.interp(e, p, y) / 10) for e in clean]
    step = np.hypot(np.diff(x), np.diff(y)) / 10 * hz; live = p[1:] < last
    for a in cut: live &= np.abs(p[1:] - a) > 2
    pull = np.abs(np.diff(step)) * hz; push.append(pull[live[1:] & live[:-1]])
    if step[live].max() > 110: fails.append(f"{c} moves at {step[live].max():.0f} m/s at {p[1:][live][step[live].argmax()]} s")
    for a, b in zip(ends[:-1], ends[1:]):
        m = (p[1:] > a) & (p[1:] < b)
        if not any(f["from"] < b and f["to"] > a for f in h["flags"]) and (step[m] < 0.5).sum() > 60: fails.append(f"{c} stands still in the lap ending {b}")
cross = np.array(cross); mid = np.median(cross, axis=0); off = np.hypot(*(cross - mid).T)
print(f"place at lap ends: {seen - wrong} of {seen} official; at the line when a lap ends: median {np.median(off):.0f} m, 95% within {np.percentile(off, 95):.0f} m, worst {off.max():.0f} m")
push = np.concatenate(push); print(f"change of speed: 99% under {np.percentile(push, 99):.0f} m/s2, worst {push.max():.0f}")
if wrong / seen > 0.01: fails.append("places disagree")
print("fails:", fails or "none")
