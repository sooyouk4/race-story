"""What only this story needs, added to race.json by data/build.py: the two tries at the pass, the average lap, and every place
Antonelli passed somebody."""
import json
from pathlib import Path
from duel import clips
from lap import export
from passes import distances, on_map, overtakes

HERE = Path(__file__).parent


def extras(drivers, status, outline_from):
    line, way = distances(HERE / "full", drivers, outline_from, json.loads((HERE / "config.json").read_text()))
    ends = next(d["end"] for d in drivers if d["code"] == "ANT"); found = overtakes(HERE / "full", line, way, drivers, status)
    return {"duel": clips(), "lap": export(), "passes": on_map(line, found, ends, "ANT")}
