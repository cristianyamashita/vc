// The recorder of the last minutes and the player of any instant of them. A
// recording holds no pictures: only where everything near the player was and
// what changed, so a replay can be watched from any side. Nothing here draws.
import { dist } from './world.js';

export const rate = 30; // ticks per second
export const format = 'hydratation-city-replay';
const length = 20 * rate; // ticks in a reel, the piece decoded and stored at once
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Fields that change all the time: how many steps per unit are kept and by how
// many steps a straight line between two of them may be off. The person in the
// picture is followed closely, so their line is stricter.
const channels = {
  x: [100, 3], z: [100, 3], y: [200, 3], a: [1000, 6], v: [100, 12], aim: [500, 6],
  pitch: [1000, 5], lean: [500, 5], steer: [500, 8], slip: [500, 5], heave: [1000, 4], wheelLift: [500, 5],
  wheelspin: [100, 6], rev: [100, 5], throttle: [50, 5],
};
// Objects with a movement of their own, for the frames between two records.
const moving = ['wreck', 'drone', 'sinking'];

// What the drawing and the sound read of a player. Money, purchases and
// missions stay out of a file that may be sent to somebody else.
const seen = `id online x y z a v lot hair clothes packOff fall floor boat rescue activity weapon raised aim
  readyAt reload owned drone arrest hospitalUntil rest lean toastUntil barItem surrenderUntil boardChase homeBoardTaken
  damage hitAt hitFrom grip window pocket`.split(/\s+/);
// Bookkeeping of the simulation that never shows.
const hidden = new Set(`s arc path track lane least waited backed reversing yielding wary backing turnTo next held keyHold
  recoil spring rollRate loadShift slideTime hardBrakeTime moved skid recovery stopRequested bounce yawRate owner stolen
  idleSince sprung habitAt nextBreak skipSpot reportAt healAt panic stride beat late warnAt calm jam behind sidle flank over
  drop tail rush once missed guest left home market daze dazeAt struckAt beaten dials brawledAt calledAt brawl again probe scan up`.split(/\s+/));
const lists = { cars: 440, people: 200, players: 440, aircraft: 850, boats: 440, ambulances: 440, rivals: 440, crews: 440, mates: 440 };
const fields = `hour rain fog cloud weather red doors transit houseInteriors barInteriors cityLife characters gestures fights jumps
  liftRides funRides elevators shots skating boards training broken houseDoors roomDoors decor`.split(/\s+/);
const maps = new Set(['broken', 'houseDoors', 'roomDoors', 'decor']);

const round = (key, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v);
const write = (v) => JSON.stringify(v, round);

// Keeps only the corners of a line: every value left out is within `slack` of
// the straight line between its neighbours.
function line(t, v, slack) {
  const keys = [v];
  let t0 = t, v0 = v, t1 = t, v1 = v, low = -Infinity, high = Infinity;
  const corner = () => {
    keys.push(t1 - t0, v1 - v0);
    t0 = t1;
    v0 = v1;
    low = -Infinity;
    high = Infinity;
  };
  return {
    get last() {
      return v1;
    },
    add(t, v) {
      if (t <= t1) return;
      const slope = (v - v0) / (t - t0);
      if (slope < low || slope > high) corner();
      low = Math.max(low, (v - slack - v0) / (t - t0));
      high = Math.min(high, (v + slack - v0) / (t - t0));
      t1 = t;
      v1 = v;
    },
    end() {
      if (t1 > t0) corner();
      // A line that never moved is a single number.
      return keys.every((k, i) => !i || i % 2 || !k) ? keys[0] : keys;
    },
  };
}

function entry(t, item, strict) {
  const base = {}, lines = new Map(), known = new Map(), steps = [];
  const value = (key, v) => Math.round((key === 'a' ? v : +v || 0) * channels[key][0]);
  const open = (key, t, v) => lines.set(key, line(t, v, strict ? Math.ceil(channels[key][1] / 4) : channels[key][1]));
  return {
    from: t,
    to: t,
    sample(t, item, names, full) {
      let patch;
      for (const key of names) {
        if (hidden.has(key)) continue;
        const v = item[key];
        if (channels[key] && (typeof v === 'number' || lines.has(key))) {
          let track = lines.get(key), next = value(key, v || 0);
          if (!track) {
            // It starts to move in the middle of a reel.
            track = open(key, this.from, t > this.from ? 0 : next).get(key);
            if (t > this.from + 1) track.add(t - 1, 0);
          }
          if (key === 'a') next = track.last + Math.round(wrap((next - track.last) / 1000) * 1000);
          track.add(t, next);
          continue;
        }
        // Reading every small object at each step would cost too much.
        const deep = v !== null && typeof v === 'object';
        if (deep && !full && !(key === 'wreck' && known.has(key))) continue;
        const text = deep ? write(v) : v ?? undefined;
        if (known.get(key) === text) continue;
        known.set(key, text);
        (patch ??= {})[key] = deep ? JSON.parse(text) : text === undefined ? null : round(key, text);
      }
      for (const key of known.keys())
        if (item[key] === undefined && known.get(key) !== undefined) {
          known.set(key, undefined);
          (patch ??= {})[key] = null;
        }
      for (const [key, track] of lines) if (item[key] === undefined) track.add(t, 0);
      if (patch) t === this.from ? Object.assign(base, patch) : steps.push([t, patch]);
      this.to = t;
    },
    end(id) {
      return [id, this.from, this.to, base, Object.fromEntries([...lines].map(([k, l]) => [k, l.end()])), steps];
    },
  };
}

// One piece of the recording. It can be read without the others.
function reel(w, me) {
  const at = w.tick, open = new Map(), done = {}, world = [], marks = [], known = new Map();
  for (const name in lists) {
    open.set(name, new Map());
    done[name] = [];
  }
  let ticks = 0;
  return {
    marks,
    get ticks() {
      return ticks;
    },
    // `mate` goes along with the player and is not in the world, see duo.js.
    sample(w, near, full, mate) {
      const t = (ticks = w.tick - at);
      let patch;
      for (const key of fields) {
        const v = w[key];
        if (maps.has(key)) {
          if (!full) continue;
          for (const id in v) {
            const text = write(v[id]), at = key + ' ' + id;
            if (known.get(at) === text) continue;
            known.set(at, text);
            ((patch ??= {})[key] ??= {})[id] = JSON.parse(text);
          }
          for (const at of known.keys())
            if (at.startsWith(key + ' ') && !v?.[at.slice(key.length + 1)]) {
              known.delete(at);
              ((patch ??= {})[key] ??= {})[at.slice(key.length + 1)] = null;
            }
          continue;
        }
        const deep = v && typeof v === 'object';
        if (key === 'hour' && !full) continue;
        const text = deep ? write(v) : typeof v === 'number' ? Math.round(v * 1000) / 1000 : v;
        if (known.get(key) === text) continue;
        known.set(key, text);
        (patch ??= {})[key] = deep ? JSON.parse(text) : text ?? null;
      }
      if (patch) world.push([t, patch]);
      for (const name in lists) {
        const items = name === 'players' ? Object.values(w.players) : name === 'mates' ? (mate ? [mate] : []) : w[name] || [], now = open.get(name);
        const present = new Set();
        for (const item of items) {
          const id = item.id ?? items.indexOf(item), mine = item.id === me || item.driver === me || item.passenger === me || item === mate;
          const self = mine && name === 'players';
          if (name === 'players' && !item.online && !self) continue;
          const old = now.get(id);
          if (!mine && !item.crew?.includes(me) && dist(item, near) > lists[name] + (old ? 30 : 0)) continue;
          present.add(id);
          let record = old;
          if (!record) now.set(id, (record = entry(t, item, mine)));
          record.sample(t, item, name === 'players' ? seen : Object.keys(item), full || !old || item === mate);
        }
        for (const [id, record] of now)
          if (!present.has(id)) {
            now.delete(id);
            done[name].push(record.end(id));
          }
      }
    },
    end() {
      const out = { at, ticks, me, world };
      if (marks.length) out.marks = marks;
      for (const name in lists) {
        for (const [id, record] of open.get(name)) done[name].push(record.end(id));
        if (done[name].length) out[name] = done[name];
      }
      return JSON.stringify(out);
    },
  };
}

// Keeps the last `minutes` of play. `keep` receives every finished reel and
// `drop` the ones that became too old.
export function createRecorder({ minutes = 30, keep = () => {}, drop = () => {} } = {}) {
  let current = null, take = 0, last = 0, player = '', steps = 0, past = {};
  const reels = [];
  const total = () => reels.reduce((sum, r) => sum + r.ticks, 0);
  function trim() {
    while (reels.length && total() - reels[0].ticks >= recorder.minutes * 60 * rate) drop(reels.shift());
  }
  // Closes the reel in progress, so that everything so far can be watched.
  function cut() {
    if (current && current.ticks > 2) {
      const text = current.end();
      const r = { take, when: Date.now(), ticks: current.ticks, marks: current.marks, text };
      reels.push(r);
      keep(r);
      trim();
    }
    current = null;
  }
  // Moments worth finding again on the time bar.
  function moments(w, p, car) {
    const hit = car?.impact, now = {
      crash: hit && hit.speed > 7 ? car.id + hit.tick : p.fall ? 'fall' + p.fall.tick : '',
      arrest: p.arrest ? 'arrest' : '',
      shot: w.shots?.some((s) => s.by === p.id) ? 'shot' : '',
    };
    for (const kind in now) {
      if (now[kind] && now[kind] !== past[kind] && w.tick - (past.at?.[kind] ?? -999) > 90) {
        current.marks.push([current.ticks, kind]);
        (past.at ??= {})[kind] = w.tick;
      }
      past[kind] = now[kind];
    }
  }
  const recorder = {
    minutes, reels, cut, trim,
    // Called after every step of the simulation, or for every state of a room.
    sample(w, me, car, mate) {
      const p = w.players[me];
      if (!recorder.minutes || !p) return;
      if (current && w.tick === last && me === player) return;
      // Another world, a loaded game or a long gap in a room starts a new take.
      const follows = me === player && w.tick > last && w.tick - last <= rate * 2;
      if (current && !follows) cut();
      if (!follows) {
        take = Math.max(take + 1, Date.now());
        past = {};
      }
      last = w.tick;
      player = me;
      const near = p.drone || p, full = !current || steps++ % 3 === 0;
      current ??= reel(w, me);
      current.sample(w, near, full, mate);
      moments(w, p, car);
      if (current.ticks >= length) {
        cut();
        // The next one starts with this same step, so there is no gap.
        current = reel(w, me);
        current.sample(w, near, true, mate);
      }
    },
    get ticks() {
      return total() + (current?.ticks ?? 0);
    },
  };
  return recorder;
}

// From here on, reading.
function unpack(name, [id, from, to, base, lines, steps]) {
  const states = [{ t: from, all: { ...base } }];
  for (const [t, patch] of steps) {
    const all = { ...states.at(-1).all, ...patch };
    for (const key in patch) if (patch[key] === null) delete all[key];
    states.push({ t, all });
  }
  for (const s of states) for (const key in s.all) if (s.all[key] === null) delete s.all[key];
  const tracks = Object.entries(lines).map(([key, keys]) => {
    const flat = typeof keys === 'number', times = [from], values = [flat ? keys : keys[0]];
    if (!flat)
      for (let i = 1; i < keys.length; i += 2) {
        times.push(times.at(-1) + keys[i]);
        values.push(values.at(-1) + keys[i + 1]);
      }
    // Nothing covers more than 8 m in a step: that is a jump to another place.
    const leap = 'xyz'.includes(key) ? 8 * channels[key][0] : Infinity;
    return { key, times, values, scale: 1 / channels[key][0], leap, i: 0 };
  });
  return { id: base.id ?? id, name, from, to, states, tracks, i: -1, item: null };
}
// Index of the last time not after `t`, starting from the previous answer.
function seek(times, t, i, at = (x) => x) {
  if (i < 0 || i >= times.length || at(times[i]) > t) i = 0;
  if (i + 8 < times.length && at(times[i + 8]) <= t) {
    let high = times.length - 1;
    while (i < high) {
      const middle = (i + high + 1) >> 1;
      if (at(times[middle]) <= t) i = middle;
      else high = middle - 1;
    }
    return i;
  }
  while (i + 1 < times.length && at(times[i + 1]) <= t) i++;
  return i;
}
const timeOf = (s) => s.t;
function between(a, b, k, key) {
  if (typeof a === 'number' && typeof b === 'number') return a + (key === 'a' ? wrap(b - a) : b - a) * k;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
    // Opposite signs are the same orientation.
    const flip = key === 'q' && a.reduce((sum, n, i) => sum + n * b[i], 0) < 0 ? -1 : 1;
    return a.map((n, i) => (typeof n === 'number' ? n + (b[i] * flip - n) * k : n));
  }
  return a;
}
function pose(o, t) {
  const i = seek(o.states, t, o.i, timeOf), { all } = o.states[i];
  if (i !== o.i || !o.item) {
    o.i = i;
    o.item = { ...all, id: o.id };
  }
  const { item } = o, next = o.states[i + 1];
  for (const track of o.tracks) {
    const { times, values, key } = track, j = (track.i = seek(times, t, track.i));
    let v = values[j];
    if (j + 1 < times.length) {
      const span = times[j + 1] - times[j], step = values[j + 1] - v;
      if (Math.abs(step) <= track.leap * span) v += (step * (t - times[j])) / span;
    }
    item[key] = v * track.scale;
  }
  for (const key of moving) {
    const a = all[key], b = next?.all[key];
    if (!a || !b || typeof a !== 'object') continue;
    const start = Math.max(o.states[i].t, next.t - 3), k = (t - start) / (next.t - start);
    if (k <= 0) item[key] = a;
    else {
      item[key] = { ...a };
      for (const part of key === 'wreck' ? ['q'] : ['x', 'y', 'z', 'a', 'pitch', 'lean', 'v', 'vx', 'vy', 'vz'])
        if (a[part] !== undefined && b[part] !== undefined) item[key][part] = between(a[part], b[part], k, part);
    }
  }
  return item;
}

function load(text) {
  const data = JSON.parse(text), items = {};
  for (const name in lists) items[name] = (data[name] || []).map((o) => unpack(name, o));
  // The whole world at each change. The maps are shared until they change.
  let all = {};
  const world = data.world.map(([t, patch]) => {
    all = { ...all };
    for (const key in patch) {
      if (!maps.has(key)) {
        all[key] = patch[key];
        continue;
      }
      all[key] = { ...all[key], ...patch[key] };
      for (const id in all[key]) if (all[key][id] === null) delete all[key][id];
    }
    return { t, all };
  });
  return { ...data, items, world, i: 0 };
}

// `reels` in order. `from` and `to` cut the recording without touching them.
export function createTape(reels, { from = 0, to } = {}) {
  const starts = [], loaded = new Map();
  let whole = 0;
  for (const r of reels) {
    starts.push(whole);
    whole += r.ticks;
  }
  const end = Math.min(whole, to ?? whole), ticks = Math.max(0, end - from);
  function open(i) {
    let data = loaded.get(i);
    if (data) loaded.delete(i);
    else data = load(reels[i].text);
    loaded.set(i, data);
    if (loaded.size > 3) loaded.delete(loaded.keys().next().value);
    return data;
  }
  const place = (t) => {
    const at = Math.max(0, Math.min(end, t + from)), i = Math.max(0, seek(starts, at === whole ? at - 1e-6 : at, 0));
    return [i, Math.min(reels[i].ticks, at - starts[i])];
  };
  return {
    ticks, reels, from, to: end,
    get marks() {
      return reels
        .flatMap((r, i) => (r.marks || []).map(([t, kind]) => ({ t: starts[i] + t - from, kind })))
        .filter((m) => m.t >= 0 && m.t <= ticks);
    },
    // Reads the reel after this one ahead of time.
    prepare(t) {
      const [i, inside] = place(t);
      if (i + 1 < reels.length && reels[i].ticks - inside < 6 * rate && !loaded.has(i + 1)) open(i + 1);
    },
    // Where the player is at another instant, without disturbing the picture.
    where(t) {
      const [i, inside] = place(t), data = open(i);
      const o = data.items.players.findLast((o) => o.id === data.me && o.from <= inside);
      if (!o) return null;
      const point = {}, state = o.states[seek(o.states, inside, 0, timeOf)].all;
      for (const { key, times, values, scale, leap } of o.tracks) {
        const j = seek(times, inside, 0);
        let v = values[j];
        if (j + 1 < times.length && Math.abs(values[j + 1] - v) <= leap * (times[j + 1] - times[j]))
          v += ((values[j + 1] - v) * (inside - times[j])) / (times[j + 1] - times[j]);
        point[key] = v * scale;
      }
      return { ...point, take: reels[i].take, ...(state.drone && { ...state.drone }) };
    },
    at(t) {
      const [i, inside] = place(t), data = open(i);
      data.i = seek(data.world, inside, data.i, timeOf);
      const w = { ...data.world[data.i]?.all, tick: data.at + Math.floor(inside), day: 24, players: {} };
      for (const name in lists) {
        const present = [];
        for (const o of data.items[name]) if (inside >= o.from && inside < o.to + 1) present.push(pose(o, Math.min(inside, o.to)));
        if (name === 'players') for (const p of present) w.players[p.id] = p;
        else w[name] = present;
      }
      const [mate] = w.mates;
      delete w.mates;
      return { w, p: w.players[data.me], mate, fraction: inside % 1, reel: i, take: reels[i].take };
    },
  };
}

// A file from somewhere else is only data, but it is drawn by the game: check
// its shape and refuse anything that is not plain numbers, words and lists.
const limits = { reels: 400, ticks: 2 * length, items: 6000, text: 300, depth: 9 };
export const largest = 90e6; // bytes in a file
function plain(v, depth = 0) {
  if (v === null || typeof v === 'boolean') return true;
  if (typeof v === 'number') return Math.abs(v) < 1e14;
  if (typeof v === 'string') return v.length <= limits.text;
  if (typeof v !== 'object' || depth > limits.depth) return false;
  if (Array.isArray(v)) return v.every((x) => plain(x, depth + 1));
  for (const key in v) if (key.length > 90 || ['constructor', 'prototype'].includes(key) || !plain(v[key], depth + 1)) return false;
  return !Object.hasOwn(v, '__proto__');
}
const count = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const table = (v) => v && typeof v === 'object' && !Array.isArray(v);
function goodItem(o, ticks) {
  if (!Array.isArray(o) || o.length !== 6) return false;
  const [id, from, to, base, lines, steps] = o;
  if (!['string', 'number'].includes(typeof id) || !count(from, ticks) || !count(to, ticks) || from > to) return false;
  if (!table(base) || !table(lines) || !Array.isArray(steps)) return false;
  for (const key in lines) {
    const l = lines[key];
    if (!Object.hasOwn(channels, key)) return false;
    if (typeof l === 'number') continue;
    if (!Array.isArray(l) || l.length % 2 !== 1 || !l.every(Number.isFinite)) return false;
    for (let i = 1; i < l.length; i += 2) if (!(l[i] > 0)) return false;
  }
  return ['x', 'z', 'y'].every((k) => k in lines) && timed(steps, ticks);
}
const timed = (steps, ticks) =>
  steps.every((s, i) => Array.isArray(s) && s.length === 2 && count(s[0], ticks) && table(s[1]) && (!i || s[0] >= steps[i - 1][0]));
function goodReel(r) {
  if (!table(r) || !count(r.at, 1e10) || !count(r.ticks, limits.ticks) || r.ticks < 1 || typeof r.me !== 'string') return false;
  if (!plain(r) || !Array.isArray(r.world) || !r.world.length || r.world[0][0] !== 0 || !timed(r.world, r.ticks)) return false;
  for (const name in lists) {
    const items = r[name] ?? [];
    if (!Array.isArray(items) || items.length > limits.items || !items.every((o) => goodItem(o, r.ticks))) return false;
  }
  if (!Array.isArray(r.marks ?? []) || !(r.marks ?? []).every((m) => Array.isArray(m) && count(m[0], r.ticks) && typeof m[1] === 'string')) return false;
  return !!r.players?.some((o) => o[0] === r.me && o[1] === 0);
}

// The identity of the players in a room is replaced in what is saved, which also
// goes into backups and files: a replay only needs to tell one from the other.
export function anonymous(reels) {
  const people = new Map();
  return reels.map((reel) => {
    let { text } = reel;
    for (const [id] of JSON.parse(text).players || [])
      if (id.length > 12 && !people.has(id)) people.set(id, 'player' + (people.size + 1));
    for (const [id, other] of people) text = text.replaceAll(id, other);
    return { ...reel, text };
  });
}
// The whole file, as text.
export function toFile({ name, when, from, to, reels }) {
  const body = anonymous(reels).map(({ text, take }) => `{"take":${take},` + text.slice(1));
  const head = JSON.stringify({ format, version: 1, name, when, from, to });
  return head.slice(0, -1) + ',"reels":[\n' + body.join(',\n') + '\n]}\n';
}
export function fromFile(text) {
  const data = JSON.parse(text);
  if (data?.format !== format || data.version !== 1 || !Array.isArray(data.reels)) throw Error('format');
  if (!data.reels.length || data.reels.length > limits.reels || !data.reels.every(goodReel)) throw Error('content');
  const ticks = data.reels.reduce((sum, r) => sum + r.ticks, 0);
  const from = count(data.from, ticks) ? data.from : 0, to = count(data.to, ticks) && data.to > from ? data.to : ticks;
  return {
    name: String(data.name ?? '').slice(0, 60),
    when: Number.isFinite(data.when) ? data.when : Date.now(),
    from, to,
    reels: data.reels.map(({ take, ...r }) => ({
      take: Number.isFinite(take) ? take : 0, ticks: r.ticks, marks: r.marks ?? [], text: JSON.stringify(r),
    })),
  };
}
