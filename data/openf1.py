"""Download one race from OpenF1 into races/<name>/openf1/raw/*.json (cached). No login needed.

Run after export.py:  .venv/bin/python data/openf1.py 2026-monza
FastF1 is the source of every value it has; OpenF1 is only a fallback (pit stop stationary time) and a cross-check.
The session is found by the race date FastF1 recorded.
"""
import json, time
import pandas as pd
import requests
from race import pick

RACE, CONFIG = pick()
RAW = RACE / "openf1" / "raw"
BASE = "https://api.openf1.org/v1"
ENDPOINTS = ["sessions", "drivers", "laps", "position", "intervals", "stints", "pit",
             "race_control", "weather", "session_result", "starting_grid"]


def get(url):
    for attempt in range(4):
        r = requests.get(url, timeout=120)
        if r.status_code == 404:
            return []
        if r.status_code == 429:
            time.sleep(2 + attempt * 2); continue
        r.raise_for_status(); time.sleep(0.5)
        return r.json()
    raise RuntimeError(f"gave up on {url}")


def session_key():
    day = str(pd.Timestamp(pd.read_pickle(RACE / "full" / "meta.pkl")["t0"]).date())
    found = [s for s in get(f"{BASE}/sessions?year={CONFIG['year']}&session_name=Race") if s["date_start"][:10] == day]
    if len(found) != 1:
        raise SystemExit(f"expected one OpenF1 race on {day}, found {len(found)}")
    return found[0]["session_key"]


if __name__ == "__main__":
    RAW.mkdir(parents=True, exist_ok=True)
    key = None
    for ep in ENDPOINTS:
        path = RAW / f"{ep}.json"
        if not path.exists():
            key = key or session_key()
            path.write_text(json.dumps(get(f"{BASE}/{ep}?session_key={key}")))
        rows = json.loads(path.read_text())
        print(f"{ep:15} {len(rows):6} rows")
