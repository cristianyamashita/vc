// Recorded effects and surroundings: doors, horns, shots, footsteps, the rain,
// the sea, a bar, the pier. `hit` plays a sound once and `loop` keeps one going.
// Both answer false until the recording is there, and audio.js plays its own
// synthesized version meanwhile.
import { visit } from './addresses.js';
import { blows } from './blows.js';
import { aboard } from './aviation.js';
import { elevatorRide } from './elevators.js';
import { isIndoors } from './house-plan.js';
import { coasterSpeed, funRide, pierNear } from './pier.js';
import { onSand } from './sand.js';
import { poolDepth } from './seafront.js';
import { islands, shore } from './shore.js';
import { forget, needTune, ready, sound, steps, tune } from './sound-bank.js';
import { grandstand, onTrack } from './speedway.js';
import { swapSounds } from './weapons.js';
import { noCars } from './bar-quarter.js';
import { barAt, barRoom, depthOf, dist, snowCover } from './world.js';

const { abs, cos, hypot, max, min, sin } = Math;
const clamp = (x, low, high) => max(low, min(high, x));
const armed = 60; // metres at which a weapon in a hand asks for the shots
// From the metres between two people or cars to how loud one hears the other.
export const nearness = (d, close, far) => (d > far ? 0 : (close / max(close, d)) ** 1.15 * clamp((far - d) / (far * 0.2), 0, 1));
export const sideOf = (o, ears) => {
  const x = o.x - ears.x, z = o.z - ears.z;
  return clamp((z * cos(ears.a) - x * sin(ears.a)) / max(4, hypot(x, z)), -1, 1) * 0.85;
};

export function citySounds(ctx, out) {
  const loops = new Map();
  function hit(pack, id, { level = 1, at, ears, rate = 1, delay = 0, part } = {}) {
    const buffer = sound(ctx, pack, id);
    if (!buffer || level < 0.004) return !!buffer;
    const source = ctx.createBufferSource(), gain = ctx.createGain(), when = ctx.currentTime + delay;
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = level;
    source.connect(gain);
    if (at && ears) {
      const side = ctx.createStereoPanner();
      side.pan.value = sideOf(at, ears);
      gain.connect(side).connect(out);
    } else gain.connect(out);
    if (part) {
      gain.gain.setValueAtTime(level, when + part[1] * 0.7);
      gain.gain.linearRampToValueAtTime(0, when + part[1]);
      source.start(when, part[0], part[1] * rate);
    } else source.start(when);
    return true;
  }
  // Sets how loud a loop is now. It starts with the first level above zero and
  // stops a while after the last one.
  function loop(name, level, t, { rate = 1, ease = 0.25, theme = false } = {}) {
    let entry = loops.get(name);
    if (level > 0.003) {
      if (!entry) {
        const buffer = theme ? tune(ctx, name) : sound(ctx, name, name);
        if (!buffer) return false;
        const source = ctx.createBufferSource(), gain = ctx.createGain();
        source.buffer = buffer;
        source.loop = true;
        gain.gain.value = 0;
        source.connect(gain).connect(out);
        source.start(t, theme ? 0 : Math.random() * buffer.duration);
        loops.set(name, (entry = { source, gain }));
      }
      entry.last = t;
    } else if (!entry) return true;
    entry.gain.gain.setTargetAtTime(max(0, level), t, ease);
    entry.source.playbackRate.setTargetAtTime(rate, t, 0.08);
    if (t - entry.last > max(1.5, ease * 7)) {
      entry.source.stop();
      entry.gain.disconnect();
      loops.delete(name);
      if (theme) forget(ctx, name);
    }
    return true;
  }

  let was = null, foot = 0, looked = -99;
  const held = new Map(), honked = new Map();
  // Who waits behind the player on the road loses patience.
  function horns(w, p, c, ears) {
    const o = c || p;
    if (c ? abs(c.v) > 1.5 || c.passenger === p.id : p.floor !== 'G' || ears.indoors) return held.clear();
    for (const q of w.cars) {
      if (!q.ai || q.police || q === c || abs(q.v) > 0.6 || q.slain !== undefined || abs(q.y - o.y) > 1.5) continue;
      const x = o.x - q.x, z = o.z - q.z;
      if (abs(x) > 12 || abs(z) > 12) continue;
      const ahead = x * cos(q.a) + z * sin(q.a), across = abs(z * cos(q.a) - x * sin(q.a));
      if (ahead < 1.5 || ahead > (c ? 10.5 : 7) || across > 1.8) {
        held.delete(q.id);
        continue;
      }
      ready(ctx, 'street');
      const since = held.get(q.id) ?? w.tick, times = honked.get(q.id) ?? 0;
      held.set(q.id, since);
      if (w.tick - since < [70, 210][min(times, 1)]) continue;
      if (hit('street', times % 3 === 1 ? 'honkLong' : 'honk', { level: 0.75 * nearness(dist(q, o), 7, 60), at: q, ears, rate: 0.92 + ((q.id?.length ?? 1) % 5) * 0.045 })) {
        held.set(q.id, w.tick);
        honked.set(q.id, times + 1);
      }
      return;
    }
  }
  function once(w, p, c, ears) {
    const now = {
      id: p.id, tick: w.tick, car: c?.id, door: c && !['moto', 'bike'].includes(c.type), sunk: !!c?.sinking, fall: p.fall?.tick, cuffs: p.arrest?.stage === 'cuff',
      cash: p.cash, paid: p.missionResult?.reward ? p.missionResult.at : 0, lift: !!elevatorRide(w, p),
      wet: depthOf(p) > 0.4 || (p.floor === 'G' && p.y < -0.4 && poolDepth(p.x, p.z) > 0),
    };
    const old = was;
    was = now;
    // Another player, a loaded game or a return from the menu of the browser.
    if (!old || old.id !== now.id || now.tick < old.tick || now.tick - old.tick > 60) return;
    if (now.car !== old.car && (now.car ? now.door : old.door) && !p.hospitalUntil) hit('street', 'door', { level: 0.7 });
    if ((now.sunk && !old.sunk) || (now.wet && !old.wet)) hit('body', 'splash', { level: now.sunk ? 1.6 : 0.9 });
    if (now.fall && now.fall !== old.fall) hit('body', 'fall', { level: 1 });
    if (now.cuffs && !old.cuffs) hit('body', 'cuffs', { level: 0.9 });
    if (now.cash <= old.cash - 5 || (now.paid && now.paid !== old.paid)) hit('shop', 'register', { level: 0.6 });
    if (!now.lift && old.lift) hit('shop', 'lift', { level: 0.6 });
  }
  // The magazine out, the new one in and the slide, at the moments of the drawing in
  // weapon-view.js. Then the click of a weapon that is empty.
  const stages = [[swapSounds.out, 'magOut'], [swapSounds.in, 'magIn'], [swapSounds.rack, 'rack']];
  const heard = new Map();
  let dry;
  function handling(w, p, ears) {
    for (const [who, change, level] of [['own', p.reload, 0.8], ['noa', ears.change, 0.45]]) {
      if (!change) continue;
      let known = heard.get(who);
      if (known?.from !== change.from || known.item !== change.item) heard.set(who, (known = { from: change.from, item: change.item, next: 0 }));
      const f = (w.tick - change.from) / (change.until - change.from), stage = stages[known.next];
      if (!stage || f < stage[0]) continue;
      known.next++;
      // A rifle is heavier than a pistol.
      if (f < stage[0] + 0.2) hit('reload', stage[1], { level, rate: { machineGun: 0.86, sniper: 0.8, launcher: 0.66, revolver: 1.08 }[change.item] ?? 1 });
    }
    if (p.dryAt !== dry && w.tick - p.dryAt < 10) hit('reload', 'dry', { level: 0.75 });
    dry = p.dryAt;
  }
  // The arm through the air, what it meets, and somebody who goes down.
  const fought = new Map();
  function scuffle(w, p, ears) {
    const close = (o) => abs(o.x - p.x) < 40 && abs(o.z - p.z) < 40;
    const loud = (o, level) => (o === p ? { level } : { level: level * nearness(dist(o, p), 4, 40), at: o, ears });
    for (const [key, f, o] of [
      ...Object.values(w.players ?? {}).map((q) => ['p' + q.lot, w.fights?.[q.lot], q]),
      ...(w.people ?? []).filter((n) => (n.fight || fought.has(n.id)) && close(n)).map((n) => [n.id, n.fight, n]),
    ]) {
      const old = fought.get(key), down = o.fall?.out && o.fall.tick;
      if (!f && !down) {
        fought.delete(key);
        continue;
      }
      fought.set(key, { at: f?.at, landed: f?.landed, down });
      if (!close(o)) continue;
      const rate = 0.93 + Math.random() * 0.14, late = w.tick - f?.at > 8;
      if (f?.kind && f.at !== old?.at && !late) hit('fight', f.kind === 'punch' || f.kind === 'grab' ? 'swing' : 'heavy', { ...loud(o, 0.42), rate, delay: max(0, blows[f.kind].at - 5) / 30 });
      if (f?.landed && f.landed !== old?.landed && w.tick - f.landed < 8) hit('fight', f.kind === 'grab' ? 'grab' : f.met === 'guard' ? 'block' : f.kind, { ...loud(o, f.met === 'guard' ? 0.55 : 0.95), rate });
      // The player's own fall is heard already.
      if (down && down !== old?.down && o !== p && w.tick - down < 8) hit('body', 'fall', { ...loud(o, 0.7), delay: 0.12 });
    }
  }
  function surroundings(w, p, c, ears, t, music) {
    const inside = ears.indoors, closed = inside ? 0.25 : ears.cabin ? 0.4 : 1, snow = snowCover(p.x, p.z) > 0.3, craft = aboard(w, p);
    const high = clamp(1 - (p.y - 6) / 60, 0, 1), day = w.hour > 6 && w.hour < 20;
    const downtown = clamp((1500 - max(abs(p.x), abs(p.z))) / 300, 0, 1);
    loop('city', day ? 0.5 * downtown * closed * high * (c ? 0.5 : 1) * (1 - 0.7 * w.rain) : 0, t, { ease: 1 });
    // The rain of the mountains is snow, and that is silent.
    const rain = loop('rain', snow ? 0 : 1.25 * w.rain * (inside ? 0.3 : ears.cabin ? 0.75 : 1), t, { ease: 0.6 });
    const isle = min(...islands.map((i) => abs(hypot(p.x - i.x, p.z - i.z) - i.r)));
    const coast = pierNear(p) ? 0 : min(p.z < shore ? max(0, 4842 - p.z) : isle, isle);
    loop('sea', 1.1 * clamp(1 - (coast - 20) / 170, 0, 1) ** 1.6 * closed * high, t, { ease: 1 });
    loop('bar', barRoom(p) ? 0.9 : barAt(p) ? 0.55 : p.floor === 'G' && p.y < 5 && noCars(p.x, p.z, 0) ? 0.3 : 0, t, { ease: 0.6 });
    const ride = funRide(w, p)?.kind;
    loop('pier', pierNear(p, 60) && p.z > 4900 ? (ride === 'coaster' ? 0.35 : 0.9) : 0, t, { ease: 1 });
    const speed = ride === 'coaster' ? coasterSpeed(w.tick) : 0;
    loop('coaster', speed ? clamp(speed / 14, 0.25, 1.3) : 0, t, { rate: clamp(0.75 + speed / 55, 0.7, 1.3) });
    const track = c && onTrack(c), stands = dist(p, grandstand);
    loop('crowd', track || c?.lap ? 0.9 * nearness(stands, 90, 420) * (ears.cabin ? 0.6 : 1) : 0, t, { ease: 0.8 });
    // Doors shut, music on. The tune starts to load on the way to the lift.
    const lift = music && !!elevatorRide(w, p);
    if (music && visit(p.floor)?.lift) needTune('going-up');
    loop('going-up', lift ? 0.6 : 0, t, { theme: true, ease: lift ? 0.2 : 0.7 });
    // On their heels. With the radio on, the driver has already chosen.
    const chase = music && p.pursuit, close = chase && !c?.fm && !p.arrest?.stage && (chase.nearest ?? 999) < 260;
    if (chase) needTune('pursuit');
    loop('pursuit', close ? 0.85 : 0, t, { theme: true, ease: close ? 1.2 : 1.8 });
    const v = abs(p.v || 0);
    const boat = loop('speedboat', p.boat ? 0.35 + min(0.75, v * 0.05) : 0, t, { rate: clamp(0.62 + v * 0.028, 0.6, 1.35) });
    const plane = loop('plane', craft?.type === 'plane' ? 0.8 : 0, t, { rate: clamp(0.72 + v * 0.006, 0.7, 1.25) });
    // What needs no synthesized version now.
    return { rain, boat: boat && !!p.boat, plane: plane && craft?.type === 'plane' };
  }
  return {
    hit, loop,
    // One footstep, or false when the recording is not there yet.
    step(p, v) {
      const id = onSand(p.x, p.z) && !isIndoors(p) ? 'stepSand' : 'stepRoad', list = steps(id);
      return hit('body', id, { level: (id === 'stepSand' ? 0.85 : 0.6) * (v > 3 ? 1 : 0.65), rate: 0.93 + Math.random() * 0.14, part: [list[foot++ % list.length], 0.42] });
    },
    frame(w, p, c, ears, t, on, music) {
      if (!on) return {};
      if (w.tick !== was?.tick) {
        once(w, p, c, ears);
        horns(w, p, c, ears);
        handling(w, p, ears);
        scuffle(w, p, ears);
        // A slow computer skips ticks, so this counts from the last look.
        if (Math.abs(w.tick - looked) >= 15) {
          looked = w.tick;
          if (p.weapon || p.pursuit || w.people?.some((n) => n.weapon && dist(n, p) < armed)) ready(ctx, 'guns');
          if (p.weapon || ears.armed) ready(ctx, 'reload');
          if (c || w.cars.some((q) => q.ai && dist(q, p) < 25)) ready(ctx, 'street');
          ready(ctx, 'body');
          if (!c) ready(ctx, 'fight');
          if (c || visit(p.floor) || barAt(p) || p.floor === 'H0') ready(ctx, 'shop');
        }
      }
      return surroundings(w, p, c, ears, t, music);
    },
  };
}
