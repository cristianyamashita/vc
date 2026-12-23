"""Clothes cut from the body itself, so every garment fits and bends with it.

`slot` 0 takes the colour chosen in the shop, 1 keeps the vertex colour.
`finish`: 1 jersey, 2 denim, 3 leather/nylon, 4 woven cotton, 5 smooth trim.
"""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from body import B
from meshes import Mesh, boundary, clip, hem, join, normals, smooth, step, value_noise

JERSEY, DENIM, NYLON, WOVEN, TRIM = 1, 2, 3, 4, 5
CREAM, INK, BRASS, STEEL = (0.88, 0.84, 0.74), (0.02, 0.018, 0.022), (0.62, 0.4, 0.14), (0.4, 0.42, 0.45)
TAU = 2 * np.pi


def tidy(m):
    m.n = None
    return m


def subdivide(m):
    e, faces = {}, []
    cols = m.columns()
    extra = []

    def mid(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in e:
            row = (cols[a] + cols[b]) / 2
            row[11:13] = cols[a][11:13]
            e[k] = len(cols) + len(extra)
            extra.append(row)
        return e[k]

    for a, b, c in m.f:
        x, y, z = mid(a, b), mid(b, c), mid(c, a)
        faces += [(a, x, z), (x, b, y), (z, y, c), (x, y, z)]
    return m.rebuilt(np.vstack([cols, extra]), np.array(faces))


def loops(f):
    """Ordered boundary loops."""
    nxt = {a: b for a, b in boundary(f)}
    out = []
    while nxt:
        a, b = nxt.popitem()
        ring = [a]
        while b != a and b in nxt:
            ring.append(b)
            b = nxt.pop(b)
        if len(ring) > 5:
            out.append(np.array(ring))
    return out


def merge(m, size=0.0035):
    """Drop the slivers an exact cut leaves along its edge."""
    from meshes import weld
    first, inverse = weld(m.p / size, 0)
    f = inverse[m.f]
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])]
    _, keep = np.unique(np.sort(f, axis=1), axis=0, return_index=True)
    return m.rebuilt(m.columns()[first], f[np.sort(keep)])


def even_edges(p, f, rounds=10):
    """Smooth each opening along its own outline."""
    p = p.copy()
    for ring in loops(f):
        q = p[ring]
        for _ in range(rounds):
            q = q * 0.5 + (np.roll(q, 1, 0) + np.roll(q, -1, 0)) * 0.25
        p[ring] = q
    return p


def fourier(t, v, order):
    """Periodic least-squares curve through samples at t in 0..1."""
    k = np.arange(1, order + 1)

    def rows(t):
        a = TAU * np.outer(t, k)
        return np.c_[np.ones(len(a)), np.cos(a), np.sin(a)]
    c = np.linalg.lstsq(rows(t), v, rcond=None)[0]
    return lambda t: rows(np.asarray(t)) @ c


def settle(m, ring, order=5, reach=0.035):
    """Give a ragged opening a clean outline. Flat openings stay flat."""
    p = m.p[ring]
    gap = np.linalg.norm(np.roll(p, -1, 0) - p, axis=1)
    t = np.r_[0, np.cumsum(gap)[:-1]] / gap.sum()
    curve = fourier(t, p, min(order, len(ring) // 3))
    axis = next((i for i in (0, 1) if p[:, i].std() < 0.008), None)
    level = None if axis is None else p[:, axis].mean()

    def outline(s):
        q = curve(s)
        if axis is not None:
            q[:, axis] = level
        return q
    delta = outline(t) - p
    near = np.where(np.min(np.linalg.norm(m.p[:, None] - p[None, ::3], axis=2), axis=1) < reach)[0]
    d = np.linalg.norm(m.p[near][:, None] - p[None], axis=2)
    k = d.argmin(1)
    m.p[near] += delta[k] * (np.clip(1 - d[np.arange(len(near)), k] / reach, 0, 1) ** 2)[:, None]
    m.p[ring] = p + delta
    if axis is not None:
        side = np.sign(level - m.p[near][:, axis].mean())
        inside = near[~np.isin(near, ring)]
        q = m.p[inside, axis]
        over = (level - q) * side < 0.002
        m.p[inside[over], axis] = level - side * 0.002
    return t, outline, axis


def finish_edges(m):
    """Clean every opening, then fold it inwards."""
    for ring in loops(m.f):
        settle(m, ring)
    n, count = m.n, len(m.p)
    out = hem(m, 0.011, 0.005)
    out.n = normals(out.p, out.f)
    out.n[:count] = n
    return out


class Tailor:
    def __init__(self, body):
        self.body, self.J, self.sex = body, body.joint, body.sex
        s = body.solid
        self.solid = Mesh(s.p, s.f, s.w)
        J = self.J
        self.neck = J[B['neck_01']][1]
        self.waist = J[B['spine_01']][1]
        self.hip = J[B['pelvis']][1]
        self.crotch = J[B['thigh_l']][1] - (0.12 if self.sex == 'm' else 0.115)
        self.knee = J[B['calf_l']][1]
        self.shoulder = J[B['upperarm_l']]
        self.elbow = J[B['lowerarm_l']][0]
        self.wrist = J[B['hand_l']][0]
        arms = [B[n + s] for n in ('upperarm', 'lowerarm', 'hand') for s in ('_l', '_r')]
        legs = [B[n + s] for n in ('thigh', 'calf', 'foot', 'ball') for s in ('_l', '_r')]
        self.arm_ids, self.leg_ids = arms, legs

    # --- shaping -----------------------------------------------------------
    def shell(self, field, ease, relax=8, shape=None, folds=None, finish=JERSEY, gap=None):
        m = merge(clip(self.solid, field(self.solid.p, self.solid.w)))
        m = subdivide(m)
        m.p = even_edges(m.p, m.f)
        edge = np.unique(boundary(m.f))
        body = smooth(m.p, m.f, 2, 0.5, pin=edge)
        skin_n = normals(body, m.f)
        p = smooth(body, m.f, relax, 0.55, pin=edge)
        p = p + normals(p, m.f) * ease(p, m.w)[:, None]
        if shape:
            p = shape(p, m.w)
        p = smooth(p, m.f, 3, 0.5, pin=edge)
        if folds:
            p = p + normals(p, m.f) * folds(p, m.w)[:, None]
        least = 0.0055 if gap is None else gap(p)
        p += skin_n * np.maximum(0, least - np.einsum('ij,ij->i', p - body, skin_n))[:, None]
        m.p = even_edges(p, m.f, 6)
        for ring in loops(m.f):
            settle(m, ring)
        m.finish[:] = finish
        return tidy(m)

    def drape(self, p, w, fit, hip_gain=1.0):
        """Hang the front and back from the chest instead of hugging the waist."""
        arm = w[:, self.arm_ids].sum(1)
        body = 1 - step(0.12, 0.5, arm)
        q = p - [0, 0, -0.015]
        a, r = np.arctan2(q[:, 0], q[:, 2]), np.hypot(q[:, 0], q[:, 2])
        chest = self.neck - 0.21
        band = (np.abs(p[:, 1] - chest) < 0.05) & (arm < 0.2)
        bins = np.linspace(-np.pi, np.pi, 33)
        centre = (bins[1:] + bins[:-1]) / 2
        ref = np.array([np.quantile(r[band & (np.abs(np.angle(np.exp(1j * (a - c)))) < 0.2)], 0.7) for c in centre])
        # Rounded front: do not let the shirt keep each chest contour.
        ref = (np.roll(ref, 1) + 2 * ref + np.roll(ref, -1)) / 4
        target = np.interp(a, np.r_[centre[-1] - TAU, centre, centre[0] + TAU], np.r_[ref[-1], ref, ref[0]])
        low = step(chest, self.hip, p[:, 1])
        want = target * (fit * (1 - low) + fit * hip_gain * low)
        blend = step(chest + 0.03, chest - 0.07, p[:, 1]) * body
        new = r + np.maximum(0, want - r) * blend
        out = p.copy()
        out[:, 0] = q[:, 0] * new / np.maximum(1e-6, r)
        out[:, 2] = q[:, 2] * new / np.maximum(1e-6, r) - 0.015
        return out

    def sleeve(self, p, w, radius):
        """Give sleeves at least radius(x) around the arm bone."""
        out = p.copy()
        axis = self.shoulder
        x = np.abs(p[:, 0])
        d = p[:, 1:] - axis[1:]
        r = np.linalg.norm(d, axis=1)
        k = step(axis[0] + 0.0, axis[0] + 0.07, x)
        want = np.maximum(r, radius(x))
        out[:, 1:] = axis[1:] + d * (1 + (want / np.maximum(1e-6, r) - 1) * k)[:, None]
        return out

    def leg(self, p, w, radius, front=0.0):
        """Give trouser legs at least radius(y) around the leg bones."""
        out = p.copy()
        side = np.sign(p[:, 0]) + (p[:, 0] == 0)
        top, mid, low = (self.J[B[n]] for n in ('thigh_l', 'calf_l', 'foot_l'))
        y = p[:, 1]
        ys = [low[1], mid[1], top[1]]
        cx = np.interp(y, ys, [low[0], mid[0], top[0]]) * side
        cz = np.interp(y, ys, [low[2] + 0.02, mid[2], top[2]])
        dx, dz = p[:, 0] - cx, p[:, 2] - cz
        r = np.hypot(dx, dz)
        k = step(self.crotch + 0.03, self.crotch - 0.06, y)
        s = 1 + (np.maximum(r, radius(y)) / np.maximum(1e-6, r) - 1) * k
        out[:, 0], out[:, 2] = cx + dx * s, cz + dz * s
        inner = (y < self.crotch - 0.015) & (side * out[:, 0] < 0.006)
        out[inner, 0] = side[inner] * 0.006
        return out

    # --- folds -------------------------------------------------------------
    def arm_folds(self, amount, cuff):
        def f(p, w):
            x = np.abs(p[:, 0])
            around = np.arctan2(p[:, 1] - self.shoulder[1], p[:, 2] - self.shoulder[2])
            noise = value_noise(p, 0.07, 3)
            on = step(self.shoulder[0] - 0.02, self.shoulder[0] + 0.05, x)
            crease = np.sin((x - self.elbow) * TAU / 0.052 + 1.1 * np.cos(around) + 2.2 * noise)
            bend = np.exp(-((x - self.elbow) / 0.075) ** 2)
            stack = np.exp(-((x - cuff + 0.05) / 0.06) ** 2)
            pit = np.exp(-((x - self.shoulder[0] - 0.015) / 0.05) ** 2) * (0.5 - 0.5 * np.sin(around))
            return amount * on * (crease * (0.9 * bend + 0.85 * stack + 0.5 * pit) + 0.45 * noise)
        return f

    def torso_folds(self, amount, bottom):
        def f(p, w):
            arm = w[:, self.arm_ids].sum(1)
            x, y, z = p.T
            noise = value_noise(p, 0.09, 1)
            fine = value_noise(p * [1, 1.6, 1], 0.05, 5)
            side = np.sign(x) * np.sign(z + 0.02)
            slant = np.sin((y + 0.42 * np.abs(x)) * TAU / 0.075 + 2.6 * noise + side)
            waist = np.exp(-((y - self.waist - 0.01) / 0.085) ** 2) * step(0.03, 0.12, np.abs(x))
            low = np.exp(-((y - bottom - 0.045) / 0.045) ** 2)
            pit = np.exp(-(((np.abs(x) - self.shoulder[0] + 0.03) / 0.05) ** 2 + ((y - self.neck + 0.17) / 0.07) ** 2))
            pull = np.sin((np.abs(x) * 0.8 - y) * TAU / 0.05)
            return amount * (1 - step(0.2, 0.6, arm)) * (slant * (0.9 * waist + 0.45 * low) + 0.6 * pit * pull + 0.5 * noise + 0.3 * fine)
        return f

    def leg_folds(self, amount, bottom, stacked=1.0):
        def f(p, w):
            x, y, z = p.T
            top = self.J[B['thigh_l']]
            around = np.arctan2(np.abs(x) - top[0], z - top[2])
            noise = value_noise(p, 0.08, 9)
            wave = lambda size, k: np.sin(y * TAU / size + 1.2 * np.cos(around + k) + 2.4 * noise)
            knee = np.exp(-((y - self.knee) / 0.075) ** 2) * (0.55 + 0.45 * np.cos(around + np.pi))
            hemline = np.exp(-((y - bottom - 0.05) / 0.06) ** 2) * stacked
            crotch = np.exp(-(((y - self.crotch - 0.015) / 0.055) ** 2 + (np.abs(x) / 0.1) ** 2)) * step(0, 0.05, z)
            whisk = np.sin((y - 0.55 * np.abs(x)) * TAU / 0.04)
            return amount * (wave(0.06, 0) * knee + 1.15 * wave(0.052, 1) * hemline + 0.75 * whisk * crotch + 0.55 * noise)
        return f

    # --- details -----------------------------------------------------------
    @staticmethod
    def tree(m):
        return BVHTree.FromPolygons(m.p.tolist(), m.f.tolist())

    @staticmethod
    def pin(m, tree, points, lift):
        """Project points on a garment, returning positions and skin weights."""
        out, w, ns = [], [], []
        for q, h in zip(points, np.broadcast_to(lift, (len(points),))):
            loc, n, i, _ = tree.find_nearest(Vector(q))
            tri = m.f[i]
            d = np.linalg.norm(m.p[tri] - np.array(loc), axis=1)
            k = 1 / np.maximum(1e-5, d)
            out.append(np.array(loc) + np.array(n) * h)
            w.append((m.w[tri] * (k / k.sum())[:, None]).sum(0))
            ns.append(np.array(n))
        return np.array(out), np.array(w), np.array(ns)

    def patch(self, m, tree, grid, lift=0.004, rgb=(1, 1, 1), slot=0, finish=None, edge=-0.002):
        """A raised piece of cloth following the garment under it."""
        g = np.asarray(grid, float)
        r, c = g.shape[:2]
        # Repeat the outline once so the sides stand up from the cloth.
        g = np.concatenate([g[:1], g, g[-1:]])
        g = np.concatenate([g[:, :1], g, g[:, -1:]], axis=1)
        h = np.full((r + 2, c + 2), lift)
        h[[0, -1]] = edge
        h[:, [0, -1]] = edge
        p, w, n = self.pin(m, tree, g.reshape(-1, 3), h.reshape(-1))
        k = c + 2
        f = []
        for j in range(r + 1):
            for i in range(c + 1):
                a = j * k + i
                f += [(a, a + 1, a + k + 1), (a, a + k + 1, a + k)]
        f = np.array(f)
        mid = normals(p, f)
        if np.einsum('ij,ij->i', mid, n).sum() < 0:
            f = f[:, ::-1]
        return Mesh(p, f, w, rgb=rgb, slot=slot, finish=finish if finish is not None else np.median(m.finish))

    def line(self, m, tree, points, width, **kw):
        """A narrow strip along a path on the garment."""
        points = np.asarray(points, float)
        _, _, n = self.pin(m, tree, points, 0)
        t = np.gradient(points, axis=0)
        side = np.cross(n, t)
        side /= np.maximum(1e-9, np.linalg.norm(side, axis=1, keepdims=True))
        return self.patch(m, tree, np.stack([points - side * width / 2, points + side * width / 2], axis=1), **kw)

    def button(self, m, tree, at, r=0.0055, rgb=CREAM):
        c, w, n = self.pin(m, tree, [at], 0.0062)
        n = n[0]
        u = np.cross(n, [0, 1, 0])
        u /= np.linalg.norm(u)
        v = np.cross(n, u)
        ring = lambda s, h: [c[0] + (u * np.cos(a) + v * np.sin(a)) * r * s + n * h for a in np.arange(8) * TAU / 8]
        p = np.array(ring(1, -0.004) + ring(1, 0.0015) + [c[0] + n * 0.002])
        f = []
        for i in range(8):
            j = (i + 1) % 8
            f += [(i, j, 8 + j), (i, 8 + j, 8 + i), (8 + i, 8 + j, 16)]
        f = np.array(f)
        if (normals(p, f)[16] @ n) < 0:
            f = f[:, ::-1]
        return Mesh(p, f, np.repeat(w, 17, 0), rgb=rgb, slot=1, finish=TRIM)

    def rim(self, m, pick, rows, rgb=(1, 1, 1), slot=0, finish=None, gap=0.0, taper=None, count=40, upright=0.0, points=0.0):
        """Extrude the chosen opening. Rows are (along, out) from its edge."""
        ring = max(loops(m.f), key=lambda ids: pick(m.p[ids]))
        t, outline, axis = settle(m, ring)
        s = np.arange(count) / count
        p = outline(s)
        d = outline(s + 0.004) - outline(s - 0.004)
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        if axis is None:
            out = fourier(t, normals(m.p, m.f)[ring], 3)(s)
        else:
            out = p - p.mean(0)
        out -= d * np.einsum('ij,ij->i', out, d)[:, None]
        out /= np.linalg.norm(out, axis=1, keepdims=True)
        # Boundary edges run with the cloth on their left.
        along = np.cross(d, out)
        if upright:
            # A shirt collar stands around the neck instead of following the shoulders.
            along = along * (1 - upright) + np.array([0, upright, 0])
            along /= np.linalg.norm(along, axis=1, keepdims=True)
            side = np.cross(along, d)
            side *= np.sign(np.einsum('ij,ij->i', side, p - p.mean(0)))[:, None]
            out = side / np.linalg.norm(side, axis=1, keepdims=True)
        w = np.stack([np.interp(s, t, m.w[ring][:, b], period=1) for b in range(m.w.shape[1])], 1)
        w /= w.sum(1, keepdims=True)
        a = np.arctan2(p[:, 0], p[:, 2] - p[:, 2].mean())
        k = np.ones(count) if taper is None else taper(a)
        # The leaf of a collar ends in two points at the front.
        tip = points * np.exp(-((np.abs(a) - 0.3) / 0.34) ** 2)
        drop = np.r_[np.zeros(len(rows) - 3), 0.35, 1, 1]
        return self.lathe([p + along * (u * k - tip * d)[:, None] + out * v for (u, v), d in zip(rows, drop)], w, out, m, rgb, slot, finish,
                          lambda i, q: gap and max(abs(a[i]), abs(a[q])) < gap)

    def lathe(self, rows, w, out, m, rgb, slot, finish, skip=lambda i, q: False):
        verts, c, f = np.vstack(rows), len(w), []
        for j in range(len(rows) - 1):
            for i in range(c):
                q = (i + 1) % c
                if not skip(i, q):
                    f += [(j * c + i, j * c + q, (j + 1) * c + q), (j * c + i, (j + 1) * c + q, (j + 1) * c + i)]
        f = np.array(f)
        part = Mesh(verts, f, np.tile(w, (len(rows), 1)), rgb=rgb, slot=slot, finish=finish if finish is not None else np.median(m.finish))
        if np.einsum('ij,ij->i', normals(verts, f)[c: c * 2], out).sum() < 0:
            part.f = part.f[:, ::-1]
        return part

    def band(self, m, axis, start, end, lift=0.003, side=0, wrap=0.0, count=40, **kw):
        """A strip of cloth around a sleeve, a leg or the waist, over the folds."""
        e = np.vstack([m.f[:, [0, 1]], m.f[:, [1, 2]], m.f[:, [2, 0]]])
        e = e[e[:, 0] < e[:, 1]]
        if side:
            e = e[(np.sign(m.p[e[:, 0], 0]) == side) & (np.sign(m.p[e[:, 1], 0]) == side)]
        plane = [i for i in (0, 1, 2) if i != axis]
        s = np.arange(count) / count
        rows, w = [], []
        reach = m.p[e.reshape(-1), axis]
        start, end = np.clip([start, end], reach.min() + 0.0025, reach.max() - 0.0025)
        steps = np.linspace(start, end, max(2, 1 + int(np.ceil(abs(end - start) / 0.018))))
        for c in steps:
            a, b = m.p[e[:, 0]], m.p[e[:, 1]]
            hit = (a[:, axis] - c) * (b[:, axis] - c) < 0
            a, b, ids = a[hit], b[hit], e[hit]
            k = ((c - a[:, axis]) / (b[:, axis] - a[:, axis]))[:, None]
            q = a + (b - a) * k
            mid = (q.min(0) + q.max(0)) / 2
            v = (q - mid)[:, plane]
            t = np.arctan2(v[:, 0], v[:, 1]) / TAU % 1
            radius = fourier(t, np.linalg.norm(v, axis=1), 7)(s)
            around = np.zeros((count, 3))
            around[:, plane[0]], around[:, plane[1]] = np.sin(TAU * s), np.cos(TAU * s)
            rows.append((mid, radius, around))
            o = np.argsort(t)
            ww = (m.w[ids[:, 0]] * (1 - k) + m.w[ids[:, 1]] * k)[o]
            w.append(np.stack([np.interp(s, t[o], ww[:, i], period=1) for i in range(ww.shape[1])], 1))
        ring = lambda i, h: rows[i][0] + rows[i][2] * (rows[i][1] + h)[:, None]
        path = [ring(0, -0.002)] + [ring(i, lift) for i in range(len(steps))] + [ring(-1, -0.002)]
        weights = [w[0], *w, w[-1]]
        if wrap:
            path[-1] = ring(-1, lift * 0.4) + np.eye(3)[axis] * np.sign(end - start) * 0.0015
            path.append(ring(-1, -wrap))
            weights.append(w[-1])
        part = self.lathe(path, w[0], rows[0][2], m, kw.get('rgb', (1, 1, 1)), kw.get('slot', 0), kw.get('finish'))
        part.w = np.vstack(weights)
        return part

    def lengthen(self, m, drop, flare=0.0):
        """Continue the bottom edge straight down, clear of both legs."""
        ring = max(loops(m.f), key=lambda ids: -m.p[ids][:, 1].mean())
        p, w = m.p[ring], m.w[ring]
        c = p * [1, 0, 1]
        c = c - c.mean(0)
        c /= np.linalg.norm(c, axis=1, keepdims=True)
        rows = 4
        q = np.vstack([p + c * flare * k / rows - [0, 1, 0] * np.full((len(p), 1), drop * k / rows) for k in range(rows + 1)])
        n, f = len(ring), []
        for j in range(rows):
            for i in range(n):
                k = (i + 1) % n
                f += [(j * n + i, j * n + k, (j + 1) * n + k), (j * n + i, (j + 1) * n + k, (j + 1) * n + i)]
        f = np.array(f)
        if np.einsum('ij,ij->i', normals(q, f), np.tile(c, (rows + 1, 1))).sum() < 0:
            f = f[:, ::-1]
        skirt = Mesh(q, f, np.tile(w, (rows + 1, 1)), rgb=np.tile(m.rgb[ring], (rows + 1, 1)), slot=np.tile(m.slot[ring], rows + 1), finish=np.tile(m.finish[ring], rows + 1))
        return merge(join(tidy(m), skirt), 0.0004)

    # --- fields ------------------------------------------------------------
    def neckline(self, p, width, front, back):
        """Positive outside an oval opening around the neck."""
        z0 = -0.03
        slope = np.where(p[:, 2] > z0, front, back)
        r = np.hypot(p[:, 0] / width, (p[:, 2] - z0) / slope)
        lift = step(self.neck - 0.16, self.neck - 0.02, p[:, 1])
        return np.minimum((r - 1) * 0.06 + (1 - lift) * 0.12, self.neck + 0.035 - p[:, 1])

    def top(self, reach, bottom, neck, ease, fit, radius=None, folds=1.0, finish=JERSEY, hip_gain=1.0, relax=8, sleeveless=False):
        def field(p, w):
            x = np.abs(p[:, 0])
            f = np.minimum(np.minimum(p[:, 1] - bottom, reach - x), self.neckline(p, *neck))
            if sleeveless:
                # Curved armhole, wider at the front of the shoulder.
                q = np.hypot((x - self.shoulder[0] - 0.028) / 0.072, (p[:, 1] - self.shoulder[1] + 0.014) / 0.084)
                f = np.minimum(f, np.where(x > self.shoulder[0] - 0.05, (q - 1) * 0.05, 1))
                f = np.minimum(f, self.shoulder[0] + 0.02 - x)
            return f
        torso, arms = self.torso_folds(0.0042 * folds, bottom), self.arm_folds(0.0046 * folds, reach)

        def shape(p, w):
            p = self.drape(p, w, fit, hip_gain)
            return self.sleeve(p, w, radius) if radius else p
        # Leave room for the waistband of any trousers underneath.
        gap = lambda p: 0.0055 + 0.0165 * step(self.waist + 0.05, self.hip + 0.05, p[:, 1])
        m = self.shell(field, ease, relax, shape, lambda p, w: torso(p, w) + (0 if sleeveless else arms(p, w)), finish, gap)
        # Cloth over the hips swings as one, without the hard split between the legs.
        e = np.vstack([m.f[:, [0, 1]], m.f[:, [1, 2]], m.f[:, [2, 0]]])
        e = np.vstack([e, e[:, ::-1]])
        count = np.bincount(e[:, 0], minlength=len(m.p))[:, None]
        k = step(self.waist + 0.02, self.hip + 0.02, m.p[:, 1])[:, None]
        for _ in range(40):
            total = np.zeros_like(m.w)
            np.add.at(total, e[:, 0], m.w[e[:, 1]])
            m.w = m.w * (1 - k * 0.6) + total / count * k * 0.6
        for side in ('thigh_l', 'thigh_r'):
            move = m.w[:, B[side]] * 0.35 * k[:, 0]
            m.w[:, B[side]] -= move
            m.w[:, B['pelvis']] += move
        return m

    def front(self, xs, ys, z=0.3):
        """Grid of points in front of the torso, to be projected."""
        return np.array([[[x, y, z] for x in xs] for y in ys])

    def on_front(self, m, tree, xy):
        """Hit the garment from the front."""
        out = []
        for x, y in xy:
            hit = tree.ray_cast(Vector((x, y, 0.6)), Vector((0, 0, -1)))
            out.append(np.array(hit[0]) if hit[0] is not None else np.array([x, y, 0.1]))
        return np.array(out)

    def front_patch(self, m, tree, rows, **kw):
        g = np.array([self.on_front(m, tree, row) for row in rows])
        return self.patch(m, tree, g, **kw)

    def side_grid(self, m, tree, zs, ys, s):
        out = []
        for y in ys:
            row = []
            for z in zs:
                hit = tree.ray_cast(Vector((s * 0.6, y, z)), Vector((-s, 0, 0)))
                row.append(np.array(hit[0]) if hit[0] is not None else np.array([s * 0.15, y, z]))
            out.append(row)
        return np.array(out)

    # --- tops --------------------------------------------------------------
    def tops(self):
        w = 0.93 if self.sex == 'f' else 1.0
        neckhole = lambda p: p[:, 1].mean()
        hips = self.hip - 0.03
        up = lambda k: (lambda p, _: np.full(len(p), k))
        mid = lambda a, b: a + (b - a) * 0.5
        out = {}
        arm = lambda a, b: (lambda x: np.interp(x, [self.shoulder[0], self.wrist], [a * w, b * w]))

        # T-shirt
        reach = mid(self.shoulder[0], self.elbow) + 0.035
        tee = self.top(reach, hips, (0.077, 0.098, 0.066), up(0.011), 0.95, arm(0.07, 0.095))
        rib = self.rim(tee, neckhole, [(-0.002, 0.0015), (0.002, 0.004), (0.011, 0.0035), (0.014, 0.0), (0.012, -0.004)], rgb=(0.86,) * 3)
        out['tee'] = [tee, rib]

        # Tank top with two printed stripes
        tank = self.top(1, hips, (0.086, 0.106 if self.sex == 'm' else 0.088, 0.08), up(0.009), 0.92, folds=0.8, sleeveless=True)
        stripes = [self.band(tank, 1, y, y - 0.017, 0.0028, rgb=CREAM, slot=1) for y in (self.neck - 0.226, self.neck - 0.26)]
        out['tank'] = [tank, *stripes]

        # Polo
        polo = self.top(reach + 0.012, hips, (0.074, 0.074, 0.06), up(0.0115), 0.95, arm(0.068, 0.088), finish=WOVEN)
        tree = self.tree(polo)
        collar = self.rim(polo, neckhole, [(-0.004, 0.0), (0.01, 0.001), (0.019, 0.002), (0.021, 0.008), (0.01, 0.0155), (-0.007, 0.0235), (-0.008, 0.0195)],
                          rgb=(0.72,) * 3, gap=0.16, upright=0.7, points=0.02)
        ys = np.linspace(self.neck - 0.055, self.neck - 0.2, 7)
        placket = self.front_patch(polo, tree, [[(-0.0135, y), (0.0135, y)] for y in ys], lift=0.0045, rgb=(0.9,) * 3)
        buttons = [self.button(polo, tree, self.on_front(polo, tree, [(0, y)])[0], 0.005) for y in ys[1::2]]
        cuffs = [self.band(polo, 0, q * (reach - 0.012), q * (reach + 0.008), 0.0025, wrap=0.006, rgb=(0.72,) * 3) for q in (-1, 1)]
        out['polo'] = [polo, *cuffs, collar, placket, *buttons]

        # Button-down shirt
        long = self.wrist + 0.004
        shirt = self.top(long, hips, (0.072, 0.07, 0.058), up(0.0115), 0.96, arm(0.066, 0.046), finish=WOVEN, folds=1.1)
        shirt = tidy(self.lengthen(shirt, 0.035, 0.003))
        tree = self.tree(shirt)
        collar = self.rim(shirt, neckhole, [(-0.004, 0.0), (0.012, 0.001), (0.024, 0.002), (0.026, 0.008), (0.012, 0.0165), (-0.009, 0.0255), (-0.01, 0.0215)],
                          gap=0.14, upright=0.75, points=0.028)
        ys = np.linspace(self.neck - 0.052, hips - 0.03, 15)
        placket = self.front_patch(shirt, tree, [[(-0.016, y), (0.016, y)] for y in ys], lift=0.0045, rgb=(0.95,) * 3)
        buttons = [self.button(shirt, tree, self.on_front(shirt, tree, [(0, y)])[0], 0.0052) for y in np.linspace(self.neck - 0.07, hips + 0.05, 7)]
        s = 1
        pocket = self.front_patch(shirt, tree, [[(s * x, y) for x in np.linspace(0.047, 0.122, 5)] for y in np.linspace(self.neck - 0.165, self.neck - 0.255, 5)], lift=0.0052, rgb=(0.93,) * 3)
        cuffs = [self.band(shirt, 0, q * (self.wrist - 0.055), q * (self.wrist + 0.001), 0.003, wrap=0.007, rgb=(0.93,) * 3) for q in (-1, 1)]
        out['shirt'] = [shirt, *cuffs, collar, placket, pocket, *buttons]

        # Hoodie
        hoodie = self.top(self.wrist - 0.02, hips + 0.005, (0.08, 0.086, 0.064), up(0.018), 1.02, arm(0.079, 0.062), folds=1.5, relax=14)
        tree = self.tree(hoodie)
        waistband = self.rim(hoodie, lambda p: -p[:, 1].mean(), [(-0.004, 0.002), (0.004, 0.0005), (0.024, -0.007), (0.046, -0.011), (0.05, -0.016)], rgb=(0.74,) * 3)
        cuffs = [self.rim(hoodie, lambda p, q=q: q * p[:, 0].mean(), [(-0.003, 0.001), (0.006, -0.007), (0.03, -0.013), (0.042, -0.014), (0.044, -0.019)], rgb=(0.74,) * 3) for q in (-1, 1)]
        ys = np.linspace(hips + 0.02, hips + 0.19, 7)
        half = lambda y: 0.135 - 0.062 * step(hips + 0.075, hips + 0.19, y)
        pouch = self.front_patch(hoodie, tree, [[(x, y) for x in np.linspace(-half(y), half(y), 11)] for y in ys], lift=0.007, rgb=(0.93,) * 3)
        cords = []
        for q in (-1, 1):
            path = [(q * (0.036 + 0.004 * np.sin(t * 5)), self.neck - 0.068 - 0.17 * t) for t in np.linspace(0, 1, 7)]
            pts = self.on_front(hoodie, tree, path)
            cords.append(self.line(hoodie, tree, pts, 0.0065, lift=0.0065, rgb=CREAM, slot=1, finish=JERSEY))
        out['hoodie'] = [hoodie, waistband, *cuffs, pouch, *cords, self.hood(hoodie)]

        # Zipped bomber
        jacket = self.top(self.wrist - 0.022, hips + 0.012, (0.075, 0.074, 0.058), up(0.0175), 1.02, arm(0.08, 0.06), folds=1.45, finish=NYLON, relax=14)
        tree = self.tree(jacket)
        waistband = self.rim(jacket, lambda p: -p[:, 1].mean(), [(-0.004, 0.002), (0.004, 0.0), (0.026, -0.008), (0.05, -0.011), (0.054, -0.016)], rgb=(0.5,) * 3, finish=JERSEY)
        cuffs = [self.rim(jacket, lambda p, q=q: q * p[:, 0].mean(), [(-0.003, 0.001), (0.006, -0.007), (0.03, -0.013), (0.044, -0.014), (0.046, -0.019)], rgb=(0.5,) * 3, finish=JERSEY) for q in (-1, 1)]
        collar = self.rim(jacket, neckhole, [(-0.003, 0.001), (0.004, 0.004), (0.024, 0.006), (0.042, 0.007), (0.045, 0.002), (0.03, -0.002)], rgb=(0.5,) * 3, finish=JERSEY, gap=0.09)
        ys = np.linspace(self.neck - 0.05, hips + 0.014, 15)
        flap = self.front_patch(jacket, tree, [[(-0.014, y), (0.014, y)] for y in ys], lift=0.003, rgb=(0.8,) * 3)
        zipper = self.front_patch(jacket, tree, [[(-0.0035, y), (0.0035, y)] for y in ys], lift=0.0055, rgb=STEEL, slot=1, finish=TRIM)
        pockets = [self.front_patch(jacket, tree, [[(q * (x + 0.045 * t), hips + 0.055 + 0.105 * t) for x in (0.088, 0.101)] for t in np.linspace(0, 1, 6)], lift=0.004, rgb=(0.62,) * 3) for q in (-1, 1)]
        x = mid(self.shoulder[0], self.elbow)
        stripes = [self.band(jacket, 0, q * (x + k - 0.0095), q * (x + k + 0.0095), 0.003, rgb=CREAM, slot=1) for k in (0.0, 0.036) for q in (-1, 1)]
        out['jacket'] = [jacket, *stripes, waistband, *cuffs, collar, flap, zipper, *pockets]

        # Blazer over a shirt, only worn by residents
        blazer = self.top(self.wrist - 0.008, hips, (0.082, 0.105, 0.062), up(0.0165), 0.99, arm(0.073, 0.055), folds=0.75, finish=WOVEN, relax=14)
        blazer = tidy(self.lengthen(blazer, 0.085, 0.012))
        tree = self.tree(blazer)
        ys = np.linspace(self.neck - 0.045, self.neck - 0.27, 9)
        vee = self.front_patch(blazer, tree, [[(x, y) for x in np.linspace(-1, 1, 7) * (0.004 + 0.058 * (1 - i / 8))] for i, y in enumerate(ys)], lift=0.002, rgb=(0.86, 0.87, 0.9), slot=1, finish=WOVEN)
        lapels = []
        for q in (-1, 1):
            rows = []
            for i, y in enumerate(ys):
                t = i / 8
                inner = 0.004 + 0.06 * (1 - t)
                wide = 0.052 * np.sin(np.pi * min(1, 0.32 + 0.75 * t)) * (1 - 0.8 * t ** 4)
                rows.append([(q * (inner + wide * u), y - 0.012 * u * (1 - t)) for u in np.linspace(0, 1, 4)])
            lapels.append(self.front_patch(blazer, tree, rows, lift=0.0055, rgb=(0.9,) * 3))
            lapels.append(self.front_patch(blazer, tree, [[(q * x, hips + 0.055 + h) for x in np.linspace(0.062, 0.142, 5)] for h in (0, 0.012, 0.024)], lift=0.0045, rgb=(0.9,) * 3))
        collar = self.rim(blazer, neckhole, [(-0.004, 0.001), (0.016, 0.004), (0.024, 0.008), (0.012, 0.014), (-0.014, 0.014)], rgb=(0.9,) * 3, gap=0.75, upright=0.6)
        inner_collar = self.rim(blazer, neckhole, [(-0.006, -0.004), (0.016, -0.003), (0.034, -0.002), (0.034, 0.004), (0.016, 0.006)], rgb=(0.86, 0.87, 0.9), slot=1, gap=0.1, upright=0.6)
        seam = self.front_patch(blazer, tree, [[(-0.003, y), (0.003, y)] for y in np.linspace(self.neck - 0.27, hips - 0.08, 12)], lift=0.001, rgb=(0.35,) * 3)
        buttons = [self.button(blazer, tree, self.on_front(blazer, tree, [(0.016, self.neck - 0.285 - h)])[0], 0.0085, INK) for h in (0, 0.085)]
        out['blazer'] = [blazer, vee, *lapels, collar, inner_collar, seam, *buttons]
        if self.sex == 'f':
            out.update(self.womens_tops(arm, mid, hips, up, neckhole))
        return out

    def womens_tops(self, arm, mid, hips, up, neckhole):
        out = {}
        # Loose blouse with full sleeves gathered below the elbow and a tie at the neck
        reach = mid(self.elbow, self.wrist) - 0.01
        full = lambda x: np.interp(x, [self.shoulder[0], self.shoulder[0] + 0.05, self.elbow, reach - 0.05, reach], [0.066, 0.078, 0.079, 0.078, 0.052])
        blouse = self.top(reach, hips, (0.074, 0.076, 0.06), up(0.0125), 0.95, full, finish=WOVEN, folds=1.35, relax=12)
        tree = self.tree(blouse)
        cuffs = [self.rim(blouse, lambda p, q=q: q * p[:, 0].mean(), [(-0.003, 0.001), (0.004, -0.008), (0.024, -0.012), (0.03, -0.012), (0.031, -0.017)], rgb=(0.9,) * 3) for q in (-1, 1)]
        collar = self.rim(blouse, neckhole, [(-0.003, 0.0), (0.008, 0.002), (0.02, 0.003), (0.023, -0.001), (0.018, -0.004)], rgb=(0.92,) * 3, upright=0.6)
        ribbons = []
        for q, long in ((-1, 0.15), (1, 0.12)):
            ts = np.linspace(0, 1, 8)
            path = self.on_front(blouse, tree, [(q * (0.006 + 0.03 * t ** 0.7), self.neck - 0.062 - long * t) for t in ts])
            ribbons.append(self.line(blouse, tree, path, 0.021, lift=0.0075, rgb=(0.86,) * 3))
            ts = np.linspace(0, 1, 6)
            path = self.on_front(blouse, tree, [(q * (0.004 + 0.04 * t), self.neck - 0.06 + 0.012 * np.sin(np.pi * t) - 0.016 * t) for t in ts])
            ribbons.append(self.line(blouse, tree, path, 0.022, lift=0.0105, rgb=(0.94,) * 3))
        knot = self.front_patch(blouse, tree, [[(x, self.neck - 0.0615 + h) for x in np.linspace(-0.009, 0.009, 3)] for h in (-0.009, 0, 0.009)], lift=0.0135, rgb=(0.8,) * 3)
        out['blouse'] = [blouse, *cuffs, collar, *ribbons, knot]

        # Fine knit with a rolled neck
        knit = self.top(self.wrist - 0.012, hips + 0.004, (0.07, 0.066, 0.056), up(0.0105), 0.93, arm(0.062, 0.043), folds=0.8, finish=JERSEY, relax=12)
        roll = self.rim(knit, neckhole, [(-0.004, 0.0), (0.012, 0.001), (0.034, 0.001), (0.043, 0.004), (0.036, 0.0095), (0.014, 0.0115), (0.008, 0.0065)], rgb=(0.9,) * 3, upright=0.75)
        hem_ = self.rim(knit, lambda p: -p[:, 1].mean(), [(-0.004, 0.0015), (0.004, 0.0), (0.022, -0.0035), (0.04, -0.005), (0.043, -0.01)], rgb=(0.84,) * 3)
        cuffs = [self.rim(knit, lambda p, q=q: q * p[:, 0].mean(), [(-0.003, 0.001), (0.005, -0.0015), (0.024, -0.004), (0.036, -0.005), (0.038, -0.01)], rgb=(0.84,) * 3) for q in (-1, 1)]
        out['knit'] = [knit, roll, hem_, *cuffs]

        # Dress to the knee: fitted at the waist, with short sleeves and a belt
        waist = self.waist - 0.02
        short = mid(self.shoulder[0], self.elbow) + 0.012
        bodice = self.top(short, waist - 0.012, (0.08, 0.082, 0.066), up(0.009), 0.86, arm(0.069, 0.084), finish=WOVEN, folds=0.6, relax=12)
        skirt = self.skirt(waist + 0.004, self.knee - 0.012, 0.085, 0.0095, WOVEN, soft=7)
        whole = join(tidy(bodice), skirt)
        whole.n = None
        tree = self.tree(bodice)
        band = self.rim(bodice, neckhole, [(-0.002, 0.0012), (0.003, 0.0034), (0.01, 0.003), (0.012, 0.0), (0.009, -0.004)], rgb=(0.86,) * 3)
        belt = self.girdle(waist + 0.012, waist - 0.014, 0.0145, rgb=(0.62,) * 3, finish=NYLON)
        buckle = self.buckle(belt, waist - 0.001)
        out['dress'] = [whole, band, belt, buckle, self.lining()]
        return out

    # --- skirts --------------------------------------------------------------
    def outline(self, y, count=48):
        """How far the body reaches at one height, all around."""
        p, w = self.solid.p, self.solid.w
        body = w[:, self.arm_ids].sum(1) < 0.25
        q = p[body & (np.abs(p[:, 1] - y) < 0.016)] - [0, 0, -0.012]
        a, r = np.arctan2(q[:, 0], q[:, 2]), np.hypot(q[:, 0], q[:, 2])
        at = np.arange(count) * TAU / count
        # The silhouette of both legs together, without the gap between them
        far = [np.max(r * np.maximum(0, np.cos(a - c)) ** 1.0) for c in at]
        return at, np.array(far)

    def skirt(self, top, hem_, flare, ease, finish, soft=0, pleats=0, columns=64, rows=12):
        """Cloth hanging from the hips. It follows both thighs and closes the gap between them."""
        ys = np.linspace(top, hem_, rows)
        columns = pleats * 4 if pleats else columns
        a = np.arange(columns) * TAU / columns
        rings, widest, shade = [], None, []
        for y in ys:
            at, r = self.outline(max(y, self.crotch - 0.06))
            r = fourier(at / TAU, r, 7)(a / TAU) + ease
            fall = step(self.hip + 0.02, hem_, y)
            widest = r if widest is None else np.maximum(r, widest if y < self.hip else r)
            size = widest + flare * fall
            tone = np.ones(columns)
            if pleats:
                # Sharp folds, all laid the same way
                f = np.arange(columns) % 4
                open_ = step(self.hip + 0.05, self.crotch, y)
                size = size + np.array([0.0, 0.009, 0.0105, -0.001])[f] * (0.25 + 0.75 * open_)
                tone = np.array([0.86, 1.02, 1.04, 0.66])[f]
            elif soft:
                size = size + 0.011 * fall * np.sin(a * soft + 0.6) + 0.004 * fall * np.sin(a * (2 * soft + 1))
                tone = 1 + 0.1 * fall * np.sin(a * soft + 0.6)
            rings.append(np.stack([np.sin(a) * size, np.full(columns, y), np.cos(a) * size - 0.012], 1))
            shade.append(tone)
        p = np.array(rings).reshape(-1, 3)
        f = []
        for j in range(rows - 1):
            for i in range(columns):
                x, y = j * columns + i, j * columns + (i + 1) % columns
                f += [(x, x + columns, y + columns), (x, y + columns, y)]
        f = np.array(f)
        if np.einsum('ij,ij->i', normals(p, f), p * [1, 0, 1]).sum() < 0:
            f = f[:, ::-1]
        tone = np.array(shade).reshape(-1)
        m = Mesh(p, f, self.swing(p), rgb=np.repeat(tone[:, None], 3, 1), finish=finish)
        return tidy(m)

    def swing(self, p):
        """Weights of cloth over the hips: with the pelvis on top, with the thighs lower."""
        w = np.zeros((len(p), self.solid.w.shape[1]))
        low = step(self.hip + 0.01, self.crotch - 0.07, p[:, 1])
        up = step(self.hip + 0.03, self.waist + 0.02, p[:, 1])
        left = step(-0.075, 0.075, p[:, 0])
        w[:, B['thigh_l']], w[:, B['thigh_r']] = low * left, low * (1 - left)
        w[:, B['pelvis']] = (1 - low) * (1 - up)
        w[:, B['spine_01']] = (1 - low) * up
        # Close to the hips it moves like the clothes around it.
        tree = self.tree(self.solid)
        mix = step(self.crotch - 0.05, self.crotch + 0.03, p[:, 1])
        for i in np.nonzero(mix > 0)[0]:
            _, _, face, _ = tree.find_nearest(Vector(p[i]))
            near = self.solid.w[self.solid.f[face]].mean(0)
            w[i] = w[i] * (1 - mix[i]) + near * mix[i]
        return w

    def girdle(self, top, low, lift, rgb=(0.93,) * 3, slot=0, finish=WOVEN, count=40):
        at, _ = self.outline(top)
        s = np.arange(count) / count
        rows = []
        for y, h in ((top - 0.002, -0.004), (top, 0.0), (low, 0.0), (low + 0.002, -0.004)):
            r = fourier(at / TAU, self.outline(y)[1], 7)(s) + lift + h
            rows.append(np.stack([np.sin(TAU * s) * r, np.full(count, y), np.cos(TAU * s) * r - 0.012], 1))
        out = np.stack([np.sin(TAU * s), np.zeros(count), np.cos(TAU * s)], 1)
        part = self.lathe(rows, self.swing(rows[0]), out, None, rgb, slot, finish)
        part.w = self.swing(part.p)
        return part

    def buckle(self, belt, y):
        front = belt.p[np.abs(belt.p[:, 0]) < 0.03][:, 2].max()
        g = np.array([[(x, y + h, front + 0.0035 - 1.2 * x * x) for x in np.linspace(-0.017, 0.017, 3)] for h in (-0.014, 0.014)])
        p = np.vstack([g.reshape(-1, 3), g.reshape(-1, 3) - [0, 0, 0.006]])
        f = np.array([(0, 1, 4), (0, 4, 3), (1, 2, 5), (1, 5, 4), (0, 3, 9), (0, 9, 6), (2, 8, 11), (2, 11, 5), (3, 4, 10), (3, 10, 9), (4, 5, 11), (4, 11, 10), (0, 6, 7), (0, 7, 1), (1, 7, 8), (1, 8, 2)])
        return Mesh(p, f, self.swing(p), rgb=BRASS, slot=1, finish=TRIM)

    def lining(self):
        """Dark shorts worn under every skirt."""
        m = self.legs(self.crotch - 0.075, lambda y: np.full_like(np.asarray(y, float), 0.0), 0.0035, 0.0, JERSEY)
        # Its upper half would only press against the skirt.
        m = clip(m, self.crotch + 0.045 - m.p[:, 1])
        m.rgb[:] = (0.035, 0.035, 0.045)
        m.slot[:] = 1
        return tidy(m)

    def layers(self):
        """Sleeveless vests worn over any top."""
        out = {}
        for name in ('float', 'rescue'):
            thick = name == 'float'
            low = self.hip + (0.075 if thick else 0.015)
            vest = self.top(1, low, (0.088, 0.13, 0.072), lambda p, _: np.full(len(p), 0.033 if thick else 0.0265), 1.03, folds=0.2 if thick else 0.45, finish=NYLON, relax=16, sleeveless=True)
            tops = (low + 0.05, low + 0.15) if thick else (low + 0.075, low + 0.17)
            extra = [self.band(vest, 1, k + 0.017, k - 0.017, 0.0035, rgb=INK if thick else (0.86, 0.88, 0.86), slot=1) for k in tops]
            tree = self.tree(vest)
            ys = np.linspace(self.neck - 0.1, low + 0.012, 14)
            zipper = self.front_patch(vest, tree, [[(-0.0045, y), (0.0045, y)] for y in ys], lift=0.005, rgb=INK, slot=1, finish=TRIM)
            extra.append(zipper)
            if thick:
                extra += [self.front_patch(vest, tree, [[(x, k + h) for x in np.linspace(-0.032, 0.032, 5)] for h in (-0.021, 0, 0.021)], lift=0.0095, rgb=(0.1, 0.11, 0.13), slot=1, finish=TRIM) for k in tops]
            out[name] = [vest, *extra]
        return out

    def hood(self, m):
        """The lowered hood is a thick roll around the neck, full at the back."""
        ring = max(loops(m.f), key=lambda ids: m.p[ids][:, 1].mean())
        p = m.p[ring]
        c = p.mean(0)
        a = np.arctan2(p[:, 0] - c[0], p[:, 2] - c[2])
        order = np.argsort(a)
        n = 28
        th = np.linspace(-np.pi, np.pi, n, endpoint=False)
        base = np.stack([np.interp(th, a[order], p[order, i], period=TAU) for i in range(3)], axis=1)
        back = 0.5 - 0.5 * np.cos(th)
        radial = np.stack([np.sin(th), np.zeros(n), np.cos(th)], axis=1)
        tall, wide = 0.021 + 0.041 * back ** 1.3, 0.017 + 0.034 * back ** 1.5
        centre = base + radial * (wide * 0.72)[:, None] + [0, 1, 0] * (0.008 + 0.004 * back - 0.012 * back ** 3)[:, None]
        rows = []
        for t in np.linspace(0, TAU, 11, endpoint=False):
            droop = 1 + 0.45 * back * (np.sin(t) < 0)
            rows.append(centre + radial * (np.cos(t) * wide)[:, None] + np.array([0, 1, 0]) * (np.sin(t) * tall * droop)[:, None])
        rows = np.array(rows)
        f = []
        k = len(rows)
        for j in range(k):
            for i in range(n):
                x, y = j * n + i, j * n + (i + 1) % n
                u, v = ((j + 1) % k) * n + i, ((j + 1) % k) * n + (i + 1) % n
                f += [(x, u, v), (x, v, y)]
        q = rows.reshape(-1, 3)
        q = q + value_noise(q, 0.045, 4)[:, None] * 0.0045
        _, w, _ = self.pin(m, self.tree(m), q, 0)
        shade = np.ones(len(q))
        inside = np.cos(np.repeat(np.linspace(0, TAU, 11, endpoint=False), n)) < -0.35
        shade[inside] = 0.62
        out = Mesh(q, np.array(f), w, rgb=np.repeat(shade[:, None], 3, 1), slot=0, finish=JERSEY)
        nn = normals(out.p, out.f)
        if np.einsum('ij,ij->i', nn, q - np.tile(centre, (k, 1))).sum() < 0:
            out.f = out.f[:, ::-1]
        return out

    # --- bottoms -----------------------------------------------------------
    def legs(self, bottom, radius, ease, folds, finish, stacked=1.0):
        waist = self.hip + 0.062

        def field(p, w):
            hand = w[:, self.arm_ids].sum(1)
            return np.minimum(np.minimum(waist - p[:, 1], p[:, 1] - bottom), 0.3 - hand)
        return self.shell(field, lambda p, w: np.full(len(p), ease), 7,
                          lambda p, w: self.leg(p, w, radius), self.leg_folds(folds, bottom, stacked), finish)

    def waistband(self, m, height=0.034, rgb=(0.93,) * 3, lift=0.0028, **kw):
        top = self.hip + 0.0595
        return self.band(m, 1, top - height, top, lift, wrap=0.006, rgb=rgb, **kw)

    def fly(self, m, tree):
        ys = np.linspace(self.hip + 0.026, self.crotch + 0.045, 6)
        return self.front_patch(m, tree, [[(0.0, y), (0.022 - 0.012 * (i / 5) ** 3, y)] for i, y in enumerate(ys)], lift=0.0022, rgb=(0.9,) * 3)

    def pockets(self, m, tree):
        out = []
        for q in (-1, 1):
            path = [(q * (0.066 + 0.05 * t), self.hip + 0.024 - 0.062 * t ** 1.8) for t in np.linspace(0, 1, 6)]
            out.append(self.line(m, tree, self.on_front(m, tree, path), 0.0045, lift=0.0022, rgb=(0.55,) * 3))
        return out

    def seam(self, m, tree, top, low, rgb, width=0.005, lift=0.0016, slot=0, z=-0.03, finish=None):
        out = []
        for q in (-1, 1):
            ys = np.linspace(top, low, 16)
            g = self.side_grid(m, tree, [z - width / 2, z + width / 2], ys, q)
            out.append(self.patch(m, tree, g, lift=lift, rgb=rgb, slot=slot, finish=finish))
        return out

    def bottoms(self):
        w = 0.96 if self.sex == 'f' else 1.0
        low = 0.05
        ys = [0.05, self.knee, self.crotch]
        r = lambda *v: (lambda y: np.interp(y, ys, np.array(v) * w))
        out = {}

        jeans = self.legs(low, r(0.073, 0.068, 0.084), 0.0068, 0.0042, DENIM)
        tree = self.tree(jeans)
        extra = [self.fly(jeans, tree), *self.pockets(jeans, tree), *self.seam(jeans, tree, self.hip - 0.02, 0.08, (0.72,) * 3)]
        extra.append(self.button(jeans, tree, self.on_front(jeans, tree, [(0.004, self.hip + 0.045)])[0], 0.0075, BRASS))
        for q in (-1, 1):
            back = [[(q * x, y) for x in np.linspace(0.035, 0.115, 5)] for y in np.linspace(self.hip - 0.005, self.hip - 0.095, 5)]
            g = []
            for row in back:
                line = []
                for x, y in row:
                    hit = tree.ray_cast(Vector((x, y, -0.6)), Vector((0, 0, 1)))[0]
                    line.append(np.array(hit) if hit is not None else [x, y, -0.12])
                g.append(line)
            extra.append(self.patch(jeans, tree, g, lift=0.0024, rgb=(0.9,) * 3))
        # Worn lighter at the thighs and knees, as washed denim is.
        p = jeans.p
        front = step(-0.05, 0.05, p[:, 2])
        worn = front * (np.exp(-((p[:, 1] - self.crotch + 0.12) / 0.13) ** 2) + 0.7 * np.exp(-((p[:, 1] - self.knee) / 0.07) ** 2))
        jeans.rgb *= (1 + 0.34 * worn + 0.1 * value_noise(p, 0.05, 2))[:, None]
        cuffs = [self.band(jeans, 1, low + 0.02, low + 0.003, 0.0022, side=q, wrap=0.006, rgb=(0.8,) * 3) for q in (-1, 1)]
        out['jeans'] = [jeans, self.waistband(jeans), *cuffs, *extra]

        cargo = self.legs(low, r(0.079, 0.079, 0.09), 0.0082, 0.0056, WOVEN)
        tree = self.tree(cargo)
        extra = [self.fly(cargo, tree), *self.pockets(cargo, tree)]
        y0 = (self.crotch + self.knee) / 2 + 0.01
        for q in (-1, 1):
            zs = np.linspace(-0.105, 0.035, 6)
            extra.append(self.patch(cargo, tree, self.side_grid(cargo, tree, zs, np.linspace(y0 + 0.06, y0 - 0.1, 6), q), lift=0.013, rgb=(0.95,) * 3))
            extra.append(self.patch(cargo, tree, self.side_grid(cargo, tree, np.linspace(-0.109, 0.039, 6), np.linspace(y0 + 0.068, y0 + 0.018, 4), q), lift=0.0175, rgb=(0.84,) * 3))
        out['cargo'] = [cargo, self.waistband(cargo), *extra]

        slacks = self.legs(low - 0.004, r(0.071, 0.068, 0.084), 0.0074, 0.0021, WOVEN, 0.6)
        tree = self.tree(slacks)
        extra = [self.fly(slacks, tree), *self.pockets(slacks, tree)]
        top = self.J[B['thigh_l']]
        for q in (-1, 1):
            path = [(q * top[0], y) for y in np.linspace(self.crotch + 0.05, 0.06, 14)]
            extra.append(self.line(slacks, tree, self.on_front(slacks, tree, path), 0.007, lift=0.0032, rgb=(1.06,) * 3))
        belt = self.waistband(slacks, 0.03, INK, 0.0042, slot=1, finish=NYLON)
        buckle = self.front_patch(slacks, tree, [[(-0.019, y), (0.019, y)] for y in (self.hip + 0.058, self.hip + 0.034)], lift=0.0075, rgb=BRASS, slot=1, finish=TRIM)
        out['slacks'] = [slacks, belt, buckle, *extra]

        joggers = self.legs(0.085, r(0.054, 0.079, 0.093), 0.0088, 0.0058, JERSEY, 1.3)
        tree = self.tree(joggers)
        extra = self.seam(joggers, tree, self.hip, 0.15, CREAM, 0.022, 0.0042, 1, finish=JERSEY)
        extra += self.pockets(joggers, tree)
        for q in (-1, 1):
            extra.append(self.rim(joggers, lambda p, q=q: q * p[:, 0].mean() - p[:, 1].mean() * 9, [(-0.003, 0.001), (0.005, -0.006), (0.026, -0.011), (0.042, -0.012), (0.044, -0.016)], rgb=(0.72,) * 3))
            path = [(q * (0.012 + 0.014 * t), self.hip + 0.034 - 0.085 * t) for t in np.linspace(0, 1, 5)]
            extra.append(self.line(joggers, tree, self.on_front(joggers, tree, path), 0.006, lift=0.006, rgb=CREAM, slot=1))
        out['joggers'] = [joggers, self.waistband(joggers, 0.042, (0.78,) * 3), *extra]

        bermuda = self.legs(self.knee + 0.035, r(0.09, 0.09, 0.095), 0.0085, 0.0045, WOVEN, 0.4)
        tree = self.tree(bermuda)
        extra = [self.fly(bermuda, tree), *self.pockets(bermuda, tree)]
        turn = [self.band(bermuda, 1, self.knee + 0.062, self.knee + 0.038, 0.0028, side=q, wrap=0.006, rgb=(0.86,) * 3) for q in (-1, 1)]
        out['bermuda'] = [bermuda, self.waistband(bermuda), *turn, *extra]

        end = self.crotch - 0.105
        shorts = self.legs(end, r(0.1, 0.1, 0.1), 0.0095, 0.0048, NYLON, 0.35)
        tree = self.tree(shorts)
        extra = self.seam(shorts, tree, self.hip, end + 0.02, CREAM, 0.02, 0.0042, 1, finish=NYLON)
        piping = [self.band(shorts, 1, end + 0.014, end + 0.003, 0.0026, side=q, wrap=0.006, rgb=CREAM, slot=1) for q in (-1, 1)]
        out['shorts'] = [shorts, self.waistband(shorts, 0.04, (0.8,) * 3), *piping, *extra]
        if self.sex == 'f':
            # Skirts sit at the waist. The game tucks a shirt into them and lets a coat fall over them.
            top = self.waist - 0.004
            leggings = self.legs(0.062, r(0.042, 0.052, 0.074), 0.0055, 0.0011, JERSEY, 0.7)
            tree = self.tree(leggings)
            ends = [self.band(leggings, 1, 0.08, 0.065, 0.0018, side=q, wrap=0.005, rgb=(0.85,) * 3) for q in (-1, 1)]
            out['legging'] = [leggings, self.waistband(leggings, 0.05, (0.88,) * 3), *ends, *self.seam(leggings, tree, self.hip - 0.03, 0.2, (0.8,) * 3, 0.004, 0.0012)]
            skirt = self.skirt(top, self.knee + 0.002, 0.058, 0.0085, WOVEN, soft=5)
            tree = self.tree(skirt)
            buttons = [self.button(skirt, tree, self.on_front(skirt, tree, [(0, y)])[0], 0.0065) for y in np.linspace(self.waist - 0.07, self.knee + 0.05, 7)]
            placket = self.front_patch(skirt, tree, [[(-0.014, y), (0.014, y)] for y in np.linspace(self.waist - 0.04, self.knee + 0.012, 11)], lift=0.0035, rgb=(0.94,) * 3)
            out['skirt'] = [skirt, self.girdle(top + 0.002, top - 0.036, 0.0125), placket, *buttons, self.lining()]
            pleated = self.skirt(top - 0.02, self.knee + 0.035, 0.07, 0.0085, WOVEN, pleats=22, rows=11)
            out['pleats'] = [pleated, self.girdle(top + 0.002, top - 0.042, 0.0135, rgb=(0.9,) * 3), self.lining()]
        return out
