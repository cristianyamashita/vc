'use strict';

// The puzzle lives in XZ. Heights, bevels and the table scale with the print, not the number of cuts.
const textureSource = (path) => window.postcardMaps?.[path] || path;
const woodRoot = '../../assets/house-planner/textures/woodDark/';

function canvasMap(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  return new THREE.CanvasTexture(canvas);
}

function randomSequence() {
  let state = 9117;
  return () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
}

// A window-shaped light pattern, broken up by branches outside the studio.
function skylight() {
  const rand = randomSequence();
  return canvasMap(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#565656';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(464, 488);
    ctx.transform(1, -0.22, 0.49, 1, 0, 0);
    ctx.filter = 'blur(13px)';
    ctx.fillStyle = '#ffffff';
    for (let i = -2; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        ctx.fillRect(258 * i + 10, 432 * j - 207, 232, 401);
      }
    ctx.restore();
    ctx.filter = 'blur(8px)';
    ctx.fillStyle = '#1111118f';
    for (let n = 0; n < 80; n++) {
      const x = rand() * 1050,
        y = rand() * 1080;
      if (Math.hypot(x - 510, y - 520) < 280 || (x > 470 && y < 760)) continue;
      ctx.beginPath();
      for (let i = 0; i < 18; i++) {
        ctx.moveTo(x, y);
        ctx.ellipse(
          x + rand() * 140 - 70,
          y + rand() * 120 - 60,
          9 + rand() * 24,
          6 + rand() * 9,
          rand() * Math.PI,
          0,
          2 * Math.PI,
        );
      }
      ctx.fill();
    }
  });
}

// Sample both sides of a join in the same order as Path2D. Top and side rings
// have different normals so the cut catches a thin highlight as the eye moves.
function pieceGeometry(piece, puzzle, thickness) {
  const T = THREE,
    contour = [],
    points = [],
    normals = [],
    colors = [],
    uv = [],
    indices = [];
  for (const edge of piece.edges) {
    const vector = (i) => new T.Vector2(...edge[i]);
    if (edge.length === 2) contour.push(vector(0));
    for (let i = 0; i < edge.length - 1 && edge.length > 2; i += 3) {
      const curve = new T.CubicBezierCurve(vector(i), vector(i + 1), vector(i + 2), vector(i + 3));
      for (let j = 0; j < 7; j++) contour.push(curve.getPoint(j / 7));
    }
  }
  const n = contour.length;
  const rim = Math.min(0.016, thickness * 0.22);
  const dirs = contour.map((p, i) => {
    const tangent = contour[(i + 1) % n].clone().sub(p).normalize();
    return new T.Vector2(tangent.y, -tangent.x);
  });
  const offsets = dirs.map((d, i) => {
    const normal = d
      .clone()
      .add(dirs[(i + n - 1) % n])
      .normalize();
    return normal.divideScalar(Math.max(0.65, normal.dot(d)));
  });
  const vertex = (i, inset, y, side, brightness, wall = false) => {
    const p = contour[i],
      d = offsets[i];
    const x = p.x - inset * d.x,
      z = p.y - inset * d.y;
    const k = side / d.length();
    points.push(x, y, z);
    normals.push(k * d.x, Math.sqrt(1 - side * side), k * d.y);
    if (wall) uv.push(i * 0.074, y / thickness);
    else uv.push(x / puzzle.iw + 0.5, 0.5 - z / puzzle.ih);
    colors.push(brightness, brightness, brightness);
  };
  const ring = (inset, y, side, brightness, wall = false) => {
    const start = points.length / 3;
    for (let i = 0; i < n; i++) {
      vertex(i, inset, y, side, brightness, wall);
      if (!start || (wall && y > 0)) continue;
      const a = start + i,
        b = start + ((i + 1) % n);
      indices.push(a - n, b - n, a, a, b - n, b);
    }
  };
  ring(rim, thickness, 0, 1);
  const face = contour.map((p, i) => p.clone().addScaledVector(offsets[i], -rim));
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(face, [])) indices.push(a, c, b);
  ring(rim * 0.36, thickness - rim * 0.22, 0.63, 0.91);
  ring(rim * 0.14, thickness - rim * 0.88, 1, 0.44);
  const faceCount = indices.length;
  ring(rim * 0.14, thickness - rim * 0.88, 1, 1, true);
  ring(rim * 0.14, 0, 1, 0.65, true);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.addGroup(0, faceCount, 0);
  g.addGroup(faceCount, indices.length - faceCount, 1);
  return g;
}

class PostcardStudio {
  constructor(canvas, puzzle) {
    const T = THREE;
    this.p = puzzle;
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.camera = new T.PerspectiveCamera();
    this.ray = new T.Raycaster();
    this.plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
    this.scene = new T.Scene();
    this.scene.background = new T.Color(0x976344);
    this.model = new T.Group();
    this.scene.add(this.model);
    this.loader = new T.TextureLoader();
    this.wood = this.texture(woodRoot + 'color.jpg');
    this.grain = this.texture(woodRoot + 'normal.jpg', true);
    this.wood.repeat.set(2.45, 1.84);
    this.grain.repeat.copy(this.wood.repeat);
    this.sunMask = skylight();
    this.roomMap = this.texture('art/studio.webp');
    this.roomMap.mapping = T.EquirectangularReflectionMapping;
    this.scene.environment = this.roomMap;
    const roomGeo = new T.SphereGeometry(1, 96, 48);
    roomGeo.scale(-1, 1, 1);
    const roomMaterial = new T.MeshBasicMaterial({ map: this.roomMap, color: 0xf5eadc, depthWrite: false });
    roomMaterial.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor *= texture2D(map,vMapUv,3.0);',
      );
    };
    this.room = new T.Mesh(roomGeo, roomMaterial);
    this.room.rotation.y = -Math.PI / 2 - 0.23;
    this.room.renderOrder = -1;
    this.scene.add(this.room);
    this.sun = new T.DirectionalLight(0xffeacd, 3.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.00009;
    this.sun.shadow.normalBias = 0.002;
    this.scene.add(this.sun, this.sun.target, new T.HemisphereLight(0xf6f8ff, 0xffba82, 0.94));
    const rand = randomSequence();
    this.paper = canvasMap(256, 256, (c, w, h) => {
      const pixels = c.createImageData(w, h);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const v = rand() * 255;
        pixels.data.set([v, v, v, 255], i);
      }
      c.putImageData(pixels, 0, 0);
    });
    this.paper.wrapS = this.paper.wrapT = T.RepeatWrapping;
    this.paper.repeat.set(9, 6);
    this.cardboard = canvasMap(256, 64, (c, w, h) => {
      for (let j = 0; j < h; j++) {
        c.fillStyle = j > 56 ? '#f8eace' : j > 51 || j < 5 ? '#916343' : '#c29a6c';
        c.fillRect(0, j, w, 1);
        c.fillStyle = 'rgba(78,40,19,' + rand() * 0.32 + ')';
        c.fillRect(0, j, w, 1);
      }
      c.fillStyle = '#fff6d229';
      for (let i = 0; i < 1800; i++) c.fillRect(rand() * w, rand() * h, rand() * 4, rand() * 3);
    });
    this.cardboard.colorSpace = T.SRGBColorSpace;
    this.cardboard.wrapS = T.RepeatWrapping;
    this.fabric = canvasMap(256, 256, (c, w, h) => {
      c.fillStyle = '#eeeae5';
      c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 3)
        for (let x = 0; x < w; x += 3) {
          c.fillStyle = 'rgba(0,0,0,' + (rand() * 0.33 + 0.03) + ')';
          c.fillRect(x, y, 1.75, 2.35);
        }
    });
    this.fabric.wrapS = this.fabric.wrapT = T.RepeatWrapping;
    this.fabric.repeat.set(14, 10);
    this.fabric.colorSpace = T.SRGBColorSpace;
    this.resources = [];
    canvas.hidden = false;
  }
  texture(url, linear = false) {
    const map = this.loader.load(textureSource(url), () => {
      if (this.p.image) this.p.paint();
    });
    if (!linear) map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  own(resource) {
    this.resources.push(resource);
    return resource;
  }
  mesh(geometry, material, x = 0, y = 0, z = 0, parent = this.model) {
    const obj = new THREE.Mesh(this.own(geometry), material);
    obj.position.set(x, y, z);
    obj.castShadow = obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }
  material(parameters, sunStrength = 0) {
    const mat = this.own(new THREE.MeshStandardMaterial({ envMapIntensity: 0.19, ...parameters }));
    if (sunStrength) {
      const { tw, th, sunMask } = this;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.windowMask = { value: sunMask };
        shader.uniforms.sunStrength = { value: sunStrength };
        shader.uniforms.slabSize = { value: new THREE.Vector2(tw, th) };
        shader.vertexShader =
          'varying vec3 vWorld;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\nvWorld=(modelMatrix*vec4(transformed,1.)).xyz;',
          );
        shader.fragmentShader =
          'varying vec3 vWorld; uniform sampler2D windowMask; uniform vec2 slabSize; uniform float sunStrength;\n' +
          shader.fragmentShader.replace(
            '#include <lights_fragment_end>',
            `
            #include <lights_fragment_end>
            vec2 coord=(vWorld.xz-vWorld.y*vec2(1.2,.65))/slabSize+.5;
            float mask = texture2D(windowMask,coord).r;
            float warmth = mix(1.,.065+1.05*mask, sunStrength);
            float window = exp(-12.*dot(coord-vec2(.14,.65),coord-vec2(.14,.65)));
            warmth += 3.15*sunStrength*window*mask*mask;
            reflectedLight.directDiffuse *= warmth;
            reflectedLight.directSpecular *= warmth / (1.+reflectedLight.directSpecular*4.);
            reflectedLight.indirectSpecular *= .76+window*mask;
          `,
          );
      };
    }
    return mat;
  }
  slab(w, h, depth, radius, material, y = 0) {
    const T = THREE,
      shape = new T.Shape();
    const a = w / 2 - radius,
      b = h / 2 - radius;
    shape.moveTo(-a, -b);
    shape.lineTo(a, -b);
    shape.lineTo(a, b);
    shape.lineTo(-a, b);
    shape.closePath();
    const g = new T.ExtrudeGeometry(shape, {
      depth: depth - 2 * radius,
      bevelEnabled: true,
      bevelSegments: 5,
      bevelSize: radius,
      bevelThickness: radius,
    });
    g.rotateX(-Math.PI / 2);
    const { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, position.getX(i) / w + 0.5, 0.5 - position.getZ(i) / h + position.getY(i) / h);
    }
    return this.mesh(g, material, 0, y - depth + radius);
  }
  // A cup, coaster, notebook and pencil at opposite corners give the orbit some parallax.
  accessories() {
    const T = THREE,
      k = this.unit;
    const cup = new T.Group();
    this.model.add(cup);
    cup.scale.setScalar(k);
    cup.position.set(this.tw / 2 - 1.86 * k, 0, -this.th / 2 + 1.68 * k);
    const rand = randomSequence();
    const glazed = this.own(
      canvasMap(512, 256, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#163e41');
        g.addColorStop(0.08, '#74b8a7');
        g.addColorStop(0.36, '#3e9285');
        g.addColorStop(0.78, '#195553');
        g.addColorStop(1, '#112828');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        for (let i = 0; i < 4000; i++) {
          c.fillStyle = rand() > 0.36 ? '#04110e80' : '#e2dba054';
          c.fillRect(w * rand(), h * rand(), 0.6 + rand() * 2, rand() * 1.6);
        }
      }),
    );
    glazed.colorSpace = T.SRGBColorSpace;
    const crema = this.own(
      canvasMap(256, 256, (c, w, h) => {
        const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
        g.addColorStop(0, '#190704');
        g.addColorStop(0.89, '#411606');
        g.addColorStop(0.96, '#a85818');
        g.addColorStop(1, '#372013');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        for (let i = 0; i < 1000; i++) {
          const r = 124 - 13 * rand() ** 4,
            a = rand() * Math.PI * 2;
          c.fillStyle = rand() > 0.31 ? '#fadb9fb0' : '#140a00b0';
          c.beginPath();
          c.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rand() * 1.8, 0, Math.PI * 2);
          c.fill();
        }
      }),
    );
    crema.colorSpace = T.SRGBColorSpace;
    const ceramic = this.material({ color: 0xffeed4, roughness: 0.24, envMapIntensity: 0.75 }, 0.75);
    const glaze = this.material({ map: glazed, roughness: 0.19, envMapIntensity: 1.4 }, 0.75);
    const coffee = this.material({ map: crema, roughness: 0.16, envMapIntensity: 0.49 });
    const cork = this.material({
      map: this.paper,
      color: 0xc78749,
      bumpMap: this.paper,
      bumpScale: 0.02,
      roughness: 0.86,
    });
    const cylinder = (r, d, y, m) => this.mesh(new T.CylinderGeometry(r, r, d, 64), m, 0, y, 0, cup);
    cylinder(1.13, 0.066, 0.034, cork);
    const lathe = (points, mat) =>
      this.mesh(
        new T.LatheGeometry(
          points.map((p) => new T.Vector2(...p)),
          64,
        ),
        mat,
        0,
        0.067,
        0,
        cup,
      );
    lathe(
      [
        [0.46, 0],
        [0.53, 0],
        [0.55, 0.07],
        [0.64, 0.11],
        [0.68, 0.27],
        [0.71, 0.77],
        [0.715, 0.95],
      ],
      glaze,
    );
    lathe(
      [
        [0.715, 0.95],
        [0.72, 1.03],
        [0.708, 1.06],
        [0.68, 1.062],
        [0.651, 1.044],
        [0.636, 0.7],
        [0.5, 0.13],
        [0, 0.13],
      ],
      ceramic,
    );
    cylinder(0.649, 0.025, 0.953, coffee);
    const handle = this.mesh(
      new T.TorusGeometry(0.36, 0.076, 16, 40),
      this.material({ color: 0x276360, roughness: 0.19, envMapIntensity: 1 }),
      0.753,
      0.637,
      0,
      cup,
    );
    handle.scale.x = 0.9;
    cup.rotation.y = -0.46;
    const book = new T.Group();
    this.model.add(book);
    book.position.set(-this.tw / 2 + 2.15 * k, 0, -this.th / 2 + 1.93 * k);
    book.rotation.y = 0.21;
    book.scale.setScalar(k);
    const leather = this.material({ color: 0x18524c, bumpMap: this.paper, bumpScale: 0.028, roughness: 0.5 }, 0.9);
    const pages = this.material({ color: 0xf5d7a7, roughness: 0.75 });
    const gold = this.material({ color: 0xeeb34d, metalness: 0.69, roughness: 0.33, envMapIntensity: 0.88 });
    const band = this.material({ color: 0xb37644, map: this.fabric });
    const block = (w, h, d, x, y, z, m) => this.mesh(new T.BoxGeometry(w, h, d), m, x, y, z, book);
    block(2.28, 0.24, 2.93, 0, 0.17, 0, pages);
    for (const y of [0.04, 0.32]) block(2.4, 0.07, 3, 0, y, 0, leather);
    block(0.09, 0.34, 3, -1.17, 0.18, 0, leather);
    block(0.14, 0.37, 3.035, 0.87, 0.188, 0, band);
    const seams = this.own(
      canvasMap(512, 640, (c, w, h) => {
        c.strokeStyle = '#f7d3a394';
        c.lineWidth = 2;
        c.setLineDash([7, 6]);
        c.strokeRect(15, 15, w - 30, h - 30);
      }),
    );
    const sewn = this.mesh(
      new T.PlaneGeometry(2.4, 3),
      this.own(new T.MeshBasicMaterial({ map: seams, transparent: true })),
      0,
      0.356,
      0,
      book,
    );
    sewn.rotation.x = -Math.PI / 2;
    sewn.castShadow = false;
    const emblem = this.mesh(new T.TorusGeometry(0.36, 0.017, 10, 48), gold, -0.06, 0.357, -0.39, book);
    emblem.rotation.x = Math.PI / 2;
    const nib = block(0.23, 0.019, 0.23, -0.06, 0.359, -0.39, gold);
    nib.rotation.y = Math.PI / 4;
    const pencil = new T.Group();
    book.add(pencil);
    pencil.position.set(0.16, 0.423, 0.65);
    pencil.rotation.y = -0.29;
    const shaft = (r1, r2, length, x, mat) => {
      const obj = this.mesh(new T.CylinderGeometry(r1, r2, length, 12), mat, x, 0, 0, pencil);
      obj.rotation.z = -Math.PI / 2;
    };
    shaft(0.065, 0.065, 2.4, 0, band);
    shaft(0.003, 0.065, 0.27, 1.33, pages);
    shaft(0.07, 0.07, 0.18, -1.19, gold);
  }
  prepare() {
    const p = this.p,
      T = THREE;
    const layout = [
      p.W,
      p.H,
      p.scale,
      p.preview,
      p.pieces.length,
      document.querySelector('main').dataset.cloth,
    ].join('/');
    if (layout === this.layout && p.image === this.image) return;
    this.layout = layout;
    this.image = p.image;
    for (const resource of this.resources) resource.dispose();
    this.resources.length = 0;
    this.model.clear();
    const k = (this.unit = p.h / 6);
    this.thickness = Math.min(0.075 * k, 0.098);
    this.tw = p.preview ? Math.max(p.w * 2.08, p.w + 8 * k, p.w + 6) : p.W / p.scale + 7 * k;
    this.th = p.preview ? Math.max(p.h * 1.88, p.h + 4.6) : p.H / p.scale + 6.8 * k;
    const width = this.tw,
      depth = this.th;
    const size = Math.max(width, depth);
    this.room.scale.set(size * 1.25, size * 1.75, size * 1.25);
    this.sun.position.set(-1.2 * size, size, -0.65 * size);
    const cam = this.sun.shadow.camera;
    Object.assign(cam, {
      left: -size * 0.68,
      right: size * 0.68,
      top: size * 0.68,
      bottom: -size * 0.68,
      near: 0.1,
      far: 4 * size,
    });
    cam.updateProjectionMatrix();

    const wood = this.material(
      {
        map: this.wood,
        normalMap: this.grain,
        normalScale: new T.Vector2(1.65, 1.65),
        roughness: 0.39,
        envMapIntensity: 0.54,
      },
      1,
    );
    wood.color.setRGB(3.1, 1.91, 1.19);
    const cloth = document.querySelector('main').dataset.cloth;
    const colors = { jade: 0x12594c, blue: 0x274e74, wine: 0x783041, slate: 0x4d5359 };
    const mat = colors[cloth];
    this.slab(width, depth, 0.46 * k, 0.095 * k, wood, mat ? -0.04 * k : 0);
    for (const dx of [-1, 1])
      for (const dz of [-1, 1]) {
        this.mesh(
          new T.BoxGeometry(0.68 * k, 8 * k, 0.68 * k),
          wood,
          dx * (width / 2 - 0.91 * k),
          -4.4 * k,
          dz * (depth / 2 - 0.91 * k),
        );
      }
    if (mat) {
      const linen = this.material(
        { color: mat, map: this.fabric, bumpMap: this.fabric, bumpScale: 0.018, roughness: 0.95 },
        0.77,
      );
      this.slab(width - 0.38 * k, depth - 0.38 * k, 0.048 * k, 0.017 * k, linen);
    }
    this.accessories();
    if (!p.preview) {
      const paper = this.material(
        { color: 0xdec99c, roughness: 0.78, bumpMap: this.paper, bumpScale: 0.008 },
        0.45,
      );
      this.slab(p.w + 0.18, p.h + 0.18, 0.034 * k, 0.013 * k, paper, 0.031 * k);
    }
    this.base = p.preview ? 0 : 0.038 * k;
    this.makeGuide();
    const map = this.own(new T.Texture(p.image));
    map.needsUpdate = true;
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = Math.min(12, this.renderer.capabilities.getMaxAnisotropy());
    const face = this.material(
      { map, vertexColors: true, roughness: 0.55, envMapIntensity: 0.19, bumpMap: this.paper, bumpScale: 0.006 },
      0.13,
    );
    const wall = this.material({ map: this.cardboard, vertexColors: true, roughness: 0.91 }, 0.68);
    this.selected = this.own(face.clone());
    this.selected.emissive.setHex(0xffa62c);
    this.selected.emissiveIntensity = 0.21;
    this.face = face;
    this.meshes = p.pieces.map((piece) => this.mesh(pieceGeometry(piece, p, this.thickness), [face, wall]));
    this.shadowMap = this.own(canvasMap(1536, 1024, () => {}));
    const contact = this.own(
      new T.MeshBasicMaterial({
        color: 0x230f06,
        map: this.shadowMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.68,
      }),
    );
    this.shadow = this.mesh(new T.PlaneGeometry(width, depth), contact, 0, this.base + 0.001 * k, 0);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.receiveShadow = this.shadow.castShadow = false;
    this.shadowKey = null;
  }
  makeGuide() {
    const p = this.p,
      T = THREE;
    this.guide = p.guide;
    if (p.preview) return;
    const texture = canvasMap(1200, Math.round((1200 * p.h) / p.w), (ctx, w, h) => {
      ctx.fillStyle = '#d9ceb8';
      ctx.fillRect(0, 0, w, h);
      ctx.translate(w / 2, h / 2);
      ctx.scale(w / p.w, h / p.h);
      if (p.guide) {
        ctx.globalAlpha = 0.4;
        ctx.drawImage(this.image, -p.iw / 2, -p.ih / 2, p.iw, p.ih);
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = '#41251250';
      ctx.lineWidth = (p.w / w) * 1.6;
      if (p.guide || p.level !== 'expert') for (const piece of p.pieces) ctx.stroke(piece.path);
    });
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    if (this.guidePlane?.parent) {
      this.guidePlane.material.map.dispose();
      this.resources.splice(this.resources.indexOf(this.guidePlane.material.map), 1);
      this.guidePlane.material.map = texture;
    } else {
      const mat = this.material({ map: texture, roughness: 0.95 }, 0.36);
      this.guidePlane = this.mesh(new T.PlaneGeometry(p.w, p.h), mat, 0, this.base - 0.002 * this.unit, 0);
      this.guidePlane.rotation.x = -Math.PI / 2;
      this.guidePlane.castShadow = false;
    }
    this.own(texture);
  }
  // Soft occlusion remains directly beneath each piece. The directional shadow
  // is separate and travels across other pieces when one is lifted.
  contacts() {
    const p = this.p;
    const key = [
      p.locked.length,
      p.edges,
      ...p.groups.flatMap((g) => (g === p.drag?.group ? ['held', g.ids[0]] : [g.ids[0], g.x, g.y, g.angle])),
    ].join();
    // Moving the camera alone doesn't move the light or the pieces.
    this.renderer.shadowMap.needsUpdate = !!p.drag || !!p.motion || this.moving || this.shadowKey !== key;
    if (this.shadowKey === key && !this.moving) return;
    this.moving = !!p.motion;
    this.shadowKey = key;
    const canvas = this.shadowMap.image,
      c = canvas.getContext('2d');
    c.resetTransform();
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.translate(canvas.width / 2, canvas.height / 2);
    const scale = canvas.width / this.tw;
    c.scale(scale, canvas.height / this.th);
    c.shadowColor = 'black';
    c.shadowBlur = Math.max(2, scale * this.thickness * 0.85);
    const path = new Path2D();
    for (const piece of p.pieces) {
      const obj = this.meshes[piece.id];
      if (!obj.visible || obj.position.y > this.base + 0.14) continue;
      const matrix = new DOMMatrix()
        .translate(obj.position.x, obj.position.z)
        .rotate((-obj.rotation.y * 180) / Math.PI);
      path.addPath(piece.path, matrix);
    }
    c.fill(path);
    const k = this.unit;
    c.shadowBlur = scale * k * 0.28;
    c.shadowOffsetY = scale * k * 0.052;
    c.beginPath();
    c.arc(this.tw / 2 - 1.86 * k, -this.th / 2 + 1.68 * k, 1.12 * k, 0, Math.PI * 2);
    c.fill();
    c.save();
    c.translate(-this.tw / 2 + 2.15 * k, -this.th / 2 + 1.93 * k);
    c.rotate(-0.21);
    c.fillRect(-1.2 * k, -1.5 * k, 2.4 * k, 3 * k);
    c.restore();
    this.shadowMap.needsUpdate = true;
  }
  // Keep the camera centered in the usable area above the controls, while
  // rendering the surrounding room edge to edge under the entire interface.
  aim() {
    const p = this.p,
      view = p.view,
      camera = this.camera;
    const height = this.renderer.domElement.parentElement.clientHeight;
    const offset = p.canvas.parentElement.offsetTop + p.H / 2;
    const focus = Math.max(p.W * 0.91, p.H * 1.02);
    const sin = Math.sin(view.yaw),
      cos = Math.cos(view.yaw);
    const angle = view.pitch;
    const direction = new THREE.Vector3(sin * Math.sin(angle), Math.cos(angle), cos * Math.sin(angle));
    const target = new THREE.Vector3(view.x, this.base + this.thickness, view.y);
    let distance = focus / p.scale;
    // Keep the entire playing area reachable as the long side swings toward the camera.
    if (p.preview) {
      const fit = (x, z, pad) => {
        const across = cos * x - sin * z,
          along = sin * x + cos * z;
        const minDistance =
          2 *
          focus *
          Math.max(
            (Math.abs(across) + pad) / (0.954 * p.W),
            ((Math.abs(along) + pad) * Math.cos(angle)) / (0.955 * p.H),
          );
        distance = Math.max(distance, minDistance + (along + pad) * Math.sin(angle));
      };
      for (const x of [-p.w / 2, p.w / 2]) for (const z of [-p.h / 2, p.h / 2]) fit(x, z, 0);
      for (const slot of p.slots) fit(slot.x, slot.y, 0.74);
    } else {
      for (const x of [-0.49, 0.49])
        for (const z of [-0.49, 0.49]) {
          const across = (cos * x * p.W - sin * z * p.H) / p.scale;
          const along = (sin * x * p.W + cos * z * p.H) / p.scale;
          const fit = 2 * focus * Math.max(Math.abs(across) / p.W, (Math.abs(along) * Math.cos(angle)) / p.H);
          distance = Math.max(distance, fit + along * Math.sin(angle));
        }
    }
    distance /= view.zoom;
    camera.position.copy(target).addScaledVector(direction, distance);
    this.room.position.copy(camera.position).multiplyScalar(0.55);
    this.room.position.y = camera.position.y - this.room.scale.x * Math.max(0, Math.cos(angle) - 0.16);
    camera.rotation.set(angle - Math.PI / 2, view.yaw, 0, 'YXZ');
    camera.fov = (2 * Math.atan(height / (2 * focus)) * 180) / Math.PI;
    camera.near = Math.max(0.006, distance * 0.005);
    camera.far = Math.max(150, distance * 8);
    camera.setViewOffset(p.W, height, 0, height / 2 - offset, p.W, height);
    camera.updateMatrixWorld();
    this.plane.constant = -target.y;
  }
  intersect(pixel, height) {
    const p = this.p,
      canvas = this.renderer.domElement;
    const x = (2 * pixel.x) / p.W;
    const y = 1 - (2 * (p.canvas.parentElement.offsetTop + p.H / 2 + pixel.y)) / canvas.clientHeight;
    this.ray.setFromCamera({ x, y }, this.camera);
    this.plane.constant = -(this.base + this.thickness + (height || 0));
    const point = this.ray.ray.intersectPlane(this.plane, new THREE.Vector3());
    if (!point) return { x: 1e4, y: 1e4 };
    return { x: point.x, y: point.z };
  }
  draw() {
    const p = this.p;
    this.prepare();
    if (this.guide !== p.guide) this.makeGuide();
    const canvas = this.renderer.domElement,
      H = canvas.parentElement.clientHeight;
    const ratio = Math.min(p.dpr, Math.sqrt(4200000 / (p.W * H)));
    if (canvas.width !== Math.floor(p.W * ratio) || canvas.height !== Math.floor(H * ratio)) {
      this.renderer.setDrawingBufferSize(p.W, H, ratio);
    }
    this.aim();
    const now = performance.now();
    if (p.flash && now - p.flash.start > 380) p.flash = null;
    if (p.motion && now - p.motion.start >= 430) p.motion = null;
    if (p.motion || p.flash) p.paint();
    for (const id of p.locked) {
      const mesh = this.meshes[id];
      mesh.visible = true;
      mesh.material[0] = p.flash?.ids.includes(id) ? this.selected : this.face;
      mesh.position.set(0, this.base, 0);
      mesh.rotation.y = 0;
    }
    for (const [index, group] of p.groups.entries()) {
      const from = p.motion?.origins.get(group);
      let x = group.x,
        z = group.y;
      let lift = p.drag?.group === group ? this.lift() : 0;
      if (from) {
        const to = p.center(group, group.ids[0]);
        const t = clamp((now - p.motion.start - (group.ids[0] % 7) * 12) / 350, 0, 1);
        x += (from.x - to.x) * (1 - t) ** 3;
        z += (from.y - to.y) * (1 - t) ** 3;
        lift += 0.32 * Math.sin(Math.PI * t);
      }
      for (const id of group.ids) {
        const mesh = this.meshes[id];
        mesh.visible = p.visible(group);
        mesh.position.set(x, this.base + lift + 0.001 + index * 0.00007, z);
        mesh.rotation.y = -group.angle;
        mesh.material[0] = p.level === 'expert' && group === p.selected?.group ? this.selected : this.face;
      }
    }
    this.contacts();
    this.renderer.render(this.scene, this.camera);
  }
  lift() {
    return this.thickness * 2.25;
  }
}
