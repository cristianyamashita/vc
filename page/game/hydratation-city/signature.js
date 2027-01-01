// The signature of a player: stripes along the car painted cell by cell, like a bar
// code. Row 0 is at the nose and column 0 on the left of whoever drives. The rows
// stretch with the length of the car, so that one drawing fits every model.
// Each row is three hex digits. No DOM or Three.js here, the room server runs it too.
export const signCols = 12, signRows = 36;
const digits = signCols / 4, size = signRows * digits, piece = 12;
export const blankMarks = '0'.repeat(size);
export const validMarks = (marks) => typeof marks === 'string' && marks.length === size && /^[0-9a-f]+$/.test(marks);
export const hasMarks = (marks) => validMarks(marks) && marks !== blankMarks;

const bit = (col) => 1 << (signCols - 1 - col);
const readRow = (marks, row) => parseInt(marks.slice(row * digits, (row + 1) * digits), 16);
const packRows = (rows) => rows.map((row) => row.toString(16).padStart(digits, '0')).join('');
const unpackRows = (marks) => Array.from({ length: signRows }, (_, row) => readRow(marks, row));
export const marked = (marks, col, row) => !!(readRow(marks, row) & bit(col));
export function setMarks(marks, cells, on) {
  const rows = unpackRows(marks);
  for (const [col, row] of cells) {
    if (col < 0 || row < 0 || col >= signCols || row >= signRows) continue;
    rows[row] = on ? rows[row] | bit(col) : rows[row] & ~bit(col);
  }
  return packRows(rows);
}
export const invertMarks = (marks) => packRows(unpackRows(marks).map((row) => row ^ ((1 << signCols) - 1)));
// Dashes of several lengths on both sides of a spine, as a first idea to change.
export function randomMarks(random = Math.random) {
  const cells = [], spine = 3 + Math.floor(random() * 5);
  for (let row = 0; row < signRows; ) {
    const thick = 1 + Math.floor(random() * 2), left = Math.floor(random() * 4), right = Math.floor(random() * 5);
    for (let y = row; y < row + thick; y++) for (let x = spine - left; x <= spine + 1 + right; x++) cells.push([x, y]);
    row += thick + 1;
  }
  return setMarks(blankMarks, cells, true);
}

// A room takes 18 characters for a command, so the drawing goes ahead of the order
// in pieces. They wait in `p.sign` until the order with the colours arrives.
export const signOrders = (marks) =>
  Array.from({ length: size / piece }, (_, i) => 'sig-' + i + marks.slice(i * piece, (i + 1) * piece));
export function takeSignature(p, key) {
  const match = /^sig-([0-8])([0-9a-f]{12})$/.exec(key);
  if (!match) return 'busy';
  const at = match[1] * piece, held = validMarks(p.sign) ? p.sign : blankMarks;
  p.sign = held.slice(0, at) + match[2] + held.slice(at + piece);
  return 'ok';
}
