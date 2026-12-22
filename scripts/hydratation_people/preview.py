"""Blender contact sheet for one body: blender -b -P preview.py -- <src> <sex> <out.png> [view]"""
import os, sys
import bpy
from mathutils import Vector
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


def add(m, name, color, image=None, rough=0.75):
    me = bpy.data.meshes.new(name)
    p = m.p[:, [0, 2, 1]] * [1, -1, 1]
    me.from_pydata(p.tolist(), [], m.f.tolist())
    me.polygons.foreach_set('use_smooth', [True] * len(m.f))
    if m.n is not None:
        me.normals_split_custom_set_from_vertices((m.n[:, [0, 2, 1]] * [1, -1, 1]).tolist())
    uv = me.uv_layers.new(name='uv')
    uv.data.foreach_set('uv', np.c_[m.uv[:, 0], 1 - m.uv[:, 1]][m.f.reshape(-1)].reshape(-1))
    base = np.asarray(color)
    rgb = np.where(m.slot[:, None] == 0, m.rgb * base, m.rgb)
    col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    col.data.foreach_set('color', np.c_[rgb, np.ones(len(rgb))].reshape(-1))
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    t = mat.node_tree
    b = t.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    c = t.nodes.new('ShaderNodeVertexColor')
    c.layer_name = 'Col'
    out = c.outputs[0]
    if image:
        i = t.nodes.new('ShaderNodeTexImage')
        i.image = bpy.data.images.load(image)
        x = t.nodes.new('ShaderNodeMix')
        x.data_type, x.blend_type = 'RGBA', 'MULTIPLY'
        x.inputs[0].default_value = 1
        t.links.new(i.outputs[0], x.inputs[6])
        t.links.new(out, x.inputs[7])
        out = x.outputs[2]
    t.links.new(out, b.inputs['Base Color'])
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def stage(w=1500, h=760):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'BLENDER_EEVEE_NEXT'
    s.eevee.taa_render_samples = 12
    s.render.resolution_x, s.render.resolution_y = w, h
    s.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.new('w')
    s.world = world
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.62, 0.7, 0.8, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 0.6
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 3
    sun.rotation_euler = (0.9, 0.15, 0.6)
    s.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    s.collection.objects.link(cam)
    s.camera = cam
    return s, cam


def shoot(s, cam, path, at, target, lens):
    cam.location = at
    cam.data.lens = lens
    cam.rotation_euler = (Vector(target) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
