import { airports, at, clamp, distance, extent, rad, wrap } from './geography.js';
import { ft, kt } from './flight.js';
import { heading } from './instruments.js';

// Instrument faces are texture maps on the flight deck, in local face coordinates.
const white = '#f5faff',
  black = '#050910',
  cyan = '#65e4ff',
  lime = '#69ffa2',
  amber = '#ffcc58',
  violet = '#ff83fc',
  red = '#ff5758',
  grey = '#94a7b7';
const tau = Math.PI * 2;
const round = Math.round;
export const digits = (h) => heading(h).slice(0, 3);
export function label(c, value, x, y, size, color = white, align = 'center', max = 2000, font = 'mono') {
  c.textAlign = align;
  c.fillStyle = color;
  c.font =
    font === 'mono'
      ? 'bold ' + size + 'px Menlo,Consolas,"Liberation Mono",monospace'
      : '600 ' + size + 'px Arial,sans-serif';
  c.textBaseline = 'middle';
  c.fillText(String(value), x, y, max);
}
export function rect(c, x, y, w, h, color, r = 0) {
  c.fillStyle = color;
  if (!r) {
    c.fillRect(x, y, w, h);
    return;
  }
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
export function line(c, x, y, X, Y, color, width = 1.5) {
  c.beginPath();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.stroke();
}
// Segmented lamps on the flight control unit. Each stroke has two tapered
// ends and remains faintly visible when unlit.
export function segments(c, value, width, color) {
  const text = String(value),
    count = text.length;
  const mask = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
  c.save();
  c.translate((width - count * 15) / 2 + 7.5, 13.5);
  c.transform(1, 0, -0.065, 1, 0, 0);
  for (const digit of text) {
    const row = mask[Number(digit)];
    const stroke = (bit, x, y, rotated = false) => {
      c.save();
      c.translate(x, y);
      if (rotated) c.rotate(Math.PI / 2);
      const on = row & (1 << bit);
      if (on) {
        c.shadowColor = color;
        c.shadowBlur = 2.4;
      }
      poly(c, on ? color : '#372d1e', -4.6, 0, -3.5, -1.5, 3.5, -1.5, 4.6, 0, 3.5, 1.5, -3.5, 1.5);
      c.restore();
    };
    stroke(0, 0, -10);
    stroke(1, 5, -5, true);
    stroke(2, 5, 5, true);
    stroke(3, 0, 10);
    stroke(4, -5, 5, true);
    stroke(5, -5, -5, true);
    stroke(6, 0, 0);
    c.translate(15, 0);
  }
  c.restore();
}
export function arc(c, x, y, r, color, width = 1.5, from = 0, to = tau) {
  c.beginPath();
  c.arc(x, y, r, from, to);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
export function poly(c, color, ...coords) {
  c.beginPath();
  for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function clip(c, x, y, w, h, r = 0) {
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.clip();
}
function vertical(c, y, h, start, end) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, start);
  g.addColorStop(1, end);
  return g;
}

function attitude(c, d, r, roundFace = false, synthetic = null, velocity = false) {
  // The world rolls opposite the aircraft. Positive pitch moves the horizon down.
  c.save();
  c.rotate(-d.bank);
  const ppd = r / 23;
  const shift = (d.pitch / rad) * ppd;
  const y = clamp(shift, -r * 2, r * 2);
  rect(c, -3 * r, -3 * r, 6 * r, 3 * r + y, vertical(c, y - r, r, '#1061ac', '#42b3ed'));
  rect(c, -3 * r, y, 6 * r, 3 * r - y, vertical(c, y, r, '#ab6436', '#613518'));
  if (synthetic) synthetic(c, d, y);
  line(c, -2 * r, y, r * 2, y, white, 2);
  for (let angle = -80; angle <= 80; angle += 2.5) {
    if (!angle) continue;
    const v = shift - angle * ppd;
    if (Math.abs(v) > r * 0.83) continue;
    const long = angle % 10 === 0;
    const span = (long ? 0.29 : angle % 5 === 0 ? 0.145 : 0.067) * r;
    line(c, -span, v, span, v, white, long ? 1.9 : 1.2);
    if (long)
      for (const side of [-1, 1]) {
        label(c, Math.abs(angle), side * (span + r * 0.15), v, r * 0.144);
        line(c, side * span, v, side * span, v + Math.sign(angle) * r * 0.05, white, 1.3);
      }
  }
  // Where the aircraft is actually moving, including crosswind drift.
  if (velocity && !d.s.ground && d.gs > 5) {
    const x = clamp((wrap(d.track - d.h) / rad) * ppd, -r * 0.73, r * 0.73);
    const v = clamp(shift - (Math.atan2(d.s.vs, d.s.gs) / rad) * ppd, -r * 0.62, r * 0.8);
    for (const [color, width] of [
      [black, 4],
      [lime, 2],
    ]) {
      arc(c, x, v, 6, color, width);
      line(c, x - 14, v, x - 6, v, color, width);
      line(c, x + 6, v, x + 14, v, color, width);
      line(c, x, v - 6, x, v - 11, color, width);
    }
  }
  poly(c, white, 0, -r * 0.95, -r * 0.055, -r * 0.834, r * 0.055, -r * 0.834);
  c.restore();
  for (const angle of [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60]) {
    c.save();
    c.rotate(angle * rad);
    line(c, 0, -r * 0.985, 0, -r * (angle % 30 === 0 ? 0.865 : 0.914), white, angle % 30 === 0 ? 2.4 : 1.5);
    c.restore();
  }
  if (!roundFace) {
    poly(c, amber, 0, -r * 0.98, -r * 0.062, -r * 1.09, r * 0.062, -r * 1.09);
    const slip = (d.yaw || 0) * r * 0.185;
    rect(c, slip - r * 0.086, -r * 0.8, r * 0.172, r * 0.038, white, 1);
  }
  if (d.s.ap || d.s.final) {
    const roll = clamp(
      (d.s.ap?.dest ? wrap(d.trackTo - d.h) : d.s.ap ? wrap(d.s.ap.h - d.h) : 0) - d.bank,
      -0.52,
      0.52,
    );
    const climb = d.s.final ? -d.approach.gs : clamp((d.selected.altitude - d.alt) / 380, -1, 1);
    line(c, roll * r, -r * 0.5, roll * r, r * 0.5, violet, 2.8);
    if (!d.s.manualPitch || !d.s.final)
      line(c, -r * 0.52, -climb * r * 0.46, r * 0.52, -climb * r * 0.46, violet, 2.8);
  }
  for (const side of [-1, 1]) {
    const x = side * r * 0.235;
    for (const [color, w] of [
      [black, 7],
      [amber, 3.7],
    ]) {
      line(c, x, 0, side * r * 0.71, 0, color, w);
      line(c, x, -w / 2, x, r * 0.114, color, w);
    }
  }
  rect(c, -4, -4, 8, 8, black);
  rect(c, -2.3, -2.3, 4.6, 4.6, amber);
}

function tape(c, d, side, style) {
  const speed = side < 0,
    value = speed ? d.ias : d.alt;
  const step = speed ? 10 : 100,
    target = speed ? d.selected.speed : d.selected.altitude;
  const w = speed ? 56 : 68;
  c.save();
  c.translate(speed ? 3 : 231, 121);
  const edge = speed ? w : 0,
    toward = speed ? -1 : 1;
  clip(c, 0, -89, w, 178);
  rect(c, 0, -89, w, 178, style === 'airbus' ? '#44505a' : '#263749df');
  const rate = 31 / step;
  for (let n = Math.floor(value / step) - 3; n <= Math.ceil(value / step) + 3; n++) {
    const y = (value - n * step) * rate;
    if (speed && n < 0) continue;
    line(c, edge, y, edge + 9 * toward, y, white, 1.5);
    label(c, n * step, edge + toward * 12, y, 15.5, white, speed ? 'right' : 'left', w - 13);
    for (let k = 1; k < (speed ? 2 : 5); k++) {
      const sub = y - (k * 31) / (speed ? 2 : 5);
      line(c, edge, sub, edge + 4 * toward, sub, white, 1);
    }
  }
  if (speed) {
    const lo = (value - d.stall) * rate,
      hi = (value - d.a.max * kt) * rate;
    if (!d.s.ground) {
      rect(c, w - 4, lo, 4, 300, red);
      rect(c, w - 4, lo - d.stall * 0.15 * rate, 4, d.stall * 0.15 * rate, amber);
    }
    rect(c, w - 4, hi - 400, 4, 400, red);
    if (d.s.flaps > 0 && !d.s.ground)
      line(c, w - 15, (value - d.vRef) * rate, w, (value - d.vRef) * rate, lime, 3);
  }
  const explicit = d.s.ap || d.s.selected?.[speed ? 'speed' : 'altitude'] != null;
  if (explicit || d.s.final) {
    const goal = d.s.final && !explicit ? (speed ? d.vRef : d.approach.targetY * ft) : target;
    const y = clamp((value - goal) * rate, -82, 82);
    poly(c, cyan, edge, y, edge + 8 * toward, y - 7, edge + 8 * toward, y + 7);
  }
  c.restore();
  const color = style === 'airbus' ? lime : white;
  rect(c, -1, -13, w + 2, 26, black, 2);
  c.strokeStyle = style === 'airbus' ? amber : white;
  c.lineWidth = 1.6;
  c.strokeRect(-0.5, -13, w + 1, 26);
  label(c, round(value), w * 0.5, 1, 21, color, 'center', w - 2);
  c.restore();
}

function pathDeviation(c, d) {
  if (!d.approach.inbound) return;
  for (let k = -2; k <= 2; k++) {
    arc(c, 146 + 29 * k, 205, 2.7, white, 1.3);
    arc(c, 220, 121 + 28 * k, 2.7, white, 1.3);
  }
  const x = 146 + 58 * d.approach.loc,
    y = 121 + 56 * d.approach.gs;
  poly(c, violet, x, 198, x + 5, 205, x, 212, x - 5, 205);
  poly(c, violet, 212, y, 220, y - 5, 228, y, 220, y + 5);
}

function compassBand(c, d) {
  clip(c, 54, 221, 199, 48);
  rect(c, 52, 221, 201, 48, '#293644');
  const hdg = d.h / rad;
  for (let k = 5 * Math.floor((hdg - 34) / 5); k <= hdg + 33; k += 5) {
    const x = 151 + 3.23 * (k - hdg);
    line(c, x, 222, x, k % 10 ? 228 : 233, white, 1.5);
    if (k % 10 === 0) label(c, ((k + 720) % 360) / 10, x, 242, 14);
  }
  const course = clamp(wrap((d.selected.nav ? d.trackTo : d.selected.h) - d.h) / rad, -30, 30);
  const cx = 151 + course * 3.23;
  poly(c, d.selected.nav ? violet : cyan, cx - 5, 225, cx, 231, cx + 5, 225, cx, 219);
  poly(c, amber, 151, 236, 145, 222, 157, 222);
  rect(c, 123, 236, 56, 31, black, 3);
  label(c, heading(d.h), 151, 252, 20, lime);
  c.restore();
}

export function primary(c, d, deck, synthetic) {
  const { s } = d;
  const glass = deck.vision;
  rect(c, 0, 0, 320, 270, black);
  clip(c, glass ? 0 : 59, 27, glass ? 320 : 172, 190, glass ? 0 : deck.family === 'airbus' ? 45 : 16);
  c.translate(145, 121);
  attitude(c, d, 83, false, synthetic, glass);
  c.restore();
  if (d.agl < 2500) {
    rect(c, 123, 174, 45, 20, '#142025cc', 2);
    label(c, round(d.agl), 145, 184, 16, d.agl < 100 && !s.ground ? amber : lime);
  }
  const tracked = s.ap || s.final;
  const mode = s.ap ? (s.ap.dest ? 'GPS' : 'HDG') : s.final ? 'LOC' : s.ground ? 'GND' : 'HDG';
  const vert = s.ap
    ? Math.abs(d.selected.altitude - d.alt) < 50
      ? 'ALT'
      : d.selected.altitude > d.alt
        ? 'CLB'
        : 'DES'
    : s.final && !s.manualPitch
      ? 'G/S'
      : 'PITCH';
  rect(c, 0, 0, 320, 26, '#0b1119');
  const autoSpeed = s.ap || (s.final && !s.manualPower);
  label(c, autoSpeed ? 'SPD' : 'THR', 32, 13, 15, autoSpeed ? lime : white);
  label(c, mode, 104, 13, 15, tracked ? lime : white);
  label(c, vert, 181, 13, 15, s.ap || (s.final && !s.manualPitch) ? lime : white);
  label(
    c,
    s.ap
      ? deck.family === 'airbus'
        ? 'AP 1'
        : deck.family === 'boeing'
          ? 'CMD'
          : 'AP'
      : s.final
        ? 'FD'
        : synthetic
          ? 'SVT'
          : 'MAN',
    270,
    13,
    16,
    s.ap ? lime : synthetic ? cyan : white,
  );
  for (const x of [65, 143, 225]) line(c, x, 2, x, 23, grey, 1);
  tape(c, d, -1, deck.family);
  tape(c, d, 1, deck.family);
  pathDeviation(c, d);
  rect(c, 303, 35, 16, 173, '#23333b');
  for (let k = -3; k <= 3; k++) line(c, 304, 121 + k * 25, k ? 310 : 317, 121 + k * 25, white, 1.4);
  line(c, 318, 121, 303, 121 - clamp(d.vs / 40, -84, 84), Math.abs(d.vs) > 4000 ? amber : lime, 3.2);
  compassBand(c, d);
  label(c, 'IAS', 26, 232, 13, cyan);
  label(c, 'KT', 26, 252, 14, white);
  label(c, 'V/S', 286, 232, 13, cyan);
  label(
    c,
    (d.vs >= 0 ? '+' : '') + round(d.vs / 10) * 10,
    286,
    252,
    15,
    Math.abs(d.vs) > 4000 ? amber : lime,
    'center',
    63,
  );
  if (s.warning && ['stall', 'fast', 'pull', 'empty'].includes(s.warning)) {
    rect(c, 81, 46, 130, 25, '#971a19');
    label(c, { stall: 'STALL', fast: 'SPD', pull: 'PULL UP', empty: 'FUEL' }[s.warning], 146, 60, 18);
  }
}

// Heading-up display. The terrain texture, runways, route and airport positions
// all use the active region's projected coordinates, in metres.
export function navigation(c, d, map, settings, aspect) {
  const { s, dest, h } = d;
  const { range, rose } = settings;
  const cy = rose ? 137 : 207;
  const radius = rose ? 86 : 154;
  const scale = radius / (range * 1852);
  // An NM has the same length along either axis even on a wide MFD.
  const correction = 320 / (270 * aspect);
  const edge = 160 - 160 / correction;
  const project = (p) => {
    const dx = (p.x - s.x) * scale,
      dz = (p.z - s.z) * scale;
    return [160 + Math.cos(h) * dx + Math.sin(h) * dz, cy - Math.sin(h) * dx + Math.cos(h) * dz];
  };
  rect(c, 0, 0, 320, 270, '#040810');
  clip(c, 0, 29, 320, 211);
  c.save();
  c.translate(160, 0);
  c.scale(correction, 1);
  c.translate(-160, 0);
  if (settings.terrain) {
    c.save();
    c.translate(160, cy);
    c.rotate(-h);
    c.globalAlpha = 0.84;
    c.drawImage(
      map,
      (-extent - s.x) * scale,
      (-extent - s.z) * scale,
      2 * extent * scale,
      2 * extent * scale,
    );
    c.restore();
  }
  for (const frac of rose ? [0.5] : [1 / 3, 2 / 3]) {
    const r = frac * radius;
    arc(c, 160, cy, r, '#b6d4de99', 1, rose ? 0 : Math.PI, tau);
    label(c, Number((range * frac).toFixed(1)), 160 - r * 0.84, cy - r * 0.54, 12.5, cyan);
  }
  for (const airport of airports) {
    if (airport.code === dest.code || distance(s, airport) < 500) continue;
    const [x, y] = project(airport);
    const distanceToSymbol = Math.hypot(x - 160, y - cy);
    if (
      x < edge + 18 ||
      x > 302 - edge ||
      y < 67 ||
      y > 221 ||
      distanceToSymbol < 22 ||
      (rose && Math.abs(distanceToSymbol - radius) < 21)
    )
      continue;
    arc(c, x, y, 4, cyan, 1.5);
    line(c, x, y - 7, x, y + 7, cyan, 1);
    line(c, x - 7, y, x + 7, y, cyan, 1);
    label(c, airport.code, x, y + 15, 12.5, cyan);
  }
  const [x, y] = project(dest);
  c.setLineDash([5, 4]);
  line(c, x, y, ...project(at(dest, -5600)), lime, 1.9);
  c.setLineDash([]);
  line(c, 160, cy, x, y, violet, 2.7);
  for (const r of airports.find((a) => a.code === dest.code).strips) {
    const [sx, sy] = project(r),
      [ex, ey] = project(at(r, r.length));
    line(c, sx, sy, ex, ey, white, clamp(scale * r.width, 2, 7));
  }
  if (y > 49 && y < 223 && x > edge && x < 320 - edge) {
    poly(c, violet, x - 7, y, x, y - 7, x + 7, y, x, y + 7);
    const tx = rose ? (x < 160 ? edge + 33 : 287 - edge) : clamp(x + 34, edge + 35, 282 - edge),
      ty = clamp(y - 13, tx < 68 ? 99 : 65, 210);
    if (rose) line(c, x, y, tx, ty, '#ff83fc88', 1);
    rect(c, tx - 31, ty - 9, 62, 18, '#041620cf', 2);
    label(c, dest.code, tx, ty, 14, violet);
  }
  c.save();
  c.translate(160, cy);
  if (rose) arc(c, 0, 0, radius - 10, '#09131ca1', 23);
  arc(c, 0, 0, radius, white, 1.8, rose ? 0 : Math.PI, tau);
  for (let n = 0; n < 360; n += 5) {
    const angle = wrap(n * rad - h);
    if (!rose && Math.abs(angle) > 1.345) continue;
    const major = n % (rose ? 30 : 10) === 0;
    c.save();
    c.rotate(angle);
    line(c, 0, -radius, 0, -radius + (major ? 9 : 5), white, major ? 1.85 : 1.3);
    if (major && (rose || Math.abs(angle) > 0.13))
      label(
        c,
        { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[n] || n / 10,
        0,
        rose ? -radius + 17 : -radius - 11,
        14,
      );
    c.restore();
  }
  // Actual track, GPS bearing and selected heading use the same heading-up
  // projection as the runway. In rose mode bearings remain visible aft.
  c.save();
  c.rotate(wrap(d.track - h));
  line(c, 0, 0, 0, -radius, '#e7f7ffb0', 1.2);
  poly(c, lime, -5, -radius + 4, 0, -radius - 2, 5, -radius + 4, 0, -radius + 10);
  c.restore();
  if (!d.selected.nav) {
    c.save();
    c.rotate(wrap(d.selected.h - h));
    poly(
      c,
      cyan,
      -8,
      -radius,
      -8,
      -radius + 9,
      -4,
      -radius + 9,
      0,
      -radius + 5,
      4,
      -radius + 9,
      8,
      -radius + 9,
      8,
      -radius,
    );
    c.restore();
  }
  c.save();
  c.rotate(wrap(d.trackTo - h));
  poly(c, violet, -6, -radius + 12, 0, -radius + 1, 6, -radius + 12);
  c.restore();
  if (rose) c.scale(0.8, 0.8);
  c.translate(-160, -207);
  poly(
    c,
    amber,
    160,
    188,
    163,
    193,
    163,
    201,
    176,
    209,
    176,
    212,
    163,
    208,
    162,
    217,
    168,
    221,
    168,
    223,
    160,
    221,
    152,
    223,
    152,
    221,
    158,
    217,
    157,
    208,
    144,
    212,
    144,
    209,
    157,
    201,
    157,
    193,
  );
  c.restore();
  c.restore();
  rect(c, 130, 29, 60, 23, black, 2);
  label(c, heading(h), 160, 41, 18, lime);
  c.restore();
  rect(c, 0, 0, 320, 29, '#081119');
  label(c, dest.code + ' ' + dest.id, 7, 15, 16, violet, 'left');
  label(c, heading(d.trackTo), 156, 15, 15, cyan);
  label(c, d.range.toFixed(1) + ' NM', 313, 15, 16, lime, 'right');
  rect(c, 0, 240, 320, 30, '#081119');
  label(c, 'GS ' + round(d.gs), 7, 255, 16, white, 'left');
  label(c, 'TAS ' + round(d.tas), 137, 255, 15, white);
  label(c, 'RNG ' + range, 312, 255, 15, cyan, 'right');
  rect(c, 1, 31, 76, 23, '#07141bbd', 3);
  label(c, digits(d.windFrom) + '/' + round(d.windSpeed), 39, 43, 15, white);
  c.save();
  c.translate(27, 74);
  c.rotate(d.windFrom - h);
  line(c, 0, -11, 0, 10, white, 2);
  poly(c, white, 0, 13, -5, 4, 5, 4);
  c.restore();
  if (d.eta !== null) {
    rect(c, 241, 31, 78, 23, '#07141bbd', 3);
    label(c, 'ETE ' + d.eta, 280, 43, 14, lime, 'center', 75);
  }
}

function engineArc(c, x, y, r, p, bug, boeing) {
  const start = 2.93,
    end = 6.81;
  const angle = start + (end - start) * clamp(p, 0, 1);
  arc(c, x, y, r, '#45586a', 5, start, end);
  const pointer = boeing ? white : lime;
  arc(c, x, y, r, pointer, 3, start, angle);
  arc(c, x, y, r, amber, 4, end - 0.23, end - 0.05);
  arc(c, x, y, r, red, 5, end - 0.05, end);
  for (let k = 0; k <= 10; k++) {
    const a = start + ((end - start) * k) / 10;
    const length = k % 5 === 0 ? 7 : 3.5;
    line(
      c,
      x + (r - length) * Math.cos(a),
      y + (r - length) * Math.sin(a),
      x + r * Math.cos(a),
      y + r * Math.sin(a),
      white,
      1.5,
    );
  }
  line(c, x, y, x + r * Math.cos(angle), y + r * Math.sin(angle), pointer, 2.5);
  if (bug != null) {
    const a = start + (end - start) * clamp(bug, 0, 1);
    arc(c, x, y, r + 5, cyan, 5, a - 0.06, a + 0.06);
  }
  rect(c, x - r * 0.83, y + 6, r * 1.66, 22, black);
  if (boeing) {
    c.strokeStyle = grey;
    c.lineWidth = 1;
    c.strokeRect(x - r * 0.88, y + 5, r * 1.76, 24);
  }
  label(c, (p * 100).toFixed(1), x, y + 17, r > 34 ? 19 : 16, pointer, 'center', r * 1.65);
}

export function engines(c, d, deck) {
  const { s, a } = d;
  const n = a.engines;
  // Piston singles use separate round tachometers and fuel indicators.
  const type = a.prop ? 'TQ %' : 'N1 %';
  rect(c, 0, 0, 320, 270, black);
  const alert = d.fuel < 0.1;
  const ecam = deck.family === 'airbus';
  label(c, type, 9, 14, 15, white, 'left');
  label(c, ecam ? 'ECAM' : a.prop ? 'PROP' : a.name.includes('737') ? 'ENG' : 'EICAS', 152, 14, 14, grey);
  label(
    c,
    s.linked ? 'THR ' + round(d.throttle * 100) + '%' : 'SPLIT',
    311,
    14,
    15,
    s.linked ? cyan : amber,
    'right',
  );
  const width = 284 / n;
  for (let i = 0; i < n; i++) {
    const x = 18 + width * (i + 0.5);
    const e = d.engines[i];
    engineArc(
      c,
      x,
      73,
      n === 4 ? 28 : 39,
      a.prop ? e.power : e.n1 / 100,
      a.prop ? e.throttle : 0.2 + 0.8 * Math.sqrt(e.throttle),
      deck.family === 'boeing',
    );
    label(c, i + 1, x, n === 4 ? 32 : 25, 12, grey);
    label(c, round(e.flow), x, 119, 16, lime);
  }
  label(c, 'FF KG/H', 160, n === 4 ? 137 : 119, n === 4 ? 13 : 14, white);
  if (a.prop) {
    label(c, 'RPM', 160, 139, 14, white);
    for (let i = 0; i < n; i++) label(c, round(d.engines[i].rpm), 18 + width * (i + 0.5), 139, 16, lime);
  }
  line(c, 6, 149, 314, 149, grey, 1);
  label(c, ecam ? 'FOB' : 'FUEL', 9, 168, 15, white, 'left');
  label(c, round(s.fuel) + ' KG', 305, 168, 18, alert ? amber : lime, 'right');
  const pct = round(d.fuel * 100);
  rect(c, 65, 163, 70, 10, '#293543');
  rect(c, 65, 163, 70 * d.fuel, 10, alert ? amber : lime);
  label(c, pct + '%', 163, 169, 14, alert ? amber : lime);
  const labelValue = (x, y, k, v, col = lime) => {
    label(c, k, x, y, 14, white, 'left');
    label(c, v, x + 139, y, 16, col, 'right');
  };
  labelValue(9, 197, 'FLAPS', s.flaps);
  labelValue(169, 197, 'GEAR', a.fixed ? 'FIX' : d.gear, d.gear === '↕' ? amber : lime);
  labelValue(9, 224, 'TRIM', s.trim.toFixed(1) + '°');
  labelValue(169, 224, 'G', s.gLoad.toFixed(2));
  labelValue(9, 251, 'GW', round(d.weight));
  if (s.airbrake > 0.005) {
    const text = a.prop ? 'PROP DRG' : s.ground ? 'GND SPLR' : 'SPD BRK';
    labelValue(169, 251, text, round(100 * s.airbrake) + '%', amber);
  } else if (s.wheelBrake) labelValue(169, 251, 'BRAKES', 'ON', amber);
  else labelValue(169, 251, 'LDG LT', s.lights ? 'ON' : 'OFF', s.lights ? lime : grey);
}

export function standby(c, d) {
  rect(c, 0, 0, 160, 158, black);
  clip(c, 8, 8, 144, 120, 24);
  c.translate(80, 69);
  attitude(c, d, 63, true);
  c.restore();
  rect(c, 0, 56, 42, 26, black);
  rect(c, 111, 56, 49, 26, black);
  label(c, round(d.ias), 22, 69, 17, white, 'center', 39);
  label(c, round(d.alt), 135, 69, 17, white, 'center', 46);
  label(c, heading(d.h), 80, 142, 18, lime);
}

// Round instruments use a 180-unit dial. The gyro card turns independently of
// the fixed lubber line and the altimeter hands have a 10:1 gear ratio.
function ticks(c, max, steps, major, offset, travel, format = (x) => round(x)) {
  for (let i = 0; i <= steps; i++) {
    if (i === steps && travel >= tau - 0.001) break;
    const a = offset + (travel * i) / steps;
    c.save();
    c.rotate(a);
    const k = i % major === 0;
    line(c, 0, -81, 0, k ? -68 : -75, white, k ? 2.8 : 1.55);
    c.restore();
    if (k)
      label(
        c,
        format((i * max) / steps),
        Math.sin(a) * 55,
        -Math.cos(a) * 55,
        16,
        white,
        'center',
        35,
        'sans',
      );
  }
}
export function dial(c, d, kind, move) {
  rect(c, 0, 0, 180, 180, '#0c1016');
  c.save();
  c.translate(90, 90);
  const start = -2.38,
    span = 4.76;
  if (kind === 'att') {
    c.save();
    c.beginPath();
    c.arc(0, 0, 84, 0, tau);
    c.clip();
    attitude(c, d, 79, true);
    c.restore();
    poly(c, amber, 0, -73, -6, -85, 6, -85);
  } else if (kind === 'clock') {
    ticks(c, 60, 60, 5, 0, tau, (n) => (n === 0 ? '60' : n));
    label(c, 'CHRONO', 0, -25, 14);
    const elapsed = Math.floor(d.s.time);
    label(c, Math.floor(elapsed / 60) + ':' + String(elapsed % 60).padStart(2, '0'), 0, 28, 20, amber);
    move((d.s.time * tau) / 60);
  } else if (kind === 'hdg') {
    c.save();
    c.rotate(-d.h);
    ticks(c, 360, 72, 6, 0, tau, (n) => ({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' })[n] || n / 10);
    c.rotate(d.trackTo);
    poly(c, violet, -8, -67, 0, -81, 8, -67);
    line(c, 0, -70, 0, 65, violet, 2.3);
    c.restore();
    poly(c, amber, -7, -84, 7, -84, 0, -75);
    poly(
      c,
      white,
      0,
      -30,
      4,
      -23,
      4,
      -7,
      31,
      1,
      31,
      6,
      4,
      3,
      3,
      19,
      13,
      24,
      13,
      27,
      0,
      24,
      -13,
      27,
      -13,
      24,
      -3,
      19,
      -4,
      3,
      -31,
      6,
      -31,
      1,
      -4,
      -7,
      -4,
      -23,
    );
    rect(c, -27, 32, 54, 22, black);
    label(c, digits(d.h), 0, 43, 17, lime);
  } else if (kind === 'turn') {
    label(c, 'TURN', 0, -50, 13, white);
    label(c, '2 MIN', 0, 59, 12, white);
    for (const side of [-1, 1]) {
      label(c, side === 1 ? 'R' : 'L', side * 62, 41, 16);
      line(c, side * 63, 0, side * 81, 0, white, 4);
      line(c, side * 61, 22, side * 78, 28, white, 4);
    }
    c.save();
    c.rotate(clamp(d.turn / (3 * rad), -1.75, 1.75) * 0.345);
    poly(c, white, -60, 2, -60, -3, -8, -5, 0, -12, 8, -5, 60, -3, 60, 2, 9, 4, 0, 11, -9, 4);
    line(c, 0, 0, 0, -24, white, 4);
    line(c, -13, -20, 13, -20, white, 3);
    c.restore();
    arc(c, 0, -80, 119, '#f5f3e8', 14, 1.25, 1.89);
    for (const side of [-1, 1]) line(c, side * 10, 30, side * 10, 47, '#252934', 2);
    arc(c, -d.yaw * 25, 38, 6, '#000', 1.4);
    c.fillStyle = '#17222b';
    c.fill();
  } else if (kind === 'vsi') {
    for (let i = -20; i <= 20; i++) {
      const a = -Math.PI / 2 + i * rad * 8;
      c.save();
      c.rotate(a);
      line(c, 0, -81, 0, i % 5 === 0 ? -68 : -74, white, i % 5 === 0 ? 3 : 1.6);
      c.restore();
      if (i % 5 === 0) label(c, Math.abs(i), Math.sin(a) * 55, -Math.cos(a) * 55, 15);
    }
    label(c, 'V/S', 0, -28, 14);
    label(c, '×100 FT', 0, 25, 11, grey);
    move(-Math.PI / 2 + clamp(d.vs / 100, -20, 20) * rad * 8);
  } else if (kind === 'alt') {
    ticks(c, 10, 50, 5, 0, tau);
    label(c, 'ALT', 0, -28, 13);
    rect(c, -33, 15, 66, 22, black);
    label(c, round(d.alt), 0, 26, 17, white);
    move((d.alt * tau) / 1000, (d.alt * tau) / 10000);
  } else {
    const rpm = kind === 'rpm',
      fuel = kind === 'fuel',
      torque = kind === 'torque';
    const max = rpm ? 3000 : fuel || torque ? 100 : Math.ceil((d.a.max * kt) / 40) * 40;
    const value = rpm ? d.engines[0].rpm : fuel ? d.fuel * 100 : torque ? d.power * 100 : d.ias;
    const band = (u, v, col) =>
      arc(c, 0, 0, 84, col, 6, start - Math.PI / 2 + span * u, start - Math.PI / 2 + span * v);
    band(rpm ? 0.3 : fuel ? 0.12 : torque ? 0.14 : d.stall / max, 0.85, '#4ac46a');
    band(0.85, 1, fuel ? '#4ac46a' : amber);
    if (fuel) band(0, 0.1, red);
    else band(0.974, 1, red);
    ticks(c, max, rpm ? 30 : fuel || torque ? 20 : 40, rpm ? 5 : fuel || torque ? 4 : 5, start, span, (x) =>
      rpm ? round(x / 100) : round(x),
    );
    label(c, rpm ? 'RPM' : fuel ? 'FUEL' : torque ? 'TQ' : 'IAS', 0, -26, 14);
    label(c, rpm ? '×100' : fuel || torque ? '%' : 'KT', 0, 22, 13, grey);
    label(c, round(value), 0, 56, 17, white);
    move(start + span * clamp(value / max, 0, 1));
  }
  c.restore();
}
