// +X faces the bonnet. Keep the undeformed vertices only for vehicles that
// have actually crashed. Wheels and the contact shadow remain independent.
Tokyo.damage = (() => {
  const { clamp, sin, cos } = Tokyo;
  function reshape(car) {
    if (!car.panels) {
      car.panels = [];
      for (const mesh of car.body.children) {
        if (!mesh.isMesh || (car.type === 'scooter' && mesh.name !== 'fairing')) continue;
        // Shared traffic geometry stays immutable until the first impact.
        if (car.sharedPanels) mesh.geometry = mesh.geometry.clone();
        const { position, color } = mesh.geometry.attributes;
        // Textured plates, glass and door marks don't have vertex colours.
        if (!position || mesh.position.lengthSq()) continue;
        car.panels.push({ mesh, original: position.array.slice(), paint: color?.array.slice() });
      }
      car.sharedPanels = false;
    }
    const [front, rear, left, right] = car.dents;
    const scale = car.type === 'scooter' ? 0.39 : 1;
    for (const { mesh, original, paint } of car.panels) {
      const { position, color } = mesh.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const j = i * 3,
          x = original[j],
          y = original[j + 1],
          z = original[j + 2];
        // Fold the metal towards the axles. The roof and the wheel wells
        // give less than the overhangs and the centres of the doors.
        const h = clamp((1.56 - y) * 1.6, 0, 1) * clamp(y * 7, 0, 1);
        const end = (x > 0 ? front : rear) * clamp((Math.abs(x) / scale - 1.1) / 1.27, 0, 1) ** 2 * h * scale;
        const side =
          (z > 0 ? right : left) *
          clamp((Math.abs(z) / scale - 0.4) * 2, 0, 1) *
          clamp(1.6 - Math.abs(x), 0, 1) *
          h *
          scale;
        const crease = sin(13 * x + 7 * z) * cos(19 * y - 8 * z);
        position.setXYZ(
          i,
          x - Math.sign(x) * end * (0.55 + 0.07 * crease),
          y + end * (0.115 + 0.13 * crease) + side * 0.04 * crease,
          z - Math.sign(z) * side * (0.31 + 0.055 * crease),
        );
        const shade = 1 - (side + end) * (0.38 + 0.26 * crease);
        if (color) color.setXYZ(i, paint[j] * shade, paint[j + 1] * shade, paint[j + 2] * shade);
      }
      position.needsUpdate = true;
      if (color) color.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingSphere();
    }
  }
  function reset(car, saved) {
    car.dents =
      Array.isArray(saved) && saved.length === 4 && saved.every(Number.isFinite)
        ? saved.map((n) => clamp(n, 0, 1))
        : [0, 0, 0, 0];
    car.damage = Math.min(
      1,
      car.dents.reduce((sum, n) => sum + n, 0),
    );
    car.lastHit = -Infinity;
    if (car.smoke) for (const puff of car.smoke) puff.visible = car.damage > 0.7;
    if (car.damage || car.panels) reshape(car);
    if (!car.damage) car.panels = null;
    car.g.userData.damage = car.damage;
  }
  function hit(car, point, speed, clock) {
    if (speed < 1.7 || clock - car.lastHit < 0.48) return;
    car.lastHit = clock;
    const dx = point.x - car.x,
      dz = point.z - car.z;
    const x = dx * sin(car.angle) - dz * cos(car.angle);
    const z = dx * cos(car.angle) + dz * sin(car.angle);
    const zone = Math.abs(x) > 1.35 * Math.abs(z) ? (x > 0 ? 0 : 1) : z < 0 ? 2 : 3;
    const loss = clamp((speed - 1) * 0.014, 0.018, 0.31) / (2 * (car.spec?.strength ?? 1));
    car.dents[zone] = Math.min(1, car.dents[zone] + loss);
    car.g.userData.damage = car.damage = Math.min(1, car.damage + loss);
    reshape(car);
    return true;
  }
  function power(car) {
    const wear = clamp(((car.damage || 0) - 0.48) / 0.52, 0, 1);
    return 1 - 0.78 * wear;
  }
  function smoke(car, t, speed) {
    if (car.damage <= 0.7) return;
    if (!car.smoke) {
      const { T } = Tokyo;
      car.smoke = Array.from({ length: 6 }, () => {
        const puff = new T.Sprite(
          new T.SpriteMaterial({
            map: Mercer.maps.halo.color,
            color: 0x63656a,
            transparent: true,
            depthWrite: false,
          }),
        );
        car.body.add(puff);
        return puff;
      });
    }
    car.smoke.forEach((puff, i) => {
      puff.visible = true;
      const u = (t * 0.91 + i / 6) % 1;
      puff.position.set(
        (car.type === 'scooter' ? -0.76 : 1.86) - u * Math.min(1.3, 0.22 + speed * 0.06),
        (car.type === 'scooter' ? 0.42 : 0.87) + u * 1.57,
        (car.type === 'scooter' ? 0.22 : -0.37) + 0.15 * sin(t * 3 + i),
      );
      puff.scale.setScalar(0.36 + 1.44 * u);
      puff.material.opacity = (car.damage - 0.55) * sin(Math.PI * u);
    });
  }
  const health = (car) => Math.round(100 * (1 - car.damage));
  const repairCost = (car) => (100 - health(car)) * 50;
  return { reset, hit, power, smoke, health, repairCost };
})();
