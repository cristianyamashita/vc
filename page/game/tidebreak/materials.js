// Decode the two local textures while the menu is open.
const oceanSurfaces = Promise.all(
  [tideImages.steel, tideImages.colony].map(async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  })
);

function oceanMaterials(T, scene, renderer, [steel, colony], clock) {
  function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas.getContext('2d', { willReadFrequently: true });
  }
  function texture(source, srgb = true) {
    const result = new T.Texture(source);
    if (srgb) result.colorSpace = T.SRGBColorSpace;
    result.needsUpdate = true;
    return result;
  }
  const sky = texture(colony);
  sky.wrapS = T.MirroredRepeatWrapping;
  // Reflect the light from the water surface and the overhead service lamps.
  const studio = surface(512, 256);
  studio.drawImage(colony, 0, 0, 512, 256);
  studio.fillStyle = '#cefaff';
  for (const x of [28, 191, 393]) studio.fillRect(x, 45, 60, 13);
  studio.fillStyle = '#ffcf95';
  studio.fillRect(301, 108, 63, 11);
  const environment = texture(studio.canvas);
  environment.mapping = T.EquirectangularReflectionMapping;
  scene.environment = environment;

  const grain = surface(512, 512);
  grain.drawImage(steel, 12, 12, 287, 287, 0, 0, 512, 512);
  // Add a worn lip to the UV islands on the individual pieces of hardware.
  for (let n = 0; n < 11; n++) {
    grain.strokeStyle = 'rgba(220,216,201,' + 0.54 / (n + 1) + ')';
    grain.strokeRect(n, n, 512 - 2 * n, 512 - 2 * n);
  }
  const detail = texture(grain.canvas, false);
  const make = (options) => new T.MeshStandardMaterial(options);
  const materials = {
    metal: make({ roughness: 0.36, metalness: 0.68, envMapIntensity: 1.15 }),
    nickel: make({ roughness: 0.25, metalness: 0.84, envMapIntensity: 1.65 }),
    enamel: make({ roughness: 0.3, metalness: 0.25, envMapIntensity: 0.88 }),
    glass: make({ roughness: 0.092, metalness: 0.65, envMapIntensity: 1.9 }),
    cloth: make({ roughness: 0.88, metalness: 0, envMapIntensity: 0.28 }),
    rubber: make({ roughness: 0.62, metalness: 0.08, envMapIntensity: 0.32 }),
    glow: new T.MeshBasicMaterial({ fog: false }),
    distant: new T.MeshLambertMaterial(),
  };
  // Fine pitting and wear across painted equipment and the station casing.
  for (const key of ['metal', 'enamel', 'cloth']) {
    const m = materials[key];
    m.bumpMap = detail;
    m.bumpScale = key === 'metal' ? 0.018 : 0.005;
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float wear=texture2D(bumpMap,vBumpMapUv).r;
        diffuseColor.rgb*=clamp(.12+wear*2.8,.55,1.43);
        diffuseColor.rgb+=vec3(.23,.187,.14)*smoothstep(.355,.63,wear);
      `
      );
    };
  }
  const signs = surface(512, 256);
  const label = texture(signs.canvas);
  materials.label = new T.MeshBasicMaterial({ map: label });
  function placard(g, tint) {
    const c = signs;
    c.fillStyle = '#0c1d25';
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = tint;
    c.fillRect(0, 0, 512, 9);
    c.fillStyle = '#b6d4cd';
    c.font = '900 132px Arial';
    c.fillText('0' + (g.index + 1), 17, 144);
    c.fillStyle = '#e69e45';
    for (let i = 0; i < 13; i++) c.fillRect(23 + 10 * i, 166, 6, 12);
    for (let i = 0; i < 3; i++) {
      c.fillStyle = i === 1 ? '#eabe79' : tint;
      for (let j = 0; j < 7; j++) c.fillRect(215 + i * 96, 40 + 15 * j, 48 + 26 * Math.sin(i * 10 + j * 34), 4);
      c.fillRect(215 + i * 96, 166, 64, 9);
    }
    c.fillStyle = '#41585c';
    c.fillRect(16, 201, 464, 3);
    c.fillStyle = '#b3b9ae';
    for (let j = 0; j < 80; j++) c.fillRect(18 + 4 * j, 215, 2 + Math.sin(j * 152), 21);
    label.needsUpdate = true;
  }

  const width = 1920,
    height = 1280,
    ppm = 80;
  const c = surface(width, height),
    map = texture(c.canvas);
  map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const micro = surface(width, height);
  const relief = texture(micro.canvas, false);
  const floor = make({
    map,
    metalness: 0.39,
    roughness: 0.88,
    roughnessMap: relief,
    bumpMap: relief,
    bumpScale: 0.047,
    envMapIntensity: 0.58,
  });
  const accent = { value: new T.Color() };
  // Modulate both direct and reflected light. The lamps cast narrow pools along
  // the rails; a moving caustic pattern fades out in the shaded parts of the deck.
  floor.onBeforeCompile = (shader) => {
    shader.uniforms.waterTime = clock;
    shader.uniforms.edgeTint = accent;
    shader.fragmentShader =
      'uniform float waterTime; uniform vec3 edgeTint;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 deck=(vMapUv-.5)*vec2(24.,16.);
      vec2 rail=vec2(12.,8.)-abs(deck);
      float edge=min(rail.x,rail.y);
      float phase=waterTime*.47;
      vec2 p=deck*2.6;
      float a=sin(.93*p.x+sin(.91*p.y+phase)+phase)+cos(.91*p.y+sin(p.x*.74-phase));
      float b=sin(.52*p.y+phase*.34+sin(.6*p.x))+cos(p.x*.81+sin(.69*p.y-phase));
      float web=pow(max(0.,1.-abs(a+.83*b)*.79),5.);
      float shaft=sin(deck.x*.83+deck.y*.58+sin(deck.y*.53+phase)*.32+phase*.32);
      float daylight=smoothstep(-1.,1.,shaft)*.53+.65;
      outgoingLight*=daylight*(.54+.46*smoothstep(0.,3.4,edge));
      outgoingLight+=outgoingLight*vec3(.26,.55,.65)*web*daylight;
      float dx=mod(deck.x+4.,8.)-4.;
      float dy=mod(deck.y+4.,8.)-4.;
      float lamps=exp(-.48*rail.y*rail.y-1.5*dx*dx)+exp(-.52*rail.x*rail.x-1.5*dy*dy);
      outgoingLight+=edgeTint*lamps*(.09+outgoingLight.g*.48);
      #include <opaque_fragment>
    `
      );
  };
  function paint(g, palette, random) {
    const [, , , stripe, tint] = palette;
    accent.value.set(tint);
    placard(g, tint);
    const rect = (color, x, y, w, h) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    function line(color, x, y, X, Y, w) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(X, Y);
      c.stroke();
    }
    // Flip tile groups on their seams to hide repetition.
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        c.save();
        c.translate(i * 320 + 160, j * 320 + 160);
        c.rotate(((i + 2 * j) * Math.PI) / 2);
        c.drawImage(steel, -160, -160, 320, 320);
        c.restore();
      }
    c.globalCompositeOperation = 'overlay';
    rect('#80a0ad', 0, 0, width, height);
    c.globalCompositeOperation = 'source-over';
    // Bolted drain covers and the service track.
    for (let x = 0; x < 24; x++)
      for (let y = 0; y < 16; y++) {
        if (!(((x === 2 || x === 21) && y % 5 === 2) || ((x === 6 || x === 17) && (y === 5 || y === 10))))
          continue;
        const u = x * ppm,
          v = y * ppm;
        rect('#a0a19a', u + 6, v + 6, 68, 68);
        rect('#28333a', u + 7, v + 7, 66, 66);
        for (let k = 0; k < 10; k++) {
          rect('#090e15', u + 12, v + 11 + k * 6, 56, 4);
          rect('#68726d', u + 12, v + 15 + k * 6, 56, 1);
        }
      }
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate([0, width, width, 0][i], [0, 0, height, height][i]);
      c.rotate((i * Math.PI) / 2);
      const w = i % 2 ? height : width;
      rect(stripe + '88', 0, 0, w, 36);
      rect('#dad5ae99', 42, 42, w - 84, 3);
      for (let x = 64; x < w - 40; x += 44) rect('#c2a364aa', x, 50, 25, 4);
      for (let x = 80; x < w; x += 320) {
        rect('#142128', x - 43, 4, 90, 23);
        for (let n = 0; n < 5; n++) line('#dfa94f', x - 37 + n * 16, 23, x - 27 + n * 16, 8, 8);
      }
      c.restore();
    }
    // Stencil beside the landing area, outside the route from spawn to the lift.
    c.save();
    c.translate(g.index === 4 ? 295 : g.index === 5 ? 984 : 1140, 941);
    c.fillStyle = '#dfdfc9a6';
    c.font = '900 136px Arial';
    c.fillText('0' + (g.index + 1), 0, 0);
    rect('#dfdfc9ab', 4, 13, 193, 5);
    for (let i = 0; i < 3; i++) line('#f2c665b0', 156 + i * 19, -6, 171 + i * 19, -43, 10);
    c.font = '900 30px Arial';
    c.fillText(g.level.depth + ' m', 3, 53);
    c.restore();
    for (let i = 0; i < 210; i++) {
      const x = random() * width,
        y = random() * height,
        r = 12 + random() * 158;
      const stain = c.createRadialGradient(x, y, 0, x, y, r);
      stain.addColorStop(0, i % 3 ? '#02152063' : '#9d6b394e');
      stain.addColorStop(1, '#11151800');
      rect(stain, x - r, y - r, 2 * r, 2 * r);
    }
    // Diffuse occlusion is baked separately from the moving sun shadow.
    for (const b of g.boxes) {
      const x = (12 + b.x) * ppm,
        y = (8 + b.z) * ppm;
      for (let n = 9; n > 0; n--) {
        const w = b.w * ppm + 2 * n * n,
          h = b.d * ppm + 2 * n * n;
        rect('#00091318', x - w / 2, y - h / 2, w, h);
      }
    }
    const px = (12 + g.pad.x) * ppm,
      py = (8 + g.pad.z) * ppm;
    const ring = c.createRadialGradient(px, py, 108, px, py, 176);
    ring.addColorStop(0, '#001121d4');
    ring.addColorStop(1, '#00112100');
    rect(ring, px - 176, py - 176, 352, 352);
    const data = c.getImageData(0, 0, width, height),
      masks = micro.createImageData(width, height);
    const src = data.data,
      dst = masks.data;
    for (let i = 0; i < src.length; i += 4) {
      const luma = src[i + 1];
      // R is height for three's bump sampler, G is microsurface roughness.
      dst[i] = luma * 1.68;
      dst[i + 1] = 202 - luma * 0.72 + random() * 24;
      dst[i + 3] = 255;
      if (luma > 116 && random() > 0.67) {
        src[i] *= 0.63;
        src[i + 1] *= 0.62;
        src[i + 2] *= 0.65;
      }
    }
    c.putImageData(data, 0, 0);
    micro.putImageData(masks, 0, 0);
    map.needsUpdate = relief.needsUpdate = true;
  }
  return { materials, sky, floor, paint };
}

// Small reflected lights and soft contact shadows are two instanced quad passes.
// They share depth with the 3D scene and never shine through cover.
function oceanEffects(T, scene) {
  function layer(billboard, shadow = false) {
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: shadow ? T.NormalBlending : T.AdditiveBlending,
      vertexShader: `
        varying vec2 v; varying vec3 tint;
        void main(){
          v=uv*2.-1.;
          tint=instanceColor;
          vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
          ${
            billboard
              ? `center.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);`
              : `center+=modelViewMatrix*vec4(position.x*instanceMatrix[0].x,0.,-position.y*instanceMatrix[1].y,0.);`
          }
          gl_Position=projectionMatrix*center;
        }`,
      fragmentShader: `
        varying vec2 v; varying vec3 tint;
        void main(){
          float d=dot(v,v);
          float glow=max(0.,1.-d);
          ${
            shadow
              ? 'gl_FragColor=vec4(.002,.009,.018,tint.r*glow*glow);'
              : 'gl_FragColor=vec4(tint,glow*glow/(1.+d*12.));'
          }
        }`,
    });
    const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), material, 256);
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.renderOrder = shadow ? 1 : 2;
    scene.add(mesh);
    return mesh;
  }
  const shade = layer(false, true),
    halo = layer(true),
    pool = layer(false);
  const matrix = new T.Matrix4(),
    tint = new T.Color();
  function draw(mesh, x, y, z, w, h, paint, strength) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    matrix.makeScale(w, h, 1).setPosition(x, y, z);
    mesh.setMatrixAt(mesh.count, matrix);
    mesh.setColorAt(mesh.count++, tint.set(paint).multiplyScalar(strength));
  }
  return {
    begin() {
      shade.count = halo.count = pool.count = 0;
    },
    glow(x, y, z, w, h, color, power = 1) {
      draw(halo, x, y, z, w, h, color, power);
    },
    shadow(x, z, w, h, power) {
      draw(shade, x, 0.018, z, w, h, 0xffffff, power);
    },
    spill(x, z, w, h, color, power) {
      draw(pool, x, 0.027, z, w, h, color, power);
    },
    finish() {
      for (const mesh of [shade, halo, pool]) {
        if (!mesh.count) continue;
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
      }
    },
  };
}
