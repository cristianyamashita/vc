"""Rest a hand on a weapon: signed distances, a posable hand and the search."""
from pathlib import Path
import numpy as np
from scipy import ndimage
from scipy.optimize import minimize
from body import FILES
from gltfio import G, worlds
from grips import FINGERS, HAND, bend, rot
from meshes import normals, weld

PACK = Path(__file__).resolve().parents[2] / 'page/game/hydratation-city/models/weapons.glb'
START = {'index': (0, 0.5, 0.8, 0.4), 'middle': (0, 0.6, 0.9, 0.5), 'ring': (0, 0.7, 0.9, 0.5), 'pinky': (0, 0.8, 0.9, 0.5), 'thumb': (-0.6, -0.7, 0.1, 0.1, 0.1)}
LOW = np.concatenate([[-3] * 6, *([-0.12, -0.05, 0, 0],) * 4, [-1.2, -1.4, -0.6, -0.35, -0.2]])
HIGH = np.concatenate([[3] * 6, *([0.12, 1.6, 1.9, 1.2],) * 4, [0.7, 0.5, 0.8, 1, 1.2]])
WIDTH = 0.0165  # how close the bones of two fingers may come


def unit(v):
    return np.asarray(v, float) / np.linalg.norm(v)


def weapon(name):
    g = G(str(PACK))
    m = next(m for m in g.j['meshes'] if m['name'] == name)['primitives'][0]
    return g.acc(m['attributes']['POSITION'])[:, :3].astype(float) * g.j['asset']['extras']['span'], g.acc(m['indices']).reshape(-1, 3).astype(int)


class Field:
    """Distance to a solid on a grid, negative inside."""

    def __init__(self, p, f, low, high, step=0.0015, fill=True):
        self.low, self.step = np.array(low, float), step
        size = np.ceil((np.array(high) - self.low) / step).astype(int) + 1
        t = p[f]
        t = t[((t.max(1) > self.low) & (t.min(1) < np.array(high))).all(1)]
        a, b, c = t[:, 0], t[:, 1], t[:, 2]
        edge = np.max([np.linalg.norm(b - a, axis=1), np.linalg.norm(c - a, axis=1), np.linalg.norm(c - b, axis=1)], axis=0)
        cuts = np.maximum(1, np.ceil(edge / step * 1.5).astype(int))
        solid = np.zeros(size, bool)
        for k in np.unique(cuts):
            u, v = np.meshgrid(np.arange(k + 1), np.arange(k + 1), indexing='ij')
            u, v = u[u + v <= k] / k, v[u + v <= k] / k
            ids = np.where(cuts == k)[0]
            for part in np.array_split(ids, max(1, len(ids) * len(u) // 4_000_000)):
                x = a[part, None] + (b - a)[part, None] * u[None, :, None] + (c - a)[part, None] * v[None, :, None]
                i = np.round((x.reshape(-1, 3) - self.low) / step).astype(int)
                solid[tuple(i[((i >= 0) & (i < size)).all(1)].T)] = True
        shut = ndimage.binary_closing(np.pad(solid, 3))[3:-3, 3:-3, 3:-3] | solid
        outside, _ = ndimage.label(~shut)
        rim = np.unique(np.concatenate([np.take(outside, i, k).ravel() for k in range(3) for i in (0, -1)]))
        solid = ~np.isin(outside, rim[rim > 0])
        if fill:
            # Receivers and stocks are open shells. Fill them from side to side.
            z, some = np.arange(size[2]), solid.any(2)
            first = np.where(some, solid.argmax(2), size[2])
            last = np.where(some, size[2] - 1 - solid[:, :, ::-1].argmax(2), -1)
            solid |= (z >= first[..., None]) & (z <= last[..., None])
        self.d = (ndimage.distance_transform_edt(~solid) - ndimage.distance_transform_edt(solid)).astype(np.float32) * step

    def __call__(self, x):
        return ndimage.map_coordinates(self.d, ((x - self.low) / self.step).T, order=1, mode='nearest')

    def like(self, d, low):
        out = object.__new__(Field)
        out.d, out.low, out.step = d, low, self.step
        return out

    def joined(self, other):
        return self.like(np.minimum(self.d, other.d), self.low)

    def mirrored(self):
        far = self.low[2] + (self.d.shape[2] - 1) * self.step
        return self.like(self.d[:, :, ::-1], np.array([*self.low[:2], -far]))

    @property
    def high(self):
        return self.low + (np.array(self.d.shape) - 1) * self.step


class Hand:
    """The right hand of a body in its bind pose, in the axes of grips.py."""

    def __init__(self, src, sex):
        self.sex = sex
        g = G(f'{src}/base/{FILES[sex]}.gltf')
        at, _ = worlds(g.j)
        joints = g.j['skins'][0]['joints']
        names = [g.j['nodes'][i]['name'] for i in joints]
        wrist = at[joints[names.index('hand_r')]][:3, 3]
        self.joints = {n[:-2]: (at[i][:3, 3] - wrist) * HAND[sex] for i, n in zip(joints, names) if n.endswith('_r')}
        self.slots = [(f, k) for f in FINGERS for k in range(3)]
        slot = [next((i + 1 for i, (f, k) in enumerate(self.slots) if n in (f'{f}_0{k + 1}_r', f'{f}_0{k + 2}_leaf_r')), 0) for n in names]
        for mesh in g.j['meshes']:
            part = mesh['primitives'][0]
            if any(k in g.j['materials'][part['material']]['name'] for k in ('Eye', 'Hair')):
                continue
            a = part['attributes']
            p = (g.acc(a['POSITION']).astype(float) - wrist) * HAND[sex]
            j, w = np.array(slot)[g.acc(a['JOINTS_0']).astype(int)], g.acc(a['WEIGHTS_0']).astype(float)
            weights = np.zeros((len(p), len(self.slots) + 1))
            for k in range(j.shape[1]):
                np.add.at(weights, (np.arange(len(p)), j[:, k]), w[:, k])
            f = g.acc(part['indices']).reshape(-1, 3).astype(int)
            first, inverse = weld(p)
            f = inverse[f]
            f = f[(p[first][f][:, :, 0] < 0.075).all(1) & (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])]
            used, f = np.unique(f, return_inverse=True)
            self.p, self.w, self.f = p[first][used], weights[first][used], f.reshape(-1, 3)
            self.w /= self.w.sum(1, keepdims=True)
        n = normals(self.p, self.f)
        self.palm = np.where((self.w[:, 0] > 0.75) & (self.p[:, 0] < -0.012) & (n[:, 1] < -0.35))[0]
        self.pads = {f: np.where((self.w[:, [i + 1 for i, s in enumerate(self.slots) if s[0] == f]].sum(1) > 0.55) & (n[:, 1] < -0.45))[0] for f in FINGERS}

    def bend(self, finger, q):
        return bend(self.sex, finger, [self.joints[f'{finger}_0{k}'] for k in (1, 2, 3)], q)

    def skin(self, pose):
        out = self.p * self.w[:, :1]
        chains = {f: self.bend(f, pose[f]) for f in FINGERS}
        for i, (f, k) in enumerate(self.slots):
            a, t = chains[f][k]
            out = out + self.w[:, i + 1:i + 2] * (self.p @ a.T + t)
        return out

    def bones(self, pose, finger):
        chain = self.bend(finger, pose[finger])
        j = [self.joints[f'{finger}_0{k}'] for k in (1, 2, 3)] + [self.joints[f'{finger}_04_leaf']]
        return np.array([j[0]] + [a @ j[k + 1] + t for k, (a, t) in enumerate(chain)])


class Hold:
    """`R` and `c` take the hand to the weapon and `pose` bends its fingers."""

    def __init__(self, hand, field, spec, fingers):
        self.hand, self.field, self.spec = hand, field, spec
        ahead, side = (unit(v) for v in spec['turn'])
        side = unit(side - ahead * (side @ ahead))
        palm = np.cross(side, ahead)
        self.R = np.stack([-ahead, -palm, side], 1)
        self.c = np.array(spec['at']) + ahead * hand.joints['middle_01'][0] - palm * 0.016
        # Skin that should touch. The trigger finger has a point to reach instead.
        wrap = FINGERS[4 - fingers:4]
        self.soft = np.concatenate([hand.palm] + [hand.pads[f] for f in wrap])
        self.share = np.concatenate([np.full(len(ids), k / len(ids)) for ids, k in [(hand.palm, spec.get('palm', 2)), *((hand.pads[f], 1) for f in wrap)]])
        self.points = {'thumb': (*spec['thumb'], 0.3)}
        if 'index' in spec:
            self.points['index'] = (spec['index'], 1, 0.35)

    def world(self, v):
        return v @ self.R.T + self.c

    def place(self, x, R, c):
        self.R, self.c = rot(x[:3] * 0.35) @ R, c + x[3:6] * 0.02
        self.pose = {f: x[6 + 4 * i:11 + 4 * i if f == 'thumb' else 10 + 4 * i] for i, f in enumerate(FINGERS)}

    def cost(self, x, R, c, push, pull):
        self.place(x, R, c)
        d = self.field(self.world(self.hand.skin(self.pose)))
        out = 100 * (self.share @ np.clip(d[self.soft], 0, 0.02)) + push * np.sum(np.clip(-d - 0.0008, 0, None) ** 2)
        out += 0.08 * self.spec.get('stay', 1) * (x[:6] @ x[:6])
        bones = {f: self.hand.bones(self.pose, f) for f in FINGERS}
        for f, (point, weight, back) in self.points.items():
            e = self.world(bones[f][3] + (bones[f][2] - bones[f][3]) * back) - np.array(point)
            out += pull * weight * (e @ e) / 1e-4
        thumb = bones['thumb']
        out += 1.2 * (1 - unit(self.R @ (thumb[3] - thumb[1])) @ unit(self.spec['line']))
        # Fingers bend alike, and never through each other.
        q = np.array([self.pose[f] for f in FINGERS[:4]])
        out += 0.25 * np.sum((q[:, 3] - 0.55 * q[:, 2]) ** 2) + 0.3 * np.sum(np.diff(q[1:, 1:3], axis=0) ** 2) + 3 * np.sum(q[:, 0] ** 2)
        out += 0.12 * np.sum((self.pose['thumb'] - np.array(START['thumb'])) ** 2)
        thumb = np.concatenate([(thumb[1:] + thumb[:-1])[1:] / 2, thumb[2:]])
        for f in FINGERS[:3]:
            b = np.concatenate([bones[f], (bones[f][1:] + bones[f][:-1]) / 2])
            out += 4e3 * np.sum(np.clip(WIDTH - np.linalg.norm(thumb[:, None] - b[None], axis=2), 0, None) ** 2)
        for f, g in zip(FINGERS[:3], FINGERS[1:4]):
            out += 4e3 * np.sum(np.clip(WIDTH - np.linalg.norm(bones[f][1:] - bones[g][1:], axis=1), 0, None) ** 2)
        return out

    def solve(self):
        R, c, best = self.R, self.c, None
        for yaw in (0, 0.25):
            x, start = np.concatenate([np.zeros(6), *(START[f] for f in FINGERS)]), rot([0, yaw, 0]) @ R
            # Loosely first, so that a thumb on the wrong side can still cross over.
            for push, pull, rounds in ((1.5e3, 5, 30), (3e4, 1, 140)):
                r = minimize(self.cost, x, args=(start, c, push, pull), method='L-BFGS-B', bounds=list(zip(LOW, HIGH)),
                             options=dict(maxiter=rounds, eps=1e-3, maxfun=100000, ftol=1e-6))
                x = r.x
            if best is None or r.fun < best[0]:
                best = r.fun, r.x, start
        self.place(best[1], best[2], c)

    def depth(self):
        return float(-self.field(self.world(self.hand.skin(self.pose))).min())

    def solid(self, like):
        """This hand as an obstacle for the other one."""
        return Field(self.world(self.hand.skin(self.pose)), self.hand.f, like.low, like.high, like.step, fill=False)
