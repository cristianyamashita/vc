"""Swimwear, and the skin it leaves uncovered.

Each cut is a function that is positive under the cloth. The cloth and the skin
around it come from the same function, so they always meet. Only skin outside
the cloth is exported.
"""
import numpy as np
from mathutils import Vector
from rig import B
from meshes import Mesh, boundary, clip, normals, smooth, step
from wardrobe import CREAM, JERSEY, NYLON, loops, subdivide, tidy

MARGIN = 0.012  # skin that goes on under the edge of the cloth


class Swimwear:
    def __init__(self, tailor):
        self.t, self.sex = tailor, tailor.sex
        p, w = tailor.solid.p, tailor.solid.w
        self.solid = subdivide(tailor.solid)
        # Lowest point between the legs
        self.fork = p[(np.abs(p[:, 0]) < 0.006) & (w[:, tailor.arm_ids].sum(1) < 0.1)][:, 1].min()
        chest = (p[:, 0] > 0.02) & (p[:, 1] > tailor.waist + 0.15) & (p[:, 1] < tailor.neck - 0.1) & (w[:, tailor.arm_ids].sum(1) < 0.1)
        self.apex = p[chest][p[chest][:, 2].argmax()]

    # --- cuts ----------------------------------------------------------------
    def briefs(self, p, top=0.05):
        """Full at the back, with a leg line that rises to the hip."""
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
        hip, low = self.t.hip, self.fork - 0.009
        front = low + (hip + 0.018 - low) * np.clip((x - 0.03) / 0.13, 0, 1) ** 0.62
        back = low + (hip + 0.018 - low) * np.clip((x - 0.05) / 0.12, 0, 1) ** 2.4
        line = back + (front - back) * step(-0.075, 0.0, z)
        waist = hip + top + 0.014 * step(0.05, 0.15, x)
        return np.minimum(y - line, waist - y)

    def bikini(self, p):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
        ax, ay, _ = self.apex
        u, v = x - ax, y - ay
        # A rounded triangle: wide below and narrow where the strap starts
        wide = np.interp(v, [-0.058, -0.03, 0.02, 0.08], [0.05, 0.066, 0.056, 0.012])
        cup = np.minimum(np.minimum(wide - np.abs(u), 0.08 - v), v + 0.056)
        cup = np.where(z > 0, cup, -0.05)
        band = 0.0105 - np.abs(v + 0.049)
        return np.maximum(np.maximum(cup, band), self.briefs(p))

    def edge(self, p):
        """Upper edge of the one-piece: a scoop at the front and a low back."""
        x, z = np.abs(p[:, 0]), p[:, 2]
        ay = self.apex[1]
        front = ay + np.interp(x, [0, 0.03, 0.08, 0.1, 0.135], [0.026, 0.034, 0.078, 0.074, 0.03])
        back = ay + np.interp(x, [0, 0.03, 0.075, 0.1, 0.135], [-0.13, -0.115, -0.045, -0.03, 0.01])
        return back + (front - back) * step(-0.045, 0.0, z)

    def onepiece(self, p):
        return np.minimum(self.briefs(p, 1), self.edge(p) - p[:, 1])

    def trunks(self, p):
        return np.minimum(self.t.hip + 0.06 - p[:, 1], p[:, 1] - self.hem - 0.05)

    # --- cloth -----------------------------------------------------------------
    def fitted(self, cut, ease=0.0034, relax=5, finish=NYLON):
        """Stretch cloth that follows the body."""
        near = clip(self.solid, cut(self.solid.p) + 0.03)
        m = subdivide(near)
        edge = np.unique(boundary(m.f))
        skin = smooth(m.p, m.f, 2, 0.5, pin=edge)
        n = normals(skin, m.f)
        p = smooth(skin, m.f, relax, 0.5, pin=edge)
        gap = np.einsum('ij,ij->i', p - skin, n)
        m.p = p + n * np.maximum(0, ease - gap)[:, None]
        outline = clip(Mesh(skin, m.f, m.w), cut(skin))
        m = clip(m, cut(skin))
        m.finish[:] = finish
        # A binding covers every edge, so nothing has to be folded under it.
        m = tidy(m)
        m.bound = True
        return m, [self.binding(outline.p[ring]) for ring in loops(outline.f) if len(ring) > 20]

    def binding(self, p, width=0.0075, every=0.012):
        """The elastic sewn over an edge."""
        p = np.vstack([p, p[:1]])
        way = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        n = int(way[-1] / every)
        q = np.stack([np.interp(np.arange(n) * way[-1] / n, way, p[:, i]) for i in range(3)], 1)
        for _ in range(3):
            q = q * 0.5 + (np.roll(q, 1, 0) + np.roll(q, -1, 0)) * 0.25
        q = np.vstack([q, q[:2]])
        return self.t.line(self.t.solid, self.t.tree(self.t.solid), q, width, lift=0.0055, rgb=(0.84,) * 3, finish=NYLON)

    def over_shoulder(self, front, back, count=26):
        """Points on the body from the chest to the back, over one shoulder."""
        tree = self.t.tree(self.t.solid)
        c = np.array([0, self.apex[1] + 0.015, -0.03])
        front, back = ([x, y, tree.ray_cast(Vector((x, y, s)), Vector((0, 0, -s)))[0].z] for (x, y), s in ((front, 1), (back, -1)))
        a0, a1 = (np.arctan2(q[1] - c[1], q[2] - c[2]) for q in (front, back))
        a1 += (a1 < 0) * 2 * np.pi
        out = []
        for t in np.linspace(0, 1, count):
            a = a0 + (a1 - a0) * t
            # They lie halfway along the shoulder, clear of the neck.
            x = front[0] + (back[0] - front[0]) * t + 0.026 * np.sin(np.pi * t)
            way = np.array([0, np.sin(a), np.cos(a)])
            hit = tree.ray_cast(Vector(c + way * 0.6 + [x, 0, 0]), Vector(-way))[0]
            if hit is not None:
                out.append(np.array(hit))
        q = np.array(out)
        for _ in range(4):
            q[1:-1] = q[1:-1] * 0.5 + (q[:-2] + q[2:]) * 0.25
        return q

    def straps(self, front, back, width, rgb=(1, 1, 1)):
        t, out = self.t, []
        skin = t.solid
        tree = t.tree(skin)
        for s in (-1, 1):
            path = self.over_shoulder(front, back) * [s, 1, 1]
            out.append(t.line(skin, tree, path, width, lift=0.0042, rgb=rgb, finish=NYLON))
        return out

    def pieces(self):
        t, out = self.t, {}
        if self.sex == 'm':
            self.hem = t.knee + 0.105
            full = lambda y: np.interp(y, [self.hem, self.hem + 0.1, t.crotch], [0.093, 0.09, 0.08])
            waist = t.hip + 0.062
            ease = lambda p, w: 0.0045 + 0.005 * step(waist, waist - 0.07, p[:, 1])

            def field(p, w):
                hand = w[:, t.arm_ids].sum(1)
                return np.minimum(np.minimum(waist - p[:, 1], p[:, 1] - self.hem), 0.3 - hand)
            trunks = t.shell(field, ease, 7, lambda p, w: t.leg(p, w, full), t.leg_folds(0.0046, self.hem, 0.35), NYLON)
            tree = t.tree(trunks)
            stripes = t.seam(trunks, tree, t.hip + 0.02, self.hem + 0.022, CREAM, 0.022, 0.0036, 1, finish=NYLON)
            # The inside of the legs shows when somebody sits down.
            inner = clip(trunks.copy(), self.hem + 0.15 - trunks.p[:, 1])
            inner.p = inner.p - normals(inner.p, inner.f) * 0.0025
            inner.f, inner.n, inner.bound = inner.f[:, ::-1], None, True
            inner.rgb *= 0.5
            hems = [t.band(trunks, 1, self.hem + 0.02, self.hem + 0.003, 0.0026, side=q, wrap=0.006, rgb=(0.8,) * 3) for q in (-1, 1)]
            # A cord tied at the front
            cords = []
            for q in (-1, 1):
                hang = [(q * (0.005 + 0.018 * k), t.hip + 0.04 - 0.075 * k) for k in np.linspace(0, 1, 6)]
                cords.append(t.line(trunks, tree, t.on_front(trunks, tree, hang), 0.0058, lift=0.0072, rgb=CREAM, slot=1, finish=JERSEY))
                a = np.linspace(0.15, np.pi * 0.95, 8)
                loop = [(q * (0.004 + 0.026 * np.sin(k)), t.hip + 0.04 + 0.013 * np.sin(k) * np.cos(k)) for k in a]
                cords.append(t.line(trunks, tree, t.on_front(trunks, tree, loop), 0.0052, lift=0.0082, rgb=CREAM, slot=1, finish=JERSEY))
            pocket = []
            for q in (-1, 1):
                path = [(q * (0.074 + 0.042 * k), t.hip + 0.018 - 0.068 * k ** 1.6) for k in np.linspace(0, 1, 6)]
                pocket.append(t.line(trunks, tree, t.on_front(trunks, tree, path), 0.005, lift=0.0022, rgb=(0.55,) * 3))
            out['trunks'] = [trunks, inner, t.waistband(trunks, 0.036, (0.84,) * 3), *stripes, *hems, *cords, *pocket]
            return out

        ax, ay, _ = self.apex
        # Bikini: triangle cups on a band, and briefs
        bikini, edges = self.fitted(self.bikini)
        skin = t.solid
        tree = t.tree(skin)
        straps = self.straps((ax + 0.002, ay + 0.075), (0.084, ay - 0.05), 0.0105)
        knot = t.front_patch(skin, tree, [[(x, ay - 0.049 + h) for x in np.linspace(-0.009, 0.009, 4)] for h in np.linspace(-0.014, 0.014, 4)], lift=0.0095, rgb=(0.92,) * 3, finish=NYLON)
        out['bikini'] = [bikini, *edges, *straps, knot, *self.bows()]

        # One-piece: scooped front, low back and a line on both sides
        suit, edges = self.fitted(self.onepiece, relax=9)
        straps = self.straps((0.084, ay + 0.07), (0.08, ay - 0.05), 0.016)
        out['onepiece'] = [suit, *edges, *straps, *self.piping(suit, t.tree(suit))]
        return out

    def bows(self):
        """The briefs are tied at both hips."""
        t, out = self.t, []
        tree = t.tree(t.solid)
        y = t.hip + 0.041
        for q in (-1, 1):
            spot = lambda dz, dy: np.array(tree.ray_cast(Vector((q * 0.5, y + dy, -0.012 + dz)), Vector((-q, 0, 0)))[0])
            for dz, dy in ((0.03, -0.075), (-0.012, -0.085)):
                path = [spot(dz * k, dy * k) for k in np.linspace(0, 1, 7)]
                out.append(t.line(t.solid, tree, path, 0.0075, lift=0.0062, rgb=(0.86,) * 3, finish=NYLON))
            for s in (-1, 1):
                a = np.linspace(0, np.pi, 9)
                path = [spot(s * 0.03 * np.sin(k), 0.008 * np.sin(k) + 0.009 * np.cos(k)) for k in a]
                out.append(t.line(t.solid, tree, path, 0.0065, lift=0.0075, rgb=(0.92,) * 3, finish=NYLON))
        return out

    def piping(self, suit, tree):
        """A lighter line on both sides, from under the arm to the hip."""
        t, out = self.t, []
        ay = self.apex[1]
        for q in (-1, 1):
            path = []
            for k in np.linspace(0, 1, 16):
                y = ay - 0.012 + (t.hip + 0.045 - ay + 0.012) * k
                z = 0.03 + 0.026 * np.sin(np.pi * k)
                hit = tree.ray_cast(Vector((q * 0.5, y, z)), Vector((-q, 0, 0)))[0]
                if hit is not None:
                    path.append(np.array(hit))
            out.append(t.line(suit, tree, path, 0.008, lift=0.002, rgb=CREAM, slot=1, finish=NYLON))
        return out

    # --- skin --------------------------------------------------------------------
    def skin(self):
        """Neck to ankles, without the arms and without what the cloth covers."""
        body = self.t.body
        J = body.joint
        reach = J[B['upperarm_l']][0]
        skin = subdivide(body.parts['skin'])
        x, y = np.abs(skin.p[:, 0]), skin.p[:, 1]
        # The head piece goes down to the throat.
        throat = np.minimum(body.collar(skin.p), y - J[B['neck_01']][1] + (0.118 if self.sex == 'm' else 0.088))
        whole = np.minimum(np.minimum(0.012 - throat, np.maximum(reach + 0.012 - x, J[B['neck_01']][1] - 0.19 - y)), y - 0.045)
        cuts = {'m': ['trunks'], 'f': ['bikini', 'onepiece']}[self.sex]
        return {k: clip(skin, np.minimum(whole, MARGIN - getattr(self, k)(skin.p))) for k in cuts}
