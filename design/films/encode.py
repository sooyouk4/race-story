"""Turns the generated clips in design/films/raw into the files the page plays: 1080p and 720p, quick to start."""
import pathlib, subprocess, sys
import imageio_ffmpeg
HERE = pathlib.Path(__file__).parent; OUT = HERE.parents[1] / "public/races/2026-monza/films"
FF = imageio_ffmpeg.get_ffmpeg_exe()
LEAD = {"straight", "onboard", "grid-restart", "chase", "finish"}   # full-screen films get sound and a 1080p file
# Real recordings replace the generated sound (see sound/SOURCES.md): which file, and from which second
SOUND = {"straight": ("fuji-2007", 0.0), "onboard": ("melbourne-2012", 1.0), "grid-restart": ("melbourne-2012", 100.0),
         "chase": ("fuji-2007", 16.0), "finish": ("fuji-2007", 23.0)}
for f in sorted((HERE / "raw").glob("*.mp4")):
    if sys.argv[1:] and f.stem not in sys.argv[1:]: continue
    for h, crf in ((1080, 24), (720, 26)) if f.stem in LEAD else ((720, 25),):
        to = OUT / f"{f.stem}{'' if h == 1080 else '-720'}.mp4"
        sound = SOUND.get(f.stem) if f.stem in LEAD else None
        source = ["-ss", str(sound[1]), "-i", HERE / "sound" / f"{sound[0]}.mp3"] if sound else []
        audio = ["-map", "0:v", "-map", "1:a", "-shortest", "-af", "loudnorm=I=-20:TP=-2,afade=t=in:d=0.3,areverse,afade=t=in:d=0.6,areverse", "-c:a", "aac", "-b:a", "128k"] if sound else ["-an"]
        subprocess.run([FF, "-y", "-loglevel", "error", "-i", f, *source, "-vf", f"scale=-2:{h}", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf),
                        "-pix_fmt", "yuv420p", "-movflags", "+faststart", *audio, to], check=True)
        print(to.name, to.stat().st_size // 1024, "KB")
