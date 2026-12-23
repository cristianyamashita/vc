import { terrain, tokyo, at, airports, cities, rad, distance, bearing, extent, clamp } from './geography.js';
import { ft, kt, indicated, approachSpeed } from './flight.js';
import { guidance } from './avionics.js';

export const heading = (h) => String(((Math.round(h / rad) % 360) + 360) % 360).padStart(3, '0') + '°';
export const nm = (a, b) => (distance(a, b) / 1852).toFixed(1);
const mono = 'ui-monospace, Menlo, Consolas, monospace';
function line(c, x, y, u, v, col, width = 1) {
  c.strokeStyle = col;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
}
function text(c, msg, x, y, size = 12, color = 'white', align = 'center') {
  c.font = '600 ' + size + 'px ' + mono;
  c.textAlign = align;
  c.fillStyle = color;
  c.fillText(msg, x, y);
}
function circle(c, x, y, r, col, w = 1) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.stroke();
}
function path(c, points, color) {
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fill();
}
export function makeChart() {
  const map = document.createElement('canvas');
  map.width = map.height = 1024;
  const c = map.getContext('2d'),
    pixels = c.createImageData(1024, 1024);
  for (let i = 0; i < 1024; i++)
    for (let j = 0; j < 1024; j++) {
      const x = i * 96 - extent,
        z = j * 96 - extent,
        y = terrain(x, z);
      const d = Math.min(41, Math.sqrt(Math.abs(y)) * 1.9),
        v = Math.min(13, Math.max(-11, (terrain(x - 90, z - 90) - y) * 0.58));
      const color = y > 0 ? [52 + d + v, 83 + d + v, 86 + d * 0.72 + v] : [12, 39, 61];
      pixels.data.set([...color, 255], (i + j * 1024) * 4);
    }
  c.putImageData(pixels, 0, 0);
  for (const a of cities) {
    c.fillStyle = '#99b7aa35';
    c.beginPath();
    c.arc(512 + a.x / 96, 512 + a.z / 96, a.size || 30, 0, 2 * Math.PI);
    c.fill();
  }
  return map;
}
export function chart(c, map, s, dest, w, h, full = false) {
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  const scale = full ? Math.min(w, h) / 98304 : Math.min(w, h) / 22600;
  const ox = w / 2 - (full ? 0 : s.x * scale),
    oy = h / 2 - (full ? 0 : s.z * scale);
  const xy = (p) => [ox + p.x * scale, oy + p.z * scale];
  c.fillStyle = '#0b263b';
  c.fillRect(0, 0, w, h);
  c.drawImage(map, ox - extent * scale, oy - extent * scale, extent * 2 * scale, extent * 2 * scale);
  const spacing = scale * (full ? 12000 : 5000);
  for (let x = ox % spacing; x < w; x += spacing) line(c, x, 0, x, h, '#b4ecfa1a');
  for (let y = oy % spacing; y < h; y += spacing) line(c, 0, y, w, y, '#b4ecfa1a');
  const [sx, sy] = xy(s),
    [tx, ty] = xy(dest);
  if (!full) for (const r of [h * 0.31, h * 0.63]) circle(c, sx, sy, r, '#cce6f841');
  for (const city of cities) {
    const [x, y] = xy(city);
    if (
      x < 26 ||
      x > w - 26 ||
      y < 12 ||
      y > h - 5 ||
      (['Santa Clara', 'Sunnyvale', 'San José', 'Palo Alto', 'Hayward'].includes(city.name) && full)
    )
      continue;
    if (
      (full &&
        (tokyo
          ? ['Tokyo', 'Yokohama', 'Chiba', 'Kashiwa', 'Saitama', 'Kisarazu', 'Yokosuka'].includes(city.name)
          : city.size >= 10)) ||
      (!full && Math.hypot(x - sx, y - sy) > 21)
    )
      text(c, city.name, x, y, full ? 10 : 9, '#c6d7d9d9');
  }
  c.setLineDash([5, 4]);
  line(c, sx, sy, tx, ty, '#ffcd4e', 2);
  c.setLineDash([]);
  line(c, tx, ty, ...xy(at(dest, -5200)), '#73f6cf', 2);
  for (const a of airports) {
    const [x, y] = xy(a);
    if (!full && Math.hypot(x - sx, y - sy) < 17) continue;
    const active = a.code === dest.code,
      color = active ? '#ffd151' : '#addefc';
    const r = active ? 8 : 6;
    circle(c, x, y, r, color, 1.5);
    c.fillStyle = '#132c3c';
    c.fill();
    const ref = a.strips[0],
      dx = Math.sin(ref.h) * r * 0.68,
      dy = -Math.cos(ref.h) * r * 0.68;
    line(c, x + dx, y + dy, x - dx, y - dy, color, 2.8);
    const left = ['NUQ', 'SQL', 'HAF', 'CA35', 'RJTF'].includes(a.code);
    text(c, a.code, x + (left ? -11 : 11), y + 4, full ? 12 : 10, color, left ? 'right' : 'left');
  }
  c.translate(sx, sy);
  c.rotate(s.h);
  c.shadowColor = '#06151f';
  c.shadowBlur = 3;
  path(
    c,
    [
      [0, -14],
      [2, -11],
      [2, -4],
      [12, 3],
      [12, 5],
      [2, 3],
      [1, 9],
      [5, 12],
      [5, 13],
      [0, 12],
      [-5, 13],
      [-5, 12],
      [-1, 9],
      [-2, 3],
      [-12, 5],
      [-12, 3],
      [-2, -4],
      [-2, -11],
    ],
    '#ffd052',
  );
  c.restore();
  text(c, 'N', w - 14, 20, 11);
  line(c, w - 14, 24, w - 14, 32, 'white', 1.5);
}
export function hud(canvas, s, dest, cabin, t) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    dpr = Math.min(2, devicePixelRatio);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  if (!cabin) {
    c.save();
    c.shadowColor = '#061b2dbb';
    c.shadowBlur = 3;
    c.shadowOffsetY = 1;
    const range = Math.min(w * 0.3, 222),
      scale = range / 36;
    c.translate(w / 2, 0);
    const hdg = s.h / rad,
      nav = ((bearing(s, dest) / rad - hdg + 540) % 360) - 180;
    for (let a = Math.ceil((hdg - 36) / 2) * 2; a <= hdg + 36; a += 2) {
      const x = (a - hdg) * scale,
        deg = (a + 720) % 360;
      c.globalAlpha = clamp((range - Math.abs(x)) / 34, 0, 1);
      line(c, x, 10, x, a % 10 === 0 ? 23 : 16, '#fff', a % 10 === 0 ? 1.8 : 1.2);
      if (a % 10 === 0 && Math.abs(x) > 35)
        text(c, { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[deg] || String(deg).padStart(3, '0'), x, 37, 12);
    }
    c.globalAlpha = 1;
    path(
      c,
      [
        [-5, 7],
        [5, 7],
        [0, 15],
      ],
      '#ffd054',
    );
    c.fillStyle = '#0b2034db';
    c.beginPath();
    c.roundRect(-32, 19, 64, 27, 6);
    c.fill();
    text(c, heading(s.h), 1, 38, 17, '#ffd567');
    if (Math.abs(nav) < 35)
      path(
        c,
        [
          [nav * scale - 4, 5],
          [nav * scale, 11],
          [nav * scale + 4, 5],
        ],
        '#62ffe8',
      );
    c.restore();
  }
  const { cross, targetY, inbound } = guidance(s, dest);
  if (s.final && !s.fail && s.y - dest.y - s.a.gearY > 5) {
    // Both values use the units and reference altitude of the adjacent tapes.
    const top = cabin
      ? w < 600
        ? Math.min(103, h * 0.205)
        : Math.min(61, h * 0.17)
      : h * 0.445 - Math.min(95, h * 0.15) - 48;
    function target(side, goal, actual, tolerance, unit, increase, decrease) {
      const delta = goal - actual;
      const key = Math.abs(delta) <= tolerance ? '' : delta > 0 ? increase : decrease;
      const label = (key ? key + ' ' : '') + t('aim') + ' ' + Math.round(goal) + (cabin ? ' ' + unit : '');
      const width = cabin ? 126 : 96;
      const x = side === 1 ? w - width - 10 : 10;
      c.fillStyle = '#0b1c2fea';
      c.beginPath();
      c.roundRect(x, top, width, 23, 5);
      c.fill();
      text(c, label, x + width / 2, top + 16, 12, key ? '#ffca51' : '#74f5d7');
    }
    const touch = matchMedia('(pointer: coarse)').matches;
    target(
      -1,
      indicated(s, approachSpeed(s)) * kt,
      indicated(s) * kt,
      4,
      'KT',
      touch ? '+' : 'W',
      touch ? '−' : 'S',
    );
    target(1, targetY * ft, s.y * ft, 12, 'FT', '↑', '↓');
  }
  if (!cabin) {
    function tape(side, value, interval, label, unit) {
      c.save();
      c.translate(side === 1 ? w - 14 : 14, h * 0.445);
      const height = Math.min(95, h * 0.15),
        wid = w < 600 ? 65 : 82;
      const dx = side === 1 ? -1 : 1;
      c.shadowColor = '#051326bb';
      c.shadowBlur = 3;
      c.shadowOffsetY = 1;
      for (let i = -5; i <= 6; i++) {
        const v = Math.floor(value / interval) * interval + i * interval;
        const y = ((value - v) / interval) * height * 0.31;
        if (v < 0 || Math.abs(y) > height || Math.abs(y) < 23) continue;
        c.globalAlpha = clamp((height - Math.abs(y)) / 36, 0, 1);
        line(c, dx * (wid - 1), y, dx * (wid - 12), y, 'white', 1.6);
        text(c, v, dx * (wid - 20), y + 4, 11, 'white', side === 1 ? 'left' : 'right');
        line(c, dx * (wid - 1), y + height * 0.155, dx * (wid - 6), y + height * 0.155, 'white');
      }
      c.globalAlpha = 1;
      path(
        c,
        [
          [0, -19],
          [dx * (wid - 5), -19],
          [dx * (wid + 5), 0],
          [dx * (wid - 5), 19],
          [0, 19],
        ],
        '#0b1c2fea',
      );
      text(c, Math.round(value), dx * (wid - 4) * 0.5, 7, w < 600 ? 18 : 22, '#ffffff');
      text(c, label + ' · ' + unit, dx * wid * 0.5, -height - 6, 11);
      c.restore();
    }
    tape(-1, indicated(s) * kt, 10, 'IAS', 'KT');
    tape(1, s.y * ft, 100, 'ALT', 'FT');
  }
  if (inbound && (!cabin || s.mode === 'easy')) {
    const y = h * (cabin ? 0.356 : 0.43);
    c.save();
    c.translate(w / 2, y);
    c.shadowBlur = 4;
    c.shadowColor = '#000';
    for (let i = -2; i <= 2; i++) {
      circle(c, i * 14, 32, 2, '#ffffffba');
      circle(c, -38, i * 14, 2, '#ffffffba');
    }
    const x = clamp(-cross / 4, -33, 33),
      v = clamp((s.y - targetY) / 2, -33, 33);
    line(c, x, 24, x, 40, '#ff8bf1', 3);
    line(c, -46, v, -30, v, '#ff8bf1', 3);
    c.restore();
  }
}
