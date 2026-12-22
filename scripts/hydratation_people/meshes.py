"""Small indexed-mesh toolkit for the character build (numpy only).

Coordinates follow the source files: metres, Y up, facing +Z, left is +X.
"""
import numpy as np


class Mesh:
    """Vertices with parallel attributes. `rgb` multiplies the garment colour,
    `slot` picks who supplies that colour and `finish` selects the fabric."""

    def __init__(self, p, f, w, uv=None, n=None, rgb=None, slot=0, finish=0):
        k = len(p)
        self.p = np.asarray(p, float)
        self.f = np.asarray(f, int).reshape(-1, 3)
        self.w = np.asarray(w, float)
        self.uv = np.zeros((k, 2)) if uv is None else np.asarray(uv, float)
        self.n = n
        self.rgb = np.ones((k, 3)) if rgb is None else np.broadcast_to(np.asarray(rgb, float), (k, 3)).copy()
        self.slot = np.broadcast_to(np.asarray(slot, float), (k,)).copy()
        self.finish = np.broadcast_to(np.asarray(finish, float), (k,)).copy()

    def copy(self):
        m = Mesh(self.p.copy(), self.f.copy(), self.w.copy(), self.uv.copy(), None if self.n is None else self.n.copy(), self.rgb)
        m.slot, m.finish = self.slot.copy(), self.finish.copy()
        return m

    def columns(self):
        n = np.zeros_like(self.p) if self.n is None else self.n
        return np.hstack([self.p, n, self.uv, self.rgb, self.slot[:, None], self.finish[:, None], self.w])

    def rebuilt(self, cols, f):
        m = Mesh(cols[:, :3], f, cols[:, 13:], cols[:, 6:8], None if self.n is None else cols[:, 3:6], cols[:, 8:11])
        m.slot, m.finish = np.round(cols[:, 11]), np.round(cols[:, 12])
        return m.compact()

    def compact(self):
        used = np.unique(self.f)
        remap = np.full(len(self.p), -1)
        remap[used] = np.arange(len(used))
        self.f = remap[self.f]
        for key in ('p', 'w', 'uv', 'rgb', 'slot', 'finish'):
            setattr(self, key, getattr(self, key)[used])
        if self.n is not None:
            self.n = self.n[used]
        return self


def weld(p, digits=5):
    _, first, inverse = np.unique(np.round(p, digits), axis=0, return_index=True, return_inverse=True)
    return first, inverse.reshape(-1)


def normals(p, f):
    a, b, c = p[f[:, 0]], p[f[:, 1]], p[f[:, 2]]
    face = np.cross(b - a, c - a)
    n = np.zeros_like(p)
    for i in range(3):
        np.add.at(n, f[:, i], face)
    return n / np.maximum(1e-12, np.linalg.norm(n, axis=1, keepdims=True))


def edges(f):
    e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    return e


def boundary(f):
    """Directed boundary edges."""
    e = edges(f)
    key = {}
    for a, b in e:
        key[(a, b)] = True
    return np.array([(a, b) for a, b in key if (b, a) not in key], int).reshape(-1, 2)


def smooth(p, f, rounds, amount=0.5, mask=None, pin=None):
    e = edges(f)
    e = np.unique(np.sort(e, axis=1), axis=0)
    count = np.zeros(len(p))
    np.add.at(count, e[:, 0], 1)
    np.add.at(count, e[:, 1], 1)
    rate = np.full(len(p), amount) if mask is None else amount * mask
    if pin is not None:
        rate = rate.copy()
        rate[pin] = 0
    p = p.copy()
    for _ in range(rounds):
        total = np.zeros_like(p)
        np.add.at(total, e[:, 0], p[e[:, 1]])
        np.add.at(total, e[:, 1], p[e[:, 0]])
        p += rate[:, None] * (total / np.maximum(1, count)[:, None] - p)
    return p


def clip(m, field):
    """Keep the part of the mesh where field > 0, cutting triangles exactly."""
    d = np.where(np.abs(field) < 1e-6, 1e-6, field)
    cols, extra, cache, faces = m.columns(), [], {}, []

    def cut(a, b):
        key = (min(a, b), max(a, b))
        if key not in cache:
            t = d[a] / (d[a] - d[b])
            row = cols[a] * (1 - t) + cols[b] * t
            row[11:13] = cols[a if d[a] > 0 else b][11:13]
            cache[key] = len(cols) + len(extra)
            extra.append(row)
        return cache[key]

    for tri in m.f:
        inside = d[tri] > 0
        if inside.all():
            faces.append(tri)
        elif inside.any():
            poly = []
            for i in range(3):
                a, b = tri[i], tri[(i + 1) % 3]
                if d[a] > 0:
                    poly.append(a)
                if (d[a] > 0) != (d[b] > 0):
                    poly.append(cut(a, b))
            for i in range(1, len(poly) - 1):
                faces.append((poly[0], poly[i], poly[i + 1]))
    if extra:
        cols = np.vstack([cols, extra])
    return m.rebuilt(cols, np.array(faces, int))


def hem(m, depth=0.012, inset=0.006):
    """Fold every open edge inwards so cloth has a visible thickness."""
    b = boundary(m.f)
    if not len(b):
        return m
    n = normals(m.p, m.f)
    ids = np.unique(b)
    # The direction back into the cloth, away from the open edge.
    inner = np.zeros_like(m.p)
    count = np.zeros(len(m.p))
    on_edge = np.zeros(len(m.p), bool)
    on_edge[ids] = True
    for a, c in edges(m.f):
        for u, v in ((a, c), (c, a)):
            if on_edge[u] and not on_edge[v]:
                inner[u] += m.p[v] - m.p[u]
                count[u] += 1
    d = inner[ids] / np.maximum(1, count[ids])[:, None]
    d /= np.maximum(1e-9, np.linalg.norm(d, axis=1, keepdims=True))
    cols = m.columns()
    ring = cols[ids].copy()
    ring[:, :3] = m.p[ids] - n[ids] * inset
    ring2 = cols[ids].copy()
    ring2[:, :3] = m.p[ids] - n[ids] * inset * 1.3 + d * depth
    ring2[:, 8:11] *= 0.55
    at = {v: i for i, v in enumerate(ids)}
    k, r = len(cols), len(ids)
    faces = [m.f]
    for a, c in b:
        i, j = at[a], at[c]
        faces.append([[c, a, k + i], [c, k + i, k + j], [k + j, k + i, k + r + i], [k + j, k + r + i, k + r + j]])
    return m.rebuilt(np.vstack([cols, ring, ring2]), np.vstack(faces))


def join(*parts):
    parts = [m for m in parts if m is not None and len(m.f)]
    cols, faces, base = [], [], 0
    for m in parts:
        m = m.copy()
        if m.n is None:
            m.n = normals(m.p, m.f)
        cols.append(m.columns())
        faces.append(m.f + base)
        base += len(m.p)
    out = parts[0].copy()
    out.n = np.zeros_like(out.p)
    return out.rebuilt(np.vstack(cols), np.vstack(faces))


def loft(rings, closed=True, cap=False):
    """Rings of equal length -> positions and faces, outward for CCW rings."""
    rings = np.asarray(rings, float)
    k, n = rings.shape[:2]
    p = rings.reshape(-1, 3)
    f = []
    for j in range(k - 1):
        for i in range(n if closed else n - 1):
            a, b = j * n + i, j * n + (i + 1) % n
            c, d = a + n, b + n
            f += [(a, b, d), (a, d, c)]
    if cap:
        for j, flip in ((0, True), (k - 1, False)):
            mid = len(p)
            p = np.vstack([p, rings[j].mean(0)])
            for i in range(n):
                a, b = j * n + i, j * n + (i + 1) % n
                f.append((mid, b, a) if flip else (mid, a, b))
    return p, np.array(f)


def value_noise(p, scale, seed=0):
    """Smooth 3D value noise in [-1, 1]."""
    q = np.asarray(p) / scale + 100 + seed * 7.13
    i = np.floor(q).astype(int)
    t = q - i
    t = t * t * (3 - 2 * t)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = np.sin((i[:, 0] + dx) * 127.1 + (i[:, 1] + dy) * 311.7 + (i[:, 2] + dz) * 74.7) * 43758.5453
                h = h - np.floor(h)
                wx = t[:, 0] if dx else 1 - t[:, 0]
                wy = t[:, 1] if dy else 1 - t[:, 1]
                wz = t[:, 2] if dz else 1 - t[:, 2]
                out = out + h * wx * wy * wz
    return out * 2 - 1


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
