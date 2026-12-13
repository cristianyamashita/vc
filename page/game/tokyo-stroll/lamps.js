// Positions in metres across the soffit, shared with the local light pool.
Tokyo.basudevSpots = [
  [-2.97, 0xc5e6ff],
  [0.36, 0xd3edff],
  [3.01, 0xffdbad],
];

// Only the lamps close enough to light moving people and cars need real
// lights. The distant pools stay in the street batches. Keep the same light
// count throughout the day to avoid shader recompilation while scrubbing.
Tokyo.lamps = (scene, camera, uniforms) => {
  const { T, offset, smoothstep, distance } = Tokyo;
  const sources = new Tokyo.Grid(24);
  const add = (p, y, tint, power, range, store) => {
    const { x, z } = p;
    const source = { x, z, y, tint, power, range, store };
    sources.add(source, { left: x, right: x, top: z, bottom: z }, 36);
  };
  for (const s of Tokyo.stores) {
    if (!s.front) continue;
    if (s.model === 'kojiro') {
      // The canopy lights the raised letters separately from the glass.
      add(offset(s.front, s.normal, 0.48, -1.4), 2.7, 0xffd499, 0.95, 5, s);
      add(offset(s.front, s.normal, 0.67, 0.25), 2.09, 0xffbd7a, 2.3, 7, s);
      continue;
    }
    if (s.model === 'basudev') {
      // Convert the annex's local +Z yaw to a street bearing facing out.
      for (const [u, tint] of Tokyo.basudevSpots)
        add(offset(s.front, Math.PI - s.normal, 0.64, -u), 2.96, tint, 1.55, 6, s);
      continue;
    }
    const cool = ['grocery', 'health', 'service'].includes(s.category);
    const count = s.span >= 7 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const p = offset(s.front, s.normal, 0.84, (i - 0.5 * (count - 1)) * s.span * 0.51);
      add(p, 2.05, cool ? 0xbce7ff : 0xffad64, Math.min(11, s.span * 2.2), 8, s);
    }
  }
  function pole(p) {
    const lamp = offset(p, p.angle, 0, -p.side * (p.boulevard ? 0.44 : 1.6));
    add(lamp, 5.9, p.boulevard ? 0xffca82 : 0xffe3b4, 72, 14);
  }
  const lamp = new T.SpotLight(0xffcd86, 0, 15, 1.09, 0.69, 2);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.bias = -0.00026;
  lamp.shadow.normalBias = 0.015;
  lamp.shadow.camera.near = 0.62;
  lamp.shadow.camera.updateProjectionMatrix();
  scene.add(lamp, lamp.target);
  const fills = Array.from({ length: 5 }, () => {
    const s = new T.PointLight(0xffffff, 0, 14, 2);
    scene.add(s);
    return s;
  });
  const focus = Tokyo.vec();
  let primary;
  function update() {
    const { hour, night, sunset, overcast } = uniforms;
    const power = Math.min(1, night.value + sunset.value * 0.48 + overcast.value * 0.18);
    lamp.shadow.autoUpdate = false;
    if (power < 0.01) {
      lamp.intensity = 0;
      for (const fill of fills) fill.intensity = 0;
      return;
    }
    camera.getWorldDirection(focus);
    focus.multiplyScalar(4.6).add(camera.position);
    const nearby = [];
    for (const s of sources.at(focus)) {
      if (s.store && (hour.value < s.store.open || hour.value >= s.store.close)) continue;
      const d = distance(focus, s);
      if (d > 29) continue;
      s.d = d;
      s.score = d / s.range;
      nearby.push(s);
    }
    nearby.sort((a, b) => a.score - b.score);
    const street = nearby.find((s) => !s.store);
    if (!street || !nearby.includes(primary) || street.d + 2 < primary.d) primary = street;
    lamp.intensity = 0;
    if (primary) {
      const { x, y, z, d, tint, power: amount } = primary;
      lamp.position.set(x, y, z);
      lamp.target.position.set(x, 0, z);
      lamp.color.set(tint);
      lamp.intensity = amount * power * 0.85 * (1 - smoothstep(d, 17, 29));
      lamp.shadow.autoUpdate = lamp.intensity > 0.02;
    }
    let j = 0;
    for (const source of nearby) {
      if (source === primary) continue;
      const light = fills[j++];
      const { x, y, z, d, range, tint, power: amount } = source;
      light.position.set(x, y, z);
      light.distance = range;
      light.color.set(tint);
      light.intensity =
        amount * power * (source.store ? 1 : 0.43) * (1 - smoothstep(d, range * 1.25, range * 2.5));
      if (j === fills.length) break;
    }
    for (; j < fills.length; j++) fills[j].intensity = 0;
  }
  return { pole, add, update };
};
