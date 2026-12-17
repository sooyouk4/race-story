"""Blocking diagrams: where the track, walls and cars sit in each planned shot.

Flat shapes only, drawn by hand from the shot plan, used as layout references
for image generation. Run: .venv/bin/python design/shots/make_blocking.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).parent / "ref"
SX, SY, OY = 0.96, 0.958, 108          # plan coordinates were measured on a 2000 x 1127 frame offset by 108
GRASS, ROAD, GRAVEL, WALL, TREE, SKY = "#6f8f3e", "#55575b", "#c9bfa6", "#e8c21a", "#2f4a2a", "#b9cfe6"
MERC, RB, WHITE = "#1c2a2c", "#141a3c", "#f2f2f2"
TEAL = "#27c7b8"


def P(pts): return [(x * SX, (y - OY) * SY) for x, y in pts]
def new(bg): im = Image.new("RGB", (1920, 1080), bg); return im, ImageDraw.Draw(im)
def box(d, x0, y0, x1, y1, fill): d.rectangle(P([(x0, y0), (x1, y1)])[0] + P([(x0, y0), (x1, y1)])[1], fill=fill)
def poly(d, pts, fill): d.polygon(P(pts), fill=fill)
def car(d, x0, y0, x1, y1, body, accent=None):
    box(d, x0, y0, x1, y1, "#111111"); w, h = x1 - x0, y1 - y0
    box(d, x0 + w * .22, y0 + h * .1, x1 - w * .22, y1 - h * .05, body)
    if accent: box(d, x0 + w * .4, y0 + h * .3, x1 - w * .4, y0 + h * .6, accent)


# A. lap 1, field arriving at the first chicane, telephoto from the corner
im, d = new(GRASS)
box(d, 0, 108, 2000, 300, TREE)
poly(d, [(850, 300), (1040, 300), (1620, 960), (2000, 1010), (2000, 1235), (0, 1235), (0, 1000), (250, 860)], ROAD)
poly(d, [(1380, 670), (1640, 960), (2000, 1010), (2000, 1235), (1100, 1235), (1560, 1040)], "#1f9a57")
poly(d, [(0, 200), (360, 190), (360, 420), (0, 560)], "#9aa0a6"); poly(d, [(1380, 190), (2000, 210), (2000, 780), (1320, 380)], "#9aa0a6")
box(d, 360, 108, 1480, 230, "#2a2466")
for c in [(1230, 730, 1460, 850, "#e58ac0"), (1150, 610, 1325, 695, RB), (1095, 560, 1250, 630, "#c8202a"), (1065, 515, 1195, 580, "#e58ac0"),
          (740, 550, 885, 630, "#f07a1a"), (980, 440, 1080, 495, "#f07a1a"), (985, 385, 1065, 430, WHITE), (975, 340, 1045, 375, "#f0c020"), (950, 305, 1010, 335, "#2255cc")]:
    car(d, *c)
car(d, 0, 930, 520, 1100, MERC, TEAL)
im.save(OUT / "block_a_chicane.png")

# B. helicopter view, track running diagonally, two cars side by side
im, d = new(GRASS)
poly(d, [(1000, 108), (2000, 108), (2000, 700)], "#b08a6a")                                  # crowd bank
poly(d, [(200, 108), (330, 108), (2000, 850), (2000, 960)], "#2a6fc0")                        # barrier wall
poly(d, [(0, 108), (20, 108), (2000, 1075), (2000, 1235), (1400, 1235), (0, 490)], ROAD)
poly(d, [(0, 560), (1130, 1235), (420, 1235), (0, 900)], GRAVEL)
poly(d, [(0, 900), (420, 1235), (0, 1235)], "#3a3d40")
poly(d, [(600, 690), (700, 645), (900, 745), (800, 800)], MERC); poly(d, [(690, 700), (760, 670), (820, 700), (750, 735)], TEAL)
poly(d, [(910, 665), (1010, 625), (1205, 720), (1105, 775)], RB); poly(d, [(1010, 675), (1070, 650), (1120, 680), (1060, 705)], "#e0b020")
im.save(OUT / "block_b_pass.png")

# C. three cars nose to tail on the exit of a corner, striped kerb on the left
im, d = new(GRAVEL)
poly(d, [(280, 260), (700, 200), (2000, 120), (2000, 1235), (1050, 1235), (330, 350)], ROAD)
for i in range(9):
    y0 = 380 + i * 95; x0 = 100 + i * 105
    poly(d, [(x0, y0), (x0 + 260, y0 - 10), (x0 + 365, y0 + 85), (x0 + 105, y0 + 95)], ["#c8202a", WHITE, "#1f9a57"][i % 3])
car(d, 575, 310, 985, 590, RB, "#e0b020"); car(d, 790, 440, 1270, 740, MERC, "#c9ccd0"); car(d, 920, 700, 1540, 1070, MERC, "#c9ccd0")
im.save(OUT / "block_c_lead.png")

# D. pit stop from directly above
im, d = new("#b8b4aa")
box(d, 330, 290, 1400, 340, "#16181c"); box(d, 470, 120, 1400, 165, "#16181c"); poly(d, [(1380, 120), (1480, 120), (1760, 960), (1620, 960)], "#c9ccd0")
box(d, 285, 290, 400, 385, "#22c030"); box(d, 1860, 250, 1930, 460, "#d8281e")
box(d, 760, 440, 1150, 1000, MERC); box(d, 890, 440, 985, 540, "#e6e61a")
for x, y in [(450, 500), (660, 390), (740, 560), (640, 640), (470, 700), (560, 830), (1020, 430), (1200, 390), (1240, 440), (1340, 500), (1280, 610), (1300, 690), (1340, 780), (1480, 720), (1790, 780), (1820, 180)]:
    d.ellipse(P([(x - 55, y - 55), (x + 55, y + 55)])[0] + P([(x - 55, y - 55), (x + 55, y + 55)])[1], fill="#101214")
for x, y in [(570, 200), (930, 360), (940, 680)]:
    d.ellipse(P([(x - 60, y - 60), (x + 60, y + 60)])[0] + P([(x - 60, y - 60), (x + 60, y + 60)])[1], fill=TEAL)
im.save(OUT / "block_d_pitstop.png")

# E. finish line, long lens from low on the track
im, d = new(TREE)
box(d, 0, 108, 900, 720, "#30343a"); box(d, 840, 270, 2000, 440, WALL)
box(d, 890, 620, 2000, 800, "#8a8f96"); box(d, 960, 725, 1550, 800, WALL)
box(d, 0, 850, 2000, 1235, ROAD); box(d, 890, 800, 2000, 860, GRAVEL)
box(d, 0, 720, 870, 930, WALL); box(d, 380, 540, 720, 720, "#5a4a3a"); box(d, 640, 540, 840, 660, "#1f4fa0")
poly(d, [(760, 740), (830, 760), (815, 800), (770, 790)], WHITE)
poly(d, [(1300, 1235), (2000, 1000), (2000, 1235)], GRASS)
car(d, 1270, 775, 1445, 865, MERC, "#c9ccd0")
im.save(OUT / "block_e_finish.png")

sheet = Image.new("RGB", (1920, 1640), "#000")
for i, n in enumerate(["a_chicane", "b_pass", "c_lead", "d_pitstop", "e_finish"]):
    sheet.paste(Image.open(OUT / f"block_{n}.png").resize((960, 540)), ((i % 2) * 960, (i // 2) * 550))
sheet.save("/private/tmp/claude-501/s/001644477458/scratchpad/blocking.png")


# F. standing restart: the grid from the front, long lens, lights coming on
im, d = new(TREE)
box(d, 0, 150, 2000, 420, SKY); poly(d, [(0, 330), (500, 230), (1150, 260), (2000, 220), (2000, 800), (0, 800)], TREE)
box(d, 0, 108, 2000, 152, WALL)                                                              # gantry
box(d, 585, 140, 985, 270, "#1a1c20")
for i in range(5): d.ellipse(P([(632 + i * 66, 292), (678 + i * 66, 338)])[0] + P([(632 + i * 66, 292), (678 + i * 66, 338)])[1], fill="#ff3a1a" if i < 3 else "#17181b")
box(d, 590, 345, 1090, 620, "#3a3f46"); box(d, 1060, 545, 1990, 650, WALL)                    # podium building, footbridge
box(d, 0, 620, 1060, 810, "#8a8f96"); box(d, 0, 810, 1075, 980, WALL)                         # pit wall
box(d, 1075, 800, 2000, 900, "#9aa0a6")
poly(d, [(0, 985), (1060, 880), (1880, 880), (2000, 905), (900, 1235), (0, 1235)], ROAD)
poly(d, [(2000, 910), (2000, 1235), (900, 1235)], GRASS)
LEFT = ["#e58ac0", "#e58ac0", "#f07a1a", "#c8202a", WHITE, "#5f6670", "#2255cc", "#1f6f5a"]
RIGHT = [MERC, RB, "#f07a1a", WHITE, "#5f6670", MERC, "#2255cc", WHITE, "#1f6f5a"]
for i, c in reversed(list(enumerate(LEFT))): s = .86 ** i; x = 435 + 800 * (1 - .86 ** i); car(d, x, 985 - 125 * s - 14 * i ** .5, x + 230 * s, 990 - 14 * i ** .5, c)
for i, c in reversed(list(enumerate(RIGHT))): s = .86 ** i; x = 1255 + 660 * (1 - .86 ** i); car(d, x, 995 - 130 * s - 14 * i ** .5, x + 230 * s, 1000 - 14 * i ** .5, c, TEAL if i == 0 else None)
im.save(OUT / "block_f_grid.png")

# G. lap 6, the whole field folding into the first chicane, high camera
im, d = new(GRASS)
poly(d, [(0, 108), (700, 108), (690, 200), (0, 480)], "#b9ad90"); poly(d, [(0, 108), (440, 108), (0, 400)], "#4a4d55")
poly(d, [(680, 150), (760, 108), (815, 108), (785, 765), (755, 765)], "#4d5a55")               # fence on the left
poly(d, [(1180, 108), (2000, 108), (2000, 760), (1590, 440)], "#7d4a48")                      # crowd
poly(d, [(1160, 108), (1185, 108), (2000, 800), (2000, 850), (1590, 480)], WALL)
poly(d, [(830, 108), (1055, 108), (1310, 420), (1620, 760), (1790, 960), (1770, 1020), (1600, 1080), (950, 1140), (0, 1115), (0, 960), (780, 985), (1195, 900), (1030, 560)], ROAD)
poly(d, [(0, 960), (470, 880), (1130, 770), (1190, 895), (720, 980)], "#2a2c2e")               # painted run-off
poly(d, [(720, 980), (1190, 895), (1195, 920), (800, 1000)], "#1f9a57")
poly(d, [(1800, 985), (1875, 1050), (1500, 1140), (700, 1190), (300, 1235), (0, 1235), (0, 1120), (950, 1140), (1600, 1080)], "#2fa06a")
for i in range(8):
    x0 = 1345 + i * 37; y0 = 455 + i * 45
    poly(d, [(x0, y0), (x0 + 34, y0), (x0 + 71, y0 + 45), (x0 + 37, y0 + 45)], ["#c8202a", WHITE, "#1f9a57"][i % 3])
for c in [(1055, 408, 1130, 465, "#1f6f5a"), (1170, 400, 1250, 455, "#1f6f5a"), (1272, 430, 1352, 487, WHITE), (1237, 464, 1322, 522, "#2a6fd0"), (1030, 502, 1112, 562, WHITE),
          (1127, 503, 1216, 565, "#b9b2a6"), (1348, 543, 1442, 607, RB), (1225, 582, 1322, 652, "#2a6fd0"), (1403, 605, 1505, 675, "#8a8f96"), (1150, 657, 1254, 731, WHITE),
          (1285, 640, 1385, 712, WHITE), (1498, 675, 1604, 750, MERC), (1337, 690, 1437, 765, "#b9b2a6"), (1490, 728, 1596, 805, WHITE), (1365, 745, 1465, 820, "#f07a1a"),
          (1505, 785, 1617, 870, "#c8202a"), (1340, 810, 1442, 890, "#f07a1a"), (1365, 845, 1528, 940, RB), (1180, 865, 1360, 930, "#e58ac0"), (1085, 925, 1322, 1008, "#e58ac0"), (780, 935, 1048, 1030, MERC)]:
    car(d, *c)
im.save(OUT / "block_g_lap6.png")
