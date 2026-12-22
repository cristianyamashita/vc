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
