import * as T from 'three';
import { height, dist, random } from './world.js';
import { islands, sea, islandHeight, strip, villas, fireStation } from './shore.js';
import { docks, marinas, secrets, cup } from './harbor.js';
import { underPier } from './pier.js';
import { sunshades } from './places.js';
import { bankFront } from './events.js';
import { ambulance, casualty, serviceName, attend, incident } from './emergency.js';
import { boarding } from './medic.js';
import { strings } from './strings.js';
import * as props from './shore-models.js';
const tau = 2 * Math.PI,
  sides = [-1, 1];
export function coast(scene, { add, flush, cylinder, label, group }) {
  const rng = random(712),
    sand = 0xf3ce8d,
    ivory = 0xfff1d1,
    wood = 0xb07041,
    navy = 0x163842,
    teal = 0x008f7d,
    red = 0xf4502a;
  const rock = new T.DodecahedronGeometry(0.5);
  const tilt = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
  const zones = [];
  const section = (x, z, range) => {
    const parts = group(scene);
    flush(parts);
    zones.push({ x, z, range, parts });
  };
  const signs = [];
  function sign(words, x, y, z, w, h, bg, fg, a = 0) {
    const options = words.map((text) => label(scene, text.toUpperCase(), x, y, z, w, h, bg, fg, a));
    signs.push(options);
  }
  const model = (make, ...args) => props.prototypeFor(add, make, ...args);
  const tree = model(props.palm),
    lighthouse = model(props.lighthouse),
    entry = model(props.entrance);
  const palette = [red, teal, 0xeca638];
  const parasols = palette.map((color) => model(props.parasol, color));
  const houses = new Map();
  const palm = (x, y, z, h) => tree(x, y, z, rng() * tau, h / 8);
  for (const i of islands) {
    const { x, z, r, place } = i;
    const rings = [0, r - 32, r - 18, r, r + 4];
    for (let k = 1; k < rings.length; k++) {
      const a = rings[k - 1],
        b = rings[k],
        top = islandHeight(i, a),
        bottom = islandHeight(i, b);
      const mat = k === 1 ? 0x70984f : k === 2 ? 0xb9b365 : sand;
      const piece = new T.Mesh(
        new T.CylinderGeometry(a, b, Math.max(0.02, top - bottom), 96, 1, k !== 1),
        new T.MeshStandardMaterial({ color: mat }),
      );
      piece.position.set(x, (top + bottom) / 2, z);
      scene.add(piece);
    }
    for (let j = 0; j < r * 0.38; j++) {
      const a = rng() * tau,
        d = (0.32 + rng() * 0.61) * r;
      const px = x + d * Math.cos(a),
        pz = z + d * Math.sin(a);
      if (place === 'bruma' && Math.abs(z - pz) < (px < strip.x + 10 ? 45 : 29)) continue;
      if (place === 'roca' || j % 4 === 0)
        add(0x756d5d, px, height(px, pz), pz, 9, 6 + rng() * 9, 11, rock, a);
      else palm(px, height(px, pz), pz, 6 + rng() * 5);
    }
    if (place === 'farol') {
      lighthouse(x + 14, islandHeight(i, 14), z);
    } else if (place === 'bruma') {
      const { runway, apron, office, kiosk, stands, y } = strip;
      add(0x344047, x, y + 0.03, z, runway.w, 0.08, runway.d);
      add(0x788389, apron.x, y + 0.03, apron.z, apron.w, 0.08, apron.d);
      add(0xd6ccba, office.x, y + 0.03, office.z, 12, 0.08, 10);
      model(props.ticketKiosk)(kiosk.x, y, kiosk.z);
      sign(strings.buyTicket, kiosk.x, y + 3.18, kiosk.z + 2.72, 5.78, 0.74, '#163549', '#fff5d7');
      // Lead the passenger from the turning bay to the counter.
      for (let j = 0; j < 7; j++) add(ivory, office.x + 2, y + 0.084, z - 13.55 - j * 0.87, 2, 0.016, 0.44);
      for (const s of sides) {
        const bay = stands.plane;
        add(0xf6cf51, bay.x, y + 0.084, bay.z + s * 6.5, 15, 0.016, 0.23);
        add(0xf6cf51, bay.x + s * 7.5, y + 0.084, bay.z, 0.23, 0.016, 13);
      }
      for (let j = -14; j <= 14; j++) add(ivory, x + j * 20, 2.682, z, 10, 0.025, 0.6);
      for (const side of sides) {
        for (let j = -14; j <= 14; j++) {
          add(ivory, x + j * 20, 2.694, z + side * 17, 0.175, 0.149, 0.175, cylinder);
          add(0xabcfff, x + j * 20, 2.787, z + side * 17, 0.145, 0.094, 0.145, cylinder);
        }
        add(ivory, x, 2.682, z + side * 16, 580, 0.022, 0.172);
        for (let j = -5; j <= 5; j++) if (j) add(ivory, x + side * 278, 2.684, z + j * 2.47, 17, 0.022, 1.14);
      }
      model(props.windsock)(x - 270, 2.6, z - 23);
      const v = strip.visitor;
      for (const s of [-1, 1]) {
        add(0xf6cf51, v.x, 2.69, v.z + s * 5, 14, 0.02, 0.27);
        add(0xf6cf51, v.x + s * 7, 2.69, v.z, 0.27, 0.02, 10);
      }
    } else if (place === 'palma' || place === 'sol') {
      add(0xded2b2, x - 22, 2.653, z + 32, 16, 0.18, 10);
      add(0x37bdbd, x - 22, 2.749, z + 32, 14, 0.05, 8);
      for (const s of [-1, 1]) {
        add(ivory, x - 22, 2.806, z + 32 + s * 4.06, 14.56, 0.174, 0.31);
        add(ivory, x - 22 + s * 7.116, 2.807, z + 32, 0.29, 0.175, 8.412);
        parasols[s > 0 ? 1 : 0](x - 22 + s * 4.147, 2.61, z + 38.4);
      }
    }
    section(x, z, 1450 + r);
  }
  for (const d of docks) {
    // seafront-view.js draws the one of the resort, pier-view.js that of the pier.
    if (d.resort) continue;
    const b = d.berth,
      { river } = d;
    const length = dist(d, b) - 6;
    const dx = (b.x - d.x) / dist(d, b),
      dz = (b.z - d.z) / dist(d, b);
    const y = height(d.x, d.z);
    for (let j = 0; j < length; j += 0.6) {
      add(
        j % 1.2 < 0.6 ? wood : 0xd69a5c,
        d.x + j * dx,
        y + 0.04 + ((sea + 0.65 - y) * j) / length,
        d.z + dz * j,
        river ? 0.61 : 3.8,
        0.24,
        river ? 3.8 : 0.61,
      );
    }
    for (const side of [-1, 1]) {
      add(
        navy,
        d.x + dx * length + dz * side * 2,
        sea + 0.3,
        d.z + dz * length + dx * side * 2,
        0.4,
        3,
        0.4,
        cylinder,
      );
      add(
        ivory,
        d.x + dx * length + dz * side * 2,
        sea + 1.8,
        d.z + dz * length + dx * side * 2,
        0.48,
        0.35,
        0.48,
        cylinder,
      );
    }
    for (const s of [-1, 1]) {
      const side = 1.836 * s;
      for (let j = 1; j < length; j += 3.7) {
        const railY = y + ((sea + 0.65 - y) * j) / length;
        const px = d.x + dx * j + dz * side,
          pz = d.z + dz * j + dx * side;
        add(wood, px, railY - 0.432, pz, 0.175, 2.825, 0.175, cylinder);
        add(ivory, px, railY + 0.978, pz, 0.199, 0.155, 0.199, cylinder);
        const t = Math.min(j + 3.7, length);
        const drop = ((sea + 0.65 - y) * (t - j)) / length;
        const angle = Math.atan2(drop, t - j);
        for (const h of [0.416, 0.826])
          add(
            wood,
            px + (dx * (t - j)) / 2,
            railY + h + drop / 2,
            pz + (dz * (t - j)) / 2,
            0.073,
            Math.hypot(t - j, drop),
            0.073,
            cylinder,
            new T.Quaternion().setFromUnitVectors(
              new T.Vector3(0, 1, 0),
              new T.Vector3(dx * Math.cos(angle), Math.sin(angle), dz * Math.cos(angle)),
            ),
          );
      }
    }
    if (marinas.includes(d)) {
      entry(d.x, y, d.z, river ? Math.PI / 2 : 0);
      for (const s of sides)
        sign(
          strings.portMenu,
          d.x + (river ? s * 0.132 : 0),
          y + 3.18,
          d.z + (river ? 0 : s * 0.132),
          4.21,
          0.729,
          '#163842',
          '#ffedc3',
          river ? (s * Math.PI) / 2 : s === 1 ? 0 : Math.PI,
        );
    }
    section(d.x, d.z, 490);
  }
  // Board racks flank the public landing.
  const boards = [red, ivory, teal].map((c) => model(props.board, c));
  for (const side of [-1, 1]) {
    const x = -560 + side * 12,
      z = 4960,
      y = height(x, z);
    palm(x, y, z, 7.2);
    palm(x + 3 * side, height(x + 3 * side, z - 5), z - 5, 5.5);
    for (let i = 0; i < 3; i++) {
      const u = x + (2 + i) * side;
      boards[i](u, height(u, z - 1.25), z - 1.25, tilt(-0.135, 0, 0.076 * side));
    }
    for (const k of [-1, 1]) add(wood, x + 3 * side + k * 1.5, y + 0.72, z - 1.42, 0.13, 1.44, 0.14);
    add(wood, x + 3 * side, y + 1.23, z - 1.42, 3.18, 0.16, 0.18);
  }
  model(props.lookout)(-551, height(-551, 4973), 4973);
  section(-560, 4970, 585);
  for (const v of villas) {
    if (!houses.has(v.color)) houses.set(v.color, model(props.summerHouse, v.color));
    houses.get(v.color)(v.x, height(v.x, v.z), v.z);
    section(v.x, v.z, 844);
    zones.at(-1).villa = v;
  }
  for (let j = -128; j <= 18; j++) {
    const x = -560 + j * 19;
    const tall = 6 + rng() * 6;
    if (!underPier(x, 4900)) palm(x, height(x, 4900), 4900, tall);
    for (const o of sunshades) if (o.x === x) parasols[o.color](x, height(x, o.z), o.z, o.turn);
    if (j % 12 === 0 || j === 18) section(x - 100, 4938, 653);
  }
  for (const s of secrets.slice(islands.length)) {
    const y = height(s.x, s.z);
    const slope = Math.atan2(height(s.x, s.z - 10) - height(s.x, s.z + 10), 20);
    model(props.passage, s.place)(s.x, y, s.z, tilt(slope, 0, 0));
    section(s.x, s.z, 512);
  }
  const chest = model(props.coffer);
  for (const s of secrets) chest(s.x, height(s.x, s.z), s.z);
  const buoys = [model(props.buoy, red), model(props.buoy, teal)];
  for (const g of cup) for (const [i, s] of sides.entries()) buoys[i](g.x + 14 * s, sea, g.z);
  const a = bankFront;
  const outward = Math.PI / 2 - a.a;
  const fx = Math.cos(a.a),
    fz = Math.sin(a.a);
  add(0xcca362, a.x + fx * 1.45, a.y + 4.089, a.z + fz * 1.45, 0.197, 1.245, 6.92);
  sign(
    strings.vault,
    a.x + fx * 1.559,
    a.y + 4.089,
    a.z + fz * 1.559,
    6.76,
    1.096,
    '#163842',
    '#fff1d1',
    outward,
  );
  const { x, z } = fireStation,
    y = height(x, z);
  model(props.fireStation)(x, y, z);
  add(0xafa999, x, y + 0.051, z + 7.916, 11.72, 0.132, 7.74);
  for (const u of [-5.598, 0, 5.598]) add(0xffce4b, x + u, y + 0.121, z + 8.145, 0.122, 0.012, 6.84);
  for (const u of [-2.8, 2.8]) add(ivory, x + u, y + 0.121, z + 10.92, 4.842, 0.012, 0.153);
  sign(
    strings.fireUnit.map((t) => t + '  03'),
    x,
    y + 5.543,
    z + 4.343,
    7,
    0.916,
    '#a2171d',
    '#fffbde',
  );
  flush();
  let language;
  // `near` is the beach house that villa-view.js draws instead.
  return (w, t, actor, model, delta, rescue, q, near) => {
    const next = document.documentElement.lang.slice(0, 2);
    if (language !== next) {
      language = next;
      const lang = Math.max(0, ['en', 'pt', 'ja'].indexOf(language));
      for (const options of signs) options.forEach((o, i) => (o.visible = i === lang));
    }
    for (const zone of zones) zone.parts.visible = dist(zone, q) < zone.range && !(near && zone.villa === near);
    let loading;
    for (const car of w.rivals ?? []) {
      actor(car, car.id, () => model(scene, car, false, false));
    }
    for (const u of w.ambulances ?? []) {
      const v = u.phase === 'respond' && !u.waiting && w.tick > (u.leave ?? u.at + 55) ? 19.8 : u.phase === 'transport' ? 33 : 0;
      const g = actor({ ...u, type: 'suv', v }, u.id + serviceName(0), () => ambulance(scene, u));
      if (g) {
        const team = attend(g, u, w.tick, t, delta);
        if (team && rescue === u.id) loading = { unit: u, team };
      }
    }
    for (const o of Object.values(w.players)) {
      const j = o.activity;
      if (!j || j.role == null || j.stage) continue;
      if (j.role === 0) {
        // Half way through, the patient is on the stretcher.
        if (!j.patient || boarding(j, w.tick) >= 75) continue;
        actor({ ...j.patient, v: 0, floor: 'G' }, 'patient' + j.id + j.call, () => casualty(scene, j.patient))
          ?.userData.show(j.patient, j.care);
        continue;
      }
      const site = actor({ ...j.goal, a: 0 }, 'scene' + j.id, () => incident(scene, j.role));
      site?.userData.update?.(t, delta);
    }
    return loading;
  };
}
