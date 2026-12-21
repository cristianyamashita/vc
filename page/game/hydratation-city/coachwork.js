// Local Tokyo Stroll road kit, adapted for the city's shared material batches.
import * as T from 'three';
import parts from './vehicle-parts.js';
const { PI } = Math;
const chrome = 3;
// Decode each Sculta part once, then feed the existing paint and shadow batches.
// GLB is Y-up. Turn axial parts toward +Z for wheel rotation and front trim.
export const vehiclePart = (() => {
  const cache = new Map();
  const axial = new Set([
    'tyre',
    'rim',
    'hub',
    'spoke',
    'forkSpoke',
    'lug',
    'frame',
    'slat',
    'crest',
    'projector',
    'pixel',
    'fog',
    'lampPod',
    'lampPodR',
    'runningLight',
    'runningLightR',
    'intake',
  ]);
  return (name) => {
    if (cache.has(name)) return cache.get(name);
    const bytes = Uint8Array.from(atob(parts[name]), (c) => c.charCodeAt(0));
    const length = new DataView(bytes.buffer).getUint16(0, true);
    const coordinates = new Int16Array(bytes.buffer, 2, length);
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      'position',
      new T.BufferAttribute(
        Float32Array.from(coordinates, (v) => v / 10000),
        3,
      ),
    );
    geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer, 2 + 2 * length), 1));
    if (axial.has(name)) geo.rotateX(Math.PI / 2);
    geo.computeVertexNormals();
    // The Mercer batcher expects a UV channel even for untextured paint.
    geo.setAttribute('uv', new T.BufferAttribute(new Float32Array((length / 3) * 2), 2));
    cache.set(name, geo);
    return geo;
  };
})();

export const roadWheel = (Batch) => {
  const b = new Batch();
  const silver = 0xc5c9ce;
  const part = (name, tint, angle = 0, x = 0, y = 0, z = 0) =>
    b.shape(vehiclePart(name), x, y, z, 1, 1, 1, tint, name === 'tyre' ? 0 : chrome, '', 0, 0, angle);
  const disc = (r, z, depth, color, finish = 0) => b.cylinder(0, 0, z, r, depth, color, finish, 1, 32, PI / 2);
  part('tyre', 0x202126);
  part('rim', silver);
  disc(0.212, -0.017, 0.164, 0x101217);
  disc(0.154, 0.069, 0.007, 0x4e555b, chrome);
  // Polished radial taxi covers.
  for (let i = 0; i < 18; i++) part('spoke', silver, (2 * PI * i) / 18);
  part('hub', silver);
  disc(0.035, 0.121, 0.005, 0x1d2831);
  disc(0.022, 0.125, 0.004, silver, chrome);
  for (let i = 0; i < 5; i++) {
    const a = (2 * PI * i) / 5;
    part('lug', 0x414650, a, Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0.115);
  }
  return b.build(new T.Group());
};
