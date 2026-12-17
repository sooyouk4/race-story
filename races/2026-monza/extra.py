"""What only this story needs, added to race.json by data/build.py: the two tries at the pass, and the average lap."""
from duel import clips
from lap import export


def extras():
    return {"duel": clips(), "lap": export()}
