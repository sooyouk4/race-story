"""Make races/<name>/config.json for every race of the season that has none yet. The winner is the driver followed first.
Run: .venv/bin/python data/configs.py   (after season.py)
"""
import json, re, unicodedata
from race import RACES

season = json.loads((RACES / "season-2026.json").read_text()); YEAR = season["year"]
have = {(c["year"], c["event"]) for c in (json.loads(p.read_text()) for p in RACES.glob("*/config.json"))}
EVENT = {"Brazilian Grand Prix": "São Paulo Grand Prix", "Bahrain Grand Prix in Malaysia": "Bahrain Grand Prix"}  # FastF1's names, where Ergast's differ
for r in season["races"]:
    event = EVENT.get(r["race"], r["race"])
    if (YEAR, event) in have: continue
    plain = unicodedata.normalize("NFKD", r["place"]).encode("ascii", "ignore").decode().lower()
    folder = RACES / f"{YEAR}-{re.sub(r'[^a-z]+', '-', plain).strip('-')}"; folder.mkdir(exist_ok=True)
    (folder / "config.json").write_text(json.dumps({"year": YEAR, "round": r["round"], "event": event, "circuit": r["place"], "hero": r["winner"]}, indent=2, ensure_ascii=False) + "\n")
    print(folder.name, event)
