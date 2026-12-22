#!/usr/bin/env python3
"""Build page/game/hydratation-city/models/weapons.glb from five CC0 models.

Sources (all CC0 1.0), each in its own folder under <folder>:
  pistol/    https://polyhaven.com/a/service_pistol          (glTF, 1k textures)
  sniper/    https://polyhaven.com/a/bolt_action_rifle_7_62  (glTF, 1k textures)
  revolver/  https://opengameart.org/content/detective-special-revolver (.blend)
  ak/        https://opengameart.org/content/akm             (.blend)
  rpg7/      https://opengameart.org/content/low-poly-rpg7   (the zip, extracted)

  python3 scripts/build_hydratation_weapons.py <folder> [--blender PATH]

Needs Blender 4.x, numpy and Pillow. Every weapon leaves this script at real
size with the muzzle along +X, up along +Y and the origin inside the grip,
where the hand closes. arsenal.js holds the other points, such as the sights.
"""
import argparse, os, pickle, subprocess, sys, tempfile
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(os.path.abspath(__file__)).parent
OUT = HERE.parent / 'page/game/hydratation-city/models/weapons.glb'
SPAN = 1.25  # quantized positions cover this many metres either way

# `ahead` is the source axis of the muzzle, with Z up. `grip` is (ahead, up) in
# source units. `parts` gives each object its triangle budgets, near and far.
SPEC = {
    'pistol': dict(file='pistol/service_pistol.gltf', ahead=(1, 0, 0), grip=(0.001, 0.012), scale=1, parts={
        'service_pistol_pistol_a': (4946, 420), 'service_pistol_slide_a': (2212, 200),
        'service_pistol_hammer_a': (272, 0), 'service_pistol_trigger_a': (126, 0)}),
    'revolver': dict(file='revolver/detectivespecial46.blend', ahead=(0, 1, 0), grip=(-0.061, 0.0007), scale=1.1, skip='Bullet', parts={
        'Revolver': (4604, 700)}),
    'machineGun': dict(file='ak/akm54.blend', ahead=(0, 1, 0), grip=(-0.196, -0.079), scale=0.93, parts={'AKM': (5322, 900)}),
    'sniper': dict(file='sniper/bolt_action_rifle_7_62.gltf', ahead=(1, 0, 0), grip=(-0.349, 0.0115), scale=0.95, extra='accesories', parts={
        'bolt_action_rifle_7_62': (6200, 520), 'bolt_action_rifle_7_62_scope': (2400, 200), 'bolt_action_rifle_7_62_bolt_a': (900, 60),
        'bolt_action_rifle_7_62_bolt_b': (500, 60), 'bolt_action_rifle_7_62_trigger': (104, 0)}),
    # The launcher was exported at an angle. Its rocket points the way.
    'launcher': dict(file='rpg7/RPG7.fbx', ahead='RPG7 Rocket', grip=(0.231, 0.0183), scale=0.56, parts={'RPG7': (746, 746)}),
    'rocket': dict(file='rpg7/RPG7.fbx', ahead='RPG7 Rocket', grip=(0.231, 0.0183), scale=0.56, parts={'RPG7 Rocket': (268, 268)}),
}


def extract(folder, key, out):
    """Runs inside Blender: read, simplify and measure one weapon."""
    import bpy
    import numpy as np
    spec = SPEC[key]
    source = str(Path(folder) / spec['file'])
    if source.endswith('.blend'):
        bpy.ops.wm.open_mainfile(filepath=source, load_ui=False, use_scripts=False)
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        (bpy.ops.import_scene.gltf if source.endswith('.gltf') else bpy.ops.import_scene.fbx)(filepath=source)

    def points(o):
        v = np.empty(len(o.data.vertices) * 3)
        o.data.vertices.foreach_get('co', v)
        m = np.array(o.matrix_world)
        return v.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]

    objects = bpy.data.objects
    if isinstance(spec['ahead'], str):
        p = points(objects[spec['ahead']])
        ahead = np.linalg.svd(p - p.mean(0), full_matrices=False)[2][0]
        ahead = ahead * np.sign(ahead[0])
    else:
        ahead = np.array(spec['ahead'], float)
    right = np.cross(ahead, [0, 0, 1])
    right /= np.linalg.norm(right)
    up = np.cross(right, ahead)
    flat = np.array([ahead[0], ahead[1], 0])
    origin = flat / np.linalg.norm(flat) * spec['grip'][0] + np.array([0, 0, spec['grip'][1]])
    if isinstance(spec['ahead'], str):
        # Follow the bore sideways to the grip.
        c = p.mean(0)
        origin += right * ((c - origin) @ right)
    turn = np.array([ahead, up, right])
    levels = []
    for level in (0, 1):
        pieces = []
        for name, budget in spec['parts'].items():
            if not budget[level]:
                continue
            o = objects[name].copy()
            o.data = objects[name].data.copy()
            bpy.context.scene.collection.objects.link(o)
            o.modifiers.clear()
            o.data.calc_loop_triangles()
            total = len(o.data.loop_triangles)
            if budget[level] < total:
                o.modifiers.new('less', 'DECIMATE').ratio = budget[level] / total
            bpy.context.view_layer.update()
            mesh = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
            mesh.calc_loop_triangles()
            m = np.array(objects[name].matrix_world)[:3]
            co = np.array([v.co for v in mesh.vertices]) @ m[:, :3].T + m[:, 3]
            normal = np.array([n.vector for n in mesh.corner_normals]) @ np.linalg.inv(m[:, :3])
            uv = np.array([u.uv for u in mesh.uv_layers.active.data])
            names = [s.name if s else '' for s in mesh.materials]
            for t in mesh.loop_triangles:
                material = names[t.material_index] if names else ''
                if spec.get('skip') and spec['skip'] in material:
                    continue
                extra = bool(spec.get('extra') and spec['extra'] in material)
                order = t.loops if np.linalg.det(m[:, :3]) > 0 else t.loops[::-1]
                pieces.extend(np.r_[co[mesh.loops[i].vertex_index], normal[i], uv[i], extra] for i in order)
        rows = np.array(pieces)
        rows[:, :3] = (rows[:, :3] - origin) @ turn.T * spec['scale']
        rows[:, 3:6] = rows[:, 3:6] @ turn.T
        rows[:, 3:6] /= np.maximum(1e-9, np.linalg.norm(rows[:, 3:6], axis=1))[:, None]
        _, first, index = np.unique(np.round(rows, 4 if level else 5), axis=0, return_index=True, return_inverse=True)
        levels.append((rows[first], index.reshape(-1, 3)))
    images = {}
    if source.endswith('.blend'):
        for name, use in {'Material_BaseColor.png': 'color', 'Material_Normal.png': 'normal', 'Material_Roughness.png': 'rough', 'Material_Metallic.png': 'metal',
                          'Material_AmbientOcclusion.png': 'ao', 'RevolverBaseColor.png': 'color', 'RevolverNormals.png': 'normal', 'Roughness': 'rough',
                          'Metalness.png': 'metal', 'AO': 'ao'}.items():
            image = bpy.data.images.get(name)
            if image:
                images[use] = f'{out}.{use}.png'
                image.file_format = 'PNG'
                image.save(filepath=images[use])
    pickle.dump(dict(levels=levels, images=images), open(out, 'wb'))


def main():
    import numpy as np
    from PIL import Image
    sys.path.insert(0, str(HERE / 'hydratation_people'))
    from pack import Writer
    a = argparse.ArgumentParser()
    a.add_argument('source', type=Path)
    a.add_argument('--blender', default='/Applications/Blender.app/Contents/MacOS/Blender')
    a.add_argument('--out', type=Path, default=OUT)
    a = a.parse_args()
    src, work = a.source.resolve(), Path(tempfile.mkdtemp())
    models = {}
    queue = list(SPEC)
    while queue:
        batch, queue = queue[:3], queue[3:]
        runs = [subprocess.Popen([a.blender, '-b', '--factory-startup', '--disable-autoexec', '--python-exit-code', '1', '-P', os.path.abspath(__file__),
                                  '--', str(src), key, str(work / key)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True) for key in batch]
        for key, r in zip(batch, runs):
            text = r.communicate()[0]
            if r.returncode:
                sys.exit(text)
            models[key] = pickle.load(open(work / key, 'rb'))

    def load(path, size, mode='RGB'):
        return Image.open(path).convert(mode).resize((size, size), Image.LANCZOS)

    def haven(name, part, size):
        """Poly Haven ships occlusion, roughness and metalness in one image."""
        return load(src / f'{name}_{part}_1k.jpg', size)

    def separate(key, size):
        i = models[key]['images']
        return Image.merge('RGB', [load(i[k], size, 'L') if k in i else Image.new('L', (size, size), 255) for k in ('ao', 'rough', 'metal')])

    sheets = {'pistol': [haven('pistol/textures/service_pistol', *k) for k in (('diff', 1024), ('nor_gl', 1024), ('arm', 512))]}
    for key in ('revolver', 'machineGun'):
        sheets[key] = [load(models[key]['images']['color'], 1024), load(models[key]['images']['normal'], 1024), separate(key, 512)]
    both = []
    for part, size in (('diff', 1024), ('nor_gl', 1024), ('arm', 512)):
        wide = Image.new('RGB', (size * 3 // 2, size), (128, 128, 255) if part == 'nor_gl' else (0, 0, 0))
        wide.paste(haven('sniper/textures/bolt_action_rifle_7_62', part, size), (0, 0))
        wide.paste(haven('sniper/textures/bolt_action_rifle_7_62_accesories', part, size // 2), (size, 0))
        both.append(wide)
    sheets['sniper'] = both
    sheets['launcher'] = [Image.open(src / 'rpg7/RPG7.png').convert('RGB')]

    out = Writer()
    out.j['asset']['generator'] = 'Hydratation City weapons'
    names = list(sheets)
    for key, model in models.items():
        for level, (rows, index) in enumerate(model['levels']):
            # Blender counts V from the bottom.
            uv = np.c_[rows[:, 6], 1 - rows[:, 7]]
            if key == 'sniper':
                extra = rows[:, 8:9] > 0
                uv = np.where(extra, np.c_[2 / 3 + uv[:, 0] / 3, uv[:, 1] / 2], np.c_[uv[:, 0] * 2 / 3, uv[:, 1]])
            assert np.abs(rows[:, :3]).max() < SPAN, key
            pad = np.zeros(len(rows))
            at = dict(
                POSITION=out.accessor(np.c_[np.round(rows[:, :3] / SPAN * 32767), pad].astype(np.int16), True, bounds=True, target=34962, padded=True),
                NORMAL=out.accessor(np.c_[np.round(rows[:, 3:6] * 127), pad].astype(np.int8), True, target=34962, padded=True),
                TEXCOORD_0=out.accessor(np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16), True, target=34962))
            name = key + ('.far' if level else '')
            out.j['meshes'].append(dict(name=name, primitives=[dict(attributes=at, indices=out.accessor(index.reshape(-1).astype(np.uint16), target=34963),
                                                                    material=names.index('launcher' if key == 'rocket' else key))]))
            out.j['nodes'].append(dict(name=name, mesh=len(out.j['meshes']) - 1, scale=[SPAN] * 3))
            out.j['scenes'][0]['nodes'].append(len(out.j['nodes']) - 1)
            print(name, len(index), 'triangles', rows[:, :3].min(0).round(3), rows[:, :3].max(0).round(3), 'uv', uv.min().round(2), uv.max().round(2))
    for key, images in sheets.items():
        ids = [out.image(im, q) for im, q in zip(images, (86, 84, 80))]
        print(key, [round(size / 1024) for _, size in ids], 'KB')
        m = dict(name=key, pbrMetallicRoughness=dict(baseColorTexture=dict(index=ids[0][0]), metallicFactor=0.25, roughnessFactor=0.55))
        if len(ids) > 1:
            m['pbrMetallicRoughness'].update(metallicFactor=1, roughnessFactor=1, metallicRoughnessTexture=dict(index=ids[2][0]))
            m['normalTexture'], m['occlusionTexture'] = dict(index=ids[1][0]), dict(index=ids[2][0])
        out.j['materials'].append(m)
    out.j['asset']['extras'] = dict(license='CC0 1.0', span=SPAN)
    print(a.out, round(out.save(a.out) / 1024), 'KB')


if __name__ == '__main__':
    try:
        import bpy  # noqa: F401
    except ImportError:
        main()
    else:
        extract(*sys.argv[sys.argv.index('--') + 1:])
