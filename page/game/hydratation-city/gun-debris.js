// What a shot leaves in the air for a moment: spent cases, sparks where it meets
// metal and a little smoke at the barrel. A fixed number of each, made once and
// used again and again, so a burst never allocates anything.
import * as T from 'three';

const { PI, max, min, random, sqrt } = Math;
const counts = { cases: 24, sparks: 48, smoke: 14 };

function puff() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  for (const [dx, dy, r, a] of [[0, 0, 28, 0.55], [-9, 6, 17, 0.4], [10, 5, 16, 0.4], [2, -10, 17, 0.4]]) {
    const g = x.createRadialGradient(32 + dx, 32 + dy, 0, 32 + dx, 32 + dy, r);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
  }
  return new T.CanvasTexture(c);
}

export function gunDebris(scene) {
  let made, now = 0, warm = 3;
  const pool = (n) => Array.from({ length: n }, () => ({
    at: new T.Vector3(), v: new T.Vector3(), turn: new T.Euler(), until: 0, from: 0, floor: 0, size: 1,
  }));
  const cases = pool(counts.cases), sparks = pool(counts.sparks), smoke = pool(counts.smoke);
  const next = { cases: 0, sparks: 0, smoke: 0 };
  const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), aim = new T.Vector3(), ahead = new T.Vector3(1, 0, 0);
  function make() {
    const instanced = (geometry, material, n) => {
      const mesh = new T.InstancedMesh(geometry, material, n);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.userData.bullets = true; // nothing for another shot to hit
      scene.add(mesh);
      return mesh;
    };
    const brass = new T.CylinderGeometry(0.0055, 0.0055, 0.021, 7).rotateZ(PI / 2);
    made = {
      cases: instanced(brass, new T.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.7, roughness: 0.32 }), counts.cases),
      sparks: instanced(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: new T.Color(3.2, 1.9, 0.75), transparent: true, blending: T.AdditiveBlending, depthWrite: false }), counts.sparks),
    };
    const map = puff();
    made.smoke = smoke.map(() => {
      const sprite = new T.Sprite(new T.SpriteMaterial({ map, color: 0xd6d9db, transparent: true, depthWrite: false, opacity: 0 }));
      sprite.visible = false;
      sprite.userData.bullets = true;
      scene.add(sprite);
      return sprite;
    });
  }
  const take = (kind, list) => list[(next[kind] = (next[kind] + 1) % list.length)];
  return {
    get ready() { return !!made; },
    // Made while the weapon is being drawn, so that the first shot finds them.
    prepare() {
      if (!made) make();
    },
    // `right` and `up` belong to the weapon. `carried` is the speed of a car below it.
    eject(at, right, up, carried, floor, size = 1) {
      const c = take('cases', cases);
      c.at.copy(at);
      c.v.copy(right).multiplyScalar(1.5 + random()).addScaledVector(up, 1.3 + 0.8 * random()).add(carried);
      c.turn.set(random() * 6, random() * 6, 0);
      c.from = now;
      c.until = now + 1.3;
      c.floor = floor;
      c.size = size;
    },
    strike(at, back, carried, floor, many = 7) {
      for (let i = 0; i < many; i++) {
        const c = take('sparks', sparks), wide = 3.4;
        c.at.copy(at);
        c.v.set((random() - 0.5) * wide, random() * 3.2, (random() - 0.5) * wide).addScaledVector(back, 1.4 + 2.8 * random()).add(carried);
        c.from = now;
        c.until = now + 0.14 + 0.24 * random();
        c.floor = floor;
      }
    },
    smoke(at, along, carried, size) {
      const c = take('smoke', smoke);
      c.at.copy(at).addScaledVector(along, 0.04);
      c.v.copy(along).multiplyScalar(0.55).add(carried);
      c.v.y += 0.22;
      c.from = now;
      c.until = now + 0.55 + 0.25 * random();
      c.size = size;
      c.turn.x = random() * 6;
    },
    update(delta) {
      now += delta;
      if (!made) return;
      // Seen for a moment while there is nothing, so that the first shot does not
      // have to wait for the graphics card.
      const early = warm > 0 && warm--;
      let n = 0;
      const nothing = () => m.makeScale(0, 0, 0);
      for (const c of cases) {
        if (c.until <= now) continue;
        c.v.y -= 9.8 * delta;
        c.at.addScaledVector(c.v, delta);
        if (c.at.y < c.floor + 0.012 && c.v.y < 0) {
          c.at.y = c.floor + 0.012;
          c.v.set(c.v.x * 0.45, -c.v.y * 0.36, c.v.z * 0.45);
        }
        c.turn.x += 17 * delta;
        c.turn.y += 11 * delta;
        // They shrink away instead of vanishing.
        const k = c.size * min(1, (c.until - now) * 5);
        made.cases.setMatrixAt(n++, m.compose(c.at, q.setFromEuler(c.turn), s.setScalar(k)));
      }
      if (early && !n) made.cases.setMatrixAt(n++, nothing());
      made.cases.count = n;
      made.cases.visible = n > 0;
      if (n) made.cases.instanceMatrix.needsUpdate = true;
      n = 0;
      for (const c of sparks) {
        if (c.until <= now) continue;
        c.v.y -= 11 * delta;
        c.at.addScaledVector(c.v, delta);
        if (c.at.y < c.floor) c.v.y = Math.abs(c.v.y) * 0.4;
        const left = (c.until - now) / (c.until - c.from), fast = max(0.01, c.v.length());
        q.setFromUnitVectors(ahead, aim.copy(c.v).divideScalar(fast));
        made.sparks.setMatrixAt(n++, m.compose(c.at, q, s.set(min(0.16, 0.012 * fast + 0.02), 0.009 * left, 0.009 * left)));
      }
      if (early && !n) made.sparks.setMatrixAt(n++, nothing());
      made.sparks.count = n;
      made.sparks.visible = n > 0;
      if (n) made.sparks.instanceMatrix.needsUpdate = true;
      smoke.forEach((c, i) => {
        const sprite = made.smoke[i];
        if (!(sprite.visible = c.until > now || (early && !i))) return;
        if (c.until <= now) return void sprite.scale.setScalar(1e-4);
        const f = (now - c.from) / (c.until - c.from);
        c.v.multiplyScalar(1 - min(1, 2.6 * delta));
        c.at.addScaledVector(c.v, delta);
        sprite.position.copy(c.at);
        sprite.material.rotation = c.turn.x + f * 0.6;
        sprite.material.opacity = 0.34 * (1 - f) * min(1, f * 9);
        sprite.scale.setScalar(c.size * (0.09 + 0.34 * sqrt(f)));
      });
    },
  };
}
