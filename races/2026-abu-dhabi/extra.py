"""What only this story needs, added to race.json by data/build.py: Verstappen passing Piastri on lap 57, on the second long straight;
every place Verstappen passed somebody; and how far behind Piastri he was at the end of each lap.

`LINE` and `FRAME` also place the picture under it (design/shots/make_abu_dhabi_ref.py).
"""
import json
from pathlib import Path
import numpy as np
from motion import STEP
from pass_clip import Pass
from passes import distances, on_map, overtakes

FRAME = ((395, -440), (400, -253), 640)  # the middle of the picture in metres, the direction that points right, and its width


def the_pass(): return Pass(Path(__file__).parent, "VER", "PIA", 40)


def behind(way, L, drivers, first, last, hero="VER", rival="PIA"):
    """Metres of track between the two each time the rival ends a lap."""
    ends = next(d["end"] for d in drivers if d["code"] == rival)
    return {"from": first, "metres": [round(float(n * L - np.interp(ends[n - 1], np.arange(len(way[hero])) * STEP, way[hero]))) for n in range(first, last + 1)]}


def extras(drivers, status, outline_from):
    # The sides are drawn: Verstappen on the inside of the left-hand corner that ends the straight
    hero = [(0, 0), (3200, 0), (3300, 3.6), (3740, 3.6), (3840, 1), (5200, 0)]; rival = [(0, 0), (3200, 0), (3300, -3.6), (3740, -3.6), (3840, -1), (5200, 0)]
    here = Path(__file__).parent; line, way = distances(here / "full", drivers, outline_from, json.loads((here / "config.json").read_text()))
    ends = next(d["end"] for d in drivers if d["code"] == "VER"); found = overtakes(here / "full", line, way, drivers, status)
    return {"passes": on_map(line, found, ends, "VER"), "behind": behind(way, line.L, drivers, 35, 56), "duel": [the_pass().clip("straight", 57, 3130, 3870, hero, rival, FRAME)]}


if __name__ == "__main__": the_pass().check(57)
