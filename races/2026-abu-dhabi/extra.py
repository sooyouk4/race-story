"""What only this story needs, added to race.json by data/build.py: Verstappen passing Piastri on lap 57, on the second long straight.

`LINE` and `FRAME` also place the picture under it (design/shots/make_abu_dhabi_ref.py).
"""
from pathlib import Path
from pass_clip import Pass

FRAME = ((395, -440), (400, -253), 640)  # the middle of the picture in metres, the direction that points right, and its width


def the_pass(): return Pass(Path(__file__).parent, "VER", "PIA", 40)


def extras():
    # The sides are drawn: Verstappen on the inside of the left-hand corner that ends the straight
    hero = [(0, 0), (3200, 0), (3300, 3.6), (3740, 3.6), (3840, 1), (5200, 0)]; rival = [(0, 0), (3200, 0), (3300, -3.6), (3740, -3.6), (3840, -1), (5200, 0)]
    return {"duel": [the_pass().clip("straight", 57, 3130, 3870, hero, rival, FRAME)]}


if __name__ == "__main__": the_pass().check(57)
