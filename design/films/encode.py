"""Turns the generated clips in design/films/raw/<race> into the files the page plays: 1080p and 720p, quick to start.
Run: .venv/bin/python design/films/encode.py 2026-hungary [film ...]
"""
import pathlib, subprocess, sys
import imageio_ffmpeg
HERE = pathlib.Path(__file__).parent; RACE = sys.argv[1]; OUT = HERE.parents[1] / "public/races" / RACE / "films"; OUT.mkdir(exist_ok=True)
FF = imageio_ffmpeg.get_ffmpeg_exe()
LEAD = {"straight", "onboard", "grid-restart", "chase", "finish", "pitstop", "open", "stopped", "safety-car", "hero"}   # full-screen films get a 1080p file, and the sound below
# Real recordings replace the generated sound (see sound/SOURCES.md): which file, and from which second
SOUND = {"straight": ("fuji-2007", 0.0), "onboard": ("melbourne-2012", 1.0), "grid-restart": ("melbourne-2012", 100.0),
         "chase": ("fuji-2007", 16.0), "finish": ("fuji-2007", 23.0), "open": ("fuji-2007", 16.0)}
# The generated clips are all 5.2 s and drive too slowly. How many times faster each one plays: up to a second of the clip, then the next speed
SPEED = {"2026-monza/hero": [(2.2, 2.2), (9, 1)], "2026-monza/onboard": [(9, 2)], "2026-monza/grid-restart": [(2, 1.4), (9, 2)], "2026-monza/pitstop": [(9, 1.3)], "2026-monza/finish": [(4.8, 2.4), (9, 1)],
         "2026-hungary/open": [(9, 1.3)], "2026-hungary/hero": [(9, 0.6)], "2026-hungary/pitstop": [(9, 1.6)], "2026-hungary/finish": [(4.7, 2.4), (9, 1)],
         "2026-las-vegas/hero": [(9, 0.65)], "2026-las-vegas/safety-car": [(9, 1.5)], "2026-las-vegas/finish": [(9, 0.8)],
         "2026-abu-dhabi/hero": [(9, 1)], "2026-abu-dhabi/pitstop": [(9, 1.3)], "2026-abu-dhabi/finish": [(4, 2.4), (9, 1)]}
# Clips that are only good up to a second: after it the Las Vegas one brings a car with lettering, the others show an empty road
CUT = {"2026-las-vegas/open": 3.4, "2026-las-vegas/finish": 2.2, "2026-hungary/open": 4.2, "2026-abu-dhabi/open": 2.2,
       "2026-monza/hero": 4.8, "2026-monza/chase": 3.0, "2026-hungary/hero": 1.35, "2026-las-vegas/hero": 1.45, "2026-abu-dhabi/hero": 2.9}
LONG = 5.2
def faster(parts, LONG=LONG):
    """The filter that plays a clip at those speeds, with every frame kept, and how long it then is."""
    expr, start, out = "", 0.0, 0.0
    for end, speed in parts:
        end = min(end, LONG)
        expr += f"if(lt(T,{end}),{out:.4f}+(T-{start})/{speed}," if end < LONG else f"{out:.4f}+(T-{start})/{speed}"
        out += (end - start) / speed; start = end
    return f"setpts='({expr}{')' * expr.count('if(')})/TB',fps={round(25 * max(v for _, v in parts))},", out
for f in sorted((HERE / "raw" / RACE).glob("*.mp4")):
    if sys.argv[2:] and f.stem not in sys.argv[2:]: continue
    cut = CUT.get(f"{RACE}/{f.stem}", LONG)
    fast, long = faster(SPEED.get(f"{RACE}/{f.stem}", [(9, 1)]), cut)
    for h, crf in ((1080, 24), (720, 26)) if f.stem in LEAD else ((720, 25),):
        to = OUT / f"{f.stem}{'' if h == 1080 else '-720'}.mp4"
        sound = SOUND.get(f.stem) if f.stem in LEAD else None
        source = ["-ss", str(sound[1]), "-t", f"{long:.2f}", "-i", HERE / "sound" / f"{sound[0]}.mp3"] if sound else []
        audio = ["-map", "0:v", "-map", "1:a", "-shortest", "-af", "loudnorm=I=-20:TP=-2,afade=t=in:d=0.3,areverse,afade=t=in:d=0.6,areverse", "-c:a", "aac", "-b:a", "128k"] if sound else ["-an"]
        subprocess.run([FF, "-y", "-loglevel", "error", "-t", str(cut), "-i", f, *source, "-vf", f"{fast}scale=-2:{h}", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf),
                        "-pix_fmt", "yuv420p", "-movflags", "+faststart", *audio, to], check=True)
        print(to.name, to.stat().st_size // 1024, "KB", f"{long:.1f} s")
