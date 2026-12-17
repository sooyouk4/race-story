"""Export every car's data for one race from FastF1 to races/<name>/full.

Run:  .venv/bin/python data/export.py 2026-monza   (needs the F1TV login once; cached after)
"""
from pathlib import Path
import fastf1
import fastf1._api as api
import pandas as pd

from race import pick

HERE = Path(__file__).parent
RACE, CONFIG = pick()
FULL = RACE / "full"


def load():
    (HERE / "cache").mkdir(exist_ok=True)
    fastf1.Cache.enable_cache(str(HERE / "cache"))
    s = fastf1.get_session(CONFIG["year"], CONFIG["event"], "R")
    s.load(telemetry=True, weather=True, messages=True)
    return s


if __name__ == "__main__":
    FULL.mkdir(exist_ok=True)
    s = load()
    code = s.results.set_index("DriverNumber")["Abbreviation"].to_dict()
    pd.DataFrame(s.laps).to_pickle(FULL / "laps.pkl")
    pd.DataFrame(s.laps).to_csv(FULL / "laps.csv", index=False)
    pd.DataFrame(s.results).to_csv(FULL / "results.csv", index=False)
    s.track_status.to_csv(FULL / "track_status.csv", index=False)
    s.race_control_messages.to_csv(FULL / "race_control.csv", index=False)
    s.weather_data.to_csv(FULL / "weather.csv", index=False)
    for name, src in (("position", s.pos_data), ("car", s.car_data)):
        frames = [pd.DataFrame(df).assign(Driver=code[n]) for n, df in src.items() if n in code]
        pd.concat(frames, ignore_index=True).to_pickle(FULL / f"{name}.pkl")
    stream = api.timing_data(s.api_path)[1]  # live position and gap, several times a lap
    stream["Driver"] = stream["Driver"].map(lambda d: code.get(d, d))
    stream.to_pickle(FULL / "stream.pkl")
    pd.Series({"t0": s.t0_date, "total_laps": s.total_laps}).to_pickle(FULL / "meta.pkl")
    try:
        ci = s.get_circuit_info()
        ci.corners.to_csv(FULL / "corners.csv", index=False)
        print("corners", len(ci.corners), "rotation", ci.rotation)
    except Exception as e:
        print("no circuit info", repr(e)[:150])
    for p in sorted(FULL.iterdir()):
        print(f"{p.name:20} {p.stat().st_size/1e6:.2f} MB")
