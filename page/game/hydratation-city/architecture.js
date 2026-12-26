import { footing } from './addresses.js';
import { shopfronts } from './shopfronts.js';
import { towerView } from './tower-view.js';
import * as T from 'three';
import { relief } from './relief.js';
import { windows } from './facades.js';
import { random, TAU } from './world.js';

// Repeat in metres in instance space, so that a long wall does not stretch the
// same drawing as a short one.
function cladding(map, unit, finish) {
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const m = new T.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.07 });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
 #include <uv_vertex>
 #ifdef USE_INSTANCING
 vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vec2 span=abs(normal.x)>.5?size.zy:abs(normal.y)>.5?size.xz:size.xy;
 vMapUv=uv*max(vec2(.25),floor(span/reliefSpan*4.+.5)*.25);
 #endif`,
    );
  };
  // Wall dimensions belong to the material, not to separate GPU programs.
  m.customProgramCacheKey = () => 'cladding';
  return relief(m, { ...finish, unit });
}
// Four by four bays of windows. tower-view.js counts the bays of each wall.
function facade(map, mask, finish, glazing) {
  for (const t of [map, mask]) t.wrapS = t.wrapT = T.RepeatWrapping;
  const m = new T.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.07, emissiveMap: mask, emissive: 0xfff0de });
  // Blue-grey glazing picks up the environment while masonry stays matte.
  m.onBeforeCompile = (shader) => windows(shader, glazing);
  m.customProgramCacheKey = () => 'facade';
  return relief(m, { ...finish, unit: 14.4, across: 4 * glazing.wide, recessed: true });
}
function grit(c, w, h, rng, num) {
  for (let i = 0; i < num; i++) {
    c.fillStyle = rng() < 0.5 ? '#18273514' : '#fff1dd1f';
    c.fillRect(w * rng(), h * rng(), 1 + rng() * 2, 1 + rng() * 2);
  }
}
export { footing };

const stone = { surface: 'concrete', metres: 3.6, depth: 2, tint: 0.7, stain: 0.35, joint: 4 };
const panel = { surface: 'concrete', metres: 3.6, depth: 0.5, tint: 0.2, stain: 0.25, joint: 3 };
const render = { surface: 'plaster', metres: 2.4, depth: 1.6, tint: 1.3, stain: 0.35, joint: 4 };
// Four photographed bricks across match four drawn ones, half a brick apart.
const brickwork = { surface: 'brick', metres: 1.8, depth: 1.3, tint: 0.8, stain: 0.3, joint: 1, shift: 0.125 };
const smooth = { surface: 'concrete', metres: 3.6, depth: 0.1, tint: 0.05, stain: 0.15, joint: 1 };

// The walls with windows. The masonry is pale and takes the colour of each
// building. Sizes are in 256ths of a bay, `wide` metres across and 3.6 m high:
// `glass` is left, top, width and height, and `bars` divides it.
export const faces = {
  stone: { base: '#d8d3ca', glass: [18, 36, 219, 170], bars: [2, 1], frame: '#565758', sill: '#dcd7ce', finish: stone },
  panel: { base: '#d4d8da', glass: [0, 36, 256, 218], span: 2, bars: [3, 1], frame: '#242a33', sill: '#dcd7ce', finish: panel },
  slim: { base: '#ddd9d0', glass: [39, 36, 178, 170], bars: [2, 1], frame: '#565758', sill: '#dcd7ce', finish: render },
  brick: { base: '#cfcac4', joints: 'brick', glass: [18, 36, 219, 170], bars: [2, 1], frame: '#242a33', sill: '#c2b6a4', finish: brickwork },
  glass: { base: '#c9cdd1', glass: [0, 36, 256, 218], span: 2, bars: [3, 1], frame: '#242a33', finish: panel },
  square: { base: '#ddd8cf', glass: [18, 36, 219, 144], bars: [2, 1], frame: '#242a33', sill: '#dcd7ce', finish: render },
  render: { base: '#e6e2da', glass: [18, 36, 219, 170], bars: [2, 1], frame: '#565758', sill: '#dcd7ce', finish: render },
  // From floor to ceiling, with thin mullions
  curtain: { base: '#cfd3d5', joints: '', glass: [0, 7, 256, 244], span: 2, bars: [3, 1], frame: '#aab0b3', painted: true, finish: smooth },
  // One tall window per bay between stone piers, with metal panels between the storeys
  piers: { base: '#d8d3ca', joints: 'flutes', wide: 2.4, span: 2, glass: [56, 0, 144, 186], bars: [2, 2], frame: '#2f3133', spandrel: '#4a4d4c', finish: stone },
  // Narrow sash windows with stone lintels
  sash: { base: '#cfcac4', joints: 'brick', wide: 1.8, span: 2, glass: [58, 52, 140, 146], bars: [1, 2], frame: '#e8e4da', sill: '#d8cfbd', lintel: '#d8cfbd', finish: brickwork },
  // Steel windows of a factory
  loft: { base: '#cfcac4', joints: 'brick', glass: [15, 26, 226, 192], bars: [5, 4], thin: true, frame: '#23282b', sill: '#b9ae9e', lintel: '#8f8a83', finish: brickwork },
  // Glazed doors that open on a balcony
  doors: { base: '#e6e2da', joints: '', glass: [22, 34, 212, 214], bars: [3, 1], frame: '#e4e2dc', finish: render },
  ribbon: { base: '#e9e6df', joints: '', glass: [0, 62, 256, 124], span: 2, bars: [3, 1], frame: '#3a4146', finish: render },
};

export function district({ add, canvas, cube, cylinder, spray }) {
  const rng = random(671);
  // Phones get half the size, except for the drawings that were there before.
  const small = matchMedia('(pointer: coarse)').matches;
  const facades = Object.values(faces).map((face, i) => {
    const { base, joints = 'blocks', glass: [x0, y0, w, h], bars: [n, m], frame, sill, lintel, spandrel, span = 1, wide = 3.6, thin, painted, finish } = face;
    const lit = [], trim = [], rooms = new Map(), scale = small && i > 6 ? 0.5 : 1;
    const map = canvas(1024 * scale, 1024 * scale, (c) => {
      c.scale(scale, scale);
      c.fillStyle = base;
      c.fillRect(0, 0, 1024, 1024);
      if (joints === 'brick')
        for (let j = 0; j < 128; j++)
          for (let k = 0; k < 33; k++) {
            const v = 150 + rng() * 74;
            c.fillStyle = `rgb(${v},${v - 4},${v - 8})`;
            c.fillRect(k * 32 - (j % 2) * 16 + 1, j * 8 + 1.2, 30.5, 6.6);
          }
      else if (joints === 'blocks')
        for (let y = 0; y < 1024; y += 64) {
          c.fillStyle = '#17212354';
          c.fillRect(0, y, 1024, 1.5);
          for (let x = 0; x < 1024; x += 128) c.fillRect(x, y, 1, 64);
        }
      grit(c, 1024, 1024, rng, 53000);
      const trimmed = (color, x, y, w, h) => {
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
        trim.push([x, y, w, h]);
      };
      for (let row = 0; row < 4; row++)
        for (let k = 0; k < 4; k++) {
          const x = k * 256 + x0, y = row * 256 + y0;
          if (joints === 'flutes')
            for (const u of [10, 24, 38, 218, 232, 246]) {
              c.fillStyle = '#2c2a2752';
              c.fillRect(k * 256 + u, row * 256, 3, 256);
              c.fillStyle = '#ffffff66';
              c.fillRect(k * 256 + u + 3, row * 256, 2, 256);
            }
          if (w < 256 && !spandrel) {
            c.fillStyle = '#19233064';
            c.fillRect(x - 5, y - 4, w + 10, h + 14);
          }
          if (lintel) trimmed(lintel, x - 14, y - 22, w + 28, 20);
          if (spandrel) {
            trimmed(spandrel, x, y + h, w, 256 - h);
            for (let j = 0; j < 3; j++) {
              c.fillStyle = ['#b08d4f', '#6d6a5e', '#b08d4f'][j];
              c.beginPath();
              c.moveTo(x + 8, y + h + 24 + j * 13);
              c.lineTo(x + w / 2, y + h + 8 + j * 13);
              c.lineTo(x + w - 8, y + h + 24 + j * 13);
              c.lineTo(x + w - 8, y + h + 30 + j * 13);
              c.lineTo(x + w / 2, y + h + 14 + j * 13);
              c.lineTo(x + 8, y + h + 30 + j * 13);
              c.fill();
            }
          }
          if (painted) (c.fillStyle = frame), c.fillRect(x, y, w, h);
          else trimmed(frame, x, y, w, h);
          // One switch per room
          const room = row * 4 + Math.floor(k / span) * span;
          const bar = thin ? 2.5 : 5, pw = (w - bar) / n, ph = (h - 11) / m;
          for (let a = 0; a < n; a++) {
            const shade = rng(), drop = rng(), glare = rng() < 0.58;
            if (!rooms.has(room)) rooms.set(room, { on: shade >= 0.64 });
            const dx = x + bar + a * pw, dw = pw - (thin ? 2.5 : 4);
            for (let e = 0; e < m; e++) {
              const top = y + 6 + e * ph, dh = ph - (m > 1 ? (thin ? 2.5 : 5) : 0);
              const g = c.createLinearGradient(0, y, 0, y + h);
              g.addColorStop(0, '#283441');
              g.addColorStop(0.1, shade > 0.4 ? '#91a2b0' : '#778c9a');
              g.addColorStop(1, shade > 0.5 ? '#39495a' : '#536273');
              c.fillStyle = g;
              c.fillRect(dx, top, dw, dh);
              lit.push([dx, top, dw, dh, rooms.get(room), x, y, w, h]);
            }
            c.save();
            c.beginPath();
            for (let e = 0; e < m; e++) c.rect(dx, y + 6 + e * ph, dw, ph - (m > 1 ? (thin ? 2.5 : 5) : 0));
            c.clip();
            c.fillStyle = '#eaf6ff4a';
            c.fillRect(dx, y + 7, 2, h - 14);
            if (!thin) (c.fillStyle = '#e9e3d55e'), c.fillRect(dx, y + 6, dw, drop * h * 0.62);
            if (glare) (c.fillStyle = '#fff6dc9c'), c.fillRect(dx + dw * 0.32, y + 20, dw * 0.56, 3);
            c.fillStyle = '#15202c36';
            for (let j = 0; j < 4; j++) {
              const high = rng() * h * 0.37;
              c.fillRect(dx + (dw * j) / 4, y + h - 5 - high, dw * 0.25, high);
            }
            c.restore();
          }
          if (sill) {
            const narrow = wide < 3 ? [x - 14, w + 28] : [256 * k, 256];
            c.fillStyle = '#222c3b58';
            c.fillRect(narrow[0], y + h + 9, narrow[1], 9);
            trimmed(sill, narrow[0], y + h + 3, narrow[1], 8);
          }
        }
      // Half transparent where the colour of the building does not apply
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = 'rgba(0,0,0,.5)';
      for (const area of trim) c.fillRect(...area);
      c.globalCompositeOperation = 'source-over';
    });
    const mask = canvas(512, 512, (c) => {
      c.scale(0.5, 0.5);
      // Alpha distinguishes glass from masonry, even on unlit floors.
      const light = random(8991 + i * 37);
      for (const room of rooms.values()) room.warm = light() < 0.68;
      for (const [x, y, w, h, { on, warm }, X, Y, W, H] of lit) {
        c.save();
        c.beginPath();
        c.rect(x, y, w, h);
        c.clip();
        c.fillStyle = '#000';
        c.fillRect(x, y, w, h);
        if (on) {
          const g = c.createLinearGradient(x, Y, x, Y + H);
          g.addColorStop(0, warm ? '#775634' : '#596877');
          g.addColorStop(0.28, warm ? '#ffda92' : '#d4edff');
          g.addColorStop(1, warm ? '#98633b' : '#74868b');
          c.fillStyle = g;
          c.fillRect(x, y, w, h);
          c.fillStyle = warm ? '#fff6ca' : '#f3feff';
          c.fillRect(X + 0.16 * W, Y + H * 0.17, W * 0.68, 4);
          c.fillStyle = '#1b1c2996';
          for (let j = 0; j < 4; j++) {
            const high = H * (0.095 + 0.25 * light());
            c.fillRect(x + (j * w) / 4, Y + H - high, w / 4, high);
          }
          c.fillStyle = '#3531429c';
          if (light() < 0.6) c.fillRect(x, y, w * light() * 0.57, h);
          if (!thin && light() < 0.5) for (let j = 0; j < 6; j++) c.fillRect(x, Y + j * 6, w, 2.6);
          c.fillStyle = 'rgba(8,12,18,' + light() * 0.54 + ')';
          c.fillRect(x, y, w, h);
        }
        c.restore();
      }
    });
    // The same lights, one texel per bay from the bottom left.
    const lamps = new Uint8Array(64);
    for (let row = 0; row < 4; row++)
      for (let k = 0; k < 4; k++) {
        const { on, warm } = rooms.get(row * 4 + Math.floor(k / span) * span);
        lamps.set(on ? (warm ? [255, 206, 138, 255] : [205, 231, 255, 255]) : [0, 0, 0, 255], ((3 - row) * 4 + k) * 4);
      }
    const glow = new T.DataTexture(lamps, 4, 4);
    glow.wrapS = glow.wrapT = T.RepeatWrapping;
    glow.colorSpace = T.SRGBColorSpace;
    glow.needsUpdate = true;
    return facade(map, mask, finish, {
      canvas,
      span,
      wide,
      lamps: glow,
      open: [x0 / 256, (x0 + w) / 256, 1 - (y0 + h) / 256, 1 - y0 / 256],
      jamb: new T.Color(base).multiplyScalar(0.8),
    });
  });
  const pavement = cladding(
    canvas(1024, 1024, (c) => {
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) {
          let v = 158 + rng() * 18;
          c.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 11) + ')';
          c.fillRect(i * 128, j * 128, 128, 128);
          c.fillStyle = '#40393299';
          c.fillRect(i * 128, j * 128, 128, 2);
          c.fillRect(i * 128, j * 128, 2, 128);
          c.fillStyle = '#fff4dd52';
          c.fillRect(i * 128 + 2, j * 128 + 2, 126, 1.5);
        }
      grit(c, 1024, 1024, rng, 90000);
    }),
    6.4,
    { surface: 'grain', metres: 1.3, depth: 1.3, tint: 1, stain: 0.45, joint: 6 },
  );
  const concrete = cladding(
    canvas(512, 512, (c) => {
      c.fillStyle = '#b7b4aa';
      c.fillRect(0, 0, 512, 512);
      c.fillStyle = '#77746e';
      for (let i = 0; i < 512; i += 256) {
        c.fillRect(i, 0, 3, 512);
        c.fillRect(0, i, 512, 3);
      }
      for (let i = 0; i < 512; i += 128)
        for (let j = 0; j < 512; j += 128) {
          c.beginPath();
          c.arc(i + 64, j + 64, 4.4, 0, TAU);
          c.fill();
        }
      grit(c, 512, 512, rng, 24000);
    }),
    3.2,
    { surface: 'concrete', metres: 2.6, depth: 2, tint: 0.9, stain: 0.45, joint: 5 },
  );
  const retail = shopfronts({ canvas, cladding, concrete });
  const entries = [];
  const { building, finish, update } = towerView({ add, canvas, cladding, concrete, pavement, facades, faces, spray, entries, retail, cube });
  return { facades, pavement, concrete, building, entries, retail, skyline: { finish, update } };
}
