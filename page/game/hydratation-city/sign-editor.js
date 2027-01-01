// The grid where a player draws the signature of the car. It works on `draft`, which the
// camera shows on the car at the same time. `done()` goes back to the colours.
import { blankMarks, hasMarks, invertMarks, marked, randomMarks, setMarks, signCols, signRows } from './signature.js';

const brushes = {
  signDot: (col, row) => [[col, row]],
  signLine: (col, row) => Array.from({ length: signCols }, (_, x) => [x, row]),
  signColumn: (col) => Array.from({ length: signRows }, (_, y) => [col, y]),
};
const W = 13, H = 11;

export function signEditor({ element, button, t }, draft, done) {
  const editor = element('div');
  editor.className = 'neon-editor sign-editor';
  element('p', t('signHelp'), editor);
  const desk = element('div', '', editor);
  desk.className = 'sign-desk';
  const sheet = element('div', '', desk), tools = element('div', '', desk);
  tools.className = 'sign-tools';
  element('small', t('signFront'), sheet);
  const canvas = element('canvas', '', sheet), c = canvas.getContext('2d');
  element('small', t('signBack'), sheet);
  const scale = Math.min(2, Math.ceil(devicePixelRatio));
  canvas.width = signCols * W * scale;
  canvas.height = signRows * H * scale;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', t('signature') + '. ' + t('signKeys'));
  const body = '#' + draft.bodyColor.toString(16).padStart(6, '0');
  const line = parseInt(body.slice(1, 3), 16) * 0.3 + parseInt(body.slice(3, 5), 16) * 0.59 + parseInt(body.slice(5), 16) * 0.11 > 110 ? '#0004' : '#fff5';

  let brush = 'signDot', mirror = false, stroke = null, cursor = null;
  const past = [];
  // One step back for each stroke or button
  const remember = () => past.push(draft.marks) > 60 && past.shift();
  function change(marks) {
    if (marks === draft.marks) return;
    remember();
    draft.marks = marks;
    refresh();
  }
  function paint(col, row, on) {
    const cells = brushes[brush](col, row);
    if (mirror) cells.push(...cells.map(([x, y]) => [signCols - 1 - x, y]));
    draft.marks = setMarks(draft.marks, cells, on);
  }
  const tool = (name, key, run, parent = tools) => button(t(name), run, parent, key);
  const kinds = element('div', '', tools);
  kinds.className = 'sign-brushes';
  const pens = Object.keys(brushes).map((name, i) => {
    const pen = tool(name, String(i + 1), () => { brush = name; refresh(); }, kinds);
    pen.dataset.brush = name;
    return pen;
  });
  const both = tool('signMirror', 'M', () => { mirror = !mirror; refresh(); });
  const undo = tool('signUndo', 'Z', () => {
    draft.marks = past.pop();
    refresh();
  });
  tool('signInvert', 'I', () => change(invertMarks(draft.marks)));
  tool('signRandom', 'R', () => change(randomMarks()));
  const clear = tool('signClear', 'C', () => change(blankMarks));
  button(t('signDone'), done, tools, 'Enter').className = 'neon-apply';

  function refresh() {
    for (const pen of pens) pen.setAttribute('aria-pressed', String(pen.dataset.brush === brush));
    both.setAttribute('aria-pressed', String(mirror));
    undo.disabled = !past.length;
    clear.disabled = !hasMarks(draft.marks);
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.fillStyle = body;
    c.fillRect(0, 0, signCols * W, signRows * H);
    c.fillStyle = draft.ink;
    for (let row = 0; row < signRows; row++) for (let col = 0; col < signCols; col++)
      if (marked(draft.marks, col, row)) c.fillRect(col * W, row * H, W, H);
    c.fillStyle = line;
    for (let col = 1; col < signCols; col++) c.fillRect(col * W - 0.5, 0, col === signCols / 2 ? 2 : 1, signRows * H);
    for (let row = 1; row < signRows; row++) c.fillRect(0, row * H - 0.5, signCols * W, row % 6 ? 1 : 2);
    if (cursor) {
      c.strokeStyle = '#00bfa7';
      c.lineWidth = 2;
      c.strokeRect(cursor[0] * W + 1, cursor[1] * H + 1, W - 2, H - 2);
    }
  }
  const clamp = (v, top) => Math.max(0, Math.min(top - 1, v));
  const cellAt = (e) => {
    const box = canvas.getBoundingClientRect();
    return [
      clamp(Math.floor((e.clientX - box.left) / box.width * signCols), signCols),
      clamp(Math.floor((e.clientY - box.top) / box.height * signRows), signRows),
    ];
  };
  canvas.onpointerdown = (e) => {
    if (e.button) return;
    canvas.setPointerCapture(e.pointerId);
    const [col, row] = cellAt(e);
    cursor = null;
    remember();
    // The first cell decides whether this stroke paints or erases.
    stroke = { col, row, on: !marked(draft.marks, col, row) };
    paint(col, row, stroke.on);
    refresh();
  };
  canvas.onpointermove = (e) => {
    if (!stroke) return;
    const [col, row] = cellAt(e), steps = Math.max(Math.abs(col - stroke.col), Math.abs(row - stroke.row));
    if (!steps) return;
    // A fast drag skips cells between two events.
    for (let i = 1; i <= steps; i++)
      paint(Math.round(stroke.col + (col - stroke.col) * i / steps), Math.round(stroke.row + (row - stroke.row) * i / steps), stroke.on);
    Object.assign(stroke, { col, row });
    refresh();
  };
  canvas.onpointerup = canvas.onpointercancel = () => { stroke = null; };
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  canvas.onkeydown = (e) => {
    const step = arrows[e.key];
    if (!step && e.key !== ' ') return;
    e.preventDefault();
    e.stopPropagation();
    cursor ??= [signCols / 2, 0];
    if (step) cursor = [clamp(cursor[0] + step[0], signCols), clamp(cursor[1] + step[1], signRows)];
    else {
      remember();
      paint(...cursor, !marked(draft.marks, ...cursor));
    }
    refresh();
  };
  canvas.onblur = () => {
    cursor = null;
    refresh();
  };
  refresh();
  canvas.focus({ preventScroll: true });
}
