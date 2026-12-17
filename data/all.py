"""Get and build every race that has a config but no replay yet: export, fill in what is missing, build, check, replay, check. One line per race.
Run: .venv/bin/python data/all.py            (after: .venv/bin/python -m fastf1 auth f1tv --authenticate)
     .venv/bin/python data/all.py --rebuild  (build again from what was already fetched)
"""
import json, subprocess, sys
from race import RACES, ROOT

HERE = ROOT / "data"; again = "--rebuild" in sys.argv; log = HERE / "out"; log.mkdir(exist_ok=True)


def run(script, name):
    cmd = ["node", str(HERE / script), name] if script.endswith(".mjs") else [sys.executable, str(HERE / script), name]
    r = subprocess.run(cmd, capture_output=True, text=True, cwd=ROOT, timeout=1800)
    with (log / f"{name}.log").open("a") as f: f.write(f"== {script}\n{r.stdout}\n{r.stderr}\n")
    return r.returncode, r.stdout, r.stderr


names = sorted((p.parent.name for p in RACES.glob("*/config.json")), key=lambda n: json.loads((RACES / n / "config.json").read_text()).get("round", 0))
for name in names:
    full = RACES / name / "full"; bin_ = ROOT / "public/races" / name / "replay.bin"; (log / f"{name}.log").unlink(missing_ok=True)
    if bin_.exists() and not again: continue
    if not (full / "stream.pkl").exists():
        if again: continue
        code, _, err = run("export.py", name)
        if "No F1 account credentials" in err or "Failed to authenticate" in err: sys.exit("Not signed in to F1TV. Sign in, then run this again.")
        if code: print(f"{name:20} could not be fetched: {err.strip().splitlines()[-1][:140]}", flush=True); continue
    bin_.parent.mkdir(parents=True, exist_ok=True); said = []
    for script in ("fill.py", "build.py", "check_json.py", "replay.py", "check_replay.py", "check_moments.mjs"):
        code, out, err = run(script, name)
        if code: said.append(f"{script} stopped: {err.strip().splitlines()[-1][:160]}"); break
        if "fails:" in out:
            f = out.split("fails:")[1].split("| time")[0].strip()
            if f != "none": said.append(f"{script}: {f[:300]}")
        if script == "replay.py": said.append(out.splitlines()[0])
        if script == "check_replay.py": said.append(out.splitlines()[0])
    print(f"{name:20} " + "\n                     ".join(said), flush=True)
