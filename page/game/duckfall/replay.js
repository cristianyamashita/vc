import { LEVELS, today } from './courses.js';
import { COOLDOWN } from './physics.js';

// A link encodes only the layout and each launch tick and aim point.
// The receiver runs their own simulation and never imports another save.
export function readLink(hash) {
  const [id, ...data] = hash.slice(1).split('/');
  if (id.length === 8) {
    if (!/^20\d{6}$/.test(id)) return null;
    const date = new Date(Date.UTC(+id.slice(0, 4), +id.slice(4, 6) - 1, +id.slice(6)));
    if (today(date) !== id) return null;
  } else if (!/^[1-9]\d?$/.test(id) || Number(id) > LEVELS) return null;
  const shots = [];
  let previous = -COOLDOWN;
  if (data.length > 4) return null;
  for (const shot of data) {
    if (!/^\d{1,9},-?\d{1,4},-?\d{1,4}$/.test(shot)) return null;
    const [tick, x, y] = shot.split(',').map(Number);
    if (tick - previous < COOLDOWN || Math.abs(x) > 1100 || y < -200 || y > 1100) return null;
    shots.push([tick, x / 100, y / 100]);
    previous = tick;
  }
  return { id, shots };
}

export function link(id, shots) {
  return (
    '#' +
    [id, ...shots.map(([tick, x, y]) => [tick, Math.round(x * 100), Math.round(y * 100)].join(','))].join('/')
  );
}
