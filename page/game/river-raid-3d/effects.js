import * as T from 'three';
import { altitude, clamp, random } from './flight.js';
import { canvasTexture, glow } from './models.js';

function precipitation(scene, climate, snow) {
  const rng = random(726);
  const p = [];
  for (let i = 0; i < (snow ? 4600 : 3100); i++) {
    const x = rng(),
      y = rng(),
      z = rng();
    p.push(x, y, z);
    if (!snow) p.push(x, y, z);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  const m = new T.ShaderMaterial({
    uniforms: { ...climate, flakes: { value: Number(snow) }, strength: snow ? climate.snow : climate.rain },
    vertexShader: `
      uniform float clock, flakes;
      varying float fade;
      void main(){
        vec3 box=vec3(114.,64.,126.);
        vec3 velocity=mix(vec3(4.,-43.,2.),vec3(2.1,-5.,1.),flakes);
        vec3 p=position+(clock*velocity-cameraPosition)/box;
        p.x+=flakes*.019*sin(position.z*36.+clock*1.65);
        vec3 delta=(fract(p)-.5)*box;
        delta.z-=42.;
        // Wrap each drop once, then add the tip in world space. Wrapping the
        // two endpoints independently would sometimes draw a screen-wide line.
        if(flakes<.5 && gl_VertexID%2==1)delta+=vec3(.16,-1.26,-.35);
        vec4 view=viewMatrix*vec4(cameraPosition+delta,1.);
        fade=smoothstep(1.,9.,-view.z)*(1.-smoothstep(53.,101.,-view.z));
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(88./max(1.,-view.z),1.1,6.);
      }`,
    fragmentShader: `
      uniform float strength,flakes,night;
      varying float fade;
      void main(){
        float a=mix(.32,.89,flakes);
        ${snow ? 'a*=1.-smoothstep(.17,.5,length(gl_PointCoord-.5));' : ''}
        gl_FragColor=vec4(vec3(.86,.93,1.)*(1.-night*.25),strength*fade*a);
      }`,
    transparent: true,
    depthWrite: false,
  });
  const drops = snow ? new T.Points(g, m) : new T.LineSegments(g, m);
  drops.frustumCulled = false;
  drops.layers.set(1);
  scene.add(drops);
  return drops;
}
function trail(scene) {
  const n = 27,
    points = new Float32Array(n * 6),
    ix = [],
    alpha = [];
  for (let i = 0; i < n; i++) {
    const k = i * 2;
    if (i) ix.push(k - 2, k - 1, k, k - 1, k + 1, k);
    alpha.push(1 - i / n, 1 - i / n);
  }
  const geo = new T.BufferGeometry(),
    attr = new T.BufferAttribute(points, 3);
  geo.setAttribute('position', attr);
  geo.setAttribute('fade', new T.Float32BufferAttribute(alpha, 1));
  geo.setIndex(ix);
  const m = new T.ShaderMaterial({
    uniforms: { density: { value: 0.16 } },
    vertexShader: `attribute float fade; varying float a;
      void main(){a=fade; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying float a;uniform float density;
      void main(){gl_FragColor=vec4(.87,.97,1.,density*a*a);}`,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new T.Mesh(geo, m);
  mesh.frustumCulled = false;
  scene.add(mesh);
  let last = -100;
  return function update(pos, clock, amount) {
    if (clock - last > 0.065 || Math.abs(pos.x - points[0]) > 18 || Math.abs(pos.z - points[2]) > 23) {
      for (let i = 0; i < n * 2; i++) attr.setXYZ(i, pos.x, pos.y, pos.z);
    }
    if (clock - last > 0.012) {
      points.copyWithin(6, 0, points.length - 6);
      last = clock;
    }
    m.uniforms.density.value = amount;
    attr.setXYZ(0, pos.x - 0.068, pos.y, pos.z);
    attr.setXYZ(1, pos.x + 0.068, pos.y, pos.z);
    attr.needsUpdate = true;
    mesh.visible = amount > 0;
  };
}

function shadow() {
  const map = canvasTexture(256, 256, (c) => {
    c.fillStyle = 'black';
    c.filter = 'blur(7px)';
    c.beginPath();
    for (const k of [1, -1]) {
      const wing = [
        [0, -115],
        [27, -38],
        [112, 27],
        [110, 47],
        [31, 41],
        [68, 86],
        [11, 79],
        [0, 85],
      ];
      for (const [x, z] of k === 1 ? wing : wing.reverse()) c.lineTo(128 + x * k, 128 + z);
    }
    c.fill();
  });
  return new T.Mesh(
    new T.PlaneGeometry(18, 19).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0.31 }),
  );
}
export function effects(scene, climate, hero) {
  const rain = precipitation(scene, climate, false),
    snow = precipitation(scene, climate, true);
  const shade = shadow();
  const trails = [trail(scene), trail(scene)],
    tip = new T.Vector3();
  const rounds = [],
    bursts = [];
  const tracer = new T.Mesh(
    new T.CylinderGeometry(0.11, 0.18, 6, 6).rotateX(Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xfff5a6 }),
  );
  glow(tracer, 0xff600b, 3.7, 0, 0, -2.6);
  const muzzle = glow(hero, 0xffa538, 5, 0, 0.5, -9.37);
  const blast = new T.PointLight(0xff821e, 0, 43);
  scene.add(shade, blast);
  const sparkMap = canvasTexture(128, 128, (c) => {
    const rng = random(2390);
    for (let i = 0; i < 130; i++) {
      const a = rng() * 6.28,
        d = rng() * 39;
      const x = 64 + d * Math.cos(a),
        y = 64 + d * Math.sin(a);
      const g = c.createRadialGradient(x, y, 0, x, y, 23);
      g.addColorStop(0, 'rgba(255,255,255,.34)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(x - 24, y - 24, 48, 48);
    }
  });
  function explosion({ type, s, x }, player) {
    const y = type === 'fuel' || type === 'boat' ? 2 : altitude;
    blast.position.set(x, y + 2, -s);
    blast.intensity = player ? 2300 : 1350;
    for (let i = 0; i < 43; i++) {
      let b = bursts.find((o) => !o.sprite.visible);
      if (!b) {
        const sprite = new T.Sprite(
          new T.SpriteMaterial({ map: sparkMap, transparent: true, depthWrite: false }),
        );
        scene.add(sprite);
        b = { sprite, v: new T.Vector3() };
        bursts.push(b);
      }
      const jet = i < 26;
      b.jet = jet;
      b.smoke = i >= 35;
      b.age = 0;
      b.life = (jet ? 0.34 : b.smoke ? 1.52 : 0.71) * (0.71 + Math.random() * 0.64);
      const a = Math.random() * 6.28,
        speed = jet ? 18 + Math.random() * 34 : Math.random() * 11;
      b.v.set(Math.sin(a) * speed, Math.random() * (jet ? 34 : 13), Math.cos(a) * speed);
      b.sprite.visible = true;
      b.sprite.position.set(x, y, -s);
      b.sprite.material.rotation = Math.random() * 6.28;
      b.sprite.material.blending = b.smoke ? T.NormalBlending : T.AdditiveBlending;
    }
  }
  function update(game, dt, clock, playing) {
    rain.visible = climate.rain.value > 0.015;
    snow.visible = climate.snow.value > 0.015;
    shade.position.set(game.x + 5, 0.087, -game.s + 3);
    shade.visible = hero.visible;
    shade.scale.x = Math.cos(game.bank);
    shade.rotation.y = game.bank * 0.24;
    muzzle.visible = game.cooldown > 0.124;
    for (let i = 0; i < 2; i++) {
      tip
        .set(i ? 7.58 : -7.58, 0.03, 3.68)
        .applyQuaternion(hero.quaternion)
        .add(hero.position);
      trails[i](
        tip,
        clock,
        playing && hero.visible ? 0.16 + 0.29 * Math.abs(game.bank) + 0.12 * game.thrust : 0,
      );
    }
    for (let i = 0; i < Math.max(game.shots.length, rounds.length); i++) {
      const b = game.shots[i];
      if (!rounds[i]) {
        rounds[i] = tracer.clone();
        scene.add(rounds[i]);
      }
      const round = rounds[i];
      round.visible = !!b;
      if (!b) continue;
      // The arcade hit plane stays horizontal. Depress only the visual tracer
      // toward an aligned water target to show the point of impact.
      let drop = 0;
      const target = game.contacts.find((e) => Math.abs(e.x - b.x) < e.w + 1 && e.s > b.s - 3);
      if (target && ['fuel', 'boat'].includes(target.type))
        drop = 5 * clamp((b.s - b.origin) / Math.max(1, target.s - b.origin), 0, 1);
      round.position.set(b.x, altitude - drop, -b.s);
    }
    blast.intensity *= Math.exp(-12 * dt);
    for (const b of bursts) {
      if (!b.sprite.visible) continue;
      const { sprite, v, life, smoke, jet } = b;
      b.age += dt;
      const f = b.age / life;
      if (f >= 1) {
        sprite.visible = false;
        continue;
      }
      sprite.position.addScaledVector(v, dt);
      v.y += (smoke ? 5 : -18) * dt;
      v.multiplyScalar(Math.exp(-dt * (jet ? 1.1 : 2.2)));
      sprite.material.color.set(smoke ? 0x34313a : f < 0.19 ? 0xfff193 : f < 0.52 ? 0xff7911 : 0xe82a07);
      sprite.material.opacity = (1 - f) * (smoke ? 0.72 : 1);
      sprite.scale.setScalar(jet ? 0.67 + f : smoke ? 3 + 13 * f : 4 + 10 * f);
    }
  }
  function reset() {
    for (const b of bursts) b.sprite.visible = false;
    blast.intensity = 0;
  }
  return { explosion, update, reset };
}
