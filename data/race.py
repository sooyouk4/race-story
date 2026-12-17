"""Where one race's files live. Every script takes the race's folder name under races/:

    .venv/bin/python data/build.py 2026-monza

races/<name>/config.json says which race it is (year, event, the story's driver) and which laps have no
meaningful gaps (a red flag). FastF1 data goes to races/<name>/full, the web file to races/<name>/race.json.
"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).parents[1]
RACES = ROOT / "races"


def pick():
    names = sorted(p.parent.name for p in RACES.glob("*/config.json"))
    if len(sys.argv) < 2 or sys.argv[1] not in names:
        sys.exit(f"Name the race: {' | '.join(names)}")
    folder = RACES / sys.argv[1]
    return folder, json.loads((folder / "config.json").read_text())
