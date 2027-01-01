// The game at the pool table of a villa: the screen, the cue, the turns and the
// sounds. Loaded on the first game. The physics are in pool-physics.js, the rules
// and the opponent in pool-rules.js and the picture in pool-view.js.
import { R, advance, copy, freeSpot, head, placeable, quiet, rack, step, strike, table } from './pool-physics.js';
import { bestSpot, groupOf, judge, legal, newGame, thinker } from './pool-rules.js';
import { paints, poolView } from './pool-view.js';
import { need, ready, sound } from './sound-bank.js';

const { PI, abs, atan2, hypot, max, min } = Math;

// Two balls, the rubber, the pocket and the tip: recordings of audio/pool.pack, or
// short sounds without files until they are there.
const takes = { ball: 5, rail: 3, cue: 4, pot: 1 };
function clacks(context, volume) {
  let burst, last;
  need('pool');
  const ping = (ctx, out, f, level, fade, type = 'sine') => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + fade);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + fade + 0.01);
  };
  const hiss = (ctx, out, f, level, fade, q = 1) => {
    if (burst?.sampleRate !== ctx.sampleRate) {
      burst = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate);
      burst.getChannelData(0).forEach((_, i, d) => (d[i] = Math.random() * 2 - 1));
    }
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
    s.buffer = burst;
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = q;
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + fade);
    s.connect(b).connect(g).connect(out);
    s.start(t);
    s.stop(t + fade + 0.01);
  };
  const clack = (kind, speed) => {
    const ctx = context(), v = volume();
    if (!ctx || !v) return;
    const out = ctx.createGain(), k = min(1, speed / 4.5) ** 0.7;
    out.gain.value = v;
    out.connect(ctx.destination);
    setTimeout(() => out.disconnect(), 1200);
    // Never the same recording twice in a row
    let take = 1 + Math.floor(Math.random() * takes[kind]);
    if (kind + take === last) take = 1 + (take % takes[kind]);
    const real = sound(ctx, 'pool', kind + take);
    if (real) {
      last = kind + take;
      const s = ctx.createBufferSource(), tone = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = real;
      s.playbackRate.value = 0.96 + 0.08 * Math.random();
      // A soft touch is darker, not only quieter.
      tone.type = 'lowpass';
      tone.frequency.value = 2500 + 15000 * k;
      g.gain.value = kind === 'pot' ? 0.8 : kind === 'cue' ? 0.15 + 0.75 * k : k;
      s.connect(tone).connect(g).connect(out);
      s.start();
    } else if (kind === 'ball') ping(ctx, out, 2350 + 300 * Math.random(), 0.5 * k, 0.035), ping(ctx, out, 5200, 0.28 * k, 0.016), hiss(ctx, out, 3600, 0.6 * k, 0.012);
    else if (kind === 'rail') ping(ctx, out, 118, 0.55 * k, 0.11), hiss(ctx, out, 420, 0.5 * k, 0.05);
    else if (kind === 'cue') ping(ctx, out, 760, 0.35 * k + 0.05, 0.03), hiss(ctx, out, 1500, 0.5 * k + 0.08, 0.022);
    else for (const [wait, f] of [[0, 190], [90, 150], [170, 128]]) setTimeout(() => (ping(ctx, out, f, 0.34, 0.1), hiss(ctx, out, 700, 0.35, 0.05)), wait);
  };
  // Decoded before the first blow, which has to be heard at once
  clack.load = () => context() && ready(context(), 'pool');
  return clack;
}

export function poolGame({ root, t, felt, context, volume, mate, me, closed }) {
  root.replaceChildren();
  const el = (tag, name, text, parent = root) => {
    const e = document.createElement(tag);
    if (name) e.className = name;
    if (text) e.textContent = text;
    parent.append(e);
    return e;
  };
  const control = (key, label, run, parent) => {
    const b = el('button', '', '', parent);
    if (key) el('kbd', '', key, b).setAttribute('aria-hidden', 'true');
    el('span', '', label, b);
    if (run) b.onclick = () => (run(), b.blur());
    return b;
  };
  root.setAttribute('aria-label', t('poolGame'));
  const canvas = el('canvas'), view = poolView(canvas, { felt }), clack = clacks(context, volume);
  const bar = el('div', 'pool-bar'), score = [el('div', 'pool-side', '', bar), el('div', 'pool-side', '', bar)];
  const tools = el('div', 'pool-tools', '', bar);
  control('C', t('poolCamera'), () => (overhead = !overhead), tools);
  control('N', t('poolNew'), () => menu(), tools);
  control('Esc', t('poolLeave'), () => close(), tools);
  const say = el('div', 'pool-say');
  say.setAttribute('role', 'status');
  const foot = el('div', 'pool-foot'), spin = el('div', 'pool-spin', '', foot), dot = el('i', '', '', spin);
  spin.title = t('poolSpin');
  const gauge = el('div', 'pool-power', '', foot), fill = el('i', '', '', gauge);
  const shootButton = control('␣', t('poolShoot'), null, foot), hint = el('p', '', '', foot), start = el('div', 'pool-menu');
  const held = new Set();
  let balls = rack(), game = newGame(true), mode = 'solo', stage = 'menu', on = true, before, events = [], rest = 0;
  let angle = 0, tilt = 0.34, overhead = false, pull = 0, charge = 0, tip = { across: 0, up: 0 }, drag = null, think = null, plan = null, wait = 0, stroke = 0, sayUntil = 0, clock = 0;
  const names = () => (mode === 'mate' ? [me, mate] : mode === 'two' ? [t('poolOne'), t('poolTwo')] : [me]);
  const theirs = () => mode === 'mate' && game.turn === 1;
  const mine = () => !theirs() && stage === 'aim';

  const tell = (text, seconds = 3.2) => {
    say.textContent = text;
    say.hidden = !text;
    sayUntil = clock + seconds;
  };
  function board() {
    const who = names();
    for (const [i, side] of score.entries()) {
      side.replaceChildren();
      side.hidden = i >= who.length;
      if (side.hidden) continue;
      side.classList.toggle('turn', stage !== 'over' && game.turn === i && !game.solo);
      el('b', '', who[i], side);
      const group = game.groups[i];
      if (game.solo) el('span', '', t('poolShots') + ' · ' + game.shots, side);
      else el('span', '', group ? t(group === 'solid' ? 'poolSolid' : 'poolStripe') : t('poolOpen'), side);
      const list = el('div', 'pool-dots', '', side), all = game.solo ? balls.filter((b) => b.n) : balls.filter((b) => group && (groupOf(b.n) === group || b.n === 8)).sort((a, b) => (a.n === 8) - (b.n === 8));
      for (const b of all) {
        const o = el('i', (b.n > 8 ? 'stripe' : '') + (b.down ? ' gone' : ''), String(b.n), list);
        o.style.setProperty('--paint', paints[b.n > 8 ? b.n - 8 : b.n]);
      }
    }
    const placing = stage === 'place' && !theirs();
    foot.hidden = !(mine() || placing);
    spin.hidden = gauge.hidden = placing;
    shootButton.lastElementChild.textContent = t(placing ? 'poolPut' : 'poolShoot');
    hint.textContent = t(placing ? 'poolPlaceHint' : 'poolHint');
  }
  function menu(result) {
    stage = result ? 'over' : 'menu';
    pull = charge = 0;
    start.hidden = false;
    start.replaceChildren();
    el('b', '', result || t('poolGame'), start);
    control('1', t('poolMate').replace('{name}', mate), () => begin('mate'), start);
    control('2', t('poolTwoPlayers'), () => begin('two'), start);
    control('3', t('poolSolo'), () => begin('solo'), start);
    el('p', '', t('poolRules'), start);
    board();
  }
  function begin(next) {
    mode = next;
    start.hidden = true;
    balls = rack();
    game = newGame(mode === 'solo');
    Object.assign(tip, { across: 0, up: 0 });
    angle = 0;
    tell(mode === 'solo' ? '' : t('poolBreak').replace('{name}', names()[0]));
    ready();
  }
  // The next one comes to the table.
  function ready() {
    stage = game.inHand ? 'place' : 'aim';
    pull = charge = 0;
    plan = null;
    think = null;
    wait = 0;
    Object.assign(tip, { across: 0, up: 0 });
    if (game.inHand) {
      const q = balls[0];
      q.down = true;
      Object.assign(q, freeSpot(balls, head, 0), { down: false, vx: 0, vz: 0, wx: 0, wy: 0, wz: 0 });
      if (theirs()) Object.assign(q, bestSpot(game, balls)), (stage = 'aim');
    }
    if (stage === 'aim') face();
    board();
  }
  // Towards the nearest ball that may be hit
  function face() {
    const q = balls[0], may = legal(game, balls);
    const near = game.first ? { x: table.x / 2, z: 0 } : balls.filter((b) => !b.down && may(b.n)).sort((a, b) => hypot(a.x - q.x, a.z - q.z) - hypot(b.x - q.x, b.z - q.z))[0];
    if (near) angle = atan2(near.z - q.z, near.x - q.x);
  }
  function shoot(power) {
    before = copy(balls);
    events = [];
    rest = 0;
    strike(balls[0], { angle, power, ...tip });
    clack('cue', 1 + 4 * power);
    stage = 'roll';
    stroke = 0.14;
    pull = charge = 0;
    board();
  }
  function settle() {
    const { foul, named, next } = judge(game, before, balls, events), who = names();
    if (game.winner !== null) {
      return menu(game.solo ? t('poolCleared').replace('{n}', game.shots) : t('poolWon').replace('{name}', who[game.winner]) + (foul ? ' · ' + t(foul) : ''));
    }
    const parts = [foul && t('poolFoul') + ': ' + t(foul), named && t(named === 'solid' ? 'poolGotSolid' : 'poolGotStripe').replace('{name}', who[game.turn]),
      next && !game.solo && t(next).replace('{name}', who[game.turn])];
    tell(parts.filter(Boolean).join(' · '), foul ? 4.5 : 3);
    ready();
  }
  function confirm() {
    if (stage !== 'place' || theirs()) return;
    stage = 'aim';
    game.inHand = false;
    face();
    board();
  }
  function put(x, z) {
    // Behind the line for the break
    const q = balls[0], u = max(R - table.x, min(game.first ? head : table.x - R, x)), v = max(R - table.z, min(table.z - R, z));
    if (placeable(balls, u, v)) Object.assign(q, { x: u, z: v });
  }
  const setTip = (across, up) => {
    const far = max(1, hypot(across, up) / 0.5);
    Object.assign(tip, { across: across / far, up: up / far });
  };
  const load = () => mine() && !pull && (charge = 0.0001);
  const fire = () => {
    if (!charge) return;
    const power = pull;
    charge = 0;
    if (mine() && power > 0.015) shoot(power);
    else pull = 0;
  };
  function close() {
    if (!on) return;
    on = false;
    removeEventListener('keyup', lifted);
    removeEventListener('pointerup', dropped);
    removeEventListener('blur', lost);
    view.dispose();
    root.replaceChildren();
    root.hidden = true;
    closed();
  }
  // ---------------------------------------------------------------- Controls
  const lifted = (e) => {
    held.delete(e.code);
    if (e.code === 'Space') fire();
  };
  const dropped = () => {
    drag = null;
    if (!held.has('Space')) fire();
  };
  const lost = () => {
    held.clear();
    charge = pull = 0;
  };
  addEventListener('keyup', lifted);
  addEventListener('pointerup', dropped);
  addEventListener('blur', lost);
  const aimAt = (e) => {
    const at = view.point(e), q = balls[0];
    if (at && hypot(at.x - q.x, at.z - q.z) > 0.03) angle = atan2(at.z - q.z, at.x - q.x);
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY };
    if (stage === 'place' && !theirs()) {
      const at = view.point(e);
      if (at) put(at.x, at.z), confirm();
      drag = null;
    } else if (overhead && mine() && !charge) aimAt(e);
  };
  canvas.onpointermove = (e) => {
    if (stage === 'place' && !theirs()) {
      const at = view.point(e);
      if (at) put(at.x, at.z);
      return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag = { x: e.clientX, y: e.clientY };
    if (theirs() && !overhead) return;
    if (overhead) return mine() && !charge && aimAt(e);
    if (mine() && !charge) angle += dx * (e.shiftKey ? 0.0006 : 0.0028);
    tilt = max(0.12, min(1.3, tilt + dy * 0.004));
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    if (mine() && !charge) angle += Math.sign(e.deltaY) * min(4, abs(e.deltaY) * 0.05) * 0.0012;
  };
  const touchTip = (e) => {
    if (!mine() || !(e.buttons & 1)) return;
    const box = spin.getBoundingClientRect();
    setTip(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
  };
  spin.onpointerdown = (e) => (spin.setPointerCapture(e.pointerId), touchTip(e));
  spin.onpointermove = touchTip;
  spin.ondblclick = () => setTip(0, 0);
  shootButton.onpointerdown = (e) => {
    e.preventDefault();
    stage === 'place' ? confirm() : load();
  };

  menu();
  return {
    get on() { return on; },
    // For the tests
    get state() { return { stage, game, balls, angle, pull, tip, mode, overhead }; },
    aim: (a) => (angle = a),
    close,
    // The same calls as the camera of photos and replays
    key(e, key) {
      e.preventDefault();
      if (e.repeat) return false;
      held.add(e.code);
      if (key === 'Escape') {
        if (charge) charge = pull = 0;
        else close();
      } else if (!start.hidden) {
        const pick = { 1: 'mate', 2: 'two', 3: 'solo' }[key];
        if (pick) begin(pick);
      } else if (key === 'C') overhead = !overhead;
      else if (key === 'N') menu();
      else if (key === 'R') setTip(0, 0);
      else if (e.code === 'Space' || key === 'Enter') stage === 'place' ? confirm() : e.code === 'Space' && load();
      return false;
    },
    touch() {}, drag() {}, zoomBy() {}, face() {},
    frame(delta) {
      clack.load();
      if (!on) return;
      clock += delta;
      if (!say.hidden && clock > sayUntil) say.hidden = true;
      const axis = (a, b) => held.has(a) - held.has(b), fine = held.has('ShiftLeft') || held.has('ShiftRight') ? 0.15 : 1;
      const side = axis('ArrowRight', 'ArrowLeft'), rise = axis('ArrowUp', 'ArrowDown');
      if (stage === 'place' && !theirs() && (side || rise)) {
        // As seen from behind the ball, or from above
        const d = delta * 0.5 * fine;
        overhead ? put(balls[0].x + side * d, balls[0].z - rise * d) : put(balls[0].x + rise * d, balls[0].z + side * d);
      } else if (mine() && !charge) {
        angle += side * delta * 0.55 * fine;
        const across = axis('KeyD', 'KeyA'), up = axis('KeyW', 'KeyS');
        if (across || up) setTip(tip.across + across * delta * 0.7, tip.up + up * delta * 0.7);
      }
      if (stage !== 'place' && rise) tilt = max(0.12, min(1.3, tilt + rise * delta * 0.9));
      if (charge && mine()) {
        // Up to full and down again while the key stays pressed
        charge += delta;
        const k = (charge / 1.35) % 2;
        pull = k > 1 ? 2 - k : k;
      }
      if (theirs() && stage === 'aim') {
        wait += delta;
        think ??= thinker(game, balls, { skill: 0.62 });
        plan ??= think() ?? null;
        if (plan && wait > 0.9) {
          const turn = atan2(Math.sin(plan.angle - angle), Math.cos(plan.angle - angle));
          if (abs(turn) > 0.002) angle += turn * min(1, delta * 5);
          else {
            angle = plan.angle;
            pull = min(plan.power, pull + delta * 1.1);
            if (pull >= plan.power) setTip(plan.across, plan.up), shoot(plan.power);
          }
        }
      }
      if (stage === 'roll') {
        rest += min(0.05, delta);
        const old = events.length;
        while (rest >= step) {
          rest -= step;
          advance(balls, step, events);
          view.spin(balls, step);
        }
        const loud = { ball: 0, rail: 0, pot: 0 };
        for (const e of events.slice(old)) loud[e.kind] = max(loud[e.kind], e.speed, e.kind === 'pot' ? 1 : 0);
        for (const kind in loud) if (loud[kind] > 0.03) clack(kind, loud[kind]);
        if (loud.pot) board();
        if (quiet(balls) && !balls.some((b) => b.down && b.hole !== undefined && (b.fell ?? 0) < 0.4)) settle();
      }
      stroke = max(0, stroke - delta);
      const aiming = stage === 'aim';
      fill.style.height = pull * 100 + '%';
      dot.style.left = 50 + tip.across * 50 + '%';
      dot.style.top = 50 - tip.up * 50 + '%';
      view.draw({
        state: balls, angle, tilt, delta, overhead, follow: aiming || stage === 'place' || stroke > 0,
        aim: aiming && { pull: 0.012 + pull * 0.24, ...tip }, guide: aiming && !theirs(),
      });
    },
  };
}
