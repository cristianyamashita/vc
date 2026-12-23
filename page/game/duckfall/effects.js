import * as T from 'three';
import { palette } from './props.js';

// Ballistic, tumbling glass chips and droplets in two draw calls.
export function effects(scene) {
  const dummy = new T.Object3D();
  const colors = [0xffbe00, 0xff3659, 0x8d54ff, 0x23fff2, 0xff84ea];
  function pool(geo, mat, count) {
    const mesh = new T.InstancedMesh(geo, mat, count);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
    return { mesh, particles: [], count };
  }
  const chips = pool(
    new T.TetrahedronGeometry(1),
    new T.MeshPhongMaterial({
      shininess: 110,
      specular: 0xffffff,
      transparent: true,
      opacity: 0.85,
      side: T.DoubleSide,
    }),
    520,
  );
  const drops = pool(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshPhongMaterial({
      shininess: 60,
      specular: 0xffffff,
      emissive: 0x236373,
    }),
    180,
  );
  const paper = pool(new T.BoxGeometry(1, 1, 0.06), new T.MeshBasicMaterial(), 170);
  const pools = [chips, drops, paper];
  const r = () => Math.random() - 0.5;
  function burst(kind, b) {
    const water = kind === 'splash',
      confetti = kind === 'win';
    const bucket = water ? drops : confetti ? paper : chips;
    const big = b?.part.kind === 'charge';
    const n = water ? 32 : confetti ? 155 : big ? 74 : 36;
    for (let i = 0; i < n; i++) {
      const center = b ? b.position : { x: i % 2 ? 5 : -5, y: 1, z: 2 };
      const spread = water ? 0.66 : confetti ? 0.23 : 1;
      const speed = big ? 14 : water ? 6 : 10;
      const x = center.x + r() * spread * (b?.part.w || 1);
      const p = {
        x,
        y: center.y + r() * spread * (b?.part.h || 1),
        z: center.z + r() * spread,
        vx: confetti ? -x * (1 + r()) : r() * speed,
        vy: confetti ? 13 + r() * 7 : 3 + r() * speed,
        vz: r() * (confetti ? 4 : speed),
        size: confetti ? 0.145 : water ? 0.024 + 0.064 * Math.random() : 0.035 + 0.17 * Math.random(),
        age: 0,
        spin: 33 * r(),
        color: new T.Color(
          confetti
            ? colors[i % 5]
            : water
              ? i % 2
                ? 0x9bfcff
                : 0xffffff
              : i % 5
                ? palette[b.part.kind]
                : 0xeafaff,
        ),
      };
      if (bucket.particles.length === bucket.count) bucket.particles.shift();
      bucket.particles.push(p);
    }
  }
  function update(dt) {
    for (const pool of pools) {
      const { particles, mesh } = pool;
      const paperBit = pool === paper;
      let n = 0;
      for (const p of particles) {
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= dt * (paperBit ? 12 : 17);
        if (paperBit) p.vy = Math.max(-3, p.vy);
        const life = paperBit ? 4.2 : 1.55;
        if (p.age > life || p.y < 0) continue;
        const size = p.size * Math.min(1, 4 * (life - p.age));
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(p.spin * p.age, p.age * 8, p.spin + p.age * 5);
        dummy.scale.set(size, size * (pool === drops ? 1.12 : 0.56), size * (pool === chips ? 0.27 : 1));
        dummy.updateMatrix();
        mesh.setMatrixAt(n, dummy.matrix);
        mesh.setColorAt(n, p.color);
        particles[n++] = p;
      }
      mesh.count = particles.length = n;
      mesh.visible = n > 0;
      if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    }
  }
  function clear() {
    for (const p of pools) p.particles.length = p.mesh.count = 0;
  }
  return { burst, update, clear };
}
