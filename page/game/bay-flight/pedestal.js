import { coordinates } from './geography.js';
import { digits, label, line, rect } from './displays.js';
import { batchSolids } from './panel-kit.js';

const rubber = 0x151a1f,
  graphite = 0x30373e,
  black = 0x090e13,
  steel = 0x9fa8a9;
const white = '#f6f5ef',
  mint = '#81ffb0',
  cyan = '#6edffa',
  amber = '#ffc264';

function tripComputer(k, deck) {
  const { slab, face, hit, bolts } = k;
  const x = 74,
    y = 644;
  k.mount(x, 523, 0, -0.085, -0.37, () => {
    slab(x, y, 57, 283, 236, 127, deck.trim, 15);
    slab(x, y, 63, 266, 222, 22, rubber, 9);
    bolts(x, y, 65, 249, 206, 4);
    slab(x, y - 18, 67, 234, 165, 11, black, 7);
    face(
      x,
      y - 18,
      68,
      221,
      152,
      (c, d) => {
        const { lat, lon } = coordinates(d.s);
        const coord = (n, neg, pos) => (n < 0 ? neg : pos) + Math.abs(n).toFixed(4) + '°';
        rect(c, 0, 0, 260, 180, '#061218');
        const row = (y, key, val, color = mint) => {
          label(c, key, 10, y, 16, cyan, 'left');
          label(c, val, 250, y, 18, color, 'right');
        };
        row(16, 'DCT', d.dest.code + ' ' + d.dest.id, '#ff8eff');
        line(c, 9, 30, 251, 30, '#70848b');
        row(47, 'BRG', digits(d.trackTo) + '° · ' + d.range.toFixed(1) + ' NM');
        row(72, 'LAT', coord(lat, 'S', 'N'));
        row(97, 'LON', coord(lon, 'W', 'E'));
        row(122, 'ETE', d.eta == null ? '—' : d.eta + ' MIN');
        line(c, 9, 137, 251, 137, '#70848b');
        row(
          157,
          'FUEL',
          d.s.burn ? Math.floor((d.s.fuel / d.s.burn) * 60) + ' MIN' : '—',
          d.fuel < 0.1 ? amber : white,
        );
      },
      { width: 260, height: 180, live: true },
    );
    hit('trip', x, y - 18, 69, 227, 163, { focus: true });
    ['map', 'systems', 'ap'].forEach((id, i) => {
      const px = x + (i - 1) * 78;
      slab(px, y + 83, 72, 71, 31, 13, graphite, 4);
      face(px, y + 83, 73, 66, 24, (c) => label(c, ['GPS', 'SYS', 'AP'][i], 33, 13, 16, white), {
        transparent: true,
        lit: true,
      });
      hit(id, px, y + 83, 74, 76, 36);
    });
  });
}

function pedals(k, deck, animate) {
  const { slab, barrel, group, beam, hit, bolt, face } = k;
  const side = ['stick', 'side'].includes(deck.control);
  const middle = side ? -123 : deck.control === 'light' ? -171 : -227;
  slab(middle, 885, 30, 530, 378, 104, 0x171d23, 31);
  slab(middle, 872, 34, 478, 283, 43, black, 24);
  if (!side) {
    slab(middle, 747, 50, 124, 70, 84, deck.trim, 10);
    barrel(middle, 715, 59, 39, 14, rubber);
  }
  for (const side of [-1, 1]) {
    const x = middle + side * 139,
      y = 831;
    slab(x, 806, 40, 189, 295, 52, rubber, 18);
    const pedal = group(x, y, 135, k.controls);
    beam([0, 132, -63], [0, -56, 0], 33, 46, steel, pedal);
    beam([-44, 91, 12], [44, 91, 12], 29, 35, steel, pedal, true);
    slab(0, 0, 19, 136, 179, 41, 0x5f686d, 18, pedal);
    slab(0, 0, 28, 119, 155, 22, rubber, 10, pedal);
    for (let i = -3; i < 4; i++) slab(0, i * 17, 34, 109, 7, 8, 0x656e72, 3, pedal);
    for (const sy of [-1, 1]) for (const sx of [-1, 1]) bolt(47 * sx, 69 * sy, 31, 4, pedal);
    face(
      0,
      0,
      37,
      40,
      40,
      (c) => {
        rect(c, 2, 2, 36, 36, '#152027', 3);
        label(c, side < 0 ? 'L' : 'R', 20, 21, 21, white);
      },
      { lit: true, transparent: true, parent: pedal },
    );
    hit(side < 0 ? 'pedalL' : 'pedalR', 0, 0, 39, 141, 183, { hold: true }, pedal);
    batchSolids(pedal);
    animate.push((d, axes) => {
      pedal.position.z = 135 - side * axes.yaw * 64;
      pedal.rotation.x = -0.27 - (d.s.wheelBrake ? 0.28 : 0);
    });
  }
  for (const sign of [-1, 1]) {
    const x = sign * 840;
    slab(x, 594, 22, 278, 214, 74, deck.trim, 17);
    k.bolts(x, 594, 28, 257, 192);
    for (let i = -3; i < 4; i++) slab(x, 594 + 18 * i, 28, 209, 9, 11, 0x161e24, 4);
  }
}

function throttle(k, a, center, spacing, animate) {
  const { slab, group, barrel, ring, hit, face } = k;
  if (a.name === 'Cessna 172') {
    // A push-pull knob travels toward the dashboard as power increases.
    slab(center, 573, 108, 118, 244, 48, 0x2a2d2d, 15);
    barrel(center, 511, 116, 45, 17, 0x25272a);
    ring(center, 511, 118, 39, 5, 0x85817b);
    const handle = group(center, 511, 150);
    barrel(0, 0, 4, 11, 99, steel, handle);
    barrel(0, 0, 13, 29, 23, rubber, handle, 32, 23);
    barrel(0, 0, 24, 34, 15, 0x272629, handle, 32, 30);
    ring(0, 0, 23, 27, 1.7, 0xb8b8a8, handle);
    face(0, 0, 25, 41, 29, (c) => label(c, 'T', 20, 15, 23, '#fffee6'), {
      lit: true,
      transparent: true,
      parent: handle,
    });
    animate.push((d) => {
      handle.position.z = 192 - d.throttle * 66;
    });
    hit('throttle', 0, 0, 26, 77, 77, { dial: true }, handle);
    batchSolids(handle);
    return;
  }
  // The moving grip and the slot underneath it control the same engine.
  for (let i = 0; i < a.engines; i++) {
    const x = center + (i - (a.engines - 1) / 2) * spacing;
    slab(x, 579, 102, 20, 213, 6, black, 8);
    for (let j = 0; j <= 10; j++) slab(x - 15, 485 + j * 19, 103, j % 5 ? 5 : 13, 2, 2, 0xd4d9ce);
    const lever = group(x, 519, 110);
    barrel(0, 0, 18, 13, 72, steel, lever);
    barrel(0, 0, 23, 18, 17, rubber, lever);
    slab(0, 0, 43, spacing - 5, 48, 44, 0x252a31, 10, lever);
    slab(0, -12, 44, spacing - 8, 3, 1, 0x89949c, 0, lever);
    face(0, 5, 45, 29, 24, (c) => label(c, a.fixed ? 'T' : i + 1, 14, 12, 18, white), {
      lit: true,
      transparent: true,
      parent: lever,
    });
    hit('throttle', 0, 0, 46, spacing, 56, { dial: true, index: i }, lever);
    hit('throttle', x, 577, 104, spacing, 233, { dial: true, index: i });
    batchSolids(lever);
    animate.push((d) => {
      const value = d.engines[i].throttle;
      lever.position.y = -660 + value * 167;
      lever.position.z = 128 + Math.sin(value * Math.PI) * 14;
    });
  }
}

function speedBrake(k, x, animate) {
  const { slab, group, hit, face, barrel } = k;
  slab(x, 609, 89, 73, 290, 26, graphite, 9);
  slab(x - 13, 580, 94, 14, 192, 9, black, 4);
  face(
    x + 16,
    581,
    93,
    39,
    198,
    (c) => {
      for (const [y, text] of [
        [18, 'RET'],
        [115, 'FLT'],
        [175, 'GND'],
      ]) {
        line(c, 0, y, 7, y, white, 2);
        label(c, text, 23, y, 13, white);
      }
    },
    { lit: true, transparent: true },
  );
  const handle = group(x - 11, 500, 96);
  barrel(0, 0, 15, 7, 33, steel, handle);
  slab(0, 0, 28, 51, 40, 22, rubber, 5, handle);
  slab(0, -12, 29, 42, 4, 2, 0xe7e7df, 1, handle);
  face(0, 4, 30, 43, 21, (c) => label(c, 'SPD', 21, 11, 15, white), {
    lit: true,
    transparent: true,
    parent: handle,
  });
  hit('brake', 0, 0, 32, 56, 44, { hold: true }, handle);
  hit('brake', x, 608, 96, 73, 292, { hold: true });
  face(
    x,
    718,
    93,
    66,
    38,
    (c, d) => {
      rect(c, 0, 0, 66, 38, '#10191f', 4);
      label(c, 'SPD BRK', 33, 10, 13, white);
      label(c, Math.round(100 * d.s.airbrake) + '%', 33, 27, 16, d.s.airbrake > 0.005 ? amber : mint);
    },
    { live: true },
  );
  animate.push(({ s }) => {
    handle.position.y = -500 - 97 * s.airbrake - 60 * s.groundSpoilers;
  });
  batchSolids(handle);
}

export function pedestal(k, deck, a, animate) {
  const { slab, group, barrel, ring, hit, face, lamp, bolts } = k;
  tripComputer(k, deck);
  pedals(k, deck, animate);
  const light = deck.control === 'light';
  const center = a.fixed ? 341 : a.prop ? 420 : 456,
    spacing = a.engines === 4 ? 40 : 58;
  const width = spacing * a.engines + 74;
  const flap = center + width / 2 + 66;
  const gear = flap + 114;
  const left = center - width / 2 - (a.prop ? 17 : 96),
    right = (a.fixed ? flap : gear) + 60;
  const mid = (right + left) / 2;
  k.mount(mid, 455, 54, -0.155, light ? -0.1 : -0.41, () => {
    slab(mid, 731, 54, right - left + 45, 562, 229, deck.trim, 22);
    slab(mid, 613, 63, right - left, 329, 58, deck.color, 19);
    bolts(mid, 613, 64, right - left - 16, 297, 3);
    slab(center, 610, 86, width + 17, 304, 91, deck.trim, 14);
    slab(center, 607, 97, width, 289, 31, graphite, 14);
    throttle(k, a, center, spacing, animate);
    if (!a.prop) speedBrake(k, center - width / 2 - 48, animate);
    if (a.engines > 1) {
      const w = width - 19;
      slab(center, 720, 104, w + 4, 48, 11, rubber, 7);
      face(
        center,
        720,
        105,
        w,
        41,
        (c, d) => {
          const linked = d.s.linked;
          rect(c, 0, 0, w, 41, black, 4);
          rect(c, 3, 3, 53, 35, linked ? '#153a33' : '#412f17', 3);
          rect(c, 15, 6, 29, 3, linked ? mint : amber, 1);
          label(c, linked ? 'SYNC' : 'SPLIT', 29, 25, 14, linked ? mint : amber);
          const step = (w - 58) / a.engines;
          d.engines.forEach((e, i) => {
            const x = 58 + step * (i + 0.5);
            label(c, i + 1, x, 10, 11, '#adbccc');
            label(c, Math.round(e.throttle * 100) + '%', x, 28, 16, cyan, 'center', step - 3);
          });
        },
        { live: true },
      );
      hit('sync', center, 720, 107, w + 7, 46);
    } else {
      face(
        center,
        715,
        99,
        width - 17,
        31,
        (c, d) => {
          rect(c, 0, 0, 129, 34, '#0b1419', 4);
          label(c, 'THR', 28, 18, 16, white);
          label(c, Math.round(d.throttle * 100) + '%', 86, 18, 22, cyan);
        },
        { live: true, width: 129, height: 34 },
      );
      hit('throttle', center, 606, 104, width, 290, { dial: true });
    }
    slab(flap, 609, 73, 93, 291, 28, deck.trim, 11);
    slab(flap - 12, 581, 80, 17, 186, 8, black, 6);
    const lever = group(flap - 12, 493, 103);
    barrel(0, 0, 0, 7, 42, steel, lever);
    slab(0, 0, 19, 53, 31, 44, 0xd7daca, 6, lever);
    face(0, 0, 20, 49, 22, (c) => label(c, 'FLAP', 24, 11, 14, '#18202b', 'center', 48, 'sans'), {
      parent: lever,
      transparent: true,
    });
    animate.push((d) => {
      lever.position.y = -497 - d.s.flaps * 54;
    });
    hit('flaps', 0, 0, 21, 54, 38, { dial: true }, lever);
    face(
      flap + 26,
      581,
      77,
      32,
      199,
      (c) => {
        for (let i = 0; i < 4; i++) {
          line(c, 0, 16 + 54 * i, 11, 16 + 54 * i, white, 2);
          label(c, i, 22, 17 + 54 * i, 17);
        }
      },
      { lit: true, transparent: true },
    );
    hit('flaps', flap, 581, 81, 96, 204, { dial: true });
    slab(flap, 717, 84, 74, 43, 20, rubber, 5);
    face(flap, 718, 85, 71, 33, (c) => label(c, 'BRK', 35, 17, 17), { lit: true, transparent: true });
    lamp(flap, 702, 85, 32, 4, (d) => (d.braking ? 0xffba48 : 0));
    hit('brake', flap, 717, 86, 79, 49, { hold: true });
    if (!a.fixed) {
      slab(gear, 608, 75, 107, 287, 34, deck.trim, 12);
      slab(gear, 607, 80, 18, 114, 6, black, 8);
      face(
        gear,
        712,
        81,
        96,
        53,
        (c, d) => {
          rect(c, 0, 0, 96, 53, '#121a20', 5);
          label(c, 'GEAR', 48, 14, 14);
          label(c, d.gear, 48, 38, 20, d.gear === 'DN' ? mint : d.gear === 'UP' ? white : amber);
        },
        { live: true },
      );
      for (const [x, y] of [
        [0, 486],
        [-22, 509],
        [22, 509],
      ]) {
        slab(gear + x, y, 78, 36, 21, 9, rubber, 4);
        lamp(gear + x, y, 79, 23, 10, (d) => (d.gear === 'DN' ? 0x56ffa4 : d.gear === 'UP' ? 0 : 0xffaf4d));
      }
      const handle = group(gear, 608, 91);
      barrel(0, 0, 7, 11, 28, steel, handle);
      barrel(0, 0, 35, 26, 34, rubber, handle);
      ring(0, 0, 34, 22, 4, black, handle);
      barrel(0, 0, 36, 14, 5, steel, handle);
      barrel(0, 0, 38, 6, 5, graphite, handle);
      animate.push((d) => {
        handle.position.y = d.s.gearDown ? -647 : -569;
      });
      hit('gear', gear, 601, 131, 101, 291);
      batchSolids(handle);
    }
    // This pick plane sits behind the movable levers, for close inspection.
    hit('quadrant', mid, 609, 59, right - left + 22, 322, { focus: true });
  });
}
