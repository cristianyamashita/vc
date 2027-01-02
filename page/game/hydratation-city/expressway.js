import { roadPosts, approaches, markings } from './roadside.js';
import * as T from 'three';
import { cast } from './relief.js';
import { accesses, point, PI, railRuns, regional, mergeGap, deckHeight } from './world.js';
import { strings } from './strings.js';

import { ringColor } from './navigation.js';

// Use the same access locations for the deck opening, lane markings and signs.
export function roadDeck(ribbons, path, strip, asphalt) {
  const ramp = path.id.startsWith('A');
  const link = path.id.startsWith('T');
  const W = path.width / 2;
  // The last part of each ramp lies completely on the ring. Avoid two
  // coplanar road textures, and stop the yellow divider at the merge.
  const pts = ramp
    ? path.pts.filter((p) => (path.merge ? p.s <= path.merge.top + 58 : Math.abs(p.z) < 330))
    : path.pts;
  strip(
    ribbons,
    pts,
    -W,
    W,
    path.fork ? (path.fork.dir > 0 ? 0.048 : 0.057) : ramp || link ? 0.058 : 0.066,
    asphalt,
  );
  // A narrow gravel shoulder closes the gap down to the cut or embankment.
  if (path === regional)
    for (const side of [-1, 1]) {
      strip(ribbons, pts, side * W, side * (W + 1.8), 0.062, cast(0x998f7e), -0.055);
      strip(ribbons, pts, side * (W + 1.8), side * (W + 2.6), 0.007, 0x817867, -0.65);
    }
  if (path.id !== 'R') strip(ribbons, pts, -W, W, -1.29, cast(0x717880));
  const paint = path.fork
    ? pts.filter((p) => p.s > 75 && p.s < path.len - 87)
    : link
      ? pts.filter((p) => Math.abs(p.x) < 262)
      : ramp
        ? pts.filter((p) => p.s > 9 && p.s < (path.merge?.top ?? 281))
        : pts;
  strip(ribbons, paint, -0.15, 0.15, 0.104, 0xdca23d);
  for (const s of [-1, 1]) {
    let runs = [[]];
    if (path === regional) {
      for (const p of pts)
        if (mergeGap(path, p, s)) {
          if (runs.at(-1).length) runs.push([]);
        } else runs.at(-1).push(p);
    } else runs = railRuns(path, s);
    for (const run of runs) {
      if (run.length < 2) continue;
      const side = run;
      strip(ribbons, side, s * (W - 0.6), s * (W - 0.43), 0.11, 0xeeeae6);
      if (path.id === 'R') continue;
      strip(ribbons, side, s * W, s * (W + 0.09), -1.3, cast(0x9a9c9b), 1.49);
      if (path.loop || ramp || link || path.radial || path.bridge) {
        const rail = ramp ? side.filter((p) => p.s > 16) : side;
        strip(ribbons, rail, s * (W + 0.09), s * (W + 0.14), 0.19, 0xb9bbba, ramp ? 0.52 : 0.81);
        if (ramp) strip(ribbons, rail, s * (W + 0.14), s * (W - 0.16), 0.71, 0xe5ddc7);
      }
    }
  }
}

// Chevron boards on the outside of a bend face both directions.
// Dashes and reflectors follow the same arc length as the navigation line.
function delineate(add, canvas, face, cube, white, breakable) {
  const boards = [-1, 1].map(
    (dir) =>
      new T.MeshBasicMaterial({
        map: canvas(128, 160, (c) => {
          c.fillStyle = '#ffc02c';
          c.fillRect(0, 0, 128, 160);
          c.strokeStyle = '#131c24';
          c.lineWidth = 34;
          c.lineJoin = 'miter';
          c.beginPath();
          c.moveTo(64 - dir * 34, -5);
          c.lineTo(64 + dir * 32, 80);
          c.lineTo(64 - dir * 34, 165);
          c.stroke();
        }),
      }),
  );
  const reflector = new T.MeshBasicMaterial({ color: 0xffac32 });
  for (const { x, z, a, s, p, path, rural } of markings) {
    const slope = Math.atan2(point(path, s + 2).y - point(path, s - 2).y, 4);
    const rot = new T.Quaternion().setFromEuler(new T.Euler(0, -a, slope, 'YXZ'));
    add(0xeeeae6, x, p.y + 0.12, z, rural ? 6 : 4.3, 0.02, 0.164, cube, rot, 'flat');
  }
  for (const o of roadPosts) {
    if (o.kind === 'exit' || o.kind === 'arch') continue;
    const { x: X, z: Z, a, y, turn, board, rural, ax, az, lx, lz } = o;
    if (!o.r) {
      add(reflector, X, y + 0.94, Z, 0.18, 0.125, 0.225, cube, -a);
      continue;
    }
    breakable(o, () => {
      if (o.kind === 'marker') {
        if (rural) {
          add(0xe0ded3, X, y + 0.43, Z, 0.15, 1.05, 0.18, cube, -a);
          add(0x273039, X, y + 0.73, Z, 0.16, 0.31, 0.192, cube, -a);
        }
        add(reflector, X, y + (rural ? 0.76 : 0.94), Z, 0.18, 0.125, 0.225, cube, -a);
        if (!board) return;
        add(0x46555d, X, y + 1.21, Z, 0.107, 1.95, 0.105, cube, -a);
        for (const dir of [-1, 1]) {
          const yaw = -a - (dir * PI) / 2;
          add(
            boards[Number(turn * dir > 0)],
            X + 0.063 * Math.sin(yaw),
            y + 1.93,
            Z + 0.063 * Math.cos(yaw),
            1.05,
            1.31,
            1,
            face,
            yaw,
          );
        }
      } else {
        add(0x46555d, X, y + 3.98, Z, 0.15, 7.82, 0.15, cube, -a);
        add(0x46555d, ax, y + 7.85, az, 0.16, 0.19, 2.36, cube, -a);
        add(white, lx, y + 7.74, lz, 0.39, 0.115, 1.05, cube, -a);
      }
    });
  }
}

export function accessSigns({ breakable, add, canvas, cube, cylinder, white, plates }) {
  const steel = 0x3a4b53;
  const boards = new Map();
  const face = new T.PlaneGeometry();
  delineate(add, canvas, face, cube, white, breakable);
  const arrows = new T.Shape();
  arrows.moveTo(-0.66, -0.1);
  arrows.lineTo(0.66, -0.1);
  arrows.lineTo(0, -2.1);
  arrows.closePath();
  const stem = new T.Shape();
  stem.moveTo(-0.14, 2.1);
  stem.lineTo(0.14, 2.1);
  stem.lineTo(0.14, -0.1);
  stem.lineTo(-0.14, -0.1);
  stem.closePath();
  const arrow = new T.ShapeGeometry([arrows, stem]).rotateX(-PI / 2);
  const lanePaint = new T.MeshStandardMaterial({ color: 0xfffbea, side: T.DoubleSide });
  function board(ring, type, x, y, z, yaw, name) {
    const key = ring + type + (name ?? '');
    if (!boards.has(key)) {
      const map = canvas(1024, 256, () => {});
      const mat = new T.MeshBasicMaterial({ map });
      boards.set(key, { map, ring, type, mat, name });
    }
    const width = type === 'advance' ? 11 : 9;
    const h = width / 4;
    const part = (mat, depth, w, H, d, geo = cube, dy = 0) =>
      add(mat, x + Math.sin(yaw) * depth, y + dy, z + Math.cos(yaw) * depth, w, H, d, geo, yaw);
    part(steel, 0, width + 0.12, h + 0.12, 0.18);
    part(boards.get(key).mat, 0.105, width, h, 1, face);
    part(steel, -0.21, width + 0.68, 0.16, 0.2, cube, h / 2 + 0.07);
    part(steel, -0.21, width, 0.12, 0.17, cube, -h / 2 + 0.12);
    for (const offset of [-0.28, 0, 0.28]) part(0x687882, -0.23, width, 0.055, 0.1, cube, h * offset);
  }
  for (const o of approaches)
    breakable(o, () => {
      const { x, y, z, advance, side, ring, east, name } = o;
      const yaw = east ? (side * PI) / 2 : side > 0 ? 0 : PI;
      const dx = Math.cos(yaw),
        dz = -Math.sin(yaw);
      add(steel, x, y + 3.95, z, 0.235, 7.95, 0.235, cylinder);
      add(steel, x + dx * 4.9, y + 7.9, z + dz * 4.9, 10.4, 0.21, 0.23, cube, yaw);
      board(
        ring,
        advance ? 'advance' : 'junction',
        x + dx * 5.75 - dz * 0.28,
        y + (advance ? 6.5 : 6.75),
        z + dz * 5.75 + dx * 0.28,
        yaw,
        advance ? undefined : name,
      );
    });
  for (const o of roadPosts)
    if (o.kind === 'exit')
      breakable(o, () => {
        const { x, z, y, yaw, floor, right, name, radial } = o;
        const X = x - Math.cos(yaw) * 5.54,
          Z = z + Math.sin(yaw) * 5.54;
        add(steel, x, y + 4, z, 0.27, 8, 0.27, cylinder);
        add(steel, X, y + 7.93, Z, 11.6, 0.23, 0.23, cube, yaw);
        board(
          o.airfield ? 'airfield' : o.club ? 'shootingClubs' : o.lake ? 'lake' : o.beach ? 'resorts' : radial || floor,
          right ? 'exitRight' : 'exitLeft',
          X + Math.sin(yaw) * 0.25,
          y + 6.75,
          Z + Math.cos(yaw) * 0.25,
          yaw,
          o.airfield || o.club || o.beach || name,
        );
        plates(o);
      });
  for (const { ramps, ring } of accesses) {
    for (const ramp of ramps) {
      const p = point(ramp, 30);
      const yaw = -PI / 2 - p.a;
      for (const s of [-1, 1]) {
        const x = p.x - s * Math.sin(p.a) * 6.53,
          z = p.z + s * Math.cos(p.a) * 6.53;
        add(steel, x, p.y + 3.84, z, 0.23, 8.25, 0.23, cylinder);
        add(white, x, p.y + 1.28, z, 0.24, 0.3, 0.24, cylinder);
      }
      add(steel, p.x, p.y + 7.84, p.z, 13.45, 0.22, 0.21, cube, yaw);
      const direction =
        Math.abs(Math.sin(p.a)) > 0.7
          ? Math.sin(p.a) < 0
            ? 'north'
            : 'south'
          : Math.cos(p.a) < 0
            ? 'west'
            : 'east';
      board(ring, direction, p.x + Math.sin(yaw) * 0.28, p.y + 6.6, p.z + Math.cos(yaw) * 0.28, yaw);
      for (const d of [16, 44, 82]) {
        const mark = point(ramp, d),
          ahead = point(ramp, d + 1);
        const rotation = new T.Quaternion().setFromEuler(
          new T.Euler(-Math.atan2(ahead.y - mark.y, 1), PI / 2 - mark.a, 0, 'YXZ'),
        );
        const x = mark.x + Math.sin(mark.a) * 2.78;
        const z = mark.z - Math.cos(mark.a) * 2.78;
        add(lanePaint, x, deckHeight(mark, x, z) + 0.136, z, 1, 1, 1, arrow, rotation, 'flat');
      }
    }
  }
  let language;
  return () => {
    const lang = document.documentElement.lang;
    if (lang === language) return;
    language = lang;
    const index = lang.startsWith('pt') ? 1 : lang === 'ja' ? 2 : 0;
    for (const { map, ring, type, name } of boards.values()) {
      const c = map.image.getContext('2d');
      c.fillStyle = ringColor[ring] ?? ringColor.link;
      c.fillRect(0, 0, 1024, 256);
      c.strokeStyle = '#fff';
      c.lineWidth = 6;
      c.strokeRect(10, 10, 1004, 236);
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillRect(143, 44, 140, 168);
      c.fillStyle = ringColor[ring] ?? ringColor.link;
      c.font = '900 112px system-ui';
      const code = name === 'prison' ? '105' : name && accesses.find((a) => a.name === name)?.code;
      if (code) c.font = '900 68px system-ui';
      c.fillText(ring === 'airfield' ? '✈' : ring === 'shootingClubs' ? '◎' : ring === 'resorts' ? '☂' : ring === 'lake' ? '≈' : code || ring, 213, 123, 126);
      c.fillStyle = 'white';
      c.font = 'bold 77px system-ui';
      const exit = type.startsWith('exit');
      c.fillText(strings[!ringColor[ring] ? ring : exit ? 'offRamp' : 'express'][index], 590, 82, 546);
      const directional = ['north', 'south', 'east', 'west'].includes(type);
      c.font = 'bold 67px system-ui';
      const subtitle =
        ring === 'airfield'
          ? name.toUpperCase()
          : name
            ? strings[name][index]
            : directional
              ? strings[type][index]
              : type === 'advance'
                ? '100 m'
                : strings.access[index];
      c.fillText(subtitle, 590, 177, 515);
      c.lineWidth = 18;
      c.lineJoin = 'round';
      for (const s of [-1, 1]) {
        const X = 512 + s * 431;
        c.beginPath();
        if (exit) {
          const dir = type === 'exitRight' ? 1 : -1;
          c.moveTo(X - 33 * dir, 174);
          c.lineTo(X + 32 * dir, 92);
          c.lineTo(X - 22 * dir, 92);
          c.moveTo(X + 32 * dir, 92);
          c.lineTo(X + 32 * dir, 145);
        } else if (directional) {
          c.moveTo(X, 185);
          c.lineTo(X, 71);
          c.moveTo(X - 34, 111);
          c.lineTo(X, 71);
          c.lineTo(X + 34, 111);
        } else {
          c.moveTo(X - 25 * s, 189);
          c.lineTo(X - 25 * s, 93);
          c.lineTo(X + 30 * s, 93);
          c.moveTo(X + 2 * s, 60);
          c.lineTo(X + 35 * s, 93);
          c.lineTo(X + 2 * s, 126);
        }
        c.stroke();
      }
      map.needsUpdate = true;
    }
  };
}
