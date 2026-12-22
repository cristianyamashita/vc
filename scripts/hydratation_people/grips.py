"""How the hands close around each weapon. Used by the body build and by
scripts/build_hydratation_grips.py, which works the numbers out.

The right hand is described in source axes with the wrist at the origin:
fingers along -X, palm down along -Y, thumb side along +Z. A left hand is the
mirror image of a right one.
"""
import json
from pathlib import Path
import numpy as np

FILE = Path(__file__).with_name('grips.json')
FINGERS = ['index', 'middle', 'ring', 'pinky', 'thumb']
HAND = {'m': 0.9, 'f': 0.96}  # hands of the source bodies are large for real weapons
FLEX = np.array([0, 0, 1.0])
THUMB = {'m': np.array([0.441, -0.872, -0.21]), 'f': np.array([0.51, -0.86, -0.01])}


def rot(v):
    v = np.asarray(v, float)
    a = np.linalg.norm(v)
    if a < 1e-9:
        return np.eye(3)
    x, y, z = v / a
    k = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) + np.sin(a) * k + (1 - np.cos(a)) * k @ k


def bend(sex, finger, joints, q):
    """Matrix and offset of the three joints of a finger. `q` holds the spread
    and three bends, or for the thumb a turn at its root and two bends."""
    if finger == 'thumb':
        axis = THUMB[sex] / np.linalg.norm(THUMB[sex])
        turns = [rot(q[:3]), rot(axis * q[3]), rot(axis * q[4])]
    else:
        turns = [rot([0, q[0], 0]) @ rot(FLEX * q[1]), rot(FLEX * q[2]), rot(FLEX * q[3])]
    out, a, t = [], np.eye(3), np.zeros(3)
    for j, r in zip(joints, turns):
        t = t + a @ (j - r @ j)
        a = a @ r
        out.append((a, t))
    return out


def saved():
    return json.loads(FILE.read_text())
