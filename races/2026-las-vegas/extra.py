"""What only this story needs, added to race.json by data/build.py: lap 14, on which Russell took first place from Verstappen on
the long straight and lost it again on the next one; every overtake of the race on the map; and the gaps inside the last laps.

`FRAMES` also place the pictures under the two passes (design/shots/make_las_vegas_ref.py).
"""
import json
from pathlib import Path
import numpy as np
from motion import STEP
from pass_clip import Pass
from passes import distances, overtakes

HERE = Path(__file__).parent
# The middle of each picture in metres, the direction that points right, and its width
FRAMES = {"strip": ((-770, 440), (0, -1), 800), "back": ((-200, -165), (1, 0), 800)}


def the_pass(): return Pass(HERE, "VER", "RUS", 40)


def chase(way, L, first, last, hero="VER", every=0.025, near=12):
    """How many seconds each car is behind the story's driver (minus: ahead), every `every` laps of theirs. None when far away."""
    s = np.arange(round(first / every), round(last / every) + 1) * every * L; T = lambda c, m: np.interp(m, way[c], np.arange(len(way[c])) * STEP)
    out = {}
    for c, w in way.items():
        if w[-1] < last * L - 50: continue
        g = T(c, s) - T(hero, s); out[c] = [None if abs(v) > near else round(float(v), 2) for v in g]
        if all(v is None for v in out[c]): del out[c]
    return {"from": first, "every": every, "gaps": out}


def extras(drivers, status, outline_from):
    # The sides are drawn: the car behind follows in line, then moves over to go past
    run = the_pass(); hero = [(0, 4), (5000, 4), (5200, -4), (5450, -4), (5550, 4), (6100, 4)]; rival = [(0, 4), (4390, 4), (4490, -4), (6100, -4)]
    line, way = distances(HERE / "full", drivers, outline_from, json.loads((HERE / "config.json").read_text()))
    ends = next(d["end"] for d in drivers if d["code"] == "VER"); found = overtakes(HERE / "full", line, way, drivers, status)
    placed = [f for f in found if f[3] is not None and f[0] <= ends[-1]]
    xy = lambda m: line.p[int(m / line.L * line.n) % line.n]
    print(len(found), "overtakes,", len(placed), "placed on the map;", sum(f[4] == 1 for f in placed), "for first place")
    return {"duel": [run.clip("strip", 14, 4250, 4900, hero, rival, FRAMES["strip"]), run.clip("back", 14, 5430, 5960, hero, rival, FRAMES["back"])],
            # Laps driven by the winner when it happened, where (metres), who passed whom, and whether it was for first place
            "passes": [[round(float(np.interp(t, [0, *ends], range(len(ends) + 1))), 2), *map(lambda v: int(round(v)), xy(m)), a, b, int(p == 1)] for t, a, b, m, p in placed],
            "chase": chase(way, line.L, 38, 50)}


if __name__ == "__main__": the_pass().check(14)
