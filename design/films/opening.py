"""Cuts the front page's opening film: my own recordings from the grandstand in Las Vegas (IMG_*, kept out of git) between the
clips in design/films/raw. No sound, and nothing the phone wrote into the files, such as where they were taken."""
import pathlib, subprocess
import imageio_ffmpeg
HERE = pathlib.Path(__file__).parent; ROOT = HERE.parents[1]; OUT = ROOT / "public/home"; FF = imageio_ffmpeg.get_ffmpeg_exe()
# Phone films taken upright are cut to a wide part: one with the crowd along the bottom, one closer, which leaves a face beside me out.
# All are darkened a little: the lit road is nearly white
NIGHT = "curves=all='0/0 0.25/0.19 0.6/0.48 1/0.82',eq=saturation=1.12,"
MINE = {"stand": ("IMG_9618.MOV", "crop=2160:1215:0:1780," + NIGHT), "corner": ("IMG_9619.MOV", "crop=1700:956:460:1641," + NIGHT), "crowd": ("IMG_1916.MOV", NIGHT)}
# clip, from which second, for how long, how fast. Mine were taken at 120 pictures a second, so they can be slowed down
CUTS = [("stand", 4.3, 1.75, 0.6), ("grid-restart", 2.2, 2.0, 1), ("onboard", 2.6, 1.4, 1), ("corner", 13.4, 1.2, 0.8), ("lead", 0.7, 1.4, 1),
        ("pitstop", 2.2, 1.3, 1), ("crowd", 62.6, 1.8, 1), ("pass", 1.3, 1.2, 1), ("finish", 2.9, 1.6, 1)]
for h, crf in ((1080, 26), (720, 28)):
    args = []; parts = ""
    for i, (name, at, long, speed) in enumerate(CUTS):
        file, look = MINE.get(name, (f"design/films/raw/{name}.mp4", ""))
        args += ["-ss", str(at), "-t", str(long), "-i", ROOT / file]
        parts += f"[{i}:v]setpts=(PTS-STARTPTS)/{speed},fps=24,{look}scale={h * 16 // 9}:{h}:force_original_aspect_ratio=increase,crop={h * 16 // 9}:{h},setsar=1,format=yuv420p[v{i}];"
    parts += "".join(f"[v{i}]" for i in range(len(CUTS))) + f"concat=n={len(CUTS)}:v=1:a=0[v]"
    to = OUT / f"opening{'' if h == 1080 else '-720'}.mp4"
    subprocess.run([FF, "-y", "-loglevel", "error", *args, "-filter_complex", parts, "-map", "[v]", "-an", "-map_metadata", "-1", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf),
                    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", to], check=True)
    print(to.name, to.stat().st_size // 1024, "KB")
subprocess.run([FF, "-y", "-loglevel", "error", "-i", OUT / "opening.mp4", "-frames:v", "1", "-q:v", "3", OUT / "opening.jpg"], check=True)
