"""Edge collapse in Blender. Shading and weights stay those of the detailed mesh."""
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from meshes import Mesh, normals


def decimate(m, target):
    """Collapse edges in Blender, keeping UVs, weights and colour regions."""
    if m.n is None:
        m.n = normals(m.p, m.f)
    key = np.c_[np.round(m.p / 1e-5), m.slot, m.finish]
    _, first, inverse = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inverse = inverse.reshape(-1)
    f = inverse[m.f]
    ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])
    f, corner = f[ok], m.f[ok]
    me = bpy.data.meshes.new('d')
    me.from_pydata(m.p[first].tolist(), [], f.tolist())
    uv = me.uv_layers.new(name='uv')
    uv.data.foreach_set('uv', m.uv[corner.reshape(-1)].reshape(-1))
    ob = bpy.data.objects.new('d', me)
    bpy.context.collection.objects.link(ob)
    if len(f) > target:
        mod = ob.modifiers.new('d', 'DECIMATE')
        mod.ratio = target / len(f)
        mod.use_collapse_triangulate = True
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    out = ev.to_mesh()
    out.calc_loop_triangles()
    p = np.empty(len(out.vertices) * 3)
    out.vertices.foreach_get('co', p)
    p = p.reshape(-1, 3)
    n = len(out.loop_triangles)
    loops, vs = np.empty(n * 3, int), np.empty(n * 3, int)
    out.loop_triangles.foreach_get('loops', loops)
    out.loop_triangles.foreach_get('vertices', vs)
    u = np.empty(len(out.loops) * 2)
    out.uv_layers[0].data.foreach_get('uv', u)
    u = u.reshape(-1, 2)[loops]
    # Everything except UVs is read back from the detailed surface.
    regions = {}
    for r in np.unique(np.c_[m.slot, m.finish], axis=0):
        pick = np.where((m.slot[m.f[:, 0]] == r[0]) & (m.finish[m.f[:, 0]] == r[1]))[0]
        regions[tuple(r)] = (pick, BVHTree.FromPolygons(m.p.tolist(), m.f[pick].tolist()))
    comp = np.full(len(p), -1)
    parent = np.arange(len(p))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    tri = vs.reshape(-1, 3)
    for a, b, c in tri:
        parent[find(a)] = find(b)
        parent[find(b)] = find(c)
    root = np.array([find(i) for i in range(len(p))])
    votes = {}
    dist = {r: np.array([t.find_nearest(Vector(q))[3] for q in p]) for r, (_, t) in regions.items()} if len(regions) > 1 else None
    names = list(regions)
    if dist:
        table = np.stack([dist[r] for r in names], 1)
        for c in np.unique(root):
            votes[c] = names[int(np.argmin(table[root == c].mean(0)))]
    cols = np.zeros((len(p), 3 + 3 + 2 + m.w.shape[1]))
    for i, q in enumerate(p):
        r = votes[root[i]] if dist else names[0]
        pick, t = regions[r]
        loc, _, k, _ = t.find_nearest(Vector(q))
        ids = m.f[pick[k]]
        a, b, c = m.p[ids]
        v0, v1, v2 = b - a, c - a, np.array(loc) - a
        d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1
        den = max(1e-18, d00 * d11 - d01 * d01)
        y, z = (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den
        bary = np.clip([1 - y - z, y, z], 0, 1)
        bary /= bary.sum()
        cols[i] = np.r_[bary @ m.n[ids], bary @ m.rgb[ids], r, bary @ m.w[ids]]
    ev.to_mesh_clear()
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    pair = np.c_[vs, np.round(u * 65536)]
    _, first, inverse = np.unique(pair, axis=0, return_index=True, return_inverse=True)
    inverse = inverse.reshape(-1)
    v = vs[first]
    out = Mesh(p[v], inverse.reshape(-1, 3), cols[v, 8:], u[first], cols[v, :3], cols[v, 3:6], cols[v, 6], cols[v, 7])
    # Shading stays detailed except where a collapsed face now points away.
    flat = normals(p, tri)[v]
    away = np.einsum('ij,ij->i', out.n, flat) < 0.3
    out.n[away] = flat[away]
    out.n /= np.maximum(1e-9, np.linalg.norm(out.n, axis=1, keepdims=True))
    return out
