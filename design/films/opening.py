"""Cuts the front page's opening film from my own recordings, made from the grandstand in Las Vegas (IMG_*, kept out of git).
One wide film, and one upright for phones, which shows the whole of what the phone saw. No sound, and nothing the phone wrote
into the files, such as where they were taken."""
import pathlib, subprocess
import imageio_ffmpeg
HERE = pathlib.Path(__file__).parent; ROOT = HERE.parents[1]; OUT = ROOT / "public/home"; FF = imageio_ffmpeg.get_ffmpeg_exe()
# Darkened a little: the lit road is nearly white
NIGHT = "curves=all='0/0 0.25/0.17 0.6/0.44 1/0.78',eq=contrast=1.06:saturation=1.22,"
# The recording, from which second, for how long
CUTS = [("IMG_9618.MOV", 3.0, 4.9), ("IMG_1920.MOV", 6.0, 1.2), ("IMG_9619.MOV", 13.2, 1.9)]
# The upright recordings cut to a wide part: one with the crowd along the bottom, one closer, which leaves a face beside me out
WIDE = {"IMG_9618.MOV": "crop=2160:1215:0:1740,", "IMG_9619.MOV": "crop=1700:956:460:1641,", "IMG_1920.MOV": ""}
for name, w, h, crf in (("opening", 1920, 1080, 27), ("opening-tall", 810, 1440, 27)):
    tall = h > w; cuts = [c for c in CUTS if not tall or WIDE[c[0]]]
    args = []; parts = ""
    for i, (file, at, long) in enumerate(cuts):
        args += ["-ss", str(at), "-t", str(long), "-i", ROOT / file]
        parts += f"[{i}:v]setpts=PTS-STARTPTS,fps=60,{'' if tall else WIDE[file]}{NIGHT}scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},setsar=1,format=yuv420p[v{i}];"
    parts += "".join(f"[v{i}]" for i in range(len(cuts))) + f"concat=n={len(cuts)}:v=1:a=0[v]"
    to = OUT / f"{name}.mp4"
    subprocess.run([FF, "-y", "-loglevel", "error", *args, "-filter_complex", parts, "-map", "[v]", "-an", "-map_metadata", "-1", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf),
                    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", to], check=True)
    subprocess.run([FF, "-y", "-loglevel", "error", "-i", to, "-frames:v", "1", "-q:v", "3", "-pix_fmt", "yuvj420p", to.with_suffix(".jpg")], check=True)
    print(to.name, to.stat().st_size // 1024, "KB")
