import { brands as shops, branding, footing, brandAt } from './addresses.js';
import { planters } from './footing.js';
import { approach } from './roadside.js';
import * as T from 'three';
import { relief } from './relief.js';
import { shopWindow, windows } from './facades.js';
import { random, PI, TAU, height, street, hospital, policeStation } from './world.js';

// Repeat in metres in instance space so a tall tower doesn't stretch the
// same eight rows of windows as a low-rise building.
function cladding(map, unit, finish, windowMask, glazing) {
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const m = new T.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.07 });
  if (windowMask) {
    windowMask.wrapS = windowMask.wrapT = T.RepeatWrapping;
    m.emissiveMap = windowMask;
    m.emissive.set(0xfff0de);
  }
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
 #include <uv_vertex>
 #ifdef USE_INSTANCING
 vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vec2 span=abs(normal.x)>.5?size.zy:abs(normal.y)>.5?size.xz:size.xy;
 vMapUv=uv*max(vec2(.25),floor(span/vec2(${unit.toFixed(3)})*4.+.5)*.25);
 #ifdef USE_EMISSIVEMAP
 // Shift the window bays by a whole number of floors per building.
 vec2 id=floor(abs(instanceMatrix[3].xz)*vec2(.7,.39));
 vMapUv+=.25*mod(id,4.);
 vEmissiveMapUv=vMapUv;
 #endif
 #endif`,
    );
    if (windowMask) {
      // Blue-grey glazing picks up the environment while masonry stays matte.
      windows(shader, glazing);
    }
  };
  m.customProgramCacheKey = () => 'cladding-' + unit;
  return relief(m, { ...finish, unit, recessed: !!windowMask });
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
const finishes = [stone, panel, render, brickwork, panel, render, render];

export function district({ add, canvas, cube, cylinder, spray }) {
  const rng = random(671);
  const facades = Array.from({ length: 7 }, (_, i) => {
    let lit = [],
      brick = i === 3,
      continuous = i === 1 || i === 4,
      light = i === 0 || i === 2 || i === 6;
    // Offices with a continuous window take two bays.
    const span = continuous ? 2 : 1,
      wide = continuous ? 256 : i === 2 ? 178 : 219,
      tall = continuous ? 218 : i === 5 ? 144 : 170;
    const rooms = new Map();
    let map = canvas(1024, 1024, (c) => {
      c.fillStyle = ['#bfb4a8', '#8195a2', '#d2c8b8', '#945846', '#536073', '#c4ad98', '#eee2cf'][i];
      c.fillRect(0, 0, 1024, 1024);
      for (let y = 0; y < 1024; y += brick ? 8 : 64) {
        c.fillStyle = brick ? '#f4d1aa69' : '#17212354';
        c.fillRect(0, y, 1024, 1.5);
        for (let x = brick && y % 16 ? 16 : 0; x < 1024; x += brick ? 32 : 128)
          c.fillRect(x, y, 1, brick ? 8 : 64);
      }
      grit(c, 1024, 1024, rng, 53000);
      for (let row = 0; row < 4; row++)
        for (let k = 0; k < 4; k++) {
          let w = wide,
            h = tall;
          let x = k * 256 + (256 - w) / 2,
            y = row * 256 + 36;
          c.fillStyle = '#19233064';
          c.fillRect(x - 5, y - 4, w + 10, h + 14);
          c.fillStyle = light ? '#565758' : '#242a33';
          c.fillRect(x, y, w, h);
          let n = continuous ? 3 : 2;
          for (let a = 0; a < n; a++) {
            let dx = x + 5 + (a * (w - 5)) / n,
              dw = (w - 5) / n - 4;
            let g = c.createLinearGradient(0, y, 0, y + h);
            let shade = rng();
            g.addColorStop(0, '#283441');
            g.addColorStop(0.1, shade > 0.4 ? '#91a2b0' : '#778c9a');
            g.addColorStop(1, shade > 0.5 ? '#39495a' : '#536273');
            c.fillStyle = g;
            c.fillRect(dx, y + 6, dw, h - 11);
            c.fillStyle = '#eaf6ff4a';
            c.fillRect(dx, y + 7, 2, h - 14);
            c.fillStyle = '#e9e3d55e';
            c.fillRect(dx, y + 6, dw, rng() * h * 0.62);
            if (rng() < 0.58) {
              c.fillStyle = '#fff6dc9c';
              c.fillRect(dx + dw * 0.32, y + 20, dw * 0.56, 3);
            }
            c.fillStyle = '#15202c36';
            for (let j = 0; j < 4; j++) {
              let high = rng() * h * 0.37;
              c.fillRect(dx + (dw * j) / 4, y + h - 5 - high, dw * 0.25, high);
            }
            // One switch per room.
            const room = row * 4 + Math.floor(k / span) * span;
            if (!rooms.has(room)) rooms.set(room, { on: shade >= 0.64 });
            lit.push([dx, y + 6, dw, h - 11, rooms.get(room)]);
          }
          if (i !== 4) {
            c.fillStyle = '#222c3b58';
            c.fillRect(256 * k, y + h + 9, 256, 9);
            c.fillStyle = brick ? '#c79679' : '#dcd7ce';
            c.fillRect(256 * k, y + h + 3, 256, 8);
          }
        }
    });
    const mask = canvas(1024, 1024, (c) => {
      // Alpha distinguishes glass from masonry, even on unlit floors.
      const light = random(8991 + i * 37);
      for (const room of rooms.values()) room.warm = light() < 0.68;
      for (const [x, y, w, h, { on, warm }] of lit) {
        c.fillStyle = '#000';
        c.fillRect(x, y, w, h);
        if (!on) continue;
        const g = c.createLinearGradient(x, y, x, y + h);
        g.addColorStop(0, warm ? '#775634' : '#596877');
        g.addColorStop(0.28, warm ? '#ffda92' : '#d4edff');
        g.addColorStop(1, warm ? '#98633b' : '#74868b');
        c.globalAlpha = 1;
        c.fillStyle = g;
        c.fillRect(x, y, w, h);
        c.fillStyle = warm ? '#fff6ca' : '#f3feff';
        c.fillRect(x + 0.16 * w, y + h * 0.17, w * 0.68, 4);
        c.fillStyle = '#1b1c2996';
        for (let j = 0; j < 4; j++) {
          const high = h * (0.095 + 0.25 * light());
          c.fillRect(x + (j * w) / 4, y + h - high, w / 4, high);
        }
        c.fillStyle = '#3531429c';
        if (light() < 0.6) c.fillRect(x, y, w * light() * 0.57, h);
        if (light() < 0.5) for (let j = 0; j < 6; j++) c.fillRect(x, y + j * 6, w, 2.6);
        c.fillStyle = 'rgba(8,12,18,' + light() * 0.54 + ')';
        c.fillRect(x, y, w, h);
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
    const side = (256 - wide) / 512;
    return cladding(map, 14.4, finishes[i], mask, {
      canvas,
      span,
      lamps: glow,
      open: [side, 1 - side, 1 - (36 + tall) / 256, 1 - 36 / 256],
      jamb: ['#a89e92', '#6d7f8b', '#bcb2a2', '#84503f', '#465260', '#ad9985', '#d6cab8'][i],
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
  const blades = shops.map((name, i) => {
    const map = canvas(160, 384, (c) => {
      c.fillStyle = '#202b31';
      c.fillRect(0, 0, 160, 384);
      c.fillStyle = branding[i];
      c.fillRect(7, 7, 146, 370);
      c.fillStyle = '#fff2cd';
      c.fillRect(17, 19, 126, 4);
      c.fillRect(17, 354, 126, 9);
      c.textAlign = 'center';
      const word = i === 7 ? '青' : name.split(' ')[0];
      c.font = 'bold ' + Math.min(82, Math.floor(274 / word.length)) + 'px sans-serif';
      for (let j = 0; j < word.length; j++)
        c.fillText(word[j], 80, 45 + ((j + 0.75) * 285) / word.length, 113);
    });
    return new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xb0a48c });
  });
  const shopFronts = shops.map((name, i) => {
    let map = canvas(1024, 512, (c) => {
      const color = branding[i];
      c.fillStyle = '#26313c';
      c.fillRect(0, 0, 1024, 512);
      let g = c.createLinearGradient(0, 120, 0, 480);
      g.addColorStop(0, '#253340');
      g.addColorStop(0.45, '#b68b61');
      g.addColorStop(1, '#413534');
      c.fillStyle = g;
      c.fillRect(12, 125, 1000, 340);
      for (let j = 0; j < 9; j++) {
        c.fillStyle = '#ffe5b0';
        c.fillRect(44 + j * 112, 158, 57, 5);
        c.fillStyle = '#241b19';
        c.fillRect(10 + j * 119, 214, 7, 210);
      }
      if (i === 0 || i === 1 || i === 6) {
        for (let x = 79; x < 1024; x += 203) {
          c.fillStyle = '#211f23';
          c.fillRect(x, 125, 5, 99);
          c.fillStyle = '#edb26b';
          c.beginPath();
          c.arc(x, 225, 31, PI, TAU);
          c.fill();
          c.fillStyle = '#ffe4a1';
          c.fillRect(x - 27, 224, 54, 6);
        }
        c.fillStyle = '#945634';
        c.fillRect(0, 360, 1024, 104);
        c.fillStyle = '#d3ac73';
        c.fillRect(0, 348, 1024, 12);
        for (let x = 30; x < 1024; x += 86) {
          c.fillStyle = '#212836';
          c.fillRect(x, 408, 5, 50);
          c.fillRect(x - 19, 407, 42, 6);
          c.fillStyle = '#e2d4ba';
          c.fillRect(x - 11, 327, 25, 20);
        }
      } else if (i === 3 || i === 5 || i === 7) {
        c.fillStyle = '#2d3743';
        c.fillRect(0, 120, 1024, 365);
        for (let x = 0; x < 1024; x += 170) {
          c.fillStyle = '#9fa49d';
          c.fillRect(x + 33, 178, 92, 162);
          c.fillStyle = color;
          c.fillRect(x + 37, 185, 84, 142);
          c.fillStyle = '#ac9a86';
          c.fillRect(x + 9, 393, 132, 6);
        }
      } else
        for (let y = 279; y < 440; y += 45) {
          for (let x = 15; x < 998; x += 13) {
            c.fillStyle = ['#923b29', '#b79a70', '#394e49', '#dca951', '#eee1bf', '#8e6649'][
              Math.floor(rng() * 6)
            ];
            let h = 13 + rng() * 22;
            c.fillRect(x, y - h, 11, h);
          }
          c.fillStyle = '#402c20';
          c.fillRect(12, y, 998, 10);
          c.fillStyle = '#ffe6be';
          c.fillRect(12, y, 998, 2);
        }
      // Glare on the upper panes, a dark reveal and skirting below.
      const glare = c.createLinearGradient(0, 118, 0, 450);
      glare.addColorStop(0, '#081420b8');
      glare.addColorStop(0.22, '#8aa6b478');
      glare.addColorStop(0.57, '#4863834f');
      glare.addColorStop(1, '#1623323b');
      c.fillStyle = glare;
      c.fillRect(0, 120, 1024, 345);
      c.fillStyle = '#1b262e';
      for (let x = 0; x < 1024; x += 128) c.fillRect(x, 115, 8, 372);
      c.fillStyle = '#2b3138';
      c.fillRect(385, 193, 256, 281);
      c.fillStyle = '#283640';
      c.fillRect(395, 201, 236, 230);
      c.fillStyle = '#516271';
      c.fillRect(401, 208, 105, 185);
      c.fillRect(519, 208, 105, 185);
      c.fillStyle = '#29313a';
      c.fillRect(509, 204, 6, 266);
      c.fillStyle = '#dfbd82';
      c.fillRect(491, 277, 5, 91);
      c.fillRect(526, 277, 5, 91);
      c.fillStyle = color;
      c.fillRect(0, 0, 1024, 115);
      c.fillRect(0, 442, 384, 23);
      c.fillRect(640, 442, 384, 23);
      c.fillStyle = '#fff4db';
      c.fillRect(0, 107, 1024, 4);
      c.textAlign = 'center';
      c.font = 'bold 68px sans-serif';
      c.fillText(name, 512, 78, 920);
    });
    const front = new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0x938678, roughness: 0.29 });
    return shopWindow(front, { canvas, kind: i, tint: branding[i] });
  });
  let ac = canvas(256, 192, (c) => {
    c.fillStyle = '#c1bbb0';
    c.fillRect(0, 0, 256, 192);
    c.fillStyle = '#35393d';
    c.beginPath();
    c.arc(94, 95, 81, 0, TAU);
    c.fill();
    c.fillStyle = '#aeaea9';
    for (let i = 16; i <= 174; i += 8) c.fillRect(10, i, 176, 3);
    c.fillStyle = '#456675';
    c.fillRect(193, 25, 47, 13);
  });
  const fan = new T.MeshStandardMaterial({ map: ac }),
    steel = 0x36444a;
  const entries = [];
  const porchLight = new T.MeshBasicMaterial({ color: 0xffe9bc });
  const lobby = new T.MeshStandardMaterial({
    roughness: 0.29,
    metalness: 0.23,
    map: canvas(512, 384, (c) => {
      const glass = c.createLinearGradient(0, 0, 0, 384);
      glass.addColorStop(0, '#253342');
      glass.addColorStop(0.3, '#627786');
      glass.addColorStop(0.82, '#2e434e');
      glass.addColorStop(1, '#18292f');
      c.fillStyle = glass;
      c.fillRect(0, 0, 512, 384);
      c.fillStyle = '#9faeae50';
      c.fillRect(0, 42, 512, 7);
      c.fillRect(0, 193, 512, 18);
      c.fillStyle = '#212e36';
      for (let i of [0, 98, 251, 404, 502]) c.fillRect(i, 0, 10, 384);
      for (let j of [0, 69, 360]) c.fillRect(0, j, 512, 12);
      c.fillStyle = '#d6d1bf';
      for (let i of [226, 280]) c.fillRect(i, 185, 6, 95);
    }),
  });
  function entrance(b) {
    const { style } = b;
    const entry = approach(b);
    const { alongX, sign, frontX: X, frontZ: Z, length } = entry;
    const y = height(X, Z);
    const angle = alongX ? (sign * PI) / 2 : sign === 1 ? 0 : PI;
    const part = (mat, u, v, f, width, h, depth) =>
      add(
        mat,
        X + (alongX ? f : u) * sign,
        y + v,
        Z + (alongX ? -u : f) * sign,
        width,
        h,
        depth,
        cube,
        angle,
      );
    part(lobby, 0, 1.57, 0.16, 4.12, 3.16, 0.34);
    for (const side of [-1, 1]) part(concrete, side * 2.2, 1.46, 0.24, 0.38, 3.84, 0.62);
    for (const side of [-1, 1]) {
      part(steel, side * 2.2, 2.1, 0.575, 0.124, 0.56, 0.08);
      part(porchLight, side * 2.2, 2.1, 0.624, 0.068, 0.42, 0.024);
    }
    part(steel, 0, 3.3, 0.92, 5.92, 0.24, 2.13);
    part(style === 3 ? 0x99583a : 0xbab1a0, 0, 3.44, 0.92, 5.98, 0.09, 2.17);
    const endY = height(X + (alongX ? length * sign : 0), Z + (alongX ? 0 : length * sign));
    const rotation = new T.Quaternion().setFromEuler(
      new T.Euler(-Math.atan2(endY - y, length), angle, 0, 'YXZ'),
    );
    add(
      pavement,
      X + (alongX ? (sign * length) / 2 : 0),
      (y + endY) / 2 - 0.095,
      Z + (alongX ? 0 : (sign * length) / 2),
      4.95,
      0.224,
      Math.hypot(length, endY - y),
      cube,
      rotation,
      'flat',
    );
    entries.push(entry);
  }
  function building(b) {
    const { x, y, z, w, d, h, style } = b;
    let site = Math.abs(z) < 185 && Math.abs(x) < 565;
    let direction = z > 0 ? -1 : 1,
      f = z + (direction * d) / 2;
    let mat = facades[style];
    const { low, sill: base, roof, retail, floors } = footing(b);
    add(concrete, x, (low + base) / 2, z, w + 0.085, base - low, d + 0.085);
    add(steel, x, base - 0.074, z, w + 0.17, 0.105, d + 0.17);
    add(0xc6c0b4, x, base + 0.02, z, w + 0.21, 0.094, d + 0.21);
    add(mat, x, (base + roof) / 2, z, w, roof - base, d);
    if (!retail) entrance(b);
    add(0x526069, x, y + h, z, w + 0.45, 0.48, d + 0.45);
    add(concrete, x, y + h + 1, z, w * 0.5, 2.68, d * 0.39);
    // Projecting fins on glass buildings, cornices on the stone ones.
    // These follow the storey spacing that the material rounds to whole bays.
    const floorH = (roof - base) / floors;
    if (style === 4 || style === 1) {
      const bays = Math.round(w / 3.6);
      for (const side of [-1, 1]) {
        for (let k = 0; k <= bays; k += 2)
          add(
            steel,
            x + w * (k / bays - 0.5),
            (base + roof) / 2,
            z + (side * d) / 2,
            0.16,
            roof - base,
            0.45,
          );
      }
    } else if (!site && (h > 24 || style === 3)) {
      for (let j = 2; j < floors; j += style === 3 ? 2 : 4)
        add(style === 3 ? 0x99583a : 0xc6c0b4, x, base + j * floorH, z, w + 0.56, 0.23, d + 0.56);
    }
    if (style === 2 || style === 4) {
      add(mat, x + w * 0.1, roof + 1.68, z, w * 0.7, 3.36, d * 0.73);
      add(steel, x + w * 0.1, roof + 3.41, z, w * 0.7 + 0.46, 0.22, d * 0.73 + 0.46);
    }
    if (!site) return;
    for (let i = 0; i < 3; i++) add(0x8a928f, x + i * 1.7, y + h + 2.7, z, 1.2, 1, 1.2, cylinder);
    if (style % 2) add(steel, x + 3, y + h + 5, z, 0.14, 10, 0.14, cylinder);
    for (let level = 0; level < floors; level += style % 2 ? 2 : 3) {
      const j = base - y + level * floorH;
      add(0xb5b2a8, x, y + j, z, w + 0.54, 0.24, d + 0.5);
      if (j < 29 && j + 2 < h) {
        add(fan, x + w * 0.38, y + j + 1, f + direction * 0.32, 1.21, 0.91, 0.65);
        add(steel, x + w * 0.38, y + j + 0.5, f + direction * 0.32, 1.32, 0.09, 0.7);
      }
    }
    if (!retail) return;
    if (x === policeStation.x && z < 0) {
      const navy = 0x153357;
      add(lobby, x, y + 2.1, f + 0.12, w, 4.2, 0.32);
      entrance(b);
      add(navy, x, y + 3.7, f + 1.08, 10.8, 1.07, 2.28);
      add(0xe0ad57, x, y + 3.19, f + 2.23, 10.8, 0.055, 0.04);
      for (const side of [-1, 1]) {
        add(porchLight, x + side * 1.42, y + 3.15, f + 1.51, 1.9, 0.05, 0.22);
        for (const dx of [3.2, 5.2, 8, 10.8, 13.6])
          add(concrete, x + side * dx, y + 2.1, f + 0.35, 0.34, 4.2, 0.3);
        add(navy, x + side * 9.46, y + 1.28, f + 0.31, 13, 0.36, 0.05);
      }
      return;
    }
    if (x === hospital.x && z < 0) {
      // Replace the shops with a glazed lobby and a lit ambulance canopy.
      add(lobby, x, y + 2.1, f + 0.12, w, 4.2, 0.32);
      entrance(b);
      add(0x0d5358, x, y + 3.68, f + 1.06, 10, 0.97, 2.25);
      for (const side of [-1, 1]) {
        const u = x + side * 3.83;
        add(porchLight, u, y + 3.68, f + 2.2, 0.62, 0.2, 0.04);
        add(porchLight, u, y + 3.68, f + 2.2, 0.2, 0.62, 0.04);
      }
      return;
    }
    const n = Math.max(1, Math.round(w / 9)),
      width = w / n;
    for (let i = 0; i < n; i++) {
      let X = x - w / 2 + width * (i + 0.5);
      let kind = brandAt(b, i);
      if (i === 0 || (i === n - 1 && style % 2)) {
        const tip = X - width * 0.42,
          Y = height(tip, z);
        add(steel, tip, Y + 5.76, f + direction * 0.91, 0.12, 0.12, 1.8);
        add(steel, tip, Y + 3.49, f + direction * 0.91, 0.12, 0.12, 1.8);
        add(blades[kind], tip, Y + 4.62, f + direction * 1.28, 1.02, 2.26, 0.21, cube, PI / 2);
      }
      if ([0, 1, 6].includes(kind)) {
        const cloth = [0x783229, 0x18594f, 0, 0, 0, 0, 0x9a5f30][kind];
        for (let k = 0; k < 16; k++) {
          const shade = k % 2 ? 0xefe6c8 : cloth;
          const u = X - width * 0.5 + (width * (k + 0.5)) / 16;
          add(
            shade,
            u,
            height(X, z) + 3.13,
            f + direction * 0.94,
            width / 16 + 0.005,
            0.09,
            1.35,
            cube,
            new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), direction * 0.22),
          );
          add(shade, u, height(X, z) + 2.86, f + direction * 1.57, width / 16 + 0.005, 0.24, 0.1);
        }
      }
      if (i === 1 && style % 2 === 0)
        for (let tier = 7; tier < h - 2; tier += 7.2) {
          add(concrete, X, y + tier, f + direction * 0.7, width, 0.21, 1.6);
          add(steel, X, y + tier + 1, f + direction * 1.46, width, 0.065, 0.073);
          for (let k = -4; k <= 4; k++)
            add(steel, X + (width * k) / 8, y + tier + 0.49, f + direction * 1.46, 0.052, 1, 0.052);
          if (tier < 22) spray(X - 1.6, y + tier + 0.56, f + direction * 0.8, 2.75, 1.53, 0, 3);
        }
      add(
        shopFronts[kind],
        X,
        height(X, z) + 2.12,
        f + direction * 0.17,
        width - 0.3,
        4.24,
        0.32,
        cube,
        direction < 0 ? PI : 0,
      );
      add(steel, X, height(X, z) + 4.34, f + direction * 0.42, width, 0.18, 1);
      add(concrete, X - width / 2, height(X - width / 2, z) + 2.18, f + direction * 0.29, 0.32, 4.36, 0.54);
    }
    for (const o of planters(b)) {
      const Y = height(o.x, o.z);
      add(0x655548, o.x, Y + o.h - 0.385, o.z, o.w, 0.77, o.d);
      spray(o.x, Y + 1, o.z, 2.2, 1.2, 1, 4);
    }
    for (let side of [-1, 1]) {
      let n = Math.round(d / 9);
      const sideX = x + (side * w) / 2;
      const gap = street(sideX) - 15;
      if (gap > 0 && gap <= 10 && (Math.round(sideX / 200) * 200 - sideX) * side > 0) {
        const alt = height(sideX),
          rise = height(sideX + side * gap) - alt;
        const tilt = new T.Quaternion().setFromAxisAngle(
          new T.Vector3(0, 0, 1),
          Math.atan2(side * rise, gap),
        );
        add(
          pavement,
          sideX + (side * gap) / 2,
          alt + rise / 2 - 0.072,
          z,
          Math.hypot(gap, rise),
          0.213,
          d,
          cube,
          tilt,
          'flat',
        );
      }
      for (let j = 0; j < n; j++) {
        const Z = z - d / 2 + ((j + 0.5) * d) / n;
        const Y = height(sideX);
        add(concrete, sideX + side * 0.23, Y + 2.05, Z - d / n / 2, 0.56, 4.1, 0.33);
        if (j % 2 === 0) {
          add(steel, sideX + side * 0.39, Y + 3.33, Z, 0.86, 0.085, d / n - 0.38);
          add(0xb5b2a8, sideX + side * 0.78, Y + 3.24, Z, 0.12, 0.15, d / n - 0.38);
        }
        add(
          shopFronts[brandAt(b, j, true)],
          x + side * (w / 2 + 0.11),
          height(x + (side * w) / 2, z) + 2.14,
          z - d / 2 + ((j + 0.5) * d) / n,
          d / n - 0.2,
          4.28,
          0.25,
          cube,
          (side * PI) / 2,
        );
      }
      add(steel, x + (side * w) / 2, height(x + (side * w) / 2, z) + 4.36, z, 1, 0.18, d);
    }
  }
  return { facades, pavement, concrete, building, entries, shopFronts };
}
