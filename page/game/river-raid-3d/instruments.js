import { altitude, river, unit, clamp } from './flight.js';

function arc(c, x, y, r, a, b, color, width) {
  c.beginPath();
  c.arc(x, y, r, a, b);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function line(c, x, y, u, v, color, width = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function dial(c, speed) {
  c.clearRect(0, 0, 320, 320);
  const start = Math.PI * 0.78,
    end = Math.PI * 2.22;
  const fill = c.createRadialGradient(160, 160, 10, 160, 160, 156);
  fill.addColorStop(0, '#07141e6b');
  fill.addColorStop(1, '#07141ea3');
  c.fillStyle = fill;
  c.beginPath();
  c.arc(160, 160, 151, 0, Math.PI * 2);
  c.fill();
  arc(c, 160, 160, 151, 0, Math.PI * 2, '#ffffff63', 2);
  for (let i = 0; i <= 50; i++) {
    const a = start + ((end - start) * i) / 50,
      x = Math.cos(a),
      y = Math.sin(a),
      r = i % 5 === 0 ? 107 : 117;
    line(
      c,
      160 + r * x,
      160 + r * y,
      160 + 125 * x,
      160 + 125 * y,
      i > 44 ? '#ff774e' : '#e2ecf2',
      i % 5 === 0 ? 4 : 2,
    );
  }
  arc(c, 160, 160, 137, start, end, '#e9f6ff5a', 7);
  const a = start + (end - start) * clamp(speed / 610, 0, 1);
  arc(c, 160, 160, 137, start, a, '#ffbd43', 8);
  line(
    c,
    160 + 98 * Math.cos(a),
    160 + 98 * Math.sin(a),
    160 + 145 * Math.cos(a),
    160 + 145 * Math.sin(a),
    '#ffce6a',
    5,
  );
}

function radar(c, game, time) {
  c.clearRect(0, 0, 320, 320);
  c.save();
  c.beginPath();
  c.arc(160, 160, 150, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = '#061e21cf';
  c.fillRect(0, 0, 320, 320);
  const X = (x) => 160 + (x - game.x) * 1.12,
    Y = (s) => 237 - (s - game.s) * 0.88;
  for (const side of ['left', 'right']) {
    c.beginPath();
    for (let i = -20; i <= 340; i += 4) {
      const r = river(game.s + (237 - i) / 0.88, game.level);
      c.lineTo(X(r[side]), i);
    }
    c.strokeStyle = '#91e1cd';
    c.lineWidth = 2.5;
    c.stroke();
    const edge = side === 'left' ? 0 : 320;
    c.lineTo(edge, 340);
    c.lineTo(edge, -20);
    c.fillStyle = '#4488739c';
    c.fill();
  }
  for (let i = 0; i < 320; i += 40) {
    line(c, i, 0, i, 320, '#9ef3de35');
    line(c, 0, i, 320, i, '#9ef3de35');
  }
  for (const r of [75, 150, 225]) arc(c, 160, 237, r, 0, Math.PI * 2, '#9ef3de45', 1.8);
  c.fillStyle = '#d8e8e4';
  for (const f of game.features) {
    const x = X(f.x),
      y = Y(f.s);
    if (f.type === 'bridge') {
      line(c, 0, y, 320, y, '#e4f6e081', 4);
      for (const k of [-1, 1]) c.fillRect(x + k * f.pier * 1.12 - 4, y - 8, 8, 16);
    } else {
      c.beginPath();
      c.ellipse(x, y, 12, 14, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.save();
  c.translate(160, 237);
  c.rotate(Math.sin(time * 1.34) * 1.08);
  const gradient = c.createLinearGradient(-70, 0, 0, 0);
  gradient.addColorStop(0, '#89ffdd00');
  gradient.addColorStop(1, '#89ffdd3a');
  c.fillStyle = gradient;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(-150, -320);
  c.lineTo(0, -320);
  c.fill();
  line(c, 0, 0, 0, -320, '#94f4d576', 2);
  c.restore();
  for (const e of game.contacts) {
    const x = X(e.x),
      y = Y(e.s);
    c.fillStyle = e.type === 'fuel' ? '#ffcf59' : '#ff6656';
    c.shadowColor = c.fillStyle;
    c.shadowBlur = 9;
    if (e.type === 'fuel') c.fillRect(x - 6, y - 6, 12, 12);
    else {
      c.beginPath();
      c.arc(x, y, 6.3, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.shadowBlur = 0;
  c.fillStyle = 'white';
  c.beginPath();
  c.moveTo(160, 216);
  c.lineTo(174, 250);
  c.lineTo(160, 243);
  c.lineTo(146, 250);
  c.fill();
  c.restore();
  arc(c, 160, 160, 151, 0, Math.PI * 2, '#dbfff4af', 2.2);
  for (let i = 0; i < 36; i++) {
    const x = Math.sin((i * Math.PI) / 18),
      y = Math.cos((i * Math.PI) / 18),
      l = i % 9 === 0 ? 138 : 146;
    line(c, 160 + x * l, 160 + y * l, 160 + 154 * x, 160 + 154 * y, '#e5fff3b0', 2);
  }
}
function compass(c, bank) {
  c.clearRect(0, 0, 600, 92);
  c.font = '600 22px ui-monospace, monospace';
  c.textAlign = 'center';
  const heading = (-bank * 0.24 * 180) / Math.PI;
  for (let i = -60; i <= 60; i += 5) {
    const x = 300 + (i - heading) * 6;
    if (x < 0 || x > 600) continue;
    c.globalAlpha = Math.min(1, x / 80, (600 - x) / 80);
    line(c, x, 36, x, i % 15 ? 45 : 55, 'white', i % 15 ? 2 : 3);
    if (i % 15 === 0) {
      c.fillStyle = i ? '#fff' : '#ffcf64';
      c.fillText(i === 0 ? 'N' : String((360 + i) % 360).padStart(3, '0'), x, 25);
    }
  }
  c.globalAlpha = 1;
  c.fillStyle = '#ffbf41';
  c.beginPath();
  c.moveTo(300, 55);
  c.lineTo(292, 70);
  c.lineTo(308, 70);
  c.fill();
}
function sight(c, game, view) {
  const w = c.canvas.clientWidth,
    h = c.canvas.clientHeight;
  const scale = Math.min(window.devicePixelRatio, 2);
  if (c.canvas.width !== Math.round(w * scale) || c.canvas.height !== Math.round(h * scale)) {
    c.canvas.width = Math.round(w * scale);
    c.canvas.height = Math.round(h * scale);
  }
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.clearRect(0, 0, w, h);
  if (game.respawn > 0) {
    c.fillStyle = 'rgba(230,63,14,' + Math.max(0, (game.respawn - 0.81) * 1.25) + ')';
    c.fillRect(0, 0, w, h);
    return;
  }
  c.shadowBlur = 3;
  c.shadowColor = '#06121d';
  const r = river(game.s, game.level);
  for (const k of [-1, 1]) {
    const gap = k === -1 ? game.x - r.left : r.right - game.x;
    if (gap >= 31) continue;
    const x = k === -1 ? 0 : w;
    const gradient = c.createLinearGradient(x, 0, x - k * w * 0.14, 0);
    gradient.addColorStop(0, 'rgba(255,65,22,' + clamp((31 - gap) * 0.026, 0, 0.7) + ')');
    gradient.addColorStop(1, 'rgba(255,70,22,0)');
    c.fillStyle = gradient;
    c.fillRect(0, 0, w, h);
  }
  // Brackets show the laterally aligned target. There is no automatic steering.
  for (const e of game.contacts) {
    if (e.s < game.s - 5) continue;
    const fuel = e.type === 'fuel';
    const air = ['jet', 'helicopter'].includes(e.type);
    const p = view.project(e.x, air ? altitude : 3, e.s);
    const q = view.project(e.x + e.w, air ? altitude : 3, e.s);
    if (!p.visible) continue;
    const x = p.x * w,
      y = p.y * h;
    const size = clamp((q.x - p.x) * w, 12, 66);
    const aim = Math.abs(e.x - game.x) < e.w + 2 * unit;
    const color = fuel ? '#ffcf4d' : aim ? '#aaffde' : '#ff765e';
    if (aim) {
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const u = x + a * (size + 4),
            v = y + b * (size * 0.65 + 3);
          line(c, u, v, u - 7 * a, v, color, 2);
          line(c, u, v, u, v - 7 * b, color, 2);
        }
    }
    c.fillStyle = color;
    const top = y - size * 0.72 - 10;
    if (fuel) {
      c.beginPath();
      c.arc(x, top - 4, 11, 0, Math.PI * 2);
      c.fill();
      c.shadowBlur = 0;
      line(c, x - 6, top - 4, x + 6, top - 4, '#312715', 3);
      line(c, x, top - 10, x, top + 2, '#312715', 3);
      c.shadowBlur = 3;
    } else {
      c.beginPath();
      c.moveTo(x - 5, top - 5);
      c.lineTo(x, top);
      c.lineTo(x + 5, top - 5);
      c.lineWidth = 2.3;
      c.strokeStyle = color;
      c.stroke();
    }
  }
  const p = view.project(game.x, altitude, game.s + 92);
  const x = p.x * w,
    y = p.y * h,
    color = '#effffecc';
  arc(c, x, y, 10, 0, 2 * Math.PI, color, 1.5);
  for (const k of [-1, 1]) {
    line(c, x + 7 * k, y, x + 19 * k, y, color, 1.6);
    line(c, x, y + 8 * k, x, y + 14 * k, color, 1.6);
  }
  if (game.shield > 0) {
    const ship = view.project(game.x, altitude, game.s);
    arc(
      c,
      ship.x * w,
      ship.y * h,
      h * 0.105,
      -Math.PI / 2,
      (Math.PI * 2 * game.shield) / 2.1 - Math.PI / 2,
      '#afffe29e',
      2,
    );
  }
}
export function instruments($) {
  const dialCtx = $('dial').getContext('2d'),
    compassCtx = $('compass').getContext('2d');
  const radarCtx = $('radar').getContext('2d'),
    aimCtx = $('aim').getContext('2d');
  const text = (id, x) => {
    if ($(id).textContent !== x) $(id).textContent = x;
  };
  const score = (n) => String(Math.floor(n)).padStart(6, '0');
  let previous = -1,
    last = -1;
  return function update(game, view, state, best, lang, time) {
    const speed = Math.round(game.speed * 3.6);
    if (previous !== speed) {
      dial(dialCtx, speed);
      previous = speed;
    }
    if (last < 0 || time - last > 0.033 || state !== 'playing') {
      compass(compassCtx, game.bank);
      radar(radarCtx, game, time);
      last = time;
    }
    if (state === 'playing') sight(aimCtx, game, view);
    else aimCtx.clearRect(0, 0, aimCtx.canvas.width, aimCtx.canvas.height);
    text('velocity', String(speed));
    text('distance', (game.run / 1000).toFixed(2).replace('.', lang === 'pt' ? ',' : '.') + ' km');
    text('points', score(game.score));
    text('record', score(Math.max(best, game.score)));
    const fuel = Math.ceil(game.fuel / 2);
    text('percent', fuel + '%');
    $('gauge').setAttribute('aria-valuenow', fuel);
    $('gauge').firstElementChild.style.width = fuel + '%';
    $('gas').classList.toggle('low', fuel <= 25);
    [...$('lives').children].forEach((el, i) => (el.style.opacity = game.lives > i ? '1' : '.24'));
  };
}
