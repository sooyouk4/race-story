"""Every race of one season: where it was, who won and where they started. Feeds the front page.

Run:  .venv/bin/python data/season.py 2026   → races/season-2026.json   (Jolpica/Ergast through FastF1, no login)
"""
import json, logging, sys
from pathlib import Path
import fastf1
from fastf1.ergast import Ergast

logging.disable(logging.WARNING)
YEAR = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
HERE = Path(__file__).parent
fastf1.Cache.enable_cache(str(HERE / "cache"))

# Ergast's team names, as FastF1 and lib/livery.ts write them
TEAM = {"Red Bull": "Red Bull Racing", "Haas F1 Team": "Haas F1 Team", "RB F1 Team": "Racing Bulls", "Alpine F1 Team": "Alpine", "Aston Martin": "Aston Martin"}

r = Ergast().get_race_results(season=YEAR, results_position=1, limit=100)
out = []
for i, d in enumerate(r.content):
    m, w = r.description.iloc[i], d.iloc[0]
    out.append({"round": int(m["round"]), "race": m["raceName"], "place": m["locality"], "date": str(m["raceDate"].date()),
                "winner": w["driverCode"], "name": f'{w["givenName"]} {w["familyName"]}', "surname": w["familyName"],
                "team": TEAM.get(w["constructorName"], w["constructorName"]), "grid": int(w["grid"])})
dest = HERE.parent / "races" / f"season-{YEAR}.json"
dest.write_text(json.dumps({"year": YEAR, "cars": 22, "races": out}, indent=1))
print(len(out), "races", sorted({x["team"] for x in out}))
for x in out: print(x["round"], x["place"], x["winner"], x["team"], x["grid"])
