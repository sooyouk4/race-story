"""What only this story needs, added to race.json by data/build.py: every place Verstappen passed somebody on the track,
and how far behind Norris he was each time Norris ended a lap."""
import json
from pathlib import Path
import numpy as np
from motion import STEP
from passes import distances, on_map, overtakes

HERE = Path(__file__).parent


def behind(way, L, drivers, first, last, hero="VER", rival="NOR"):
    """Metres of track between the two each time the rival ends a lap."""
    ends = next(d["end"] for d in drivers if d["code"] == rival)
    return {"from": first, "metres": [round(float(n * L - np.interp(ends[n - 1], np.arange(len(way[hero])) * STEP, way[hero]))) for n in range(first, last + 1)]}


def extras(drivers, status, outline_from):
    line, way = distances(HERE / "full", drivers, outline_from, json.loads((HERE / "config.json").read_text()))
    ends = next(d["end"] for d in drivers if d["code"] == "VER"); found = overtakes(HERE / "full", line, way, drivers, status)
    return {"passes": on_map(line, found, ends, "VER"), "behind": behind(way, line.L, drivers, 54, 71)}
