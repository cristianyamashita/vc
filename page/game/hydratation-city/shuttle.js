import { prison } from './prison.js';
import { point, regional } from './world.js';

// Stations in travel order. Sample the highway itself so both directions
// follow its bends, with tighter curves in the terminal turning circles.
export function prisonLine() {
  const sections = [],
    stops = [],
    number = 105;
  let length = 0,
    x = 4154,
    z = 864;
  function to(X, Z, speed = 15) {
    const run = Math.hypot(X - x, Z - z);
    const dx = (X - x) / run,
      dz = (Z - z) / run;
    sections.push({ x, z, dx, dz, a: Math.atan2(dz, dx), start: length, run, speed });
    length += run;
    x = X;
    z = Z;
  }
  function stop(name, signZ, a) {
    stops.push({ x, z, a, name, number, sign: { x, z: signZ }, s: length });
  }
  function bend(cx, cz, X, Z) {
    const fromX = x,
      fromZ = z;
    for (let i = 1; i <= 20; i++) {
      const t = i / 20,
        u = 1 - t;
      to(u * u * fromX + 2 * t * u * cx + t * t * X, u * u * fromZ + 2 * t * u * cz + t * t * Z, 6);
    }
  }
  function ring(s, way) {
    const q = point(regional, s);
    return [q.x + way * 7.3 * Math.sin(q.a), q.z - way * 7.3 * Math.cos(q.a)];
  }
  to(4147, 864, 6);
  stop('prison', 871, Math.PI);
  to(4139, 864, 6);
  to(4118, 858, 9);
  to(3710, 858, 20);
  bend(3677, 858, ...ring(prison.station - 28, -1));
  for (let s = 850; s >= 30; s -= 10) to(...ring(s, -1), 21);
  bend(3893, 3, 3868, 3);
  to(1700, 3, 23);
  to(-100, 3);
  to(-166, 6, 10);
  bend(-174, 6, -174, 0);
  bend(-174, -6, -166, -6);
  to(-142, -6, 8);
  stop('Maré', -11, 0);
  to(-126, -6, 8);
  to(-94, -3, 10);
  to(1700, -3);
  to(3876, -3, 23);
  bend(3907, -3, ...ring(30, 1));
  for (let s = 40; s <= 860; s += 10) to(...ring(s, 1), 21);
  bend(3696, 852, 3715, 852);
  to(4118, 852, 20);
  to(4139, 846, 9);
  to(4154, 846, 6);
  bend(4165, 846, 4165, 855);
  bend(4165, 864, 4154, 864);
  // Brake in advance of a slower section, even across short samples.
  let speed = sections[0].speed;
  for (let i = sections.length - 1; i >= 0; i--) {
    const part = sections[i];
    part.exit = speed;
    speed = Math.min(part.speed, Math.sqrt(speed ** 2 + 7 * part.run));
  }
  return { number, sections, stops, length, color: 0xac4826, hours: '08:00–19:00' };
}
