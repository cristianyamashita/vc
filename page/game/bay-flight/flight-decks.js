import { pedestal } from './pedestal.js';
import { rainOnGlass, cowling } from './windshield.js';
import {
  label,
  rect,
  line,
  primary,
  navigation,
  engines,
  standby,
  dial,
  digits,
  segments,
} from './displays.js';
import { batchSolids } from './panel-kit.js';
import { syntheticVision } from './synthetic-vision.js';

// Layouts describe the instruments in reach of the left seat. Positions are
// relative to the eye, so the runway stays ahead of the pilot in every type.
// Each row contains the instrument type, centre, width and (optional) height.
export const decks = {
  'Airbus A320neo': {
    id: 'A320neo',
    family: 'airbus',
    color: 0x607b97,
    trim: 0x374f68,
    frame: 0x98a9b5,
    control: 'stick',
    panel: [
      ['pfd', -263, 288],
      ['nd', 55, 288],
      ['isis', 287, 114],
      ['ecam', 525, 288],
    ],
  },
  'Airbus A380-800': {
    id: 'A380',
    family: 'airbus',
    color: 0x566e86,
    trim: 0x334457,
    frame: 0x93a5b9,
    control: 'stick',
    vision: true,
    panel: [
      ['pfd', -291, 322],
      ['nd', 65, 331],
      ['ecam', 463, 410],
    ],
  },
  'Boeing 737-800': {
    id: '737-800',
    family: 'boeing',
    color: 0x555b62,
    trim: 0x373e47,
    frame: 0x898e96,
    control: 'yoke',
    panel: [
      ['pfd', -291, 276],
      ['nd', 17, 276],
      ['round', 235, 114],
      ['eicas', 475, 294],
    ],
  },
  'Boeing 747-400': {
    id: '747-400',
    family: 'boeing',
    color: 0x917762,
    trim: 0x574337,
    frame: 0xb8a694,
    control: 'wide',
    panel: [
      ['pfd', -294, 263, 251],
      ['nd', -2, 263, 251],
      ['round', 217, 120],
      ['eicas', 478, 331, 254],
    ],
  },
  'Boeing 787-9': {
    id: '787-9',
    family: 'boeing',
    color: 0x424750,
    trim: 0x232931,
    frame: 0x989da3,
    control: 'wide',
    vision: true,
    panel: [
      ['pfd', -307, 324],
      ['nd', 73, 347],
      ['eicas', 464, 378],
    ],
  },
  'Embraer E195-E2': {
    id: 'E195-E2',
    family: 'embraer',
    color: 0x566774,
    trim: 0x344351,
    frame: 0xb5bdc5,
    control: 'horns',
    vision: true,
    panel: [
      ['pfd', -298, 340],
      ['eicas', 51, 295],
      ['nd', 412, 362],
    ],
  },
  'ATR 72-600': {
    id: 'ATR 72',
    family: 'atr',
    color: 0x68798c,
    trim: 0x3f4c5c,
    frame: 0x999fac,
    control: 'horns',
    terrain: true,
    panel: [
      ['pfd', -305, 279],
      ['nd', 9, 287],
      ['isis', 233, 109],
      ['tq', 481, 317],
    ],
  },
  'Gulfstream G650': {
    id: 'G650',
    family: 'gulfstream',
    color: 0x494b4d,
    trim: 0x25292b,
    frame: 0xc4b8a6,
    control: 'wide',
    vision: true,
    terrain: true,
    synthetic: true,
    panel: [
      ['pfd', -284, 348],
      ['nd', 114, 387],
      ['eicas', 508, 342],
    ],
  },
  'Citation CJ4': {
    id: 'CJ4',
    family: 'citation',
    rose: true,
    color: 0x66635e,
    trim: 0x383638,
    frame: 0xc8b89f,
    control: 'yoke',
    terrain: true,
    panel: [
      ['pfd', -256, 246, 266],
      ['nd', 29, 257, 266],
      ['eicas', 309, 246, 266],
      ['isis', 539, 136],
    ],
  },
  'King Air 350': {
    id: 'KING AIR 350',
    family: 'king',
    rose: true,
    color: 0x59514a,
    trim: 0x342f2d,
    frame: 0xb9ac97,
    control: 'wide',
    terrain: true,
    vision: true,
    synthetic: true,
    panel: [
      ['pfd', -297, 348],
      ['tq', 49, 276],
      ['nd', 405, 368],
    ],
  },
  'Cessna 172': {
    id: 'C172',
    family: 'cessna',
    rose: true,
    color: 0x796f5f,
    trim: 0x423c35,
    frame: 0xe1d1b7,
    control: 'light',
    terrain: true,
    panel: [
      ['six', -222, 465],
      ['nd', 177, 258, 215],
      ['rpm', 418, 152],
      ['fuel', 586, 152],
    ],
  },
  'Cirrus SR22': {
    id: 'SR22',
    family: 'cirrus',
    rose: true,
    color: 0x484a51,
    trim: 0x262832,
    frame: 0xc2bbaa,
    control: 'side',
    terrain: true,
    vision: true,
    synthetic: true,
    panel: [
      ['pfd', -246, 356],
      ['isis', 28, 126],
      ['nd', 310, 365],
      ['piston', 588, 127],
    ],
  },
};

const rubber = 0x12171c,
  rim = 0x30373e,
  dark = 0x090e13;
const mint = 0x54ff94,
  warm = 0xffb949,
  red = 0xff4335,
  blue = 0x3cd3ff;
const lcd = '#0a1218',
  bright = '#80ffad';

function instruments(k, deck, settings, map) {
  const { slab, barrel, bolts, ring, face, hit, bolt, lamp } = k;
  const beech = deck.family === 'king',
    ga = ['cessna', 'cirrus'].includes(deck.family);
  const y = 298;
  const gauge = (kind, x, y, size) => {
    const r = size / 2;
    slab(x, y, 9, size + 5, size + 5, 18, rim, 12);
    bolts(x, y, 11, size - 13, size - 13, 3);
    barrel(x, y, 13, r, 6, rubber, k.fixed, 48);
    ring(x, y, 14, r - 3, 3.8, 0x121519);
    ring(x, y, 16, r - 8, 1.65, 0x73808a);
    const move = k.pointers(x, y, size - 14, kind);
    // The quadrants around a circular dial are transparent.
    face(
      x,
      y,
      14.2,
      size - 14,
      size - 14,
      (c, d) => {
        c.beginPath();
        c.arc(90, 90, 89, 0, Math.PI * 2);
        c.clip();
        dial(c, d, kind, move);
      },
      { width: 180, height: 180, scale: 1.8, live: true, transparent: true },
    );
    hit(kind, x, y, 22, size, size, { focus: true });
  };
  const lcdPanel = (id, x, y, w, h, fn, logicalW = 320, logicalH = 270) => {
    const radii = deck.family === 'boeing' && !deck.vision ? 17 : 8;
    slab(x, y, 4, w + 30, h + 30, 26, dark, radii);
    slab(x, y, 17, w + 24, h + 24, 17, deck.vision ? 0x272d32 : 0x3b4248, radii);
    slab(x, y, 20, w + 12, h + 12, 6, 0x0c1216, 6);
    bolts(x, y, 19, w + 8, h + 9, 3);
    face(x, y, 20.45, w, h, fn, { width: logicalW, height: logicalH, live: true, scale: 1.8 });
    hit(id, x, y, 22, w + 7, h + 7, { focus: true });
    // Soft reflections in the protective glass, fixed to the bezel.
    face(
      x,
      y,
      20.6,
      w,
      h,
      (c) => {
        const g = c.createLinearGradient(w * 0.22, 0, w * 0.7, h);
        g.addColorStop(0, '#d4e8fc10');
        g.addColorStop(0.35, '#deefff06');
        g.addColorStop(0.36, '#ffffff01');
        g.addColorStop(1, '#03060a12');
        rect(c, 0, 0, w, h, g);
        const shade = c.createLinearGradient(0, 0, 0, 13);
        shade.addColorStop(0, '#0009');
        shade.addColorStop(1, '#0000');
        rect(c, 0, 0, w, 13, shade);
      },
      { transparent: true, scale: 1, lit: true },
    );
  };
  for (const [id, x, w, h = 252] of deck.panel) {
    const angled = x > 260 && id !== 'isis';
    k.mount(x - w / 2 - 15, 154, 0, angled ? (ga ? -0.11 : -0.13) : 0, ga ? -0.035 : -0.058, () => {
      if (id === 'six') {
        const names = ['ias', 'att', 'alt', 'turn', 'hdg', 'vsi'];
        hit(id, x, 300, 21, 464, 308, { focus: true });
        names.forEach((kind, i) => gauge(kind, x + ((i % 3) - 1) * 155, i < 3 ? 222 : 377, 139));
      } else if (id === 'isis') {
        lcdPanel(id, x, 230, w - 16, w - 17, standby, 160, 158);
        gauge('alt', x, 374, w - 14);
      } else if (id === 'round') {
        gauge('att', x, 224, w);
        gauge('alt', x, 369, w);
      } else if (['fuel', 'rpm'].includes(id)) {
        gauge(id, x, 249, w);
        slab(x, 387, 7, w - 2, 89, 20, deck.trim, 7);
        face(
          x,
          387,
          8,
          w - 12,
          74,
          (c, d) => {
            rect(c, 0, 0, 150, 80, lcd, 6);
            const rpm = id === 'rpm';
            label(c, rpm ? 'FF  KG/H' : 'FUEL  KG', 75, 19, 17, '#d0dae0');
            label(c, rpm ? d.engines[0].flow.toFixed(1) : d.s.fuel.toFixed(1), 75, 54, 30, bright);
          },
          { width: 150, height: 80, live: true },
        );
        hit('systems', x, 387, 11, w, 84);
      } else if (id === 'piston') {
        gauge('rpm', x, 230, w);
        gauge('fuel', x, 379, w);
      } else if (id === 'pfd') {
        const terrainView = deck.synthetic ? syntheticVision() : null;
        lcdPanel(id, x, y, w, h, (c, d) => primary(c, d, deck, settings.synthetic ? terrainView : null));
      } else if (id === 'nd') {
        const cy = deck.family === 'cessna' ? 265 : y;
        lcdPanel(id, x, cy, w, h, (c, d) => navigation(c, d, map, settings, w / h));
        if (deck.family === 'cessna') {
          slab(x, 417, 14, w + 24, 55, 24, rubber, 5);
          face(
            x,
            416,
            15,
            w,
            44,
            (c, d) => {
              rect(c, 0, 0, 260, 46, '#08151a', 3);
              label(c, 'V/S', 8, 12, 14, '#87bfd9', 'left');
              label(c, Math.round(d.vs), 8, 32, 19, bright, 'left');
              label(c, 'AGL', 127, 12, 14, '#87bfd9');
              label(c, Math.round(d.agl), 127, 32, 19, bright);
              label(c, 'FLAPS', 251, 12, 14, '#87bfd9', 'right');
              label(c, d.s.flaps, 251, 32, 19, bright, 'right');
            },
            { width: 260, height: 46, live: true },
          );
        }
      } else lcdPanel('engines', x, y, w, h, (c, d) => engines(c, d, deck));
    });
  }
  const first = deck.panel[0],
    left = first[1] - first[2] / 2;
  const side = left - 114;
  k.mount(side + 89, 154, 0, 0.175, -0.06, () => {
    slab(side, 298, 4, 170, 270, 25, deck.trim, 12);
    bolts(side, 298, 6, 151, 250);
    if (!ga) gauge(beech ? 'torque' : 'hdg', side, 238, 116);
    else gauge(deck.family === 'cessna' ? 'clock' : 'att', side, 238, 108);
    // Independent status annunciators follow the real travel of the undercarriage.
    const statuses = [
      [
        ga ? 'STALL' : 'GEAR',
        (d) =>
          ga ? (d.s.warning === 'stall' ? red : 0) : d.gear === 'DN' ? mint : d.gear === '↕' ? warm : 0,
      ],
      ['FLAPS', (d) => (d.s.flaps ? mint : 0)],
      ['BRK', (d) => (d.braking ? warm : 0)],
      ['LDG', (d) => (d.s.lights ? blue : 0)],
      ['AP', (d) => (d.s.ap ? mint : 0)],
      ['FUEL', (d) => (d.fuel < 0.1 ? red : 0)],
    ];
    for (let i = 0; i < statuses.length; i++) {
      const [text, on] = statuses[i],
        x = side + ((i % 2) - 0.5) * 73,
        y = 321 + 36 * Math.floor(i / 2);
      slab(x, y, 11, 68, 30, 8, rubber, 4);
      face(x, y, 11.6, 60, 20, (c) => label(c, text, 30, 10, 13, '#ecf6f6', 'center', 59, 'sans'), {
        transparent: true,
        lit: true,
      });
      lamp(x, y + 10, 13, 45, 3, on);
      hit([ga ? 'systems' : 'gear', 'flaps', 'brake', 'lights', 'ap', 'systems'][i], x, y, 14, 68, 30, {
        hold: text === 'BRK',
      });
    }
  });
  // Recessed side vents.
  for (const x of [-802, 834]) {
    k.mount(x > 0 ? x - 65 : x + 65, 154, 0, x > 0 ? -0.32 : 0.32, -0.08, () => {
      slab(x, 296, 8, 116, 227, 29, deck.trim, 13);
      if (ga || deck.vision) {
        barrel(x, 257, 18, 47, 12, rubber);
        ring(x, 257, 21, 44, 4, 0x808689);
        barrel(x, 257, 22, 37, 6, 0x41484f);
        ring(x, 257, 26, 32, 4, 0x12171a);
        barrel(x, 257, 27, 27, 5, 0x171b20);
        for (let j = -2; j <= 2; j++) slab(x, 257 + 9 * j, 28, 52 - 5 * j * j, 4, 6, 0x535a5c, 2);
      }
      for (let i = ga || deck.vision ? 7 : 0; i < 11; i++) {
        slab(x, 215 + i * 16, 12, 91, 10, 5, rubber, 3);
        slab(x, 211 + i * 16, 15, 90, 3, 4, 0x667077);
      }
      bolt(x, 194, 10);
      bolt(x, 395, 10);
    });
  }
}

function guidancePanel(k, deck, settings, animate) {
  const { slab, barrel, bolts, face, hit, lamp, group } = k;
  const bus = deck.family === 'airbus',
    boeing = deck.family === 'boeing',
    light = deck.family === 'cessna';
  const personal = deck.family === 'cirrus',
    glass = deck.vision && !bus;
  const color = bus ? 0x4d6075 : boeing ? deck.color : light ? 0x635b51 : deck.trim;
  const digitsColor = bus ? '#ffc468' : light ? '#84ffad' : glass ? '#91ecff' : '#fff4d7';
  const keycap = bus ? 0x263546 : 0x2d3135;

  const switchKey = (id, title, x, y, width, height, on, hot = mint) => {
    slab(x, y, 28, width + 4, height + 4, 16, 0x15181b, 5);
    const button = group(x, y, 28);
    slab(0, 0, 7, width, height, 10, keycap, boeing ? 2 : glass ? 8 : 4, button);
    face(
      0,
      1,
      7.5,
      width - 2,
      height - 2,
      (c) => {
        label(c, title, width / 2 - 1, height / 2 + 1, 15, '#f6f4e8', 'center', width - 7, 'sans');
      },
      { parent: button, lit: true, transparent: true, scale: 3 },
    );
    lamp(
      0,
      -height / 2 + 5,
      8,
      width * (boeing ? 0.39 : 0.57),
      boeing ? 5 : 3.8,
      (d) => (on(d) ? hot : 0),
      button,
    );
    animate.push((d) => {
      button.position.z = on(d) ? 24 : 28;
    });
    hit(id, x, y, 37, width + 5, height + 8, { hold: id === 'brake' });
  };
  const knob = (id, x, y) => {
    const black = light || glass || (boeing && id !== 'altitude');
    barrel(x, y, 27, 23, 7, dark);
    barrel(x, y, 30, 19, 4, 0x959fa6);
    const cap = group(x, y, 28);
    barrel(0, 0, 22, 16, 22, black ? rubber : 0xbfc5c4, cap, 24, 18);
    for (let j = 0; j < 16; j++) {
      const a = (j * Math.PI) / 8;
      slab(
        Math.sin(a) * 16.2,
        Math.cos(a) * 16.2,
        21,
        2,
        2,
        19,
        black ? 0x484a4b : 0x737e85,
        0,
        cap,
      ).rotation.z = a;
    }
    barrel(0, 0, 24, 14.5, 3, black ? 0x2c3034 : 0xe3e3db, cap, boeing && id === 'hdg' ? 6 : 24, 15.8);
    slab(0, -8, 24.5, 3, 11, 1, black ? 0xf2f5f0 : 0x353c42, 0, cap);
    animate.push((d) => {
      cap.rotation.z =
        id === 'range'
          ? -Math.log2(settings.range) * 0.7
          : id === 'hdg'
            ? -d.selected.h
            : id === 'altitude'
              ? -d.selected.altitude * 0.001
              : -d.selected.speed * 0.043;
    });
    batchSolids(cap);
    hit(id, x, y, 54, 55, 56, { dial: true });
  };
  const plate = (left, right, body = color) => {
    const x = (left + right) / 2;
    slab(x, 105, 14, right - left, 87, 18, dark, 6);
    slab(x, 105, 21, right - left - 5, 84, 13, body, 6);
    bolts(x, 105, 23, right - left - 19, 66, 3.3);
  };
  const selector = (id, title, x, width, fn) => {
    slab(x, 113, 24, width + 7, 33, 5, 0x252932, 4);
    face(
      x,
      113,
      24.6,
      width,
      27,
      (c, d) => {
        rect(c, 0, 0, width, 27, '#130f0c', 3);
        if (bus || (boeing && !glass)) segments(c, fn(d), width, digitsColor);
        else label(c, fn(d), width / 2, 15, 23, digitsColor, 'center', width - 2);
      },
      { live: true, scale: 2.5 },
    );
    face(
      x,
      82,
      22,
      width + 4,
      19,
      (c) => label(c, title, (width + 4) / 2, 9.5, 14, '#fffcf3', 'center', width + 3, 'sans'),
      { lit: true, transparent: true, scale: 3 },
    );
    hit(id, x, 106, 26, width + 6, 64, { dial: true });
    knob(id, x + width / 2 + 33, 109);
  };
  // The piston trainer has a small retrofit autopilot, a GPS stack and
  // mechanical rockers, set in a painted metal fascia above the six dials.
  function rocker(id, title, x, cap, on) {
    slab(x, 114, 25, 48, 53, 8, dark, 6);
    const pivot = group(x, 114, 27);
    slab(0, 0, 12, 39, 44, 20, cap, 4, pivot);
    for (const y of [-13, -9, -5]) slab(0, y, 13, 29, 1.5, 2, cap === rubber ? 0x818283 : 0xfff6dc, 0, pivot);
    lamp(0, 10, 13, 18, 3, (d) => (on(d) ? mint : 0), pivot);
    face(x, 78, 22, 56, 17, (c) => label(c, title, 28, 9, 13, '#fcf5e2', 'center', 54, 'sans'), {
      lit: true,
      transparent: true,
      scale: 3,
    });
    animate.push((d) => {
      pivot.rotation.x = on(d) ? 0.36 : -0.36;
    });
    hit(id, x, 105, 47, 55, 77, { hold: id === 'brake' });
  }
  if (light) {
    plate(-765, -486);
    slab(-625, 106, 26, 243, 54, 9, 0x20211e, 5);
    face(
      -625,
      105,
      27,
      229,
      45,
      (c) => {
        label(c, 'C172', 7, 23, 29, '#fffbf1', 'left', 92, 'sans');
        line(c, 100, 4, 100, 41, '#d4cbaa', 1);
        label(c, 'N274PF', 166, 24, 24, '#eddbb7');
      },
      { lit: true, transparent: true },
    );
    hit('hangar', -625, 106, 30, 242, 53);
    plate(-486, -54);
    rocker('lights', 'LDG', -440, 0xb93629, (d) => d.s.lights);
    rocker('brake', 'BRK', -376, rubber, (d) => d.braking);
    rocker('flaps', 'FLAPS', -312, 0xd1cdbc, (d) => d.s.flaps);
    rocker('brightness', 'BRT', -248, rubber, () => settings.light !== 1);
    // Elevator trim indicator, with end stops and a live index.
    slab(-151, 106, 24, 122, 58, 7, rubber, 4);
    face(
      -151,
      106,
      25,
      116,
      56,
      (c, d) => {
        rect(c, 0, 0, 116, 56, '#171813');
        label(c, 'TRIM', 7, 13, 14, '#fff9e3', 'left');
        label(c, d.s.trim.toFixed(1) + '°', 109, 13, 14, '#ffeba2', 'right');
        for (let i = 0; i <= 18; i++)
          line(c, 8 + i * 5.55, 43, 8 + i * 5.55, i % 3 ? 37 : 30, '#fffbee', 1.6);
        const x = 8 + (d.s.trim + 4) * 5.55;
        line(c, x, 26, x, 50, '#fb9e4a', 4);
      },
      { live: true },
    );
    hit('trim', -151, 105, 27, 124, 60, { dial: true });
    plate(-54, 492, 0x2d3031);
    selector('speed', 'IAS', -2, 57, (d) => String(Math.round(d.selected.speed)).padStart(3, '0'));
    selector('hdg', 'HDG', 119, 57, (d) => digits(d.selected.h));
    selector('altitude', 'ALT', 257, 86, (d) => String(Math.round(d.selected.altitude)).padStart(5, '0'));
    switchKey('nav', 'NAV', 393, 86, 55, 29, (d) => d.selected.nav);
    switchKey('hold', 'HDG', 393, 124, 55, 29, (d) => !d.selected.nav);
    switchKey('ap', 'A/P', 454, 105, 46, 62, (d) => d.s.ap);
    plate(492, 765, 0x2a2e2e);
    selector('range', 'RNG', 534, 41, () => settings.range);
    switchKey('terrain', 'MAP', 650, 86, 52, 29, () => settings.terrain, blue);
    switchKey('rose', '360°', 650, 124, 52, 29, () => settings.rose, blue);
    switchKey('map', 'GPS', 715, 105, 51, 46, (d) => d.selected.nav);
  } else {
    // Glareshield from the captain's outboard side to the centre of the aircraft.
    plate(-771, -545);
    slab(-663, 106, 26, 176, 57, 6, 0x141b24, 4);
    face(
      -663,
      106,
      27,
      172,
      54,
      (c) => {
        rect(c, 0, 0, 172, 54, '#19212a', 2);
        label(c, deck.id, 86, 16, 20, '#f5f1e7', 'center', 165, 'sans');
        label(c, 'N274PF', 86, 40, 16, '#a7c1cb');
      },
      { lit: true },
    );
    hit('hangar', -664, 106, 29, 171, 55);
    plate(-545, -306);
    selector('range', 'RNG', -504, 46, () => settings.range);
    switchKey('terrain', bus ? 'TERR' : 'MAP', -386, 86, 46, 29, () => settings.terrain, blue);
    switchKey('rose', '360°', -386, 124, 46, 29, () => settings.rose, blue);
    switchKey('map', 'GPS', -332, 107, 40, 44, (d) => d.selected.nav);
    plate(-306, 405);
    selector('speed', bus ? 'SPD' : 'IAS', -250, 75, (d) =>
      String(Math.round(d.selected.speed)).padStart(3, '0'),
    );
    selector('hdg', 'HDG', -89, 73, (d) => digits(d.selected.h));
    switchKey('nav', boeing ? 'LNAV' : 'NAV', 58, 106, 49, 47, (d) => d.selected.nav);
    switchKey('hold', 'HDG', 117, 106, 52, 47, (d) => !d.selected.nav);
    selector('altitude', 'ALT', 207, 93, (d) => String(Math.round(d.selected.altitude)).padStart(5, '0'));
    switchKey('ap', bus ? 'AP 1' : boeing ? 'CMD' : 'A/P', 361, 106, 56, 47, (d) => !!d.s.ap);
    plate(405, 604);
    switchKey('lights', 'LDG', 450, 106, 51, 47, (d) => d.s.lights, blue);
    switchKey('flaps', 'FLAPS', 512, 106, 56, 47, (d) => d.s.flaps > 0);
    if (personal) switchKey('synthetic', 'SVT', 573, 106, 49, 47, () => settings.synthetic, blue);
    else switchKey('gear', 'GEAR', 573, 106, 49, 47, (d) => d.s.gearDown);
    plate(604, 780);
    switchKey('brake', 'BRK', 657, 106, 60, 47, (d) => d.braking, warm);
    if (deck.synthetic && !personal)
      switchKey('synthetic', 'SVT', 731, 106, 55, 47, () => settings.synthetic, blue);
    else switchKey('systems', 'SYS', 731, 106, 55, 47, () => false);
  }
  hit('selectors', light ? 217 : 49, 104, 17, light ? 561 : 727, 88, { focus: true });
  // A second set of controls low on the panel remains reachable when looking down.
  const rail = light ? 508 : 477;
  const stick = deck.control === 'stick' || deck.control === 'side';
  const firstTrim = stick ? -306 : -661;
  const readout = stick ? -49 : 30;
  slab(firstTrim + 44, rail, 9, 192, 51, 15, deck.trim, 6);
  slab(readout + 88, rail, 9, 311, 51, 15, deck.trim, 6);
  for (const [i, id] of ['trimDown', 'trimUp'].entries()) {
    switchKey(id, i ? 'TRIM +' : 'TRIM −', firstTrim + i * 87, rail, 78, 34, () => false);
  }
  face(
    readout,
    rail,
    11,
    105,
    29,
    (c, d) => {
      rect(c, 0, 0, 105, 29, lcd, 3);
      label(c, d.s.trim.toFixed(2) + '°', 52, 15, 20, bright);
    },
    { live: true },
  );
  hit('trim', readout, rail, 12, 105, 39, { dial: true });
  switchKey('systems', 'SYS', readout + 101, rail, 57, 34, () => false);
  switchKey('brightness', 'BRT', readout + 177, rail, 63, 34, () => settings.light > 1, blue);
}

// The lower edge of the windscreen sits behind the padded brow. The centre
// post is to the right of the left-hand seat, out of the pilot's sight line.
function windscreen(k, deck, animate) {
  const { frame, trim, family } = deck;
  const { slab, beam, barrel, bolt, group, tube, face } = k;
  const ga = ['cessna', 'cirrus'].includes(family),
    jet = deck.vision && !ga;
  const bus = family === 'airbus';
  const post = (x1, x2, base, width, top) => {
    const side = Math.sign(x1);
    for (const [w, z, color] of [
      [width + 32, -24, rubber],
      [width + 18, -12, trim],
      [width, 0, frame],
      [width * 0.73, 10, trim],
    ]) {
      beam([x1, base, -217 + z], [x2, -650, top + z], w, 58, color);
    }
    for (const side of [-1, 1]) {
      const shift = side * width * 0.37;
      beam([x1 + shift, base, -176], [x2 + shift, -650, top + 40], 3, 4, 0x242b34);
    }
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.55) / 7;
      bolt(x1 + (x2 - x1) * t, base + (-650 - base) * t, -217 + (top + 217) * t + 47, 4);
    }
    if (!ga && side > 0) {
      const dy = base + 650,
        dx = x2 - x1;
      const point = (u) => [x1 + dx * u, base - dy * u, -170 + (top + 217) * u];
      beam(point(0.33), point(0.48), width * 0.46, 16, rubber);
      for (const u of [0.355, 0.405, 0.455])
        barrel(...point(u).map((a, i) => a + (i === 2 ? 14 : 0)), 4, 5, u === 0.405 ? 0xffe8c9 : 0x87372b);
    }
  };
  const right = ga ? 804 : bus ? 520 : jet ? 574 : 490;
  const left = ga ? -836 : -766;
  post(left, ga ? -485 : bus ? -421 : jet ? -382 : -471, 100, ga ? 49 : 74, 48);
  post(right, ga ? 461 : bus ? 286 : jet ? 268 : 245, 79, ga ? 53 : bus ? 54 : 41, ga ? 18 : 77);
  // Recessed headliner and sun visor rails.
  slab(0, -716, 1760, 6540, 305, 1910, trim, 26);
  slab(0, -567, 26, 5410, 113, 195, frame, 12);
  slab(0, -518, -17, 3530, 26, 175, 0x1a1e23, 6);
  slab(0, -516, 29, 3260, 45, 61, trim, 8);
  slab(0, -491, 21, 3250, 6, 14, 0x858f94, 2);
  // Stepped headliner with a padded edge and visor rail above the glass.
  for (const side of [-1, 1]) {
    const x = side < 0 ? left : right;
    const corner =
      side < 0 ? (ga ? -563 : bus ? -503 : jet ? -479 : -541) : ga ? 544 : bus ? 353 : jet ? 355 : 308;
    tube(
      [
        [corner - side * 163, -470, -19],
        [corner - side * 51, -460, -34],
        [corner, -440, -43],
        [corner + side * 36, -383, -54],
      ],
      18,
      trim,
    );
    tube(
      [
        [corner - side * 163, -459, -29],
        [corner - side * 67, -451, -41],
        [corner - side * 16, -437, -50],
        [corner + side * 25, -387, -60],
      ],
      7,
      rubber,
    );
    tube(
      [
        [x - side * 62, -67, -174],
        [x - side * 37, -8, -172],
        [x - side * 51, 12, -176],
        [x - side * 146, 29, -199],
      ],
      17,
      trim,
    );
  }
  slab(-45, -483, 13, 1260, 57, 137, trim, 15);
  slab(-45, -459, 17, 1254, 8, 18, 0x687079, 4);
  for (const s of [-1, 1]) {
    const x = -83 + s * 209;
    slab(x, -445, 26, 316, 36, 36, deck.color, 13);
    slab(x, -438, 35, 301, 17, 19, 0x242b32, 6);
    beam([x - 143, -429, 35], [x + 143, -429, 35], 6, 8, 0x8d969a, k.fixed, true);
    for (const sign of [-1, 1]) bolt(x + sign * 125, -438, 36);
  }
  // Upper side-window frames terminate at the pillars, not in the glass.
  for (const s of [-1, 1]) {
    const x = s > 0 ? right : left;
    const end = s * 1304;
    // The front side windows wrap back to the door posts. Carry the seals
    // into the posts, including when looking sideways on an ultrawide screen.
    beam([x, 14, -184], [end, 34, 261], 68, 98, trim);
    beam([x, -14, -182], [end, 4, 258], 12, 75, rubber);
    beam([end, 172, 263], [s * 1127, -597, 312], 114, 130, rubber);
    beam([end, 170, 305], [s * 1127, -597, 354], 91, 91, trim);
    beam([end, 170, 351], [s * 1127, -597, 400], 44, 8, frame);
    for (let j = 0; j < 6; j++) bolt(end - s * (34 + j * 27), 23 - j * 107, 367 + j * 7, 5);
    beam([s * 1127, -487, 337], [s * 1150, -478, 1380], 98, 96, trim);
    slab(s * 1334, 348, 591, 209, 655, 794, trim, 26);
    slab(s * 1334, 45, 598, 226, 51, 763, rubber, 16);
    slab(s * 1581, 340, -304, 902, 622, 111, trim, 8);
  }
  for (let i = -6; i < 6; i++) {
    const x = 289 * i;
    slab(x, -503, 69, 280, 56, 58, rim, 7);
    for (let j = 0; j < 6; j++) slab(x - 93 + 37 * j, -498, 73, 24, 13, 5, rubber, 4);
  }
  // Rubber window seals follow the creases in the nose and the side windows.
  for (const sign of [-1, 1]) {
    const edge = sign > 0 ? right : left;
    beam([edge, 40, -180], [sign * 1620, 137, 298], 76, 184, trim);
    beam([edge, 7, -185], [sign * 1620, 89, 298], 23, 190, rubber);
    beam([edge, -3, -114], [sign * 1620, 79, 363], 6, 7, frame);
  }
  // Tinted band and corner reflections. Keep the central runway view clear.
  const canopy = face(
    0,
    -312,
    -430,
    8730,
    1236,
    (c, _, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#023044aa');
      g.addColorStop(0.18, '#17546733');
      g.addColorStop(0.47, '#14669203');
      g.addColorStop(0.83, '#ffffff04');
      g.addColorStop(1, '#c5ebff37');
      rect(c, 0, 0, w, h, g);
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(w / 2 - 1340 + i * 52, 0);
        c.rotate(-0.49);
        rect(c, 0, 0, i === 0 ? 33 : 5, h * 1.4, '#dffbff12');
        c.restore();
      }
    },
    { transparent: true, lit: true, scale: 0.2 },
  );
  canopy.material.depthWrite = false;
  if (!ga) {
    const wiper = group(304, 44, -225);
    barrel(0, 0, 5, 20, 39, 0x10171e, wiper);
    for (const y of [-4, 6]) beam([0, y, 3], [-307, y - 31, 16], 6, 5, 0x171d22, wiper);
    beam([-307, -32, 16], [-418, -42, 20], 14, 7, 0x262b30, wiper);
    beam([-219, -37, 18], [-614, -48, 18], 8, 5, 0x0e161b, wiper);
    beam([-219, -40, 22], [-614, -51, 22], 2, 3, 0x4d575b, wiper);
    batchSolids(wiper);
    rainOnGlass(k, animate, wiper);
  } else {
    rainOnGlass(k, animate, null);
    // Light aircraft cowl and compass pod above the panel.
    cowling(k, deck, animate);
    if (family === 'cessna') {
      slab(111, 7, -73, 114, 73, 177, rubber, 16);
      slab(111, 6, -67, 98, 50, 10, rim, 9);
      face(
        111,
        6,
        -66,
        87,
        38,
        (c, d) => {
          rect(c, 0, 0, 87, 38, '#060b11', 5);
          label(c, digits(d.h), 43, 21, 24, '#ffe8b8');
          for (let i = 0; i < 8; i++) line(c, 9 + i * 10, 1, 9 + i * 10, 6, '#ece1c9', 1);
        },
        { live: true },
      );
    }
  }
  // Stepped instrument panel, undercut sun hood and a stitched padded lip.
  slab(0, 909, -30, 4260, 1680, 184, trim, 38);
  // Footwell, floor and cabin sides enclose the pilot's field of view when
  // looking down at the quadrant or looking out of a side window.
  slab(0, 1322, 1810, 7060, 166, 2630, 0x131a20);
  slab(0, 1030, 12, 4290, 685, 141, 0x202830, 22);
  for (const side of [-1, 1]) {
    slab(side * 1370, 722, 1530, 134, 1300, 1880, deck.trim, 34);
    slab(side * 1300, 349, 1447, 116, 551, 1240, deck.color, 20);
    slab(side * 1285, 105, 1402, 128, 57, 1384, rubber, 17);
  }
  slab(0, 403, -4, 1830, 650, 64, deck.color, 34);
  slab(0, 125, 4, 1824, 136, 42, 0x1e262d, 14);
  slab(0, 75, -18, 1850, 72, 319, 0x1d2429, 15);
  const bottom = ga ? 52 : 55;
  slab(0, bottom - 7, 47, 1764, 24, 229, 0x22272c, 11);
  const leather = ga ? 0x1d1d1e : 0x1e262d;
  slab(0, 34, 35, 1520, 19, 208, leather, 9);
  for (const side of [-1, 1]) {
    const start = side * 667;
    tube(
      [
        [start, 37, -73],
        [start + side * 76, 41, -41],
        [start + side * 151, 63, 16],
        [start + side * 185, 89, 53],
      ],
      19,
      leather,
    );
  }
  // Bowed edge welt underneath the glass, set back above the controls.
  for (const offset of [0, 5])
    tube(
      [
        [-805, 60 + offset, -7],
        [-612, 30 + offset, -72],
        [-205, 22 + offset, -112],
        [265, 24 + offset, -106],
        [688, 32 + offset, -83],
        [809, 69 + offset, -12],
      ],
      offset ? 4 : 6,
      offset ? 0x5c6468 : rubber,
    );

  slab(0, bottom - 11, 51, 1751, 14, 18, rubber, 6);
  slab(0, bottom + 2, 49, 1742, 3, 8, 0x525b66, 1);
  slab(0, 152, 31, 1742, 11, 54, 0x14191e, 4);
  slab(0, 153, 32, 1734, 2, 10, 0x829097);
  slab(0, 161, -4, 1760, 11, 22, 0x13191e, 3);
  for (const sign of [-1, 1]) {
    const g = group(sign * 1054, 0, 0, k.fixed);
    g.rotation.y = -sign * 0.68;
    slab(0, 395, 48, 502, 641, 172, deck.color, 25, g);
    slab(0, 90, 130, 521, 70, 374, rubber, 22, g);
    slab(9, 400, 55, 394, 361, 18, trim, 16, g);
    slab(9, 403, 59, 373, 338, 19, deck.color, 13, g);
    slab(9, 273, 68, 124, 47, 27, rubber, 12, g);
    slab(9, 267, 78, 106, 24, 34, 0x727b81, 6, g);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) bolt(9 + sx * 175, 403 + sy * 154, 63, 5, g);
    for (let i = 0; i < 6; i++) {
      slab(-69 + i * 34, 134, 64, 29, 56, 22, rim, 5, g);
      barrel(-69 + i * 34, 128, 81, 9, 18, 0xc5c8c5, g);
    }
  }
  for (const x of [-810, 785]) {
    tube(
      [
        [x - 70, 59, 30],
        [x - 34, 39, 12],
        [x, 33, -25],
        [x + 44, 35, -52],
        [x + 66, 54, -88],
      ],
      9,
      rubber,
    );
    for (let i = -3; i <= 3; i++) slab(x + 21 * i, 127, 14, 10, 43, 12, rubber, 3);
  }
}

function flightControls(k, deck, a, animate) {
  const { group, slab, tube, barrel, beam, ring, bolt, hit, face } = k;
  const mode = deck.control,
    side = ['stick', 'side'].includes(mode);
  if (side) {
    // Side console and flexible boot underneath the moving stick.
    slab(-511, 894, 314, 267, 714, 353, deck.trim, 46);
    slab(-502, 578, 323, 242, 99, 350, rubber, 24);
    slab(-503, 671, 324, 182, 54, 15, deck.color, 9);
    for (let i = 0; i < 5; i++) {
      const y = 551 - 9 * i;
      beam([-438, y, 219], [-438, y - 9, 219], 123 - 12 * i, 0, i % 2 ? rubber : 0x272d32, k.fixed, true);
    }
    beam([-436, 523, 219], [-436, 461, 263], 42, 0, 0x393e45, k.fixed, true);
    const stick = group(-436, 435, 311, k.controls);
    const grip = mode === 'side' ? 0x31353c : 0x181d22;
    tube(
      [
        [0, 137, -93],
        [0, 35, -28],
        [-7, -7, 6],
        [-1, -76, 2],
        [9, -96, -16],
      ],
      22,
      grip,
      stick,
    );
    for (let i = 0; i < 4; i++) barrel(-14, -8 - i * 17, 18, 10, 17, 0x202529, stick);
    slab(1, -96, 17, 62, 58, 49, grip, 17, stick);
    barrel(12, -100, 22, 11, 6, 0x090e12, stick);
    barrel(12, -100, 26, 8, 6, 0xe43d28, stick);
    barrel(-12, -89, 22, 7, 7, 0x555f62, stick);
    hit('stick', -2, -43, 24, 64, 171, {}, stick);
    if (mode === 'side') beam([0, -6, -26], [113, -11, -178], 24, 24, 0x363f47, stick, true);
    batchSolids(stick);
    animate.push((d, axes) => {
      stick.rotation.z = axes.bank * -0.25;
      stick.rotation.x = -axes.pitch * 0.22;
    });
  } else {
    const x = mode === 'light' ? -171 : deck.panel[0][1] * 0.73;
    const mount = group(x, 425, 168, k.controls);
    const wheel = group(0, 0, 0, mount);
    wheel.scale.set(mode === 'light' ? 0.93 : 1, mode === 'light' ? 0.67 : 0.84, 1);
    const span = mode === 'light' ? 126 : mode === 'wide' ? 164 : 146;
    const yoke = mode === 'light' ? 0x262426 : 0x181b1f;
    barrel(0, 0, -16, 28, 52, 0x252a30, mount);
    tube(
      [
        [0, 0, -56],
        [0, 58, -92],
        [0, 186, -161],
        [0, 298, -190],
      ],
      31,
      0x1a2027,
      mount,
    );
    ring(0, 0, -20, 34, 4, 0x3a434d, mount);
    for (const sign of [-1, 1]) {
      const path =
        mode === 'horns'
          ? [
              [0, 0, -6],
              [sign * 62, 5, 1],
              [sign * 115, -40, 13],
              [sign * span, -76, 29],
              [sign * (span - 9), -104, 31],
            ]
          : [
              [0, 0, -18],
              [sign * 66, 14, -11],
              [sign * (span - 18), 4, 4],
              [sign * span, -32, 18],
              [sign * (span - 7), -93, 25],
            ];
      tube(path, 16, yoke, wheel);
      const px = (span - 7) * sign;
      slab(px, -92, 46, 47, 39, 46, 0x282c2e, 11, wheel);
      slab(px, -102, 51, 30, 16, 13, rubber, 5, wheel);
      barrel(px + sign * 10, -83, 48, 5, 7, sign < 0 ? 0xba2a20 : 0x51595c, wheel);
      for (let i = 0; i < 3; i++) slab(px + sign * 6, -68 + i * 14, 37, 22, 4, 4, 0x393b3e, 2, wheel);
      hit('stick', px, -64, 51, 50, 102, {}, wheel);
      hit('stick', px * 0.68, -2, 20, Math.abs(px) * 0.67, 38, {}, wheel);
    }
    slab(0, 0, 25, 117, 76, 62, 0x25272b, 15, wheel);
    slab(0, 0, 28, 85, 46, 10, 0x11181f, 8, wheel);
    for (const x of [-49, 49]) bolt(x, 0, 28, 4, wheel);
    face(0, 0, 29, 80, 31, (c) => label(c, deck.id, 40, 16, 16, '#d3d6d8', 'center', 77, 'sans'), {
      lit: true,
      transparent: true,
      parent: wheel,
    });
    hit('stick', 0, 0, 30, 117, 78, {}, wheel);
    batchSolids(wheel);
    animate.push((d, axes) => {
      wheel.rotation.z = -axes.bank * 0.84;
      mount.position.z = 168 + axes.pitch * 26;
      mount.position.y = -430 + axes.pitch * 9;
    });
  }

  pedestal(k, deck, a, animate);
}

export function buildDeck(k, deck, a, settings, map) {
  const animate = [];
  windscreen(k, deck, animate);
  instruments(k, deck, settings, map);
  guidancePanel(k, deck, settings, animate);
  flightControls(k, deck, a, animate);
  batchSolids(k.fixed);
  return (data, axes) => {
    for (const fn of animate) fn(data, axes);
  };
}
