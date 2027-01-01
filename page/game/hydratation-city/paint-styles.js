// The paint styles a player keeps to use again on any car: the colour of the body, the
// stripes with their colour and the signature. They live in the preferences of the
// browser, `settings.paintStyles` and `settings.lastPaint`, so they work in rooms too.
import { hasMarks, marked, signCols, signRows } from './signature.js';
import { vinyls } from './speedway.js';

export const maxStyles = 24, nameLength = 24;
const ownPattern = vinyls.indexOf('signature');
const valid = (s) =>
  Number.isInteger(s?.bodyColor) && s.bodyColor >= 0 && s.bodyColor <= 0xffffff && !!vinyls[s.pattern] &&
  /^#[0-9a-f]{6}$/i.test(s.ink) && (s.pattern !== ownPattern || hasMarks(s.marks));

// Only what shows on the car. A signature without a single mark is a car without stripes.
export function styleOf({ bodyColor, pattern, ink, marks }) {
  if (pattern === ownPattern) return hasMarks(marks) ? { bodyColor, pattern, ink, marks } : { bodyColor, pattern: 0, ink };
  return { bodyColor, pattern, ink };
}
export function sameStyle(a, b) {
  const [x, y] = [styleOf(a), styleOf(b)];
  return x.bodyColor === y.bodyColor && x.pattern === y.pattern && x.marks === y.marks && (!x.pattern || x.ink === y.ink);
}
// `label` is the word before the number of a style without a name.
export function paintStyles(settings, save) {
  const list = Array.isArray(settings.paintStyles) ? settings.paintStyles.filter(valid) : [];
  const keep = () => {
    settings.paintStyles = list;
    save();
  };
  return {
    list,
    last: () => (valid(settings.lastPaint) ? settings.lastPaint : null),
    used(draft) {
      settings.lastPaint = styleOf(draft);
      save();
    },
    find: (draft) => list.find((s) => sameStyle(s, draft)),
    add(draft, label) {
      if (list.length >= maxStyles) return;
      let n = 1;
      while (list.some((s) => s.name === label + ' ' + n)) n++;
      list.push({ name: label + ' ' + n, ...styleOf(draft) });
      keep();
    },
    rename(style, name) {
      style.name = name.trim().slice(0, nameLength) || style.name;
      keep();
    },
    remove(style) {
      list.splice(list.indexOf(style), 1);
      keep();
    },
    // The signature drawn most recently, to start from on another car
    marks: () => [settings.lastPaint, ...list.slice().reverse()].find((s) => valid(s) && s.marks)?.marks,
  };
}

// The stripes of `addVinyl()` in view.js, in metres from the middle of the car
const bands = { 1: [[-0.268, -0.04], [0.04, 0.268]], 2: [[-0.438, -0.202], [-0.167, -0.113]], 3: [[-0.212, 0.212]] };
const hex = (color) => '#' + color.toString(16).padStart(6, '0');
// The car from above, nose up
export function drawStyle(canvas, style) {
  const W = (canvas.width = 60), H = (canvas.height = 120), c = canvas.getContext('2d'), metre = W / 2;
  c.beginPath();
  c.roundRect(3, 2, W - 6, H - 4, 14);
  c.clip();
  c.fillStyle = hex(style.bodyColor);
  c.fillRect(0, 0, W, H);
  c.fillStyle = style.ink;
  for (const [a, b] of bands[style.pattern] ?? []) c.fillRect(W / 2 + a * metre, 0, (b - a) * metre, H);
  if (style.pattern === ownPattern) {
    const w = (W - 12) / signCols, h = H / signRows;
    for (let row = 0; row < signRows; row++) for (let col = 0; col < signCols; col++)
      if (marked(style.marks, col, row)) c.fillRect(6 + col * w, row * h, w + 0.3, h + 0.3);
  }
  c.fillStyle = '#16202b';
  c.beginPath();
  c.roundRect(9, H * 0.3, W - 18, H * 0.12, 5);
  c.roundRect(10, H * 0.74, W - 20, H * 0.09, 5);
  c.fill();
}
