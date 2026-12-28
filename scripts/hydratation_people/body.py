"""Turn a Quaternius base character into an everyday body on a 21-bone rig."""
import numpy as np
from gltfio import G, worlds, local
from grips import HAND, bend, saved
from meshes import Mesh, clip, join, normals, smooth, step, weld
from rig import B, BONES, PARENT

FILES = {'m': 'Superhero_Male_FullBody', 'f': 'Superhero_Female_FullBody'}
# Radial scale around each bone. The free pack only has heroic proportions.
SLIM = {
    'm': dict(upperarm=0.77, lowerarm=0.86, hand=0.95, thigh=0.88, calf=0.88, neck=0.83,
              chest=(0.86, 0.9), waist=(0.94, 0.97), hips=(0.95, 0.96), shoulder=-0.026, head=1.07),
    'f': dict(upperarm=0.9, lowerarm=0.92, hand=0.96, thigh=0.91, calf=0.92, neck=0.93,
              chest=(0.95, 0.93), waist=(1.05, 1.03), hips=(0.95, 0.94), shoulder=0.0, head=1.07),
}


def bone_of(name):
    side = name[-2:] if name[-2:] in ('_l', '_r') else ''
    if name.split('_')[0] in ('index', 'middle', 'pinky', 'ring', 'thumb'):
        return B['hand' + side]
    if name == 'root':
        return 0
    if name.startswith('ball'):
        return B['ball' + side]
    return B[name]


def armed_hands(src, sex):
    """One pair of hands for each weapon, already closed around it, and one
    with the right hand open for waving."""
    flat, calm = (Body(src, sex, close=k).pieces()['skin.hands'] for k in (0.12, 0.66))
    out = {'skin.hold.wave': join(clip(flat, -flat.p[:, 0]), clip(calm, calm.p[:, 0]))}
    for weapon, sides in saved()[sex].items():
        right, left = (Body(src, sex, sides[k]['pose']).pieces()['skin.hands'] for k in ('right', 'left'))
        right, left = clip(right, -right.p[:, 0]), clip(left, -left.p[:, 0])
        left.p, left.n = left.p * [-1, 1, 1], left.n * [-1, 1, 1]
        left.f = left.f[:, ::-1]
        for i, n in enumerate(BONES):
            if n.endswith('_l'):
                r = B[n[:-1] + 'r']
                left.w[:, [i, r]] = left.w[:, [r, i]]
        out['skin.hold.' + weapon] = join(right, left)
    return out


class Body:
    """`grip` bends the fingers of the right hand around a weapon. `close` is
    how far both hands go from splayed to the fists of the idle clip."""
    def __init__(self, src, sex, grip=None, close=0.66):
        self.sex, self.grip, self.close = sex, grip, close
        g = G(f'{src}/base/{FILES[sex]}.gltf')
        W, _ = worlds(g.j)
        joints = g.j['skins'][0]['joints']
        names = [g.j['nodes'][i]['name'] for i in joints]
        self.joint = np.zeros((len(BONES), 3))
        for i, n in zip(joints, names):
            if n in B:
                self.joint[B[n]] = W[i][:3, 3]
        curl = self.gripping(W, joints, names) if grip else self.relaxed_fingers(g, src, joints, names)
        parts = {}
        for mesh in g.j['meshes']:
            pr = mesh['primitives'][0]
            at = pr['attributes']
            p, uv = g.acc(at['POSITION']).astype(float), g.acc(at['TEXCOORD_0']).astype(float)
            j, w = g.acc(at['JOINTS_0']).astype(int), g.acc(at['WEIGHTS_0']).astype(float)
            w /= w.sum(1, keepdims=True)
            f = g.acc(pr['indices']).reshape(-1, 3).astype(int)
            h = np.c_[p, np.ones(len(p))]
            posed = np.einsum('nkij,nj,nk->ni', curl[j], h, w)[:, :3]
            small = np.zeros((len(p), len(BONES)))
            for k in range(j.shape[1]):
                np.add.at(small, (np.arange(len(p)), np.array([bone_of(names[i]) for i in j[:, k]])), w[:, k])
            mat = g.j['materials'][pr['material']]['name']
            key = 'eyes' if 'Eye' in mat else 'brows' if 'Hair' in mat else 'skin'
            parts[key] = Mesh(posed, f, small, uv)
        self.parts = parts
        self.slim()
        skin = parts['skin']
        self.first, self.inverse = weld(np.round(self.raw, 5))
        self.solid = Mesh(skin.p[self.first], self.inverse[skin.f], skin.w[self.first])
        f = self.solid.f
        self.solid.f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])]
        self.solid.n = normals(self.solid.p, self.solid.f)
        skin.n = self.solid.n[self.inverse]
        # The original eyebrows are thick and frown. Level and thin them.
        q = parts['brows'].p
        for side in (-1, 1):
            hit = q[:, 0] * side > 0
            x, y = np.abs(q[hit, 0]), q[hit, 1]
            slope, base = np.polyfit(x, y, 1)
            line = base + slope * x
            q[hit, 1] = y.mean() + 0.0015 + slope * 0.3 * (x - x.mean()) + (y - line) * 0.66
        for key in ('eyes', 'brows'):
            m = parts[key]
            a, b = weld(m.p)
            m.n = normals(m.p[a], b[m.f])[b]

    def relaxed_fingers(self, g, src, joints, names):
        """Skin matrices that close the splayed hands of the bind pose a little."""
        anim = G(f'{src}/anim/UAL1_Standard.glb')
        nodes = {n.get('name'): i for i, n in enumerate(anim.j['nodes'])}
        clip_ = next(a for a in anim.j['animations'] if a['name'] == 'Idle_Loop')
        turn = {}
        for c in clip_['channels']:
            if c['target']['path'] == 'rotation':
                turn[c['target']['node']] = anim.acc(clip_['samplers'][c['sampler']]['output'])[0]
        over = {}
        for i, n in zip(joints, names):
            if n.split('_')[0] in ('index', 'middle', 'pinky', 'ring', 'thumb') and 'leaf' not in n:
                a, b = np.array(g.j['nodes'][i]['rotation'], float), np.array(turn[nodes[n]], float)
                b = -b if a @ b < 0 else b
                k = self.close * 0.3 / 0.66 if n.startswith('thumb') else self.close
                q = a * (1 - k) + b * k
                over[i] = local({**g.j['nodes'][i], 'rotation': (q / np.linalg.norm(q)).tolist()})
        rest, _ = worlds(g.j)
        posed, _ = worlds(g.j, over)
        return np.array([posed[i] @ np.linalg.inv(rest[i]) for i in joints])

    def gripping(self, W, joints, names):
        at = {n: W[i][:3, 3] for i, n in zip(joints, names)}
        wrist, out = at['hand_r'], np.tile(np.eye(4), (len(joints), 1, 1))
        for finger, q in self.grip.items():
            chain = bend(self.sex, finger, [at[f'{finger}_0{k}_r'] - wrist for k in (1, 2, 3)], np.array(q))
            for k, end in enumerate(('01_r', '02_r', '03_r', '04_leaf_r')):
                a, t = chain[min(k, 2)]
                m = out[names.index(f'{finger}_{end}')]
                m[:3, :3], m[:3, 3] = a, wrist + t - a @ wrist
        return out

    def slim(self):
        k, J = SLIM[self.sex], self.joint
        if self.grip:
            k = {**k, 'hand': HAND[self.sex]}
        skin = self.parts['skin']
        self.raw = skin.p.copy()
        first, inverse = weld(np.round(skin.p, 5))
        w = skin.w[first]
        keep = w[:, [B[n] for n in ('Head', 'neck_01', 'hand_l', 'hand_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r')]].sum(1)
        soft = smooth(skin.p[first], inverse[skin.f], 16 if self.sex == 'm' else 6, 0.5, np.clip(1 - keep * 1.6, 0, 1))
        skin.p = soft[inverse]
        new = J.copy()
        shift = {}
        for s, sign in (('_l', 1), ('_r', -1)):
            shift[s] = np.array([sign * k['shoulder'], 0, 0])
            for n in ('upperarm', 'lowerarm', 'hand'):
                new[B[n + s]] += shift[s]
            new[B['clavicle' + s]][0] *= k['chest'][0]
        nape = J[B['Head']]

        def around(p, a, b, r):
            d = (b - a) / np.linalg.norm(b - a)
            axial = a + ((p - a) @ d)[:, None] * d
            return axial + (p - axial) * r

        def box(p, centre, xz):
            return centre + (p - centre) * [xz[0], 1, xz[1]]

        def moved(p, i):
            n = BONES[i]
            s = n[-2:]
            if n in ('pelvis', 'spine_01'):
                return box(p, J[i] * [0, 1, 0] + [0, 0, -0.02], k['hips'] if n == 'pelvis' else k['waist'])
            if n in ('spine_02', 'spine_03') or n.startswith('clavicle'):
                return box(p, np.array([0, 0, -0.02]), k['waist'] if n == 'spine_02' else k['chest'])
            if n == 'neck_01':
                return around(p, J[B['neck_01']], nape, k['neck'])
            if n == 'Head':
                return nape + (p - nape) * k['head']
            child = {'upperarm': 'lowerarm', 'lowerarm': 'hand', 'thigh': 'calf', 'calf': 'foot'}.get(n[:-2])
            if child:
                q = around(p, J[i], J[B[child + s]], k[n[:-2]])
                return q + shift[s] if 'arm' in n else q
            if n[:-2] == 'hand':
                return J[i] + (p - J[i]) * k['hand'] + shift[s]
            return p

        for m in self.parts.values():
            out = np.zeros_like(m.p)
            for i in range(len(BONES)):
                hit = m.w[:, i] > 0
                if hit.any():
                    out[hit] += m.w[hit, i][:, None] * moved(m.p[hit], i)
            m.p = out
        self.joint = new
        self.head = lambda p: nape + (p - nape) * k['head']

    # --- visible skin ------------------------------------------------------
    def collar(self, p):
        """Positive where a collar leaves the neck uncovered."""
        depth = np.where(p[:, 2] > -0.03, 0.15, 0.112)
        oval = (1 - np.hypot(np.abs(p[:, 0]) / 0.116, (p[:, 2] + 0.03) / depth)) * 0.1
        return np.maximum(oval, p[:, 1] - self.joint[B['neck_01']][1] - 0.01)

    def pieces(self):
        """Only skin that can show outside clothes is exported."""
        J, skin = self.joint, self.parts['skin']
        reach = J[B['upperarm_l']][0]
        chest = J[B['neck_01']][1] - (0.118 if self.sex == 'm' else 0.088)
        x, y = np.abs(skin.p[:, 0]), skin.p[:, 1]
        out = {}
        # Under a collar only the neck is needed. A tank top also shows the shoulders.
        collar = self.collar(skin.p)
        out['skin.head'] = clip(skin, np.minimum(y - chest, collar))
        flank = chest - 0.095 * step(0.092, 0.112, x)
        out['skin.shoulders'] = clip(skin, np.minimum(np.minimum(y - flank, reach + 0.03 - x), -collar))
        side = clip(skin, x - reach)
        arms = clip(side, side.p[:, 1] - chest + 0.03)
        wrist = J[B['hand_l']][0] - 0.055
        # The hands are a piece of their own. They change with what they hold.
        out['skin.arms'] = clip(arms, wrist + 0.012 - np.abs(arms.p[:, 0]))
        out['skin.hands'] = clip(skin, x - wrist)
        knee = J[B['calf_l']][1]
        out['skin.legs'] = clip(skin, np.minimum(knee + 0.21 - y, y - 0.045))
        # Bare feet, and the ankle that shows between them and a trouser leg.
        out['skin.feet'] = clip(skin, 0.055 - y)
        out['skin.ankles'] = clip(skin, np.minimum(y - 0.045, 0.14 - y))
        for key in ('eyes', 'brows'):
            out['face.' + key] = self.parts[key].copy()
        return out
