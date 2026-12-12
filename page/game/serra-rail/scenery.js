// The palette renders the very same models used on the layout.
(() => {
  const { Batch, vec, random, color } = Serra;
  const palette = {
    buildings: ['house', 'cottage', 'church', 'barn', 'mill', 'beacon', 'tower', 'highrise'],
    nature: ['pine', 'oak', 'birch', 'hedge', 'flowers', 'rock', 'cactus', 'field'],
    railway: ['station', 'signal', 'tank', 'lamp', 'bench', 'crane', 'mine', 'lift'],
    details: ['fence', 'car', 'people', 'timber'],
  };
  const spacing = {
    house: 13,
    cottage: 10,
    barn: 13,
    church: 14,
    mill: 11,
    beacon: 8,
    highrise: 16,
    crane: 18,
    mine: 15,
    lift: 40,
    field: 23,
    tower: 7,
    pine: 5,
    oak: 8,
    birch: 5,
    rock: 4,
    hedge: 5,
    flowers: 3,
    cactus: 3,
    station: 40,
    signal: 3,
    tank: 7,
    lamp: 5,
    bench: 3,
    fence: 5,
    car: 5,
    people: 2,
    timber: 4,
  };
  function scenery(kind, id, seed = 0) {
    const theme = Serra.themes[id];
    if (['house', 'station', 'tower'].includes(kind)) return Serra.building(kind, theme);
    const b = new Batch(),
      rng = random(seed * 701 + 38);
    if (kind === 'pine') {
      Serra.pine(b, 0, 0, 0, 1, id, rng);
      return Serra.grove(b, id);
    }
    const wood = 0x845235,
      oak = 0xba8251,
      iron = 0x263638,
      cream = 0xffefd3,
      red = 0xb73527,
      slate = 0x374952;
    const box = (...a) => b.box(...a);
    const post = (x, z, y, h, r, c, n = 12, top = 1) => b.rod(vec(x, y, z), vec(x, h, z), r, c, n, top);
    function crown(x, y, z, r, c) {
      const k = 6 + Math.floor(rng() * 3);
      const tint = color(c).multiplyScalar(0.67 + 0.56 * rng());
      post(x, z, y - r * 0.72, y, r * 0.56, tint, k, 1.78);
      post(x, z, y, y + 0.87 * r, r, tint, k, 0.39);
    }
    switch (kind) {
      case 'highrise': {
        const floors = 8 + Math.floor(rng() * 5),
          h = floors * 3.25,
          frame = [0xbcc5c1, 0x687480, 0xd6be9f][seed % 3],
          glass = new Batch();
        box(0, -0.41, 0, 18, 1.1, 17, 0x939799);
        box(0, h / 2 - 0.3, 0, 13, h + 0.6, 12, frame);
        for (let i = 0; i < floors; i++) {
          const y = i * 3.25 + 1.65;
          (rng() < 0.4 ? glass : b).box(0, y, 0, 13.14, 2.24, 12.14, 0x264054);
          for (const side of [-1, 1]) {
            for (let j = -2; j <= 2; j++) {
              box(2.6 * j, y, side * 6.09, 0.16, 2.4, 0.18, frame);
              box(side * 6.59, y, 2.4 * j, 0.18, 2.4, 0.16, frame);
            }
          }
        }
        box(0, h, 0, 13.8, 0.5, 12.8, slate);
        box(-1, h + 1, 0, 7, 2, 6, frame);
        for (const z of [-2, 2]) box(4, h + 0.8, z, 2, 1.2, 3, slate);
        if (seed % 3 === 0) {
          post(-2, 0, h + 2, h + 10, 0.25, cream, 8, 0.42);
          post(-2, 0, h + 10, h + 10.6, 0.23, red);
        }
        const tower = b.mesh();
        tower.add(glass.mesh(Serra.roomGlass));
        return tower;
      }
      case 'crane': {
        const gold = 0xe89b22;
        for (const z of [-3, 3]) {
          for (const s of [-1, 1]) {
            box(4 * s, 0.5, z, 3, 1, 1, iron);
            b.rod(vec(4 * s, 0.8, z), vec(s, 11, z), 0.57, gold, 6);
          }
          box(0, 11, z, 18, 1.3, 0.75, gold);
          box(0, 12, z, 18, 0.12, 0.75, iron);
        }
        for (const x of [-8, 0, 6]) box(x, 11, 0, 0.8, 1, 6, gold);
        box(5, 9.7, 2.9, 2.1, 2.3, 1.9, gold);
        box(5, 10, 2.9, 2.15, 1.23, 1.95, slate);
        for (const z of [-2, 2]) post(6, z, 5.5, 11, 0.069, iron);
        box(6, 5.4, 0, 1.9, 0.35, 5.6, iron);
        for (const [x, y, c] of [
          [-7, 1.2, slate],
          [-7, 3.6, red],
          [6, 4, 0x137b85],
          [0, 1.2, red],
        ]) {
          box(x, y, 0, 2.4, 2.4, 6, c);
          for (let z = -2.8; z < 3; z += 0.5) box(x, y, z, 2.5, 2.32, 0.12, c);
        }
        break;
      }
      case 'mine': {
        for (const z of [-2, 2]) {
          for (const s of [-1, 1]) {
            b.rod(vec(s * 5, -0.5, z), vec(s, 14, z), 0.39, wood, 6);
            for (let j = 0; j < 4; j++) {
              b.rod(vec(s * (5 - j), j * 3.5, z), vec(-s * (4 - j), j * 3.5 + 3.5, z), 0.16, oak, 5);
            }
          }
          box(0, 13.9, z, 5, 0.7, 0.8, iron);
        }
        box(0, 2, 0, 6, 5, 5, wood);
        box(0, 1.9, 2.5, 3, 3.9, 0.2, iron);
        b.rod(vec(0, 16, -2.5), vec(0, 16, 2.5), 0.4, iron);
        const rim = (a) => vec(2.5 * Math.sin(a), 16 + 2.5 * Math.cos(a), 0);
        for (let i = 0; i < 20; i++) {
          const a = (i * Math.PI) / 10;
          b.rod(rim(a), rim(a + Math.PI / 10), 0.24, red);
          if (i % 2 === 0) b.rod(vec(0, 16, 0), rim(a), 0.11, iron, 5);
        }
        b.rod(rim(Math.PI / 2), vec(7, 1, 0), 0.1, iron);
        post(6, 0, -1, 3, 3.2, slate, 8, 0.2);
        break;
      }
      case 'lift': {
        for (const x of [-19, 19]) {
          post(x, 0, -2, 2, 1.5, slate);
          post(x, 0, 2, 15, 0.72, iron, 8, 0.54);
          box(x, 15, 0, 1, 0.55, 6, slate);
        }
        const height = (x) => 12.7 + 2.5 * (x / 19) ** 2;
        for (const z of [-2, 2]) {
          const cable = (x) => vec(x, height(x), z);
          for (let i = -5; i < 5; i++) b.rod(cable(i * 3.8), cable((i + 1) * 3.8), 0.077, iron, 6);
        }
        const lift = b.mesh();
        const cabin = new Batch();
        cabin.rod(vec(0, -2, 0), vec(0, 0, 0), 0.11, iron);
        cabin.box(0, -3, 0, 3.3, 2.6, 2.2, red);
        cabin.box(0, -2.7, 0, 3.36, 1.4, 2.24, slate);
        for (const dx of [-1.6, 0, 1.6]) cabin.box(dx, -2.7, 0, 0.12, 1.45, 2.3, cream);
        cabin.box(0, -1.74, 0, 3.6, 0.22, 2.5, cream);
        const car = cabin.mesh(),
          returnCar = car.clone();
        lift.add(car, returnCar);
        let phase = seed + 0.5;
        lift.userData.animate = (dt) => {
          phase += dt * 0.18;
          const x = 16.5 * Math.sin(phase);
          car.position.set(x, height(x), 2);
          returnCar.position.set(-x, height(x), -2);
        };
        lift.userData.animate(0);
        return lift;
      }
      case 'field': {
        const crop = [0xe5af42, 0x889c27, 0xcd4532, 0xf1ce70, 0x779340][seed % 5];
        box(0, -0.49, 0, 22, 1.19, 18, 0x795333);
        for (let i = -8; i <= 8; i++) {
          box(0, 0.32, i, 21, 0.5, 0.74, 0x637224);
          box(0, 0.6, i, 20.95, 0.24 + rng() * 0.22, 0.64, color(crop).multiplyScalar(0.78 + rng() * 0.4));
        }
        break;
      }
      case 'barn':
      case 'cottage':
      case 'church': {
        const church = kind === 'church',
          barn = kind === 'barn';
        const w = church ? 6 : barn ? 11 : 8,
          d = church ? 12 : 7,
          h = church ? 7 : barn ? 5 : 3.6;
        const walls = barn ? 0x914937 : cream,
          roof = church ? slate : id === 1 ? 0xe8f0f6 : theme.roof;
        box(0, h / 2 - 0.4, 0, w, h + 0.8, d, walls);
        for (const s of [-1, 1]) {
          box(s * w * 0.265, h + w * 0.138, 0, w * 0.651, 0.28, d + 1, roof, 0, -s * 0.53);
          const z = s * (d / 2 + 0.02);
          b.quad(vec(-w / 2, h, z), vec(w / 2, h, z), vec(0, h + 0.292 * w, z), vec(0, h + 0.292 * w, z), walls);
          box(s * (w / 2 - 0.22), h * 0.5, z, 0.23, h, 0.16, barn ? cream : wood);
          for (const u of [-1, 1]) {
            box(s * (w / 2 + 0.02), h * 0.55, u * d * 0.26, 0.09, h * 0.39, 1.45, slate);
            box(s * (w / 2 + 0.1), h * 0.55, u * d * 0.26, 0.12, h * 0.41, 0.09, cream);
            if (!barn) box(s * w * 0.31, h * 0.51, u * (d / 2 + 0.06), 1.2, 1.5, 0.17, slate);
          }
        }
        box(0, 1.38, d / 2 + 0.1, barn ? 5 : 1.5, 2.8, 0.21, wood);
        if (barn) for (const s of [-1, 1]) box(0, 1.42, d / 2 + 0.24, 5.74, 0.15, 0.12, cream, 0, s * 0.5);
        if (church) {
          box(0, 5.6, 4, 3.6, 12, 3.9, cream);
          for (const s of [-1, 1]) box(s * 1.81, 10, 4, 0.05, 2.1, 1.1, iron);
          box(0, 10, 6, 1.1, 2.1, 0.1, iron);
          post(0, 4, 11.6, 17, 3.12, slate, 4, 0.01);
          box(0, 17, 4, 0.12, 2.6, 0.12, 0xd5a755);
          box(0, 17.6, 4, 1, 0.12, 0.12, 0xd5a755);
        } else if (!barn) box(-2, h + 0.86, -2, 0.86, 2.65, 0.86, wood);
        break;
      }
      case 'mill':
      case 'beacon': {
        const mill = kind === 'mill';
        for (let i = 0; i < 5; i++)
          post(
            0,
            0,
            i * 2.5 - 0.25,
            i * 2.5 + 2.25,
            3 - i * 0.29,
            !mill && i % 2 ? red : cream,
            16,
            (3 - (i + 1) * 0.29) / (3 - i * 0.29)
          );
        post(0, 0, 12.23, 12.7, 2.12, iron);
        post(0, 0, 12.7, 14.3, 1.26, mill ? wood : 0xffcc63);
        post(0, 0, 14.3, 15.9, 1.86, mill ? wood : red, 12, 0.02);
        box(0, 1.3, 2.91, 1.4, 2.56, 0.15, wood);
        if (mill) {
          const sails = new Batch();
          for (let i = 0; i < 4; i++) {
            const a = i * 1.5708 + 0.56;
            const blade = (d, l, h, z, c) => sails.box(d * Math.cos(a), d * Math.sin(a), z, l, h, 0.23, c, 0, a);
            blade(3.75, 7.5, 0.29, 3.03, wood);
            blade(5, 4.9, 1.05, 2.86, cream);
            for (let j = 0; j < 6; j++) blade(3 + j * 0.8, 0.09, 1.15, 3.04, oak);
          }
          const windmill = b.mesh(),
            rotor = sails.mesh();
          rotor.position.y = 9;
          rotor.rotation.z = seed * 0.3;
          windmill.add(rotor);
          windmill.userData.animate = (dt) => {
            rotor.rotation.z -= dt * 0.46;
          };
          return windmill;
        }
        break;
      }
      case 'oak':
      case 'birch': {
        const birch = kind === 'birch';
        post(0, 0, -0.7, 9, birch ? 0.24 : 0.47, birch ? cream : wood, 9, 0.35);
        for (let i = 0; i < 18; i++) {
          const a = i * 2.4,
            r = rng() * (birch ? 1.36 : 2.86);
          const x = Math.cos(a) * r,
            z = Math.sin(a) * r,
            y = 5 + rng() * 3.6 + (birch ? i * 0.22 : 0);
          b.rod(vec(0, y - 3, 0), vec(x, y, z), 0.104, wood, 6, 0.3);
          crown(x, y, z, birch ? 1.3 : 2.05, id === 1 ? 0xb3c7bf : birch ? 0x899935 : 0x457435);
        }
        break;
      }
      case 'hedge':
        for (let i = 0; i < 9; i++) crown(i * 0.5 - 2, 0.76, rng() * 0.24, 0.87, 0x426a2e);
        break;
      case 'flowers':
        for (let i = 0; i < 52; i++) {
          const x = rng() * 2.8 - 1.4,
            z = rng() * 1.9 - 0.95,
            h = rng() * 0.42 + 0.24;
          post(x, z, -0.15, h, 0.022, 0x426421, 4);
          post(x, z, h, h + 0.09, 0.094, [0xffcf29, 0xf5eee6, 0xc34653, 0x8464b1][i % 4], 6, 0.77);
        }
        break;
      case 'rock':
        for (let i = 0; i < 5; i++) crown(rng() * 2.7 - 1.35, 0.38, rng() * 1.75 - 0.9, 0.72 + rng(), theme.rock);
        break;
      case 'cactus':
        post(0, 0, -0.4, 5, 0.42, 0x497441);
        for (const s of [-1, 1]) {
          b.rod(vec(0, 2 + 0.46 * s, 0), vec(s, 2.4 + 0.46 * s, 0), 0.26, 0x5f853e);
          post(s, 0, 2.4 + 0.46 * s, 3.9 + 0.46 * s, 0.26, 0x5f853e);
        }
        break;
      case 'signal':
        post(0, 0, -0.44, 4, 0.11, iron);
        box(0, 3.76, 0, 0.86, 2.23, 0.48, iron);
        for (let i = 0; i < 3; i++) {
          b.rod(vec(0, 4.4 - i * 0.66, 0.24), vec(0, 4.4 - i * 0.66, 0.3), 0.24, [0xe14531, 0x5d4922, 0x20452d][i], 16);
          box(0, 4.66 - i * 0.66, 0.37, 0.67, 0.06, 0.45, iron);
        }
        break;
      case 'tank':
        for (const x of [-1.57, 1.57])
          for (const z of [-1.57, 1.57]) {
            box(x, 3.15, z, 0.37, 7.6, 0.37, wood);
            box(0, 3.6, z, 6.66, 0.21, 0.19, oak, 0, Math.sign(x) * 1.07);
          }
        post(0, 0, 6.9, 11.8, 2.83, oak, 20);
        for (let i = 0; i < 4; i++) post(0, 0, 7.32 + i * 1.35, 7.48 + i * 1.35, 2.89, iron, 20);
        post(0, 0, 11.8, 13.24, 3.22, slate, 16, 0.01);
        break;
      case 'lamp':
        post(0, 0, -0.32, 4, 0.1, iron);
        post(0, 0, 4, 4.77, 0.28, 0xffda87, 6, 1.26);
        post(0, 0, 4.77, 5.18, 0.49, iron, 6, 0.15);
        break;
      case 'bench':
        for (const x of [-0.91, 0.91]) box(x, 0.26, 0, 0.15, 0.93, 0.58, iron);
        for (let i = 0; i < 3; i++) {
          box(0, 0.72, 0.24 * i - 0.24, 2.78, 0.09, 0.21, oak);
          box(0, 0.92 + i * 0.18, -0.33, 2.78, 0.153, 0.08, wood);
        }
        break;
      case 'fence':
        for (let i = 0; i < 4; i++) box(i * 1.25 - 1.875, 0.56, 0, 0.17, 1.7, 0.17, wood);
        for (const y of [0.45, 1.1]) box(0, y, 0.13, 5, 0.21, 0.12, oak);
        break;
      case 'car':
        box(0, 0.66, 0, 4.36, 0.66, 1.84, 0x23678a);
        box(-0.2, 1.24, 0, 2.53, 0.66, 1.68, slate);
        box(-0.2, 1.61, 0, 2.64, 0.12, 1.82, cream);
        for (const s of [-1, 1]) {
          box(s * 2.18, 0.45, 0, 0.17, 0.18, 1.89, 0xb6c5cb);
          box(-0.2, 1.25, s * 0.85, 0.11, 0.74, 0.08, cream);
          box(2.19, 0.78, s * 0.64, 0.07, 0.23, 0.39, cream);
          for (const x of [-1.42, 1.42]) b.rod(vec(x, 0.39, s * 0.76), vec(x, 0.39, s), 0.4, iron, 16);
        }
        break;
      case 'people':
        for (const x of [-0.55, 0.38]) {
          for (const s of [-1, 1]) box(x + s * 0.13, 0.4, 0, 0.17, 0.89, 0.22, iron);
          post(x, 0, 0.83, 1.52, 0.28, x > 0 ? red : 0x305780, 7, 0.83);
          post(x, 0, 1.52, 1.88, 0.17, 0xcf915f);
          post(x, 0, 1.85, 1.96, 0.21, wood);
        }
        break;
      case 'timber':
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 4 - i; j++) {
            const z = 0.57 * (j - 1.5 + i * 0.5),
              y = 0.28 + i * 0.49;
            b.rod(vec(-1.7, y, z), vec(1.7, y, z), 0.28, wood);
            b.rod(vec(-1.72, y, z), vec(1.72, y, z), 0.238, oak);
          }
    }
    return b.mesh();
  }
  const thumbs = new Map();
  function thumbnail(renderer, kind, id) {
    const key = kind + id;
    if (!thumbs.has(key)) {
      const w = 180,
        h = 100;
      const target = new THREE.WebGLRenderTarget(w, h, { samples: 4, colorSpace: THREE.SRGBColorSpace });
      const s = new THREE.Scene(),
        cam = new THREE.OrthographicCamera(-1.8, 1.8, 1, -1, 0.01, 120);
      const sun = new THREE.DirectionalLight(0xffeed3, 2.52);
      sun.position.set(5, 10, 7);
      const model = scenery(kind, id);
      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(vec());
      const scale = 1.85 / Math.max(size.y + size.z * 0.3, (size.x + size.z * 0.5) / 1.8);
      model.position.copy(bounds.getCenter(vec())).multiplyScalar(-scale);
      model.scale.setScalar(scale);
      cam.position.set(4, 3, 8);
      cam.lookAt(0, 0, 0);
      s.add(model, sun, new THREE.HemisphereLight(0xfffbef, 0xd3e5ed, 1.95));
      const alpha = renderer.getClearAlpha();
      renderer.setClearAlpha(0);
      renderer.setRenderTarget(target);
      renderer.render(s, cam);
      const pixels = new Uint8Array(w * h * 4);
      renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
      renderer.setRenderTarget(null);
      renderer.setClearAlpha(alpha);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      const data = ctx.createImageData(w, h);
      for (let i = 0; i < h; i++) data.data.set(pixels.subarray(i * w * 4, (i + 1) * w * 4), (h - 1 - i) * w * 4);
      ctx.putImageData(data, 0, 0);
      thumbs.set(key, canvas.toDataURL());
      target.dispose();
      Serra.dispose(model);
    }
    return thumbs.get(key);
  }
  Object.assign(Serra, { palette, spacing, scenery, thumbnail });
})();
