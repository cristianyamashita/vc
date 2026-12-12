// A swept masonry bore follows the same centre line used by the train.
// Each arch is joined to the next in track space, including on curves.
Serra.tunnel = (line, section, land) => {
  const { Batch, vec, random, color } = Serra;
  const stone = new Batch(),
    lights = new Batch(),
    rng = random(1243);
  const theme = Serra.themes[land.biome || 0];
  const steps = Math.ceil(section.length / 1.8);
  const start = section.at * line.length - section.length / 2;
  const slices = 20;
  const arch = (at, radius) => {
    const ring = [at(-radius, -0.56)];
    for (let i = 0; i <= slices; i++) {
      const a = (Math.PI * i) / slices;
      ring.push(at(-radius * Math.cos(a), 4.14 + radius * Math.sin(a)));
    }
    ring.push(at(radius, -0.56));
    return ring;
  };
  const join = (a, b, tint) => {
    for (let j = 1; j < a.length; j++)
      stone.quad(a[j - 1], b[j - 1], b[j], a[j], color(tint).multiplyScalar(0.85 + 0.22 * rng()));
  };
  let previous;
  for (let i = 0; i <= steps; i++) {
    const d = start + (section.length * i) / steps,
      p = line.point(d);
    const front = line
      .point(d + 0.1)
      .sub(line.point(d - 0.1))
      .normalize();
    const across = vec(-front.z, 0, front.x);
    const at = (side, y, offset = 0) =>
      p
        .clone()
        .addScaledVector(across, side)
        .addScaledVector(front, offset)
        .setY(p.y + y);
    const ring = arch(at, 3.18);
    const outside = arch(at, 3.9);
    // Stop each shoulder before a parallel track. The masonry alone
    // encloses the train, so landscaping cannot fill the bore.
    const u = i / steps;
    const cap = Math.sin(Math.PI * u);
    const ridge = arch(at, 4.08);
    for (const side of [-1, 1]) {
      let reach = 4.08;
      while (reach < 15 * cap) {
        const q = at((reach + 0.8) * side, 0);
        if (land.clearance(q.x, q.z) < 3.5) break;
        reach += 0.8;
      }
      for (let j = 0; j <= slices / 2; j++) {
        const k = side < 0 ? j : slices + 2 - j;
        const v = j / (slices / 2);
        const out = (reach - 4.08) * (1 - v) * (0.88 + 0.12 * rng());
        ridge[k].addScaledVector(across, out * side);
        ridge[k].y += cap * (v * (4.5 + 1.8 * rng()) + (j >= 1 ? 0.15 : 0));
        if (j === 0) ridge[k].y = -1;
      }
    }
    ridge[11].y += cap * 6;
    const floor = [-1, 1].map((s) => at(s * 3.17, -0.19));
    if (previous) {
      stone.quad(previous.floor[0], previous.floor[1], floor[1], floor[0], 0x3f3c37);
      for (let j = 1; j < ridge.length; j++) {
        const grass = j > 5 && j < 18 && rng() < 0.9;
        const material = grass ? theme.ground : theme.rock;
        const shade = color(material).multiplyScalar(0.72 + rng() * 0.31);
        stone.quad(previous.ridge[j - 1], ridge[j - 1], ridge[j], previous.ridge[j], shade);
      }
      for (const side of [-1, 1]) stone.rod(at(side * 2.97, 0.89), previous.at(side * 2.97, 0.89), 0.052, 0xd5a551);
    }
    if (previous) {
      join(ring, previous.ring, 0x232831);
      join(outside, previous.outside, 0x716e63);
    }
    if (i % 4 === 0 || i === steps) {
      const end = i === 0 || i === steps;
      const radius = end ? 4.24 : 3.15;
      const rim = arch((x, y) => at(x, y, -0.28), radius);
      const back = arch((x, y) => at(x, y, 0.28), radius);
      join(rim, back, end ? 0xaaa190 : 0x373741);
      for (const side of [-1, 1]) {
        const inside = arch((x, y) => at(x, y, 0.28 * side), 3.04);
        join(inside, side < 0 ? rim : back, end ? 0xc4baa8 : 0x525258);
        if (side < 0)
          join(
            inside,
            arch((x, y) => at(x, y, 0.28), 3.04),
            0x4d5158
          );
        if (end) {
          const foot = at(side * 3.74, 1.96);
          stone.box(foot.x, foot.y, foot.z, 1.15, 5.02, 1.44, 0x898679, -Math.atan2(front.z, front.x));
          const cap = at(side * 3.74, 4.35);
          stone.box(cap.x, cap.y, cap.z, 1.41, 0.35, 1.67, 0xb6aa96, -Math.atan2(front.z, front.x));
        }
        lights.rod(at(side * 2.96, 3.76, -0.58), at(side * 2.96, 3.76, 0.58), 0.067, 0xffdd95);
      }
    }
    previous = { ring, outside, ridge, floor, at };
  }
  const bore = stone.mesh();
  const lamps = lights.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }));
  lamps.castShadow = false;
  bore.add(lamps);
  bore.userData.section = section;
  return bore;
};
