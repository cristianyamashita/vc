"""Hairstyles. Sculpted ones come from the pack and the rest grow from its scalp."""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from body import B, BONES
from gltfio import G, worlds
from meshes import Mesh, hem, join, normals, step, value_noise, weld

TAU = 2 * np.pi
STRAND = 9  # finish id: synthetic strand patch in the atlas
HAIR = 8


class Salon:
    def __init__(self, src, body):
        self.src, self.body = src, body
        self.skull = body.parts['skin']
        male, female = self.load('Hair_Buzzed'), self.load('Hair_BuzzedFemale')
        self.box = {'m': (male.p.min(0), male.p.max(0)), 'f': (female.p.min(0), female.p.max(0))}
        self.scalp = self.fitted(male if body.sex == 'm' else female, body.sex)
        s = self.scalp
        first, inverse = weld(s.p)
        self.shell = Mesh(s.p[first], inverse[s.f], s.w[first])
        self.shell.n = normals(self.shell.p, self.shell.f)
        self.tree = BVHTree.FromPolygons(self.shell.p.tolist(), self.shell.f.tolist())
        lo, hi = self.shell.p.min(0), self.shell.p.max(0)
        self.lo, self.hi = lo, hi
        self.centre = np.array([0, hi[1] - 0.095, (lo[2] + hi[2]) / 2])
        self.nape = body.joint[B['neck_01']][1]
        self.skin = BVHTree.FromPolygons(self.skull.p.tolist(), self.skull.f.tolist())

    def load(self, name):
        g = G(f'{self.src}/base/{name}.gltf')
        W, _ = worlds(g.j)
        node = next(i for i, n in enumerate(g.j['nodes']) if 'mesh' in n)
        pr = g.j['meshes'][0]['primitives'][0]
        p = g.acc(pr['attributes']['POSITION']).astype(float)
        p = (np.c_[p, np.ones(len(p))] @ W[node].T)[:, :3]
        f = g.acc(pr['indices']).reshape(-1, 3).astype(int)
        w = np.zeros((len(p), len(BONES)))
        w[:, B['Head']] = 1
        m = Mesh(p, f, w, g.acc(pr['attributes']['TEXCOORD_0']).astype(float), slot=0, finish=HAIR)
        m.sheet = 2 if name in ('Hair_Buns', 'Hair_Long') else 1
        return m

    def fitted(self, m, made_for):
        """Move a hairstyle onto this head, including the everyday head size."""
        a, b = self.box[made_for], self.box[self.body.sex]
        sheet = getattr(m, 'sheet', 1)
        m = m.copy()
        if made_for != self.body.sex:
            k = (b[1] - b[0]) / (a[1] - a[0])
            m.p = b[1] * [0, 1, 0] + (m.p - a[1] * [0, 1, 0]) * k
            m.p[:, 2] += (b[0] + b[1])[2] / 2 - ((a[0] + a[1])[2] / 2) * k[2]
        m.p = self.body.head(m.p)
        # Push anything that would cut through the skin back outside.
        t = BVHTree.FromPolygons(self.skull.p.tolist(), self.skull.f.tolist())
        for i, q in enumerate(m.p):
            loc, n, _, _ = t.find_nearest(Vector(q))
            d = (Vector(q) - loc).dot(n)
            if d < 0.0015:
                m.p[i] = np.array(loc + n * 0.0015)
        first, inverse = weld(m.p)
        m.n = normals(m.p[first], inverse[m.f])[inverse]
        m.sheet = sheet
        return m

    # --- strands -----------------------------------------------------------
    def on_scalp(self, q):
        loc, n, _, _ = self.tree.find_nearest(Vector(q))
        return np.array(loc), np.array(n)

    def roots(self, count, keep, seed=1):
        """Evenly spread points on the scalp shell (golden spiral)."""
        i = np.arange(count) + 0.5
        y = 1 - 1.35 * i / count
        a = i * 2.399963 + seed
        r = np.sqrt(np.maximum(0, 1 - y * y))
        out = []
        for d in np.stack([r * np.sin(a), y, r * np.cos(a)], axis=1):
            hit = self.tree.ray_cast(Vector(self.centre + d * 0.4), Vector(-d))
            if hit[0] is None:
                continue
            q, n = np.array(hit[0]), np.array(hit[1])
            u = (q - self.centre) / [0.085, 0.095, 0.1]
            if keep(u):
                out.append((q, n, u))
        return out

    def lock(self, path, width, thick, tone=1.0, sides=5):
        """A flattened, tapering lock with strands running along it."""
        path = np.asarray(path, float)
        k = len(path)
        t = np.gradient(path, axis=0)
        t /= np.maximum(1e-9, np.linalg.norm(t, axis=1, keepdims=True))
        out = path - self.centre
        out /= np.linalg.norm(out, axis=1, keepdims=True)
        side = np.cross(t, out)
        side /= np.maximum(1e-9, np.linalg.norm(side, axis=1, keepdims=True))
        out = np.cross(side, t)
        s = np.linspace(0, 1, k)
        taper = np.minimum(1, 0.55 + 2.2 * s) * (1 - s ** 2.6) + 0.02
        rings = []
        for i in range(k):
            a = np.arange(sides + 1) * TAU / sides
            rings.append(path[i] + side[i] * (np.cos(a) * width * taper[i])[:, None] + out[i] * (np.sin(a) * thick * taper[i])[:, None])
        p = np.array(rings).reshape(-1, 3)
        c, f = sides + 1, []
        for j in range(k - 1):
            for i in range(sides):
                x = j * c + i
                f += [(x, x + 1, x + c + 1), (x, x + c + 1, x + c)]
        f = np.array(f)
        mid = np.repeat(path, c, 0)
        n = normals(p, f)
        if np.einsum('ij,ij->i', n, p - mid).sum() < 0:
            f, n = f[:, ::-1], -n
        first, inverse = weld(p)
        n = normals(p[first], inverse[f])[inverse]
        w = np.zeros((len(p), len(BONES)))
        w[:, B['Head']] = 1
        u = np.tile(np.arange(c) / sides, k)
        shade = tone * (0.72 + 0.36 * np.repeat(s, c)) * (0.9 + 0.12 * np.sin(np.tile(np.arange(c), k) * TAU / sides))
        return Mesh(p, f, w, np.c_[u, np.repeat(s, c)], n, np.repeat(shade[:, None], 3, 1), 0, STRAND)

    def comb(self, roots, flow, length, lift, width, thick, steps=6, wobble=0.0, seed=0):
        rng = np.random.default_rng(seed + 11)
        locks = []
        for q, n, u in roots:
            r = rng.random(4)
            size = length(u) * (0.85 + 0.3 * r[0])
            p, path = q - n * 0.002, []
            phase = r[1] * TAU
            for k in range(steps + 1):
                s = k / steps
                path.append(p)
                d = flow(u, s, r)
                base, normal = self.on_scalp(p)
                d = d - normal * (d @ normal) * 0.85
                d /= max(1e-9, np.linalg.norm(d))
                p = p + d * size / steps
                base, normal = self.on_scalp(p)
                height = lift(u, s) * (0.85 + 0.3 * r[2])
                if (p - base) @ normal < height or s < 0.6:
                    hang = p - base - normal * ((p - base) @ normal)
                    p = base + normal * height + hang
                if wobble:
                    side = np.cross(normal, d)
                    p = p + side * np.sin(phase + s * 7) * wobble
            locks.append(self.lock(path, width(u) * (0.8 + 0.4 * r[3]), thick(u), 0.88 + 0.24 * r[1]))
        return join(*locks)

    def cap(self, lift, tone=1.0):
        """The close-cropped layer under every cut."""
        m = self.scalp.copy()
        c = (m.p - self.centre) / [0.085, 0.095, 0.1]
        m.p = m.p + m.n * lift(c)[:, None]
        m.rgb[:] = tone
        first, inverse = weld(m.p)
        m.n = normals(m.p[first], inverse[m.f])[inverse]
        return m

    # --- the barber's list -------------------------------------------------
    def styles(self):
        top = lambda y: (lambda u: u[1] > y)
        const = lambda v: (lambda u, s=0: v)
        away = lambda u: np.array([u[0], 0, 0.0])
        out = {}
        # Short locks radiating from the whorl hide the parting at the crown.
        whorl = lambda size, lift, width: self.comb(self.roots(420, lambda u: np.hypot(u[0], (u[2] + 0.42)) < 0.42 and u[1] > 0.3, 2),
                                                    lambda u, s, r: np.array([u[0] + 0.7 * (r[1] - 0.5), -0.1, u[2] + 0.42 + 0.7 * (r[2] - 0.5)]),
                                                    lambda u: size, lambda u, s: lift * (0.45 + 0.6 * s), lambda u: width, lambda u: 0.006, 5, 0, 31)
        close = lambda k: self.cap(lambda c: k * step(0.1, 0.8, c[:, 1]))
        out['buzz'] = [self.cap(lambda c: np.zeros(len(c)))]
        out['crew'] = [close(0.004), self.comb(self.roots(150, top(0.42)), lambda u, s, r: np.array([0.35 * (r[1] - 0.5), 0.35, 1.0]),
                       lambda u: 0.024 + 0.008 * max(0, u[2]), lambda u, s: 0.005 + 0.012 * s, lambda u: 0.0085, lambda u: 0.005, 4)]
        out['fade'] = [close(0.003), self.comb(self.roots(130, lambda u: u[1] > 0.5), lambda u, s, r: np.array([0.5 * (r[1] - 0.5) + 0.25, 0.5 - 0.2 * s, 1.0]),
                       lambda u: 0.036 + 0.012 * max(0, u[2]), lambda u, s: 0.006 + 0.019 * s, lambda u: 0.0095, lambda u: 0.0062, 5, 0.0012, 3)]
        out['crop'] = [close(0.005), self.comb(self.roots(170, lambda u: u[1] > 0.12 - 0.25 * max(0, -u[2])),
                       lambda u, s, r: np.array([0.55 * (r[1] - 0.5) + 0.9 * u[0] * (u[1] < 0.55), -0.15 - 1.1 * (u[1] < 0.55), 1.0 if u[1] > 0.4 else 0.1]),
                       lambda u: 0.042 if u[1] > 0.4 else 0.03, lambda u, s: 0.005 + 0.0135 * np.sin(np.pi * min(1, s * 0.85)) * max(0.3, min(1, u[1] + 0.2)),
                       lambda u: 0.0115, lambda u: 0.0062, 6, 0.001, 5), whorl(0.036, 0.013, 0.0115)]
        out['fringe'] = [close(0.006), self.comb(self.roots(150, lambda u: u[1] > 0.0),
                         lambda u, s, r: np.array([0.3 * (r[1] - 0.5) + 1.0 * u[0] * (abs(u[0]) > 0.45), -0.35 - 0.9 * (abs(u[0]) > 0.6) - 1.2 * s * (u[2] > 0.3), 1.0 if abs(u[0]) < 0.7 else 0.15]) if u[2] > -0.45 else np.array([0.2 * (r[1] - 0.5), -1, -0.25]),
                         lambda u: 0.085 if u[2] > 0.0 and u[1] > 0.45 else 0.055, lambda u, s: 0.007 + 0.014 * np.sin(np.pi * min(1, 0.2 + 0.75 * s)), lambda u: 0.0135, lambda u: 0.0062, 7, 0.0012, 8), whorl(0.05, 0.017, 0.0135)]
        out['quiff'] = [close(0.004), self.comb(self.roots(120, lambda u: u[1] > 0.42),
                        lambda u, s, r: np.array([0.25 * (r[1] - 0.5) + 0.12, 1.1 * (1 - s) * max(0, u[2] + 0.35), -1.0 + 1.35 * max(0, u[2]) * (1 - s)]),
                        lambda u: 0.056 + 0.016 * max(0, u[2]), lambda u, s: 0.007 + (0.011 + 0.024 * max(0, u[2] + 0.1)) * np.sin(np.pi * min(1, 0.12 + 0.8 * s)), lambda u: 0.0125, lambda u: 0.0065, 7, 0.0008, 13)]
        out['slick'] = [close(0.004), self.comb(self.roots(150, lambda u: u[1] > 0.0 or u[2] < -0.3),
                        lambda u, s, r: np.array([0.12 * (r[1] - 0.5) - 0.15 * u[0], -0.35 - 0.5 * (u[1] < 0.4), -1.0]),
                        lambda u: 0.085 if u[1] > 0.3 else 0.05, lambda u, s: 0.006 + 0.0085 * np.sin(np.pi * min(1, 0.15 + 0.7 * s)), lambda u: 0.0125, lambda u: 0.0048, 7, 0.0006, 17)]
        out['waves'] = [close(0.006), self.comb(self.roots(150, lambda u: u[1] > -0.05),
                        lambda u, s, r: np.array([(1 if u[0] > 0.08 else -1) * (1.0 - 0.75 * s), -0.45 - 1.0 * s, 0.3 * (1 - s) if u[2] > 0.1 else -0.45 * (1 - s)]),
                        lambda u: 0.105 if u[1] > 0.45 else 0.075, lambda u, s: 0.009 + 0.017 * np.sin(np.pi * min(1, 0.2 + 0.62 * s)), lambda u: 0.0145, lambda u: 0.0075, 9, 0.0048, 21), whorl(0.06, 0.02, 0.014)]
        # Coils: every lock winds around its own root normal.
        rng = np.random.default_rng(4)
        coils = []
        for q, n, u in self.roots(215, lambda u: u[1] > -0.12 and not (u[2] > 0.55 and u[1] < 0.35)):
            a = np.cross(n, [0.1, 0.9, 0.3])
            a /= np.linalg.norm(a)
            b = np.cross(n, a)
            r0, ph, turns = 0.0058 + 0.0035 * rng.random(), rng.random() * TAU, 1.7
            high = 0.017 + 0.021 * max(0.15, min(1, u[1] + 0.35))
            path = [q + n * (0.001 + high * s) + (a * np.cos(ph + s * TAU * turns) + b * np.sin(ph + s * TAU * turns)) * r0 * min(1, 0.4 + 2 * s) for s in np.linspace(0, 1, 9)]
            coils.append(self.lock(path, 0.0088, 0.0066, 0.82 + 0.34 * rng.random(), 4))
        out['curls'] = [close(0.008), join(*coils)]
        # A soft rounded dome broken up by tight clumps.
        m = self.crown(-0.12, 0.5, 0, 10, 60, 26)
        d = m.p - self.centre
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        ring = np.r_[np.repeat(np.linspace(0, 1, 26), 60), 0]
        rise = 0.004 + 0.046 * np.sqrt(np.clip(1 - ring ** 7, 0, 1)) * (1 - 0.25 * step(0.2, 0.9, d[:, 2]))
        lump = value_noise(m.p, 0.012, 2) + 0.6 * value_noise(m.p, 0.007, 6)
        m.p = m.p + d * (rise + lump * 0.0036 * np.minimum(1, rise / 0.02))[:, None]
        m.n = normals(m.p, m.f)
        m.rgb[:] = (0.86 + 0.2 * lump)[:, None]
        m.uv = np.c_[(np.arctan2(d[:, 0], d[:, 2]) / TAU * 4) % 1, (d[:, 1] * 2) % 1]
        m.sheet = 1
        out['afro'] = [close(0.002), m]
        out['part'] = [self.fitted(self.load('Hair_SimpleParted'), 'm')]
        out['long'] = [self.fitted(self.load('Hair_Long'), 'f')]
        out['buns'] = [self.fitted(self.load('Hair_Buns'), 'f')]
        if self.body.sex == 'm':
            out['beard'] = [self.fitted(self.load('Hair_Beard'), 'm')]
        else:
            out.update(self.womens(whorl(0.05, 0.017, 0.0135)))
        return out

    # --- long hair -----------------------------------------------------------
    def fall(self, q, n, d, end, lift, gravity=0.3, steps=9, clear=0.034, split=0.0):
        """The line of a lock that leaves the scalp at q, falls and rests on what
        is below. `end` is the height of its tip. Long hair goes in front of the
        shoulder or behind it, by the sign of `split`."""
        d = np.asarray(d, float)
        d = d - n * (d @ n)
        d /= max(1e-9, np.linalg.norm(d))
        p, path, ds = q - n * 0.002, [q - n * 0.002], 0.016
        neck = self.nape
        for _ in range(60):
            if p[1] <= end:
                break
            to = np.array([0, -1.0, 0])
            if split and p[1] < neck + 0.075:
                to = np.array([-1.6 * np.sign(p[0]) * max(0, abs(p[0]) - 0.075) / 0.05, -1.0, 0.75 * split if abs(p[2] - self.centre[2]) < 0.1 else 0.0])
                to /= np.linalg.norm(to)
            d = d * (1 - gravity) + to * gravity
            d /= np.linalg.norm(d)
            p = p + d * ds
            loc, nn, _, _ = self.skin.find_nearest(Vector(p))
            loc, nn = np.array(loc), np.array(nn)
            want = lift + (clear - lift) * step(neck + 0.02, neck - 0.035, loc[1])
            if (p - loc) @ nn < want:
                p = loc + nn * want
            path.append(p)
        path = np.array(path)
        t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
        s = np.linspace(0, 1, steps + 1)
        return np.stack([np.interp(s * t[-1], t, path[:, i]) for i in range(3)], 1)

    def cloak(self, end, part=0.0, face=0.86, lift=0.014, locks=22, across=4, rows=13, seed=0, ragged=0.022, tuck=0.0, wave=0.0, curl=0.12, split=None):
        """Hair parted on the top that falls around the face and the neck, as one
        body with a groove between its locks. `face` is half the opening in front.
        With `split` the part before that angle falls in front of the shoulders."""
        if split:
            share = lambda a, b: max(3, round(locks * (b - a) / (TAU - 2 * face)))
            how = dict(end=end, part=part, lift=lift, across=across, rows=rows, ragged=ragged, tuck=tuck, wave=wave, curl=curl)
            return join(self.lappet(face, split, share(face, split), seed=seed, split=1.0, **how),
                        self.lappet(split - 0.06, TAU - split + 0.06, share(split, TAU - split), seed=seed + 1, split=-0.7, **how),
                        self.lappet(TAU - split, TAU - face, share(face, split), seed=seed + 2, split=1.0, **how))
        return self.lappet(face, TAU - face, locks, end, part, lift, across, rows, seed, ragged, tuck, wave, curl)

    def lappet(self, first, last, locks, end, part, lift, across, rows, seed, ragged, tuck, wave, curl, split=0.0):
        rng = np.random.default_rng(seed + 40)
        count = locks * across + 1
        longer, tone, puff = rng.random(locks + 1), rng.random(locks + 1), rng.random(locks + 1)
        lo, hi = self.lo[2], self.hi[2]
        angle = np.linspace(first, last, count)
        base = []
        for a in angle:
            side = 1 if a < np.pi else -1
            turn = min(a, TAU - a)
            # Near the face the hair starts at the front of the parting, further back at the crown.
            z = hi - 0.024 + (lo + 0.075 - hi) * step(0.86, 2.0, turn)
            hit = self.tree.ray_cast(Vector((part * 0.085 + side * 0.0015, 3, z)), Vector((0, -1, 0)))
            d = [side * max(0.25, np.sin(turn)) if turn < 2.9 else np.sin(a), -0.1, np.cos(a) * (1 if turn > 1.6 else 0.35)]
            base.append(self.fall(np.array(hit[0]), np.array(hit[1]), d, end(turn) if callable(end) else end, lift, steps=rows - 1, split=split))
        base = np.array(base)
        # The ears and the shoulders must not show through as dents.
        for _ in range(8):
            base[1:-1] = base[1:-1] * 0.5 + (base[:-2] + base[2:]) * 0.25
        s = np.linspace(0, 1, rows)
        outer, inner, shade, uv = [], [], [], []
        for i, path in enumerate(base):
            k, f = min(locks - 1, i // across), (i % across) / across if i < count - 1 else 1.0
            groove = np.sin(np.pi * f)
            size = np.linalg.norm(np.diff(path, axis=0), axis=1).sum()
            out = path - self.centre
            out[:, 1] *= 0.35
            out /= np.linalg.norm(out, axis=1, keepdims=True)
            side = np.cross(out, [0, 1, 0])
            path = path + out * ((0.0048 * groove + 0.005 * (puff[k] - 0.5)) * np.sin(np.pi * np.clip(0.06 + s * 0.9, 0, 1)))[:, None]
            path[:, 1] += (ragged * (0.5 - longer[k]) - ragged * 0.55 * groove) * s ** 3
            path -= out * (tuck * np.clip((s - 0.6) / 0.4, 0, 1) ** 2)[:, None]
            if wave:
                turn, grow = s * size / curl * TAU + k * 2.1, np.clip((s - 0.2) / 0.4, 0, 1)
                path = path + (side * np.sin(turn)[:, None] + out * (np.cos(turn) * 0.7 + 0.5)[:, None]) * (wave * grow)[:, None]
            outer.append(path)
            inner.append(path - out * (0.004 + 0.005 * np.sin(np.pi * np.clip(s * 1.1, 0, 1)))[:, None])
            shade.append((0.8 + 0.2 * s) * (0.78 + 0.24 * groove) * (0.94 + 0.12 * tone[k]))
            uv.append(np.c_[np.full(rows, 0.12 + 0.76 * (f if k % 2 else 1 - f)), s])
        return self.sheet_of(np.array(outer), np.array(inner), np.array(shade), np.array(uv))

    def sheet_of(self, outer, inner, shade, uv):
        """Two faces of a sheet of hair, closed along its tips and its sides."""
        c, r = outer.shape[:2]
        p = np.vstack([outer.reshape(-1, 3), inner.reshape(-1, 3)])
        at = lambda i, j, k=0: k * c * r + i * r + j
        f = []
        for i in range(c - 1):
            for j in range(r - 1):
                a, b, d, e = at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)
                f += [(a, b, d), (a, d, e)]
                a, b, d, e = at(i, j, 1), at(i + 1, j, 1), at(i + 1, j + 1, 1), at(i, j + 1, 1)
                f += [(a, d, b), (a, e, d)]
            a, b, d, e = at(i, r - 1), at(i + 1, r - 1), at(i + 1, r - 1, 1), at(i, r - 1, 1)
            f += [(a, b, d), (a, d, e)]
        for i, flip in ((0, False), (c - 1, True)):
            for j in range(r - 1):
                a, b, d, e = at(i, j), at(i, j + 1), at(i, j + 1, 1), at(i, j, 1)
                f += [(a, d, b), (a, e, d)] if flip else [(a, b, d), (a, d, e)]
        f = np.array(f)
        n = normals(p, f)
        if np.einsum('ij,ij->i', n[: c * r], outer.reshape(-1, 3) - inner.reshape(-1, 3)).sum() < 0:
            f, n = f[:, ::-1], -n
        w = np.zeros((len(p), len(BONES)))
        w[:, B['Head']] = 1
        tone = np.r_[shade.reshape(-1), shade.reshape(-1) * 0.55]
        return Mesh(p, f, w, np.vstack([uv.reshape(-1, 2)] * 2), n, np.repeat(tone[:, None], 3, 1), 0, STRAND)

    def fringe(self, end, half=0.62, locks=9, across=4, rows=7, sweep=0.0, seed=0):
        """Straight hair over the forehead."""
        rng = np.random.default_rng(seed + 70)
        longer, count = rng.random(locks + 1), locks * across + 1
        outer, inner, shade, uv = [], [], [], []
        for i in range(count):
            t = i / (count - 1) * 2 - 1
            k, f = min(locks - 1, i // across), (i % across) / across if i < count - 1 else 1.0
            groove = np.sin(np.pi * f)
            hit = self.tree.ray_cast(Vector((t * 0.05, 3, self.hi[2] - 0.052 - 0.012 * t * t)), Vector((0, -1, 0)))
            q, n = np.array(hit[0]), np.array(hit[1])
            path = self.fall(q, n, [t * half + sweep, -0.08, 1.0], end + 0.012 * (0.5 - longer[k]) - 0.008 * groove - 0.012 * t * t, 0.0155 + 0.0035 * groove, 0.2, steps=rows - 1)
            s = np.linspace(0, 1, rows)
            outer.append(path)
            inner.append(path - [0, 0, 1] * (0.0025 + 0.004 * np.sin(np.pi * s))[:, None])
            shade.append((0.8 + 0.2 * s) * (0.8 + 0.24 * groove))
            uv.append(np.c_[np.full(rows, 0.12 + 0.76 * (f if k % 2 else 1 - f)), s])
        return self.sheet_of(np.array(outer), np.array(inner), np.array(shade), np.array(uv))

    def combed(self, tie, locks=20, across=4, rows=9, lift=0.006, part=None, seed=0):
        """Hair combed flat over the scalp towards one point."""
        rng = np.random.default_rng(seed + 90)
        base, normal = self.on_scalp(tie)
        a = np.cross(normal, [0.0, 0.2, 1.0])
        a /= np.linalg.norm(a)
        b = np.cross(normal, a)
        count, tones = locks * across, rng.random(locks)
        ways = []
        for i in range(count):
            angle = i / count * TAU
            p, d, path, ns = base, a * np.cos(angle) + b * np.sin(angle), [base], [normal]
            for _ in range(110):
                p = p + d * 0.0035
                loc, n = self.on_scalp(p)
                # Over the hairline, or on the other side of the parting
                if np.linalg.norm(p - loc - n * ((p - loc) @ n)) > 0.002 or (part is not None and (loc[0] - part) * np.sign(tie[0]) < 0.0008):
                    break
                d = d - n * (d @ n)
                d /= max(1e-9, np.linalg.norm(d))
                p = loc
                path.append(loc)
                ns.append(n)
            ways.append((np.array(path), np.array(ns)))
        # The hairline has corners at the temples. Neighbours end at similar distances.
        reach = np.array([len(path) for path, _ in ways], float)
        for _ in range(count):
            reach = np.minimum(reach, np.minimum(np.roll(reach, 1), np.roll(reach, -1)) + 2.2)
        outer, inner, shade, uv = [], [], [], []
        for i in range(count + 1):
            k, f = (i % count) // across, (i % across) / across
            groove = np.sin(np.pi * f)
            path, ns = (v[: max(4, int(reach[i % count]))] for v in ways[i % count])
            t = np.linspace(0, 1, len(path))
            s = np.linspace(0, 1, rows)
            q = np.stack([np.interp(s, t, path[:, c]) for c in range(3)], 1)
            n = np.stack([np.interp(s, t, ns[:, c]) for c in range(3)], 1)
            n /= np.linalg.norm(n, axis=1, keepdims=True)
            high = lift * (1 - s ** 6) + 0.0004 + 0.0022 * groove * np.sin(np.pi * np.clip(0.12 + s * 0.85, 0, 1))
            outer.append(q + n * high[:, None])
            inner.append(q - n * 0.002)
            shade.append((1.0 - 0.12 * s) * (0.78 + 0.26 * groove) * (0.95 + 0.1 * tones[k]))
            uv.append(np.c_[np.full(rows, 0.12 + 0.76 * (f if k % 2 else 1 - f)), 1 - s])
        outer, inner = np.array(outer), np.array(inner)
        m = self.sheet_of(outer, inner, np.array(shade), np.array(uv))
        # Only the outer face shows.
        keep = (m.f < outer.shape[0] * rows).all(1)
        m.f = m.f[keep]
        return m.compact()

    def tail(self, path, radius, locks=7, sides=28, twist=0.5):
        """A thick bundle with grooves between its locks and an open end."""
        path = np.asarray(path, float)
        k = len(path)
        t = np.gradient(path, axis=0)
        t /= np.linalg.norm(t, axis=1, keepdims=True)
        side = np.tile([1.0, 0, 0], (k, 1))
        side -= t * np.einsum('ij,ij->i', side, t)[:, None]
        side /= np.linalg.norm(side, axis=1, keepdims=True)
        up = np.cross(t, side)
        s = np.linspace(0, 1, k)
        grow = np.interp(s, [0, 0.1, 0.35, 0.7, 0.92, 1], [0.52, 0.72, 1, 0.92, 0.56, 0.12])
        a = np.arange(sides + 1) * TAU / sides
        rings, tone = [], []
        for i in range(k):
            wave = np.cos(locks * (a + twist * s[i]))
            r = radius * grow[i] * (1 + 0.13 * wave)
            drop = -0.02 * s[i] ** 4 * (0.5 + 0.5 * wave)
            rings.append(path[i] + side[i] * (np.cos(a) * r * 1.12)[:, None] + up[i] * (np.sin(a) * r * 0.9)[:, None] + np.array([0, 1, 0]) * drop[:, None])
            tone.append((0.84 + 0.16 * s[i]) * (0.9 + 0.13 * wave))
        c, f = sides + 1, []
        p = np.array(rings).reshape(-1, 3)
        for j in range(k - 1):
            for i in range(sides):
                x = j * c + i
                f += [(x, x + 1, x + c + 1), (x, x + c + 1, x + c)]
        f = np.array(f)
        n = normals(p, f)
        if np.einsum('ij,ij->i', n, p - np.repeat(path, c, 0)).sum() < 0:
            f = f[:, ::-1]
        first, inverse = weld(p)
        n = normals(p[first], inverse[f])[inverse]
        w = np.zeros((len(p), len(BONES)))
        w[:, B['Head']] = 1
        across = np.abs(((np.tile(a, k) * locks / TAU) % 1) * 2 - 1) * 0.76 + 0.12
        return Mesh(p, f, w, np.c_[across, np.repeat(s, c)], n, np.repeat(np.array(tone).reshape(-1)[:, None], 3, 1), 0, STRAND)

    def ring(self, at, axis, r, thick, rgb=(0.05, 0.05, 0.06)):
        """The band that holds a ponytail."""
        axis = np.asarray(axis, float) / np.linalg.norm(axis)
        a = np.cross(axis, [0.2, 0.3, 0.9])
        a /= np.linalg.norm(a)
        b = np.cross(axis, a)
        n, m = 14, 6
        p = np.array([at + (a * np.cos(i * TAU / n) + b * np.sin(i * TAU / n)) * (r + thick * np.cos(j * TAU / m)) + axis * thick * 1.5 * np.sin(j * TAU / m) for i in range(n) for j in range(m)])
        f = []
        for i in range(n):
            for j in range(m):
                x, y, z, v = i * m + j, i * m + (j + 1) % m, ((i + 1) % n) * m + j, ((i + 1) % n) * m + (j + 1) % m
                f += [(x, y, v), (x, v, z)]
        f = np.array(f)
        mid = np.repeat(np.array([at + (a * np.cos(i * TAU / n) + b * np.sin(i * TAU / n)) * r for i in range(n)]), m, 0)
        if np.einsum('ij,ij->i', normals(p, f), p - mid).sum() < 0:
            f = f[:, ::-1]
        w = np.zeros((len(p), len(BONES)))
        w[:, B['Head']] = 1
        return Mesh(p, f, w, n=normals(p, f), rgb=rgb, slot=1, finish=5)

    def braid(self, path, size, tail=0.05):
        """Three strands crossing over each other along a path."""
        path = np.asarray(path, float)
        t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
        k = 34
        s = np.linspace(0, 1, k)
        c = np.stack([np.interp(s * t[-1], t, path[:, i]) for i in range(3)], 1)
        d = np.gradient(c, axis=0)
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        out = c - self.centre * [1, 0, 1] - np.array([0, 1, 0]) * c
        out -= d * np.einsum('ij,ij->i', out, d)[:, None]
        out /= np.linalg.norm(out, axis=1, keepdims=True)
        side = np.cross(d, out)
        grow = size * (1 - 0.35 * s)
        strands = []
        for i in range(3):
            a = s * t[-1] / 0.052 * TAU + i * TAU / 3
            p = c + side * (np.sin(a) * grow * 0.85)[:, None] + out * (np.sin(2 * a) * grow * 0.42)[:, None]
            strands.append(self.rope(p, grow * 0.72, 0.9 + 0.08 * i))
        for i in range(5):
            a = i * TAU / 5
            p = [c[-1] + d[-1] * tail * j / 4 + (side[-1] * np.cos(a) + out[-1] * np.sin(a)) * size * 0.35 * np.sin(np.pi * (0.2 + 0.7 * j / 4)) for j in range(5)]
            strands.append(self.lock(p, size * 0.5, size * 0.34, 0.95, 4))
        return join(*strands, self.ring(c[-1], d[-1], size * 0.5, size * 0.2))

    def rope(self, path, radius, tone=1.0, sides=6):
        """A strand of even thickness, unlike the tapering lock."""
        k = len(path)
        t = np.gradient(path, axis=0)
        t /= np.maximum(1e-9, np.linalg.norm(t, axis=1, keepdims=True))
        out = path - self.centre
        out -= t * np.einsum('ij,ij->i', out, t)[:, None]
        out /= np.linalg.norm(out, axis=1, keepdims=True)
        side = np.cross(t, out)
        a = np.arange(sides + 1) * TAU / sides
        r = np.broadcast_to(radius, (k,))
        p = (path[:, None] + (side[:, None] * np.cos(a)[None, :, None] + out[:, None] * np.sin(a)[None, :, None] * 0.8) * r[:, None, None]).reshape(-1, 3)
        c, f = sides + 1, []
        for j in range(k - 1):
            for i in range(sides):
                x = j * c + i
                f += [(x, x + 1, x + c + 1), (x, x + c + 1, x + c)]
        f = np.array(f)
        n = normals(p, f)
        if np.einsum('ij,ij->i', n, p - np.repeat(path, c, 0)).sum() < 0:
            f = f[:, ::-1]
        first, inverse = weld(p)
        n = normals(p[first], inverse[f])[inverse]
        w = np.zeros((len(p), len(BONES)))
        w[:, B['Head']] = 1
        length = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
        shade = tone * (0.86 + 0.2 * np.tile(np.sin(a), k))
        return Mesh(p, f, w, np.c_[np.tile(np.arange(c) / sides, k), np.repeat(length / 0.12, c) % 1], n, np.repeat(shade[:, None], 3, 1), 0, STRAND)

    def bun(self, at, axis, r):
        """Locks wound around a knot."""
        axis = np.asarray(axis, float) / np.linalg.norm(axis)
        a = np.cross(axis, [1, 0, 0])
        a /= np.linalg.norm(a)
        b = np.cross(axis, a)
        rng = np.random.default_rng(12)
        out = []
        for j, (h, k, wide) in enumerate([(0.12, 1.0, 0.5), (0.55, 0.98, 0.5), (0.95, 0.72, 0.46), (1.22, 0.36, 0.4)]):
            for i in range(3):
                start, n = i * TAU / 3 + j * 0.8, 13
                s = np.linspace(0, 1, n)
                angle = start + s * TAU * 0.52
                p = at + axis * (r * (h + 0.16 * (s - 0.5)))[:, None] + (a * np.cos(angle)[:, None] + b * np.sin(angle)[:, None]) * r * k * 0.74
                out.append(self.rope(p, r * wide * 0.72 * (0.55 + 0.45 * np.sin(np.pi * s)), 0.86 + 0.2 * rng.random()))
        core = [self.rope(np.array([at + axis * r * h for h in (0, 0.4, 0.8, 1.15)]), r * np.array([0.55, 0.8, 0.75, 0.3]), 0.7, 8)]
        return join(*out, *core)

    def hanging(self, start, d, end, pull=0.24, clear=0.036, aim=(0, -1, 0)):
        """The middle line of a ponytail or a braid."""
        p, d, path = np.asarray(start, float), np.asarray(d, float), []
        for _ in range(60):
            path.append(p)
            if p[1] < end:
                break
            to = np.asarray(aim(p) if callable(aim) else aim, float)
            d = d / np.linalg.norm(d) * (1 - pull) + to / np.linalg.norm(to) * pull
            p = p + d / np.linalg.norm(d) * 0.012
            loc, nn, _, _ = self.skin.find_nearest(Vector(p))
            loc, nn = np.array(loc), np.array(nn)
            if (p - loc) @ nn < clear:
                p = loc + nn * clear
        path = np.array(path)
        for _ in range(4):
            path[1:-1] = path[1:-1] * 0.5 + (path[:-2] + path[2:]) * 0.25
        return path

    def womens(self, whorl=None):
        """Cuts that only fit the second body."""
        out, hi, lo = {}, self.hi, self.lo
        close = lambda k: self.cap(lambda c: k * step(0.1, 0.8, c[:, 1]))
        neck, brow, back = self.nape, hi[1] - 0.086, self.centre[2]
        # A bob is longer towards the face, long hair towards the back.
        out['bob'] = [close(0.004), self.cloak(lambda a: neck + 0.05 - 0.022 * step(2.4, 0.9, a), 0.2, 0.98, 0.017, tuck=0.02, ragged=0.01, rows=11)]
        out['wavy'] = [close(0.004), self.cloak(lambda a: neck - 0.13 + 0.04 * step(2.2, 0.8, a), -0.22, 0.95, 0.018, locks=20, across=3, rows=18, wave=0.0085, seed=1, split=1.75)]
        out['bangs'] = [close(0.004), self.cloak(lambda a: neck - 0.15 + 0.03 * step(2.2, 0.8, a), 0.0, 0.95, 0.015, seed=2, ragged=0.012, split=1.75), self.fringe(brow)]
        tie = np.array([0, hi[1] - 0.05, lo[2] + 0.002])
        path = self.hanging(tie + [0, 0.0, 0.004], [0, 0.3, -1], neck - 0.05, 0.22, 0.046)
        i = np.linspace(0, len(path) - 1, 14)
        path = np.stack([np.interp(i, np.arange(len(path)), path[:, c]) for c in range(3)], 1)
        out['pony'] = [close(0.001), self.combed(tie), self.tail(path, 0.03), self.ring(tie + [0, 0.002, -0.0085], [0, 0.3, -1], 0.0195, 0.0062)]
        top = np.array([0, hi[1] - 0.012, back - 0.05])
        out['bun'] = [close(0.001), self.combed(top, seed=1), self.bun(top + [0, 0.004, -0.004], [0, 1, -0.75], 0.038)]
        parts = [close(0.001)]
        for s in (-1, 1):
            at, n = self.on_scalp([s * 0.066, lo[1] + 0.02, back - 0.045])
            at = at + n * 0.004
            parts.append(self.combed(at, 12, part=0.0, seed=3 + s))
            forward = lambda p, s=s: [s * 0.55, -0.55, 1.1] if p[2] < back + 0.012 else [s * 0.05, -1, 0.1]
            parts.append(self.braid(self.hanging(at, [s * 0.8, -1.0, 0], neck - 0.17, 0.34, 0.036, forward), 0.0165))
        out['braids'] = parts
        out['pixie'] = [close(0.006), self.comb(self.roots(140, lambda u: u[1] > -0.1 and not (u[2] > 0.62 and u[1] < 0.3)),
                        lambda u, s, r: np.array([0.95 - 0.5 * s + 0.2 * (r[1] - 0.5), -0.15 - 0.7 * s, 0.75]) if u[2] > 0.05 and u[1] > 0.35
                        else np.array([0.7 * u[0], -1.0, 0.35 * (u[2] > -0.2) - 0.3 * (u[2] < -0.2)]),
                        lambda u: 0.084 if u[2] > 0.05 and u[1] > 0.35 else 0.056, lambda u, s: 0.007 + 0.013 * np.sin(np.pi * min(1, 0.18 + 0.72 * s)), lambda u: 0.0158, lambda u: 0.0066, 5, 0.0008, 25)] + ([whorl] if whorl else [])
        return out

    def crown(self, low, tilt, lift, finish, columns=40, rows=11):
        """A smooth dome measured on the skull, open below."""
        skull = BVHTree.FromPolygons(self.skull.p.tolist(), self.skull.f.tolist())
        az = np.arange(columns) * TAU / columns
        r = np.zeros((rows, columns))
        d = np.zeros((rows, columns, 3))
        for i, a in enumerate(az):
            end = np.arccos(np.clip(low + tilt * np.cos(a), -1, 1))
            for j in range(rows):
                t = 0.02 + (end - 0.02) * j / (rows - 1)
                d[j, i] = [np.sin(t) * np.sin(a), np.cos(t), np.sin(t) * np.cos(a)]
                hits = [q.ray_cast(Vector(self.centre + d[j, i] * 0.4), Vector(-d[j, i])) for q in (skull, self.tree)]
                r[j, i] = max([0.4 - h[3] for h in hits if h[0] is not None and h[3] < 0.35] or [0.09])
        r = np.minimum(r, np.median(r) * 1.28)
        for _ in range(5):
            r = np.maximum(r, (np.roll(r, 1, 1) + np.roll(r, -1, 1)) / 2)
        for _ in range(3):
            r = r * 0.5 + (np.roll(r, 1, 1) + np.roll(r, -1, 1)) * 0.25
        p = (self.centre + d * (r + lift)[..., None]).reshape(-1, 3)
        p = np.vstack([p, p[:columns].mean(0) + [0, 0.0005, 0]])
        f = []
        for j in range(rows - 1):
            for i in range(columns):
                a, b = j * columns + i, j * columns + (i + 1) % columns
                f += [(a, a + columns, b + columns), (a, b + columns, b)]
        f += [(len(p) - 1, i, (i + 1) % columns) for i in range(columns)]
        f = np.array(f)
        if np.einsum('ij,ij->i', normals(p, f), p - self.centre).sum() < 0:
            f = f[:, ::-1]
        w = np.zeros((len(p), len(BONES)))
        w[:, B['Head']] = 1
        return Mesh(p, f, w, finish=finish)

    # --- hats --------------------------------------------------------------
    def hats(self):
        """Close hats share the scalp shell, so they fit both heads."""
        out = {}
        beanie = self.crown(-0.08, 0.3, 0.012, 1, 48, 14)
        cb = beanie.p - self.centre
        ribs = np.arctan2(cb[:, 0], cb[:, 2])
        fold = np.r_[np.repeat(step(9.4, 10.2, np.arange(14.0)), 48), 0]
        beanie.p += normals(beanie.p, beanie.f) * (0.0055 * fold)[:, None]
        beanie.rgb *= (0.9 + 0.1 * np.cos(ribs * 24) - 0.12 * fold)[:, None]
        out['beanie'] = hem(beanie, 0.01, 0.009)
        cap = self.crown(0.12, 0.12, 0.011, 4)
        lip = cap.p[10 * 40:11 * 40]
        ahead = lip[:, 2].max() - self.centre[2]
        wide = np.abs(lip[:, 0]).max()
        level = lip[lip[:, 2].argmax()][1] - self.centre[1]
        rows, w = [], np.zeros(len(BONES))
        w[B['Head']] = 1
        edge = self.centre + [0, level + 0.004, 0]
        for t in np.linspace(0, 1, 6):
            row = []
            for a in np.linspace(-1.02, 1.02, 15):
                k = np.cos(a / 1.02 * np.pi / 2) ** 0.55
                x, z = np.sin(a) * wide * 1.0, np.cos(a) * (ahead - 0.003)
                row.append(edge + [x, 0.004 - 0.024 * t - 0.012 * (a / 1.02) ** 2, z + 0.082 * t * k])
            rows.append(row)
        g = np.array(rows)
        f = []
        for j in range(5):
            for i in range(14):
                x = j * 15 + i
                f += [(x, x + 15, x + 16), (x, x + 16, x + 1)]
        f = np.array(f)
        if normals(g.reshape(-1, 3), f)[:, 1].sum() < 0:
            f = f[:, ::-1]
        up = Mesh(g.reshape(-1, 3), f, np.tile(w, (90, 1)), rgb=(0.8,) * 3, finish=4)
        down = Mesh(g.reshape(-1, 3) - [0, 0.0035, 0], f[:, ::-1], np.tile(w, (90, 1)), rgb=(0.45,) * 3, finish=4)
        out['cap'] = join(hem(cap, 0.01, 0.006), up, down)
        return out
