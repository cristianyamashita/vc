Mercer.life = function ({ seats = [], deckHeight }) {
  const { T, Batch, glow, street, subway, scene, rand, halo, cats } = Mercer;
  const black = 0x1c1c24;
  const traffic = Mercer.traffic(deckHeight);
  const people = Mercer.pedestrians(seats);
  function cat(x, y, z, color) {
    const b = new Batch(),
      cream = 0xfff0cd;
    b.ball(0, 0.285, 0, 0.181, 0.292, 0.177, color);
    b.ball(0, 0.297, 0.089, 0.115, 0.242, 0.113, cream);
    b.ball(0, 0.579, 0.035, 0.226, 0.201, 0.195, color);
    for (const s of [-1, 1]) {
      b.cylinder(s * 0.139, 0.779, 0.024, 0.098, 0.23, color, 0, 0.035, 4);
      b.cylinder(s * 0.139, 0.767, 0.066, 0.057, 0.154, 0xd98579, 0, 0.05, 4);
      for (let j = 0; j < 3; j++) {
        b.bar([0.083 * s, 0.503 + j * 0.012, 0.228], [0.284 * s, 0.463 + j * 0.053, 0.19], 0.004, cream);
      }
      b.ball(s * 0.092, 0.58, 0.21, 0.038, 0.047, 0.028, 0xf6c957, glow);
      b.ball(s * 0.092, 0.58, 0.227, 0.017, 0.033, 0.019, black);
      b.ball(s * 0.096, 0.059, 0.143, 0.072, 0.057, 0.101, cream);
      b.ball(s * 0.047, 0.502, 0.21, 0.063, 0.053, 0.04, cream);
    }
    b.ball(0, 0.534, 0.25, 0.027, 0.021, 0.018, 0xf59775);
    b.cylinder(0, 0.413, 0, 0.174, 0.044, 0x973529);
    b.ball(0, 0.399, 0.179, 0.032, 0.035, 0.024, 0xe2b869);
    b.bar([0.078, 0.093, 0], [0.388, 0.081, 0.036], 0.047, color);
    b.bar([0.388, 0.081, 0.036], [0.47, 0.24, 0.042], 0.048, color);
    b.shade(0.07, 0, 0.06, 0.91, 0.55);
    const g = b.build(y < 0 ? subway : y > 0.5 ? Mercer.buildings : street, x, y, z, 0.18);
    const light = halo(g, 0, 0.46, 0.18, 1.78, 0xffb842, 0.72);
    light.visible = false;
    cats.push({ g, light, point: new T.Vector3(x, y + 0.46, z), found: false });
  }
  if (Mercer.tokyo) {
    cat(-9.65, 2.135, -0.38, 0xffad58);
    cat(1.45, 0.16, 0.12, 0xe8d5bd);
    cat(6.57, 0.985, -2.22, 0xe68e46);
    cat(-2.52, 25.21, -1.37, 0xf7ede6);
    cat(15.41, 5.92, -10.91, 0xd87732);
  } else {
    cat(8.8, 0.165, 0.174, 0xe49542);
    cat(-11.87, 0.725, 0.477, 0xdacbb9);
    cat(-3.47, 16.08, -0.97, 0xffa037);
    cat(16.7, -5.56, 7.16, 0xe9af70);
    cat(1.99, 10.06, 0.255, 0xffffff);
  }
  const drops = new Float32Array(1450 * 6);
  const lines = new T.BufferGeometry();
  lines.setAttribute('position', new T.BufferAttribute(drops, 3));
  const rain = new T.LineSegments(
    lines,
    new T.LineBasicMaterial({ color: 0xc1d6ff, transparent: true, opacity: 0.27, depthWrite: false }),
  );
  rain.frustumCulled = false;
  rain.layers.set(1);
  scene.add(rain);
  const height = Mercer.tokyo ? 29 : 19;
  const seeds = Array.from({ length: drops.length / 6 }, () => [
    rand() * 46 - 23,
    rand() * height,
    rand() * (Mercer.tokyo ? 28 : 24) - (Mercer.tokyo ? 16 : 12),
  ]);
  return (t, weather) => {
    traffic(t);
    people(t, weather);
    rain.visible = weather === 1;
    if (rain.visible) {
      seeds.forEach(([x, y, z], i) => {
        const h = height - ((y + t * 12) % height),
          u = x + 0.036 * h;
        drops.set([u, h, z, u + 0.018, h + 0.31, z], i * 6);
      });
      lines.attributes.position.needsUpdate = true;
    }
  };
};
