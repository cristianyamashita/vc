"""Blender step: blender -b -P sew.py -- <source folder> <m|f> <output.pkl>"""
import os, pickle, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import bpy
import numpy as np
from body import Body, armed_hands
from hair import Salon
from meshes import join
from simplify import decimate
from wardrobe import Tailor, finish_edges

src, sex, out = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
body = Body(src, sex)
BUDGET = {'skin.head': (3300, 700), 'skin.arms': (1100, 240), 'skin.shoulders': (420, 110), 'skin.hands': (1700, 240), 'skin.hold': (2800, 240), 'skin.hold.wave': (1700, 240), 'skin.legs': (900, 200), 'face.eyes': (420, 90), 'face.brows': (420, 80),
          'top': (3600, 760), 'layer': (1300, 300), 'bottom': (2500, 520), 'hair': (3400, 620), 'hat': (900, 260)}
pieces = {k: [v] for k, v in {**body.pieces(), **armed_hands(src, sex)}.items()}
tailor, salon = Tailor(body), Salon(src, body)
pieces.update({'top.' + k: v for k, v in tailor.tops().items()})
pieces.update({'layer.' + k: v for k, v in tailor.layers().items()})
pieces.update({'bottom.' + k: v for k, v in tailor.bottoms().items()})
pieces.update({'hair.' + k: v for k, v in salon.styles().items()})
pieces.update({'hat.' + k: [v] for k, v in salon.hats().items()})
result = {}
for name, parts in pieces.items():
    budget = BUDGET.get(name) or BUDGET.get(name.rsplit('.', 1)[0]) or BUDGET[name.split('.')[0]]
    cloth = name.split('.')[0] in ('top', 'layer', 'bottom')
    if cloth:
        # The garment is simplified while open, then hemmed. Trims keep their shape nearby.
        parts = [parts[0], join(*parts[1:])]
    total = sum(len(m.f) for m in parts)
    for level, target in enumerate(budget):
        shares = [max(40, int(target * len(m.f) / total)) for m in parts]
        if cloth:
            trims = min(len(parts[1].f), int(target * (0.42 if level == 0 else 0.3)))
            shares = [target - trims, trims]
        for i, m in enumerate(parts):
            d = decimate(m, shares[i])
            if cloth and i == 0:
                d = finish_edges(d)
            d.sheet = getattr(m, 'sheet', 0)
            result[(name, level, i)] = d
pickle.dump(dict(sex=sex, joint=body.joint, pieces={k: dict(p=m.p, f=m.f, w=m.w, uv=m.uv, n=m.n, rgb=m.rgb, slot=m.slot, finish=m.finish, sheet=m.sheet) for k, m in result.items()}), open(out, 'wb'))
print('sewn', sex, len(result), 'pieces', sum(len(m.f) for m in result.values()), 'triangles')
