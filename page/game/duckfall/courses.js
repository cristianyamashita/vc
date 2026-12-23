// Coordinates are metres. A tower is built upwards from the top of its pontoon.
export const DECK = 0.54;
export const LEVELS = 18;

export function today(date = new Date()) {
  return date.toISOString().slice(0, 10).replaceAll('-', '');
}

export function course(id) {
  const daily = id.length === 8;
  const n = Number(id);
  let seed = n;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const parts = [];
  function piece(kind, x, y, w, h, d, z = 0, extra = {}) {
    parts.push({ kind, x, y, z, w, h, d, ...extra });
  }
  function raft(x, w) {
    piece('raft', x, DECK - 0.4, w, 0.8, 2.75);
  }
  function shield(x, y, range, speed = 1.72, phase = 0) {
    piece('shield', x, y, 1.86, 1.86, 0.4, 2.38, { range, speed, phase });
  }

  // Each layer rests on the preceding one. Short strings describe the pattern
  // from bottom to top. The centre of mass stays over the supports at rest.
  let ducks = 0;
  function tower(x, width, pattern, style = ducks % 4) {
    let y = DECK;
    const layer = (kind, w, h, offset = 0, d = 1.6) => piece(kind, x + offset, y + h / 2, w, h, d);
    for (const code of pattern) {
      let h;
      switch (code) {
        case 'C':
        case 'V':
        case 'P': {
          h = code === 'P' ? 1.28 : 1.84;
          const w = Math.min(width * 0.27, 1.1);
          for (const sign of [-1, 1])
            layer(code === 'V' ? 'violet' : 'blue', w, h, sign * (width * 0.42 - w / 2));
          break;
        }
        case '=':
        case '-':
          h = code === '=' ? 0.53 : 0.4;
          layer(code === '=' ? 'aqua' : 'violet', width, h, 0, 1.85);
          break;
        case 'X':
        case 'B':
        case 'I':
          h = code === 'I' ? 2.04 : 1.38;
          layer(code === 'X' ? 'charge' : code === 'B' ? 'violet' : 'aqua', 1.38, h, 0, 1.48);
          break;
        case 'T':
          h = 1.38;
          layer('charge', 1.38, h);
          const side = Math.min(0.88, (width - 1.68) / 2);
          for (const sign of [-1, 1]) layer('violet', side, h, sign * (width * 0.47 - side / 2));
          break;
        case 'M':
          h = 0.64;
          layer('steel', width, h);
          break;
        case 'D':
          h = 1.7;
          piece('duck', x, y + 0.85, 1.56, h, 1.64, 0, { style });
          ducks++;
          break;
        default:
          throw new Error(code);
      }
      y += h;
    }
  }

  function pier(x, w, pattern, style) {
    raft(x, w + 0.18);
    tower(x, w, pattern, style);
  }
  function twins(a, b, separation = 2.12) {
    pier(-separation, 3.18, a, 1);
    pier(separation, 3.18, b, 0);
  }
  function trio(left, middle, right) {
    pier(-3.68, 2.9, left, 2);
    pier(0, 3.3, middle, 0);
    pier(3.68, 2.9, right, 1);
  }
  function bridge(lower, upper, w = 6.7) {
    raft(0, w + 0.22);
    tower(0, w, lower);
    const height = Math.max(...parts.map((p) => p.y + p.h / 2));
    for (const sign of [-1, 1]) {
      const first = parts.length;
      tower(sign * (w * 0.293), 2.42, upper, sign === 1 ? 0 : 2);
      for (const p of parts.slice(first)) p.y += height - DECK;
    }
  }
  if (daily) {
    const choices = ['X-C=D', 'P=B-D', 'I=X-D', 'C=V-D', 'B-P=D', 'V=X=D', 'PMI=D'];
    const pick = () => choices[Math.floor(random() * choices.length)];
    trio(pick(), random() < 0.5 ? 'C=T=D' : 'X-V=D', pick());
    const speed = 1.28 + random() * 0.65;
    shield(0, 2.25 + random() * 0.6, 3.6, speed, random() * 6);
    shield(0, 4.7 + random(), 3.6, speed, random() * 6);
  } else {
    switch (n) {
      case 1:
        pier(0, 5.36, 'C=T=D');
        break;
      case 2:
        pier(0, 3.7, 'V=P=D', 1);
        break;
      case 3:
        bridge('X=', 'C-D');
        break;
      case 4:
        twins('C=D', 'B-P=D');
        break;
      case 5:
        pier(0, 4.8, 'V=XMD', 2);
        shield(0, 4.2, 2.55);
        break;
      case 6:
        bridge('C-', 'X=D');
        break;
      case 7:
        twins('P=V-D', 'X-P=D');
        shield(0, 4.85, 2.65);
        break;
      case 8:
        trio('B-D', 'C=T=D', 'B-D');
        break;
      case 9:
        bridge('B-', 'IMD');
        shield(0, 2, 2.5);
        break;
      case 10:
        twins('B=I-D', 'V=X=D', 2.84);
        shield(0, 3.5, 2.85, 2);
        break;
      case 11:
        trio('X-D', 'X-C=D', 'X-D');
        break;
      case 12:
        bridge('XMC=', 'D', 7.9);
        shield(0, 1.68, 3.3, 2.2);
        break;
      case 13:
        trio('V=P=D', 'X-D', 'V=P=D');
        shield(0, 2.05, 3.45);
        break;
      case 14:
        twins('V=XMD', 'P=V-D');
        shield(0, 2, 2.5, 2.3);
        shield(0, 4.45, 2.5, 2.3, Math.PI);
        break;
      case 15:
        bridge('PM', 'I-D');
        shield(0, 3, 3, 2);
        shield(0, 5.2, 3, 1.7);
        break;
      case 16:
        trio('XMI-D', 'C=X=D', 'XMI-D');
        shield(0, 1.52, 3.4, 2.36);
        break;
      case 17:
        trio('V=X=D', 'BMI-D', 'C=B-D');
        shield(0, 4.85, 3.5);
        break;
      case 18:
        trio('B-P=D', 'XMV-D', 'PMI=D');
        shield(0, 2.32, 3.8, 2.16);
        shield(0, 4.86, 3.8, 1.9, 2);
        break;
      default:
        throw new Error('Unknown course');
    }
  }
  const par = daily ? 2 : (n <= 6 && n !== 4) || n === 9 || n === 12 ? 1 : 2;
  const width = Math.max(...parts.map((p) => Math.abs(p.x) * 2 + p.w));
  return { id, parts, ducks, daily, par, balls: par + 2, width };
}
