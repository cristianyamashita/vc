import { runs, halfPiste, surfaceWeight } from './yuki.js';
import { inWorkshop } from './speedway.js';
import { clearForFlight } from './airfields.js';
import { manors } from './manor-plan.js';
import { yards, onLocalStreet, novaParking } from './world.js';
import { blockProps } from './roadside.js';
import { plazas } from './plazas.js';
import { snaps } from './thrown.js';
import * as T from 'three';
import { bank, bridgeRise, buildings, clamp, height, mix, onAccess, random, riverEnd, smooth, street, TAU, terrain } from './world.js';

// A seamless coverage field shared by the material and the grass scatter.
// At half-metre spacing the tile spans 128 m, much larger than the photos.
const size = 256;
function coverage() {
  const data = new Uint8Array(size * size);
  const rng = random(3109);
  const field = new Float32Array(data.length);
  for (const [n, weight] of [
    [8, 0.42],
    [16, 0.27],
    [36, 0.18],
    [72, 0.09],
    [128, 0.04],
  ]) {
    const samples = Float32Array.from({ length: n * n }, rng);
    const get = (i, j) => samples[(i % n) + (j % n) * n];
    for (let z = 0; z < size; z++)
      for (let x = 0; x < size; x++) {
        const u = (x * n) / size,
          v = (z * n) / size,
          i = Math.floor(u),
          j = Math.floor(v);
        const dx = smooth(u - i),
          dz = smooth(v - j);
        field[x + z * size] +=
          weight * mix(mix(get(i, j), get(i + 1, j), dx), mix(get(i, j + 1), get(i + 1, j + 1), dx), dz);
      }
  }
  for (let i = 0; i < data.length; i++) data[i] = Math.round(255 * field[i]);
  const map = new T.DataTexture(data, size, size, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return { map, at: (x, z) => data[(Math.floor(2 * x) & 255) + size * (Math.floor(2 * z) & 255)] / 255 };
}

// Paint the groomed snow directly onto the terrain, so a curved run never
// floats above the mesh or disappears into it. Red stores the packed lane,
// green and blue mark the two kinds of boundary dye.
function pistes() {
  const c = document.createElement('canvas');
  c.width = c.height = 1536;
  const ctx = c.getContext('2d');
  ctx.translate(-850, 5100);
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const edge of [true, false])
    runs.forEach((run, i) => {
      ctx.strokeStyle = edge ? (i === 2 ? '#0000ff' : '#00ff00') : '#ff0000';
      ctx.lineWidth = 2 * (halfPiste + (edge ? 1.2 : 0));
      ctx.beginPath();
      for (const p of run) ctx.lineTo(p.x, p.z);
      ctx.stroke();
    });
  const tex = new T.CanvasTexture(c);
  tex.flipY = false;
  return tex;
}

function soil(grass, dirt, mask) {
  const pisteMap = pistes();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      lawnPhoto: { value: grass },
      soilPhoto: { value: dirt },
      coverMap: { value: mask },
      pisteMap: { value: pisteMap },
    });
    shader.vertexShader =
      'attribute float snow; varying vec2 snowSlope; varying vec2 groundXZ;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ngroundXZ=position.xz; snowSlope=vec2(snow,normal.y);',
      );
    shader.fragmentShader =
      'varying vec2 snowSlope; varying vec2 groundXZ; uniform sampler2D lawnPhoto,soilPhoto,coverMap,pisteMap;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 uvG=groundXZ;
      float meadow=1.-smoothstep(1720.,1910.,max(abs(uvG.x),abs(uvG.y)));
      if(meadow>0.){
        vec2 slopeUv=mat2(.8,-.6,.6,.8)*uvG;
        float cover=texture2D(coverMap,uvG/128.).r;
        float fleck=texture2D(coverMap,slopeUv/23.).r-.5;
        vec3 grass=texture2D(lawnPhoto,uvG/3.55).rgb;
        vec3 broad=texture2D(lawnPhoto,slopeUv/8.1).rgb;
        vec3 dirt=texture2D(soilPhoto,uvG/4.75).rgb;
        cover+=fleck*.32+(grass.g-.15)*.29;
        vec3 tint=mix(vec3(1.65,1.32,1.05),vec3(.81,1.09,1.24),smoothstep(.25,.73,cover));
        vec3 turf=mix(grass,broad,.34)*tint*(.79+.48*cover);
        vec3 ground=mix(dirt*vec3(1.02,.95,.8),turf,smoothstep(.255,.425,cover));
        diffuseColor.rgb=mix(diffuseColor.rgb,ground,meadow);
      }else if(snowSlope.x>0.){
        // Break up the snow line and expose rock on steep cuts.
        float drift=texture2D(coverMap,uvG/184.).r-.5;
        float grain=texture2D(coverMap,uvG/9.).r-.5;
        float slope=smoothstep(.55,.93,snowSlope.y);
        float blanket=smoothstep(.16,.84,snowSlope.x+drift*.74+grain*.12);
        vec3 powder=vec3(.73,.83,.94)*(.94+drift*.26+grain*.17);
        diffuseColor.rgb=mix(diffuseColor.rgb,powder,blanket*(.25+.75*slope));
        vec3 lane=texture2D(pisteMap,(uvG-vec2(850.,-5100.))/1536.).rgb;
        float resort = smoothstep(0.,140.,min(min(uvG.x-825.,2440.-uvG.x),-3620.-uvG.y));
        diffuseColor.rgb *= 1.-.53*resort;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.525,.59)*(.98+grain*.13),lane.r);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.32,.18),lane.g*.78);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.14,.6),lane.b*.78);
      }`,
      );
  };
  return mat;
}

function tuftGeometry() {
  const pos = [],
    colors = [],
    rng = random(181);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      dx = Math.cos(a),
      dz = Math.sin(a);
    const r = 0.012 + rng() * 0.159,
      x = r * dx,
      z = r * dz;
    const w = 0.005 + rng() * 0.009,
      h = 0.047 + rng() * 0.095,
      lean = 0.027 + rng() * 0.092;
    pos.push(x - w * dz, 0, z + w * dx, x + w * dz, 0, z - w * dx, x + lean * dx, h, z + lean * dz);
    const v = 0.77 + rng() * 0.43;
    colors.push(0.26, 0.32, 0.16, 0.26, 0.32, 0.16, 1.42 * v, 1.31 * v, 0.87 * v);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return geo;
}

// Refine just the urban part of the 25 m terrain grid. Interpolate
// blades on the same triangle diagonal as Three's PlaneGeometry.
export const terrainSegments = 536;
export function terrainCoord(i) {
  const n = i - terrainSegments / 2;
  return n * 12.5 + Math.sign(n) * Math.max(0, Math.abs(n) - 136) * 12.5;
}
// Pin two adjacent columns to each bank for a steep cut. Fade the
// displacement out on land so the grid never folds over itself.
export const riverBed = (x, z) => z >= -riverEnd && z <= 5000 && Math.abs(x) < 75;
export function terrainX(x, z) {
  const blendEnd = Math.abs(z) < 1700 ? 100 : 300;
  if (z < -riverEnd || z > 5000 || Math.abs(x) >= blendEnd) return x;
  if (riverBed(x, z)) return mix(bank(z, -1) + 0.35, bank(z, 1) - 0.35, (x + 62.5) / 125);
  return mix(bank(z, x), Math.sign(x) * blendEnd, (Math.abs(x) - 75) / (blendEnd - 75));
}
export function groundOffset(x, z) {
  if (z >= 4800) return 0.035;
  if (z < -3700 && x > 900 && x < 2300)
    // Leave a small depth bias under the western edge of the apron.
    return 0.35 * (1 - surfaceWeight(x, z) * (1 - 0.12 * smooth((x - 2225) / 25)));
  if (Math.max(Math.abs(x), Math.abs(z)) > 1700) return 0.35;
  if (Math.abs(z) < 60 && x >= -600 && x <= 175) return 0.065;
  return 0.145;
}
// The ground passes level below the bridges. On this grid their curved foot
// would cut through the road, and the lawn beside them would rise to the deck.
export const groundLevel = (x, z) => terrain(x, z) - bridgeRise(x, z) - groundOffset(x, z);
// The grass slope on both sides of each approach. It follows the height that
// people walk on, from under the pavement down to the lawn.
export function approachSlopes() {
  const positions = [],
    index = [],
    along = 24,
    across = 6;
  const quad = (a, b, c, d, flip) => index.push(...(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
  for (let line = -1600; line <= 1600; line += 200)
    for (const side of [-1, 1])
      for (const s of [-1, 1]) {
        const at = (i, j) => {
          const z = line + s * (12.4 + (2.7 * j) / across);
          const x = mix(bank(z, side) + side * 0.35, side * 92, i / along);
          return [x, height(x, z) - (j === across ? 0.2 : 0.1), z];
        };
        let n = positions.length / 3;
        for (let i = 0; i <= along; i++) for (let j = 0; j <= across; j++) positions.push(...at(i, j));
        for (let i = 0; i < along; i++)
          for (let j = 0; j < across; j++) {
            const a = n + i * (across + 1) + j;
            quad(a, a + across + 1, a + 1, a + across + 2, side * s > 0);
          }
        // Close the end that faces the river.
        n = positions.length / 3;
        for (let j = 0; j <= across; j++) {
          const [x, y, z] = at(0, j);
          positions.push(x, y, z, x, -0.6, z);
          if (j) quad(n + 2 * j - 2, n + 2 * j - 1, n + 2 * j, n + 2 * j + 1, side * s < 0);
        }
      }
  const geometry = new T.BufferGeometry(),
    count = positions.length / 3;
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(3 * count, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(2 * count, 2));
  geometry.setAttribute('color', new T.Float32BufferAttribute(Array(3 * count).fill(0.2), 3));
  geometry.setAttribute('snow', new T.Float32BufferAttribute(count, 1));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
function groundY(x, z) {
  const a = Math.floor(x / 12.5) * 12.5,
    b = Math.floor(z / 12.5) * 12.5;
  const u = (x - a) / 12.5,
    v = (z - b) / 12.5;
  const at = groundLevel;
  const B = at(a + 12.5, b),
    C = at(a, b + 12.5);
  return (
    (u + v <= 1
      ? at(a, b) * (1 - u - v) + B * u + C * v
      : at(a + 12.5, b + 12.5) * (u + v - 1) + B * (1 - v) + C * (1 - u)) - 0.008
  );
}
const tile = 14;
export function cityGround(scene, grass, dirt, entries, canvas, add) {
  const shadePlane = new T.PlaneGeometry().rotateX(-Math.PI / 2);
  const shade = new T.MeshBasicMaterial({
    map: canvas(128, 128, (ctx) => {
      const ramp = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      ramp.addColorStop(0, '#160e06dc');
      ramp.addColorStop(0.39, '#22160863');
      ramp.addColorStop(1, '#1c150700');
      ctx.fillStyle = ramp;
      ctx.fillRect(0, 0, 128, 128);
    }),
    transparent: true,
    depthWrite: false,
  });
  const mask = coverage(),
    geometry = tuftGeometry();
  const wind = { value: 0 },
    range = { value: 24 };
  const blades = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  blades.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { breeze: wind, reach: range });
    shader.vertexShader =
      'uniform float breeze,reach;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 base=instanceMatrix[3].xyz;
      float fade=1.-smoothstep(reach*.56,reach,distance(base,cameraPosition));
      transformed.y*=fade;
      transformed.x+=transformed.y*.16*sin(breeze+base.x*.7+base.z*.48);
    `,
      );
  };

  const cells = new Map();
  let lots;
  // The district fills the entry list while creating the buildings.
  function lotsIn(x, z, width) {
    lots ??= buildings.concat(manors.flatMap((b) => b.stones), buildings.flatMap((b) => b.trailer?.steps ?? []), entries, novaParking.surfaces, plazas);
    return lots.filter(
      (b) => Math.abs(b.x - x) < (b.w + width) / 2 + 4 && Math.abs(b.z - z) < (b.d + width) / 2 + 4,
    );
  }
  function occupied(near, x, z, margin) {
    return near.some((b) => Math.abs(x - b.x) < b.w / 2 + margin && Math.abs(z - b.z) < b.d / 2 + margin);
  }
  const m = new T.Matrix4(),
    color = new T.Color(),
    dimensions = new T.Vector3();
  function patch(i, j, count) {
    const x0 = tile * i,
      z0 = tile * j;
    if (street(x0 + tile / 2) + tile / 2 < 15.3 || street(z0 + tile / 2) + tile / 2 < 15.3) return;
    const near = lotsIn(x0 + tile / 2, z0 + tile / 2, tile);
    const nearRamp = onAccess(x0 + tile / 2, z0 + tile / 2, 6.5 + tile / 2, 30 + tile / 2);
    const rng = random(Math.imul(i, 73856093) ^ Math.imul(j, 19349663));
    let mesh,
      n = 0;
    for (let k = 0; k < count; k++) {
      const x = x0 + tile * rng(),
        z = z0 + tile * rng();
      if (
        z > 4800 ||
        inWorkshop({ x, z }) ||
        clearForFlight(x, z) ||
        onLocalStreet(x, z, 5) ||
        yards.some((y) => Math.abs(y.x - x) < 24 && Math.abs(y.z - z) < 24) ||
        street(x) < 15.3 ||
        street(z) < 15.3 ||
        (Math.abs(x) < 100 && Math.abs(x) < Math.abs(bank(z, x)) + 7) ||
        (Math.abs(z) < 68 && x > -550 && x < 540 && !(x < -304 && z < -22)) ||
        occupied(near, x, z, 0.22) ||
        (nearRamp && onAccess(x, z, 6.5, 30))
      )
        continue;
      const cover = mask.at(x, z);
      if (cover < 0.31 || rng() > clamp((cover - 0.31) * 5, 0, 1)) continue;
      if (!mesh) mesh = new T.InstancedMesh(geometry, blades, count);
      const scale = 0.56 + rng() * 0.77;
      m.makeRotationY(rng() * TAU).scale(dimensions.set(scale, 0.3 + scale * cover * 1.6, scale));
      m.setPosition(x, groundY(x, z), z);
      mesh.setMatrixAt(n, m);
      color.set(cover > 0.53 ? 0x588332 : 0x86913a).multiplyScalar(0.68 + rng() * 0.65);
      mesh.setColorAt(n++, color);
    }
    if (mesh) {
      mesh.count = n;
      // A conservative cell bound avoids scanning every clump on first render.
      mesh.boundingSphere = new T.Sphere(
        new T.Vector3(x0 + tile / 2, groundY(x0 + tile / 2, z0 + tile / 2), z0 + tile / 2),
        tile * 0.8,
      );
      scene.add(mesh);
    }
    return mesh;
  }
  let lastX, lastZ, lastCount;
  function update(camera, quality, t, day, cloud, animate) {
    wind.value = animate ? t * 1.65 : 0;
    blades.color.setScalar(0.11 + day * (0.92 - 0.48 * cloud));
    const { x, y, z } = camera.position;
    const i = Math.floor(x / tile),
      j = Math.floor(z / tile);
    const count =
      quality === 'low' || Math.max(Math.abs(x), Math.abs(z)) > 1650 || y - height(x, z) > 30
        ? 0
        : quality === 'ultra'
          ? 1950
          : quality === 'balanced'
            ? 610
            : 1180;
    range.value = count > 1000 ? 27 : 19;
    if (i === lastX && j === lastZ && lastCount === count) return;
    for (const [key, c] of cells) {
      if (count === lastCount && Math.abs(c.i - i) <= 2 && Math.abs(c.j - j) <= 2) continue;
      if (c.mesh) {
        scene.remove(c.mesh);
        c.mesh.dispose();
      }
      cells.delete(key);
    }
    lastX = i;
    lastZ = j;
    lastCount = count;
    if (!count) return;
    for (let u = i - 2; u <= i + 2; u++)
      for (let v = j - 2; v <= j + 2; v++) {
        const key = u * 1000 + v;
        if (!cells.has(key)) cells.set(key, { i: u, j: v, mesh: patch(u, v, count) });
      }
  }
  function garden(i, j, tree, spray, breakable) {
    const near = lotsIn(i * 100 + 50, j * 100 + 50, 100);
    const rng = random(Math.imul(i, 142339) ^ Math.imul(j, 94291) ^ 82355);
    // Plant low borders beside, never across, the approach to a lobby.
    for (const { frontX: x, frontZ: z, alongX, sign } of entries) {
      if (Math.floor(x / 100) !== i || Math.floor(z / 100) !== j) continue;
      const border = random(Math.floor(x) * 1527 + Math.floor(z) * 3631);
      for (const side of [-1, 1]) {
        const length = 3 + Math.floor(border() * 5);
        for (let k = 0; k < length; k++) {
          const u = side * (3.85 + k * 0.97),
            f = 1.12 + border() * 0.36;
          const X = x + sign * (alongX ? f : u),
            Z = z + sign * (alongX ? -u : f);
          if (onLocalStreet(X, Z, 6) || street(X) < 16 || street(Z) < 16 || occupied(near, X, Z, 0.72))
            continue;
          const h = 0.54 + border() * 0.24;
          spray(X, groundY(X, Z) + h * 0.48, Z, 2.18, h * 1.5, k % 2, 5, border);
          if (border() < 0.36) spray(X, groundY(X, Z) + h * 0.93, Z, 1.21, 0.47, 2, 3, border);
        }
      }
    }
    for (const o of blockProps(i, j)) {
      const { kind, x, z, k: scale, flower, garden } = o;
      if (garden) {
        const y = groundY(x, z);
        const grow = () => tree(x, z, y, scale, flower, false, rng);
        if (snaps(o)) breakable(o, grow);
        else grow();
        const slope = Math.atan2(groundY(x + 1, z) - groundY(x - 1, z), 2);
        const tilt = new T.Quaternion().setFromEuler(
          new T.Euler(-Math.atan2(groundY(x, z + 1) - groundY(x, z - 1), 2), 0, slope),
        );
        add(shade, x, y + 0.024, z, 3.1 * scale, 1, 3.1 * scale, shadePlane, tilt, 'flat');
      }
      if (kind !== 'bush') continue;
      for (let b = 0; b < 5; b++) {
        const X = x + (rng() - 0.5) * 3.2,
          Z = z + (rng() - 0.5) * 3.2;
        const h = 0.63 + 0.67 * rng();
        spray(X, groundY(X, Z) + h * 0.37, Z, 1.7 + h, h * 1.36, b === 2 && flower ? 2 : b % 2, 4, rng);
      }
    }
  }
  return { material: soil(grass, dirt, mask.map), update, garden };
}
