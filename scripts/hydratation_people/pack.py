"""Share one atlas between every piece and write a standard GLB."""
import io, json, struct
import numpy as np
from rig import B, BONES, PARENT
from gltfio import G, local, worlds
from meshes import value_noise

# Source files face +Z. The game walks along +X with the right hand at +Z.
GAME = np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], float)
SIZE = 2048
SPAN = 2.0  # quantized positions cover -2..2 m, undone by each node's scale


class Atlas:
    """Copies the used rectangles of each source image into shared maps."""

    def __init__(self):
        self.jobs = []

    def add(self, meshes, color, normal, scale, gain=(1, 1, 1), whole=False, mask=False):
        islands = []
        for m in meshes:
            if whole:
                islands.append((np.array([0, 0, 1, 1.0]), [(m, np.arange(len(m.p)))]))
                continue
            parent = np.arange(len(m.p))

            def find(i):
                while parent[i] != i:
                    parent[i] = parent[parent[i]]
                    i = parent[i]
                return i
            for a, b, c in m.f:
                parent[find(a)] = find(b)
                parent[find(b)] = find(c)
            root = np.array([find(i) for i in range(len(m.p))])
            for r in np.unique(root):
                ids = np.where(root == r)[0]
                islands.append((np.r_[m.uv[ids].min(0), m.uv[ids].max(0)], [(m, ids)]))
        merged = True
        while merged:
            merged = False
            for i in range(len(islands)):
                for j in range(i + 1, len(islands)):
                    a, b = islands[i][0], islands[j][0]
                    w = np.minimum(a[2:], b[2:]) - np.maximum(a[:2], b[:2])
                    if (w > 0).all() or whole:
                        islands[i] = (np.r_[np.minimum(a[:2], b[:2]), np.maximum(a[2:], b[2:])], islands[i][1] + islands[j][1])
                        islands.pop(j)
                        merged = True
                        break
                if merged:
                    break
        for rect, users in islands:
            s = scale(rect, users) if callable(scale) else scale
            self.jobs.append(dict(rect=rect, users=users, color=color, normal=normal, scale=s, gain=gain, mask=mask))

    def build(self):
        from PIL import Image, ImageDraw, ImageFilter
        cache = {}

        def image(src):
            if isinstance(src, np.ndarray):
                return Image.fromarray(src)
            if src not in cache:
                cache[src] = Image.open(src).convert('RGB')
            return cache[src]
        pad = 5
        for j in self.jobs:
            im = image(j['color'])
            r = j['rect'] * [im.width, im.height, im.width, im.height]
            j['px'] = np.r_[np.maximum(0, np.floor(r[:2] - 3)), np.minimum([im.width, im.height], np.ceil(r[2:] + 3))]
        fit = 1.0
        while True:
            x = y = shelf = 0
            for j in sorted(self.jobs, key=lambda j: -(j['px'][3] - j['px'][1]) * j['scale']):
                j['size'] = np.maximum(4, np.round((j['px'][2:] - j['px'][:2]) * j['scale'] * fit)).astype(int)
                if x + j['size'][0] + pad * 2 > SIZE:
                    x, y, shelf = 0, y + shelf, 0
                j['at'] = (x + pad, y + pad)
                x += j['size'][0] + pad * 2
                shelf = max(shelf, j['size'][1] + pad * 2)
            if y + shelf <= SIZE:
                break
            fit *= 0.98
        print('atlas scale', round(fit, 3), 'rects', len(self.jobs), 'rows', y + shelf)
        color = Image.new('RGB', (SIZE, SIZE), (160, 140, 125))
        normal = Image.new('RGB', (SIZE, SIZE), (128, 128, 255))
        for j in self.jobs:
            used = None
            if j['mask']:
                # Keep only the texels some exported triangle shows.
                im = image(j['color'])
                used = Image.new('L', tuple(int(v) for v in j['size']))
                pen = ImageDraw.Draw(used)
                for m, ids in j['users']:
                    inside = np.zeros(len(m.p), bool)
                    inside[ids] = True
                    q = (m.uv * [im.width, im.height] - j['px'][:2]) * j['size'] / (j['px'][2:] - j['px'][:2])
                    for t in m.f[inside[m.f[:, 0]]]:
                        pen.polygon([tuple(v) for v in q[t]], fill=255, outline=255)
                used = np.asarray(used.filter(ImageFilter.MaxFilter(13)))[..., None] > 0
            for out, src in ((color, j['color']), (normal, j['normal'])):
                if src is None:
                    continue
                im = image(src)
                k = im.width / image(j['color']).width
                w, h = j['size']
                part = im.crop(tuple((j['px'] * k).astype(int))).resize((int(w), int(h)), Image.LANCZOS)
                if out is color and j['gain'] != (1, 1, 1):
                    a = np.asarray(part).astype(float) * np.array(j['gain'])
                    part = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
                if used is not None:
                    a = np.asarray(part)
                    fill = a[used[..., 0]].mean(0) if out is color else np.array([128, 128, 255])
                    part = Image.fromarray(np.where(used, a, fill).astype(np.uint8))
                # Bleed the border so mipmaps do not pick up neighbours.
                big = np.pad(np.asarray(part), ((pad, pad), (pad, pad), (0, 0)), 'edge')
                out.paste(Image.fromarray(big), (j['at'][0] - pad, j['at'][1] - pad))
            im = image(j['color'])
            for m, ids in j['users']:
                px = m.uv[ids] * [im.width, im.height] - j['px'][:2]
                m.atlas = getattr(m, 'atlas', np.zeros((len(m.p), 2)))
                m.atlas[ids] = (np.array(j['at']) + px * j['size'] / (j['px'][2:] - j['px'][:2])) / SIZE
        return color, normal


def plain_skin(color, normal, p, uv, f, size=512):
    """The skin sheets come with grey underwear painted on. Fill it with the
    skin around it, because swimwear has its own outline. What is near on the
    body `p` counts, since the sheet cuts it into islands."""
    from PIL import Image, ImageFilter
    a, n = (np.asarray(Image.open(q).convert('RGB')).astype(float) for q in (color, normal))
    grey = (np.ptp(a, axis=2) < 14) & (a.mean(2) > 90)
    grown = Image.fromarray(grey.astype(np.uint8) * 255).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(15))
    # Where each texel of a small copy lies on the body
    place = np.full((size, size, 3), np.nan)
    for t in f:
        q = uv[t] * size
        lo, hi = np.maximum(0, np.floor(q.min(0) - 1)).astype(int), np.minimum(size, np.ceil(q.max(0) + 1)).astype(int)
        y, x = np.mgrid[lo[1]:hi[1], lo[0]:hi[0]] + 0.5
        (ax, ay), (bx, by), (cx, cy) = q
        area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(area) < 1e-9 or not x.size:
            continue
        v = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / area
        w = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / area
        hit = (v > -0.35) & (w > -0.35) & (v + w < 1.35)
        spot = p[t[0]] + v[..., None] * (p[t[1]] - p[t[0]]) + w[..., None] * (p[t[2]] - p[t[0]])
        inside = (v >= 0) & (w >= 0) & (v + w <= 1)
        old = place[lo[1]:hi[1], lo[0]:hi[0]]
        old[hit & (inside | np.isnan(old[..., 0]))] = spot[hit & (inside | np.isnan(old[..., 0]))]
    hole = np.asarray(grown.resize((size, size), Image.BOX)) > 0
    near = np.asarray(Image.fromarray(hole.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(9))) > 0
    known = ~np.isnan(place[..., 0])
    small = np.asarray(Image.fromarray(a.astype(np.uint8)).resize((size, size), Image.BOX)).astype(float)
    edge = np.argwhere(near & ~hole & known)
    edge = edge[::max(1, len(edge) // 1600)]
    at, tone = place[tuple(edge.T)], small[tuple(edge.T)]
    want = np.argwhere(hole & known)
    out = small.copy()
    for i in range(0, len(want), 2000):
        k = want[i:i + 2000]
        d = np.linalg.norm(place[tuple(k.T)][:, None] - at[None], axis=2)
        w = 1 / (d + 0.012) ** 3
        out[tuple(k.T)] = (w @ tone) / w.sum(1, keepdims=True)
    # Texels just outside the islands take the color of their neighbours.
    lost = hole & ~known
    if lost.any() and len(want):
        for i, j in np.argwhere(lost):
            q = want[np.abs(want - [i, j]).sum(1).argmin()]
            out[i, j] = out[tuple(q)]
    result = []
    for im, new in ((a, out), (n, np.full((size, size, 3), [128.0, 128.0, 255.0]))):
        wide = (im.shape[1], im.shape[0])
        soft = np.asarray(grown.resize(wide).filter(ImageFilter.GaussianBlur(4 if new is out else 10))).astype(float)[..., None] / 255
        solid = np.asarray(grown.resize(wide))[..., None] > 127
        big = np.stack([np.asarray(Image.fromarray(new[..., c].astype(np.float32)).resize(wide, Image.BICUBIC)) for c in range(3)], -1)
        k = np.where(solid, 1, soft)
        result.append(np.clip(im * (1 - k) + big * k, 0, 255).astype(np.uint8))
    return result


def strand_patch(kind):
    """Neutral hair fibres for locks that have no sculpted texture."""
    h, w = 256, 128
    rng = np.random.default_rng(5)
    if kind == 'strand':
        base = rng.random(w * 2)
        x = np.arange(w)
        fibre = sum(np.interp(x, np.linspace(0, w, k + 1), np.r_[rng.random(k), 0][:k + 1]) * g for k, g in ((9, 0.5), (23, 0.32), (51, 0.24)))
        fibre[-6:] = np.linspace(fibre[-6], fibre[0], 6)
        z = np.tile(fibre, (h, 1)) + 0.05 * base[:w]
    else:
        yy, xx = np.mgrid[0:h, 0:w]
        q = np.c_[xx.reshape(-1), yy.reshape(-1), np.zeros(w * h)].astype(float)
        z = (value_noise(q, 7, 1) + 0.6 * value_noise(q, 3.5, 2)).reshape(h, w) * 0.4 + 0.5
    z = (z - z.min()) / (z.max() - z.min())
    c = (178 + 70 * z)[..., None].repeat(3, 2).astype(np.uint8)
    gx, gy = np.gradient(z, axis=1) * 3.2, np.gradient(z, axis=0) * 3.2
    n = np.stack([-gx, gy, np.ones_like(z)], -1)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return c, ((n * 0.5 + 0.5) * 255).astype(np.uint8)


def quat(m):
    t = np.trace(m)
    if t > 0:
        s = np.sqrt(t + 1) * 2
        q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(m)))
        j, k = (i + 1) % 3, (i + 2) % 3
        s = np.sqrt(max(1e-12, 1 + m[i, i] - m[j, j] - m[k, k])) * 2
        q = [0, 0, 0, (m[k, j] - m[j, k]) / s]
        q[i], q[j], q[k] = s / 4, (m[j, i] + m[i, j]) / s, (m[k, i] + m[i, k]) / s
    return np.array(q) / np.linalg.norm(q)


def motions(src, joints, clips, rate=30):
    """World-space retargeting. Every bone of ours rests with no rotation."""
    g = G(f'{src}/anim/UAL1_Standard.glb')
    nodes = {n.get('name'): i for i, n in enumerate(g.j['nodes'])}
    rest, _ = worlds(g.j)
    ortho = lambda m: m / np.linalg.norm(m, axis=0)
    out = {}
    for name in clips:
        a = next(x for x in g.j['animations'] if x['name'] == name)
        tracks, length = {}, 0
        for c in a['channels']:
            s = a['samplers'][c['sampler']]
            t, v = g.acc(s['input'])[:, 0], g.acc(s['output']).astype(float)
            length = max(length, t[-1])
            tracks.setdefault(c['target']['node'], {})[c['target']['path']] = (t, v)
        count = max(2, int(round(length * rate)) + 1)
        times = np.linspace(0, length, count)
        rot, move = np.zeros((count, len(BONES), 4)), np.zeros((count, 3))
        last = None
        feet = np.zeros((count, 2, 2))
        for k, t in enumerate(times):
            over = {}
            for i, tr in tracks.items():
                n = dict(g.j['nodes'][i])
                for path, (ts, v) in tr.items():
                    j = int(np.clip(np.searchsorted(ts, t) - 1, 0, max(0, len(ts) - 2)))
                    u = 0 if len(ts) < 2 else np.clip((t - ts[j]) / max(1e-9, ts[j + 1] - ts[j]), 0, 1)
                    a0, a1 = v[j], v[min(j + 1, len(ts) - 1)]
                    if path == 'rotation' and a0 @ a1 < 0:
                        a1 = -a1
                    n[path] = (a0 * (1 - u) + a1 * u).tolist()
                    if path == 'rotation':
                        n[path] = (np.array(n[path]) / np.linalg.norm(n[path])).tolist()
                over[i] = local(n)
            W, _ = worlds(g.j, over)
            D = [ortho(W[nodes[b]][:3, :3]) @ ortho(rest[nodes[b]][:3, :3]).T for b in BONES]
            for i in range(len(BONES)):
                r = D[i] if PARENT[i] < 0 else D[PARENT[i]].T @ D[i]
                q = quat(GAME @ r @ GAME.T)
                if last is not None and q @ last[i] < 0:
                    q = -q
                rot[k, i] = q
            last = rot[k]
            # Keep the soles at the height they have on the source mannequin.
            place = {}
            for sex, J in joints.items():
                pos = np.zeros((len(BONES), 3))
                for i in range(1, len(BONES)):
                    par = PARENT[i]
                    pos[i] = pos[par] + D[par] @ (J[i] - J[par])
                ours = min(pos[B[n]][1] - J[B[n]][1] for n in ('foot_l', 'foot_r', 'ball_l', 'ball_r')) + J[0][1]
                theirs = min(W[nodes[n]][1, 3] - rest[nodes[n]][1, 3] for n in ('foot_l', 'foot_r', 'ball_l', 'ball_r'))
                place[sex] = theirs - ours
                if sex == 'm':
                    feet[k] = [pos[B['ball_l']][[2, 1]], pos[B['ball_r']][[2, 1]]]
            d = W[nodes['pelvis']][:3, 3] - rest[nodes['pelvis']][:3, 3]
            d = np.array([d[0], np.mean(list(place.values())), d[2]])
            move[k] = GAME @ d
            feet[k] += [d[2], d[1]]
        # Ground covered per cycle, and when in the cycle the left foot leads.
        x, y = feet[..., 0], feet[..., 1]
        pace = -np.gradient(x, times, axis=0)
        planted = (y < y.min(0) + 0.012) & (pace > 0)
        lead = np.exp(-2j * np.pi * times[:-1] / length) @ (x[:-1, 0] - x[:-1, 1])
        out[name] = (times, rot, move, dict(stride=round(float(np.median(pace[planted]) * length) if planted.any() else 0, 4), lead=round(float(-np.angle(lead) / 2 / np.pi) % 1, 4)))
    return out


class Writer:
    TYPES = {np.dtype('float32'): 5126, np.dtype('uint16'): 5123, np.dtype('uint8'): 5121, np.dtype('int8'): 5120, np.dtype('int16'): 5122}

    def __init__(self):
        self.j = dict(asset=dict(version='2.0', generator='Hydratation City people'), extensionsUsed=['KHR_mesh_quantization', 'EXT_texture_webp'],
                      extensionsRequired=['KHR_mesh_quantization', 'EXT_texture_webp'], scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[],
                      accessors=[], bufferViews=[], images=[], textures=[], materials=[], animations=[], buffers=[{}])
        self.bin = bytearray()

    def view(self, data, **kw):
        while len(self.bin) % 4:
            self.bin.append(0)
        self.j['bufferViews'].append(dict(buffer=0, byteOffset=len(self.bin), byteLength=len(data), **kw))
        self.bin += data
        return len(self.j['bufferViews']) - 1

    def accessor(self, a, normalized=False, bounds=False, target=None, padded=False):
        a = np.ascontiguousarray(a)
        k = 1 if a.ndim == 1 else a.shape[1]
        kw = {}
        if target:
            kw['target'] = target
        if target == 34962:
            kw['byteStride'] = a.dtype.itemsize * k
        item = dict(bufferView=self.view(a.tobytes(), **kw), componentType=self.TYPES[a.dtype], count=len(a), type={1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}[3 if padded else k])
        if normalized:
            item['normalized'] = True
        if bounds:
            item['min'], item['max'] = np.atleast_1d(a.min(0)).astype(float).tolist()[:3], np.atleast_1d(a.max(0)).astype(float).tolist()[:3]
        self.j['accessors'].append(item)
        return len(self.j['accessors']) - 1

    def piece(self, name, m):
        n = m.n @ GAME.T
        order = np.argsort(-m.w, axis=1)[:, :4]
        w = np.take_along_axis(m.w, order, 1)
        w = w / np.maximum(1e-9, w.sum(1, keepdims=True))
        w8 = np.floor(w * 255 + 0.5).astype(int)
        w8[:, 0] += 255 - w8.sum(1)
        rgb = np.sqrt(np.clip(m.rgb / 4, 0, 1))
        rgba = np.c_[np.round(rgb * 255), m.slot * 128 + m.finish].astype(np.uint8)
        uv = getattr(m, 'atlas', np.full((len(m.p), 2), -1.0))
        at = dict(
            POSITION=self.accessor(np.c_[np.round((m.p @ GAME.T) / SPAN * 32767), np.zeros(len(n))].astype(np.int16), True, bounds=True, target=34962, padded=True),
            NORMAL=self.accessor(np.c_[np.round(n * 127), np.zeros(len(n))].astype(np.int8), True, target=34962, padded=True),
            TEXCOORD_0=self.accessor(np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16), True, target=34962),
            COLOR_0=self.accessor(rgba, True, target=34962),
            JOINTS_0=self.accessor(np.where(w8 > 0, order, 0).astype(np.uint8), target=34962),
            WEIGHTS_0=self.accessor(w8.astype(np.uint8), True, target=34962))
        assert len(m.p) < 65536
        self.j['meshes'].append(dict(name=name, primitives=[dict(attributes=at, indices=self.accessor(m.f.reshape(-1).astype(np.uint16), target=34963), material=0)]))
        self.j['nodes'].append(dict(name=name, mesh=len(self.j['meshes']) - 1, scale=[SPAN] * 3))
        self.j['scenes'][0]['nodes'].append(len(self.j['nodes']) - 1)

    def image(self, im, quality):
        out = io.BytesIO()
        im.save(out, 'WEBP', quality=quality, method=6)
        self.j['images'].append(dict(bufferView=self.view(out.getvalue()), mimeType='image/webp'))
        k = len(self.j['images']) - 1
        self.j['textures'].append(dict(extensions=dict(EXT_texture_webp=dict(source=k))))
        return k, len(out.getvalue())

    def save(self, path):
        while len(self.bin) % 4:
            self.bin.append(0)
        self.j['buffers'][0]['byteLength'] = len(self.bin)
        head = json.dumps({k: v for k, v in self.j.items() if v != []}, separators=(',', ':')).encode()
        head += b' ' * (-len(head) % 4)
        total = 28 + len(head) + len(self.bin)
        with open(path, 'wb') as f:
            f.write(struct.pack('<4sII', b'glTF', 2, total) + struct.pack('<I4s', len(head), b'JSON') + head + struct.pack('<I4s', len(self.bin), b'BIN\0') + bytes(self.bin))
        return total
