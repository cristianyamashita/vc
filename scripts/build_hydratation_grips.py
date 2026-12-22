#!/usr/bin/env python3
"""Work out how both bodies hold each weapon in models/weapons.glb.

  python3 scripts/build_hydratation_grips.py <folder>

<folder> is the one build_hydratation_people.py reads. Every wrist and finger
joint moves until the skin rests on the weapon without sinking into it. The
second hand treats the first one as part of the weapon. This writes the joints
to hydratation_people/grips.json, which shapes the hands in people.glb, and the
wrists to grips.js, which the game reads. Run it after changing weapons.glb,
then rebuild people.glb. Needs numpy and scipy.
"""
import json, os, sys
for name in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'VECLIB_MAXIMUM_THREADS'):
    os.environ[name] = '1'  # each weapon already has its own process
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / 'hydratation_people'))
sys.dont_write_bytecode = True
import numpy as np
from grasp import Field, Hand, Hold, weapon
from grips import FILE
from pack import GAME, quat

OUT = HERE.parent / 'page/game/hydratation-city/grips.js'


def lean(degrees, yaw=0.0, roll=0.0):
    """Fingers ahead and this far down, and the direction of the thumb side."""
    r = np.radians(degrees)
    return [np.cos(r), -np.sin(r), yaw], [np.sin(r), np.cos(r), roll]


# Where the search starts, in weapon space (metres, muzzle along +X, up +Y).
# `at` is where the root of the middle finger rests. `points` pulls a fingertip
# to a place, `line` is the direction of the thumb. A left hand is described in
# a mirror, where it is a right hand and its own side of the weapon is +Z.
PISTOL = ((-0.1, -0.11, -0.08), (0.17, 0.09, 0.08))
REAR = ((-0.16, -0.11, -0.08), (0.12, 0.1, 0.08))
CUPPED = ([0.4, 0.15, -0.9], [0.9, 0, 0.4])
GRIPS = {
    'pistol': dict(
        right=dict(box=PISTOL, turn=lean(12, -0.2), at=(0.008, 0, 0.015), index=(0.067, 0.009, -0.004), thumb=((0.03, 0.018, -0.026), 0.6), line=(1, -0.1, 0)),
        left=dict(box=PISTOL, turn=lean(10, -0.35, -0.1), at=(0.03, -0.014, 0.03), thumb=((0.055, 0.022, 0.026), 0.3), line=(1, -0.05, 0), stay=3)),
    'revolver': dict(
        right=dict(box=PISTOL, turn=lean(20, -0.2), at=(0.012, 0, 0.015), index=(0.083, -0.008, -0.004), thumb=((0.03, 0.022, -0.026), 0.3), line=(1, -0.1, 0)),
        left=dict(box=PISTOL, turn=lean(10, -0.35, -0.1), at=(0.03, -0.014, 0.03), thumb=((0.055, 0.016, 0.026), 0.3), line=(1, -0.05, 0), stay=3)),
    'machineGun': dict(
        right=dict(box=REAR, turn=lean(18, -0.2), at=(0.012, 0.005, 0.015), index=(0.071, 0.024, -0.004), thumb=((0.03, 0.02, -0.024), 0.5), line=(1, -0.1, 0)),
        left=dict(box=((0.16, -0.05, -0.09), (0.44, 0.14, 0.09)), turn=CUPPED, at=(0.3, 0.045, -0.012), thumb=((0.345, 0.062, 0.027), 0.3), line=(1, 0.25, -0.1), palm=5)),
    'sniper': dict(
        right=dict(box=REAR, turn=lean(10, -0.15, -0.35), at=(0.008, -0.005, 0.018), index=(0.066, -0.027, -0.004), thumb=((0.03, 0.03, -0.02), 0.5), line=(0.9, -0.1, -0.4)),
        left=dict(box=((0.18, -0.08, -0.09), (0.46, 0.11, 0.09)), turn=CUPPED, at=(0.31, -0.005, -0.012), thumb=((0.355, 0.018, 0.026), 0.3), line=(1, 0.25, -0.1), palm=5)),
    'launcher': dict(
        right=dict(box=((-0.14, -0.09, -0.08), (0.12, 0.16, 0.08)), turn=lean(-12, -0.2), at=(0.01, 0.035, 0.013), index=(0.046, 0.06, -0.004), thumb=((0.025, 0.055, -0.022), 0.5), line=(1, -0.1, 0)),
        left=dict(box=((0, 0, -0.09), (0.28, 0.21, 0.09)), turn=([0.35, 0.15, -0.9], [0.9, 0, 0.35]), at=(0.105, 0.096, -0.01), thumb=((0.15, 0.112, 0.026), 0.3), line=(1, 0.25, -0.1), palm=5)),
}


def solve(job):
    src, sex, name = job
    hand, out, first = Hand(src, sex), {}, None
    p, f = weapon(name)
    if name == 'launcher':
        q, g = weapon('rocket')
        p, f = np.r_[p, q], np.r_[f, g + len(p)]
    for side in ('right', 'left'):
        spec = GRIPS[name][side]
        field = Field(p, f, *spec['box'])
        if first:
            field = field.joined(first.solid(field)).mirrored()
        hold = Hold(hand, field, spec, fingers=4 if first else 3)
        hold.solve()
        mirror = np.diag([1, 1, -1.0]) if first else np.eye(3)
        flip = np.diag([-1, 1, 1.0]) if first else np.eye(3)
        out[side] = dict(pose={k: v.round(4).tolist() for k, v in hold.pose.items()},
                         wrist=[*quat(mirror @ hold.R @ flip @ GAME.T).round(4).tolist(), *(mirror @ hold.c).round(4).tolist()],
                         depth=round(hold.depth() * 1000, 1))
        first = hold
    return sex, name, out


def main():
    src = str(Path(sys.argv[1]).resolve())
    jobs = [(src, sex, name) for name in GRIPS for sex in 'mf']
    grips = {sex: {name: None for name in GRIPS} for sex in 'mf'}
    with ProcessPoolExecutor(min(6, os.cpu_count() or 1)) as pool:
        for sex, name, out in pool.map(solve, jobs):
            print(sex, name, 'deepest skin', {k: f"{v.pop('depth')} mm" for k, v in out.items()})
            grips[sex][name] = out
    FILE.write_text(json.dumps(grips, separators=(',', ':')) + '\n')
    rows = ''.join(f'  {sex}: {{\n' + ''.join(
        f"    {name}: [\n" + ''.join(f"      [{', '.join(f'{v:g}' for v in sides[k]['wrist'])}],\n" for k in ('left', 'right')) + '    ],\n'
        for name, sides in weapons.items()) + '  },\n' for sex, weapons in grips.items())
    OUT.write_text('// Generated by scripts/build_hydratation_grips.py. The left and the right wrist\n'
                   '// of each body on each weapon: a quaternion, then the place, in weapon space.\n'
                   f'export const grips = {{\n{rows}}};\n')


if __name__ == '__main__':
    main()
