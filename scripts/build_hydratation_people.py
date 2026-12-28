#!/usr/bin/env python3
"""Build page/game/hydratation-city/models/people.glb from two CC0 packs.

Sources (Quaternius, CC0 1.0), extracted flat into <folder>/base and <folder>/anim:
  https://quaternius.itch.io/universal-base-characters   (Standard, glTF files and textures)
  https://quaternius.itch.io/universal-animation-library (Standard, UAL1_Standard.glb)

  python3 scripts/build_hydratation_people.py <folder> [--blender PATH]

Needs Blender 4.x, numpy and Pillow.
"""
import argparse, json, pickle, subprocess, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / 'hydratation_people'))
sys.dont_write_bytecode = True
import numpy as np
from PIL import Image
from meshes import Mesh, join
from pack import Atlas, Writer, motions, plain_skin, strand_patch
from rig import BONES, PARENT

OUT = HERE.parent / 'page/game/hydratation-city/models/people.glb'
CLIPS = ['Idle_Loop', 'Idle_Talking_Loop', 'Walk_Loop', 'Walk_Formal_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Dance_Loop']
EYES = {'brown': None, 'green': (0.34, 0.45, 0.24), 'blue': (0.3, 0.45, 0.62), 'hazel': (0.52, 0.38, 0.2)}


def iris(path, tint):
    im = np.asarray(Image.open(path).convert('RGB')).astype(float) / 255
    if tint is not None:
        h, w = im.shape[:2]
        y, x = np.mgrid[0:h, 0:w]
        r = np.hypot(x - w * 0.495, y - h * 0.5) / w
        level = im.mean(2)
        mask = np.clip((0.112 - r) / 0.012, 0, 1) * np.clip((0.75 - level) / 0.2, 0, 1) * np.clip((r - 0.042) / 0.01, 0, 1)
        new = np.clip(0.25 + level * 1.7, 0, 1.15)[..., None] * np.array(tint)
        im = im * (1 - mask[..., None]) + new * mask[..., None]
    return (np.clip(im, 0, 1) * 255).astype(np.uint8)


def main():
    a = argparse.ArgumentParser()
    a.add_argument('source', type=Path)
    a.add_argument('--blender', default='/Applications/Blender.app/Contents/MacOS/Blender')
    a.add_argument('--keep', type=Path, help='reuse or store the sewn pieces here')
    a.add_argument('--out', type=Path, default=OUT)
    a = a.parse_args()
    src = str(a.source.resolve())
    work = a.keep or Path(tempfile.mkdtemp())
    work.mkdir(parents=True, exist_ok=True)
    runs = []
    for sex in 'mf':
        if not (work / f'{sex}.pkl').exists():
            runs.append(subprocess.Popen([a.blender, '-b', '--factory-startup', '--python-exit-code', '1', '-P', str(HERE / 'hydratation_people/sew.py'), '--', src, sex, str(work / f'{sex}.pkl')],
                                         stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True))
    for r in runs:
        text = r.communicate()[0]
        if r.returncode:
            sys.exit(text)
        print([l for l in text.splitlines() if l.startswith('sewn')][0])
    bodies = {}
    for sex in 'mf':
        d = pickle.load(open(work / f'{sex}.pkl', 'rb'))
        for k, v in d['pieces'].items():
            sheet = v.pop('sheet')
            m = Mesh(v['p'], v['f'], v['w'], v['uv'], v['n'], v['rgb'], v['slot'], v['finish'])
            m.sheet = sheet
            d['pieces'][k] = m
        bodies[sex] = d
    atlas = Atlas()
    base = src + '/base/'
    skins = {'m': ('T_Superhero_Male_Ligh.png', 'T_Superhero_Male_Normal.png'), 'f': ('T_Superhero_Female_Light_BaseColor.png', 'T_Superhero_Female_Normal.png')}
    sheets = {1: [], 2: []}
    strands, clumps, eyes = [], [], []
    for sex, d in bodies.items():
        group = {'head': [], 'arms': [], 'legs': []}
        for (name, level, i), m in d['pieces'].items():
            if name.startswith('skin.'):
                part = name.split('.')[1]
                group['head' if part == 'head' else 'arms' if part in ('arms', 'hands', 'hold', 'shoulders') else 'legs'].append(m)
            elif name == 'face.eyes':
                eyes.append(m)
            elif name.startswith(('hair', 'face.brows')):
                kind = int(m.finish[0]) if name.startswith('hair') else 8
                if kind == 9:
                    strands.append(m)
                elif kind == 10:
                    clumps.append(m)
                else:
                    sheets[m.sheet or (1 if sex == 'm' else 2)].append(m)
        color, normal = plain_skin(*(base + n for n in skins[sex]), *d['skin'])
        atlas.add(group['head'], color, normal, 0.86, mask=True)
        atlas.add(group['arms'], color, normal, 0.46, mask=True)
        atlas.add(group['legs'], color, normal, 0.36, mask=True)
    for k, ms in sheets.items():
        if ms:
            atlas.add(ms, f'{base}T_Hair_{k}_BaseColor.png', f'{base}T_Hair_{k}_Normal.png', 0.36, (1.5, 1.5, 1.56), whole=True)
    atlas.add(strands, *strand_patch('strand'), 1, whole=True)
    atlas.add(clumps, *strand_patch('clump'), 1, whole=True)
    shades = {}
    for key, tint in EYES.items():
        probe = Mesh([[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[0, 1, 2]], np.ones((3, len(BONES))), [[0, 0], [1, 0], [0, 1]])
        atlas.add(eyes + [probe] if tint is None else [probe], iris(base + 'T_Eye_Brown.png', tint), None, 0.6, whole=True)
        shades[key] = probe
    color, normal = atlas.build()
    out = Writer()
    names = {}
    for sex, d in bodies.items():
        for (name, level, i), m in d['pieces'].items():
            names.setdefault((sex, name, level), []).append(m)
    for (sex, name, level), ms in names.items():
        uv = np.vstack([getattr(m, 'atlas', np.zeros((len(m.p), 2))) for m in ms])
        whole = Mesh(np.vstack([m.p for m in ms]), np.vstack([m.f + sum(len(q.p) for q in ms[:i]) for i, m in enumerate(ms)]), np.vstack([m.w for m in ms]),
                     None, np.vstack([m.n for m in ms]), np.vstack([m.rgb for m in ms]), np.concatenate([m.slot for m in ms]), np.concatenate([m.finish for m in ms]))
        whole.atlas = uv
        # Fixed and dyed cloth samples no texture. Hair shares one finish.
        whole.finish = np.where(whole.finish >= 8, 6, whole.finish)
        if name.startswith('face.brows'):
            whole.finish[:] = 6
        if name == 'face.eyes':
            whole.finish[:] = 7
        out.piece(f'{sex}.{name}' + ('.far' if level else ''), whole)
    geometry = len(out.bin)
    (c, cs), (n, ns) = out.image(color, 86), out.image(normal, 82)
    out.j['materials'] = [dict(name='people', pbrMetallicRoughness=dict(baseColorTexture=dict(index=c), metallicFactor=0, roughnessFactor=0.7), normalTexture=dict(index=n))]
    joints = {s: d['joint'] for s, d in bodies.items()}
    from pack import GAME
    first = len(out.j['nodes'])
    for i, b in enumerate(BONES):
        p = joints['m'][i] - (joints['m'][PARENT[i]] if PARENT[i] >= 0 else 0)
        out.j['nodes'].append(dict(name=b, translation=(GAME @ p).round(5).tolist(), **({'children': [first + k for k, q in enumerate(PARENT) if q == i]} if i in PARENT else {})))
    out.j['scenes'][0]['nodes'].append(first)
    before = len(out.bin)
    gait = {}
    for name, (times, rot, move, gait[name]) in motions(src, joints, CLIPS).items():
        t = out.accessor(times.astype(np.float32), bounds=True)
        samplers, channels = [], []
        for i in range(len(BONES)):
            samplers.append(dict(input=t, output=out.accessor(np.round(rot[:, i] * 32767).astype(np.int16), True)))
            channels.append(dict(sampler=i, target=dict(node=first + i, path='rotation')))
        samplers.append(dict(input=t, output=out.accessor(move.astype(np.float32))))
        channels.append(dict(sampler=len(samplers) - 1, target=dict(node=first, path='translation')))
        out.j['animations'].append(dict(name=name, samplers=samplers, channels=channels))
    print({k: v for k, v in gait.items() if 'Idle' not in k})
    ref = shades['brown'].atlas[0]
    out.j['asset']['extras'] = dict(
        license='CC0 1.0. Bodies, hair and motion by Quaternius (quaternius.com). Clothes cut from the same bodies.',
        joints={s: (j @ GAME.T).round(5).tolist() for s, j in joints.items()}, parents=PARENT,
        gait=gait, eyes={k: (v.atlas[0] - ref).round(6).tolist() for k, v in shades.items()})
    a.out.parent.mkdir(parents=True, exist_ok=True)
    total = out.save(a.out)
    print(f'{a.out.name}: {total/1e6:.2f} MB, geometry {geometry/1e6:.2f}, colour {cs/1e6:.2f}, normal {ns/1e6:.2f}, motion {(len(out.bin)-before)/1e6:.2f}')
    if a.keep:
        color.save(work / 'color.png')
        normal.save(work / 'normal.png')


main()
