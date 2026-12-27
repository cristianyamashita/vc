// What people say: the recordings and their texts, who speaks and when, and the
// programme of the radio. No sound card and no browser.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
const game = new URL('../../../page/game/hydratation-city/', import.meta.url);
const { cues, ownVoice, voiceOf } = await import(new URL('cues.js', game));
const { chooser, wanted } = await import(new URL('voices.js', game));
const { breaking, playing, songs, talk, talks } = await import(new URL('radio.js', game));
const { lines } = await import(new URL('voice-lines.js', game));
const { strings } = await import(new URL('strings.js', game));
const { sexOf } = await import(new URL('character.js', game));
const { join, step, world } = await import(new URL('core.js', game));

// ------------------------------------------------------------- Recordings
const packs = {};
for (const file of readdirSync(new URL('audio/', game)).filter((f) => f.endsWith('.pack'))) {
  const data = readFileSync(new URL('audio/' + file, game)), start = 4 + data.readUInt32LE(0);
  const index = (packs[file.slice(0, -5)] = JSON.parse(data.subarray(4, start)));
  let end = 0;
  for (const [id, [from, size, seconds]] of Object.entries(index)) {
    assert.equal(from, end, file + ' ' + id);
    assert.equal(data.toString('latin1', start + from, start + from + 4), 'OggS', file + ' ' + id);
    assert(seconds > 0.03 && seconds < 20, file + ' ' + id);
    end += size;
  }
  assert.equal(start + end, data.length, file);
}
for (const song of [...songs.flat(), 'going-up', 'pursuit'])
  assert.equal(readFileSync(new URL(`audio/${song}.ogg`, game)).toString('latin1', 0, 4), 'OggS', song);
const wordless = ['you64', 'you65', 'you66', 'you67'], spoken = new Set(Object.values(packs).flatMap((p) => Object.keys(p)));
for (const [id, text] of Object.entries(lines)) {
  assert(spoken.has(id), id + ' was recorded');
  assert.equal(text.length, 3, id);
  assert(text.every((x) => x.trim()), id);
  assert(/[\u3040-\u30ff\u4e00-\u9fff]/.test(text[2]) || id === 'ad8', id + ' in Japanese');
}
for (const pack of Object.keys(packs))
  for (const id of Object.keys(packs[pack]))
    if (/^(you|cop|hq|ped|chat|call|tour|aid|ad|fm)\d/.test(id)) assert(lines[id] || wordless.includes(id), id + ' has a text');
    else if (pack === 'resort') assert(strings[id], id + ' in strings.js');
for (const [a, b] of [['player-m', 'player-f'], ['police-m', 'police-f'], ['noa', 'leo'], ['patient-m', 'patient-f']])
  assert.deepEqual(Object.keys(packs[a]), Object.keys(packs[b]), 'the same lines for both');
for (const key of ['voices', 'subtitles', 'music', ...['cop', 'hq', 'ped', 'aid', 'fm1', 'fm2', 'fm3', 'ads'].map((k) => 'voice_' + k)])
  assert(strings[key]?.length === 3 && strings[key].every(Boolean), key);

// Nothing was recorded in vain, and no moment asks for a line that is not there.
{
  const source = readFileSync(new URL('cues.js', game), 'utf8'), used = new Set();
  for (const [name, prefix] of [['you', 'you'], ['cop', 'cop'], ['ped', 'ped'], ['hq', 'hq'], ['tour', 'tour'], ['aid', 'aid']])
    for (const [, inside] of source.matchAll(new RegExp(`\\b${name}\\(([\\d, ]+|[^()]*\\?[^()]*)\\)`, 'g')))
      for (const [n] of inside.matchAll(/\b\d+\b/g)) used.add(prefix + n);
  for (const [, foot, car] of source.matchAll(/seen = car \? (\d+) : (\d+)/g)) used.add('hq' + foot).add('hq' + car);
  for (const [, list] of source.matchAll(/'person-\w\d': \[([\d, ]+)\]/g)) for (const [n] of list.matchAll(/\d+/g)) used.add('call' + n);
  for (const [, n] of source.matchAll(/\['person-\w\d', 'person-\w\d', (\d+)\]/g)) used.add('chat' + n).add('chat' + (+n + 1));
  const recorded = [...spoken].filter((id) => /^(you|cop|hq|ped|chat|call|tour|aid)\d/.test(id));
  assert.deepEqual(recorded.filter((id) => !used.has(id)), [], 'recorded and never said');
}

// ----------------------------------------------------------------- Voices
const residents = Array.from({ length: 200 }, (_, i) => ({ id: -1 - i }));
for (const n of residents) {
  assert.equal(voiceOf(n), voiceOf({ ...n }), 'the same person keeps one voice');
  assert(packs[voiceOf(n)] && packs[voiceOf({ ...n, officer: true })]);
  assert.equal(voiceOf(n)[7], sexOf(n.id));
}
assert.equal(new Set(residents.map(voiceOf)).size, 4);
const pick = chooser(() => 0.5), order = Array.from({ length: 12 }, () => pick('noa', ['a', 'b', 'c']));
for (let i = 1; i < order.length; i++) assert.notEqual(order[i], order[i - 1], 'no line twice in a row');
for (let i = 0; i < 12; i += 3) assert.equal(new Set(order.slice(i, i + 3)).size, 3, 'every line before a repetition');

// --------------------------------------------------------------- Moments
const every = [];
const checked = (list) => {
  for (const cue of list.flatMap((c) => (c.then ? [c, c.then] : [c]))) {
    every.push(cue);
    assert(packs[cue.pack], cue.pack);
    assert(cue.say.length, cue.key);
    for (const id of cue.say) assert(packs[cue.pack][id], cue.pack + ' ' + id);
  }
  return list;
};
const stage = (change = () => {}, env = {}) => {
  const w = world();
  const p = join(w, 'local', 'Test');
  w.cars.length = 0;
  w.people.length = 0;
  Object.assign(p, { x: 0, y: 0, z: 0, floor: 'G' });
  change(w, p);
  const listen = cues();
  checked(listen(w, p, env));
  // Changes the world one tick later and tells what was said about it.
  return Object.assign((next = () => {}, more = env) => {
    w.tick++;
    next(w, p);
    return checked(listen(w, p, more));
  }, { w, p });
};
const keys = (list) => list.map((c) => c.key);
const car = (more) => ({ id: 'car7', type: 'car', x: 0, y: 0, z: 0, a: 0, v: 0, damage: 0, ...more });
const person = (id, more) => ({ id, x: 3, y: 0, z: 0, a: 0, v: 0, floor: 'G', ...more });

let go = stage((w) => w.cars.push(car({ ai: true })));
let said = go((w) => Object.assign(w.cars[0], { ai: false, driver: 'local', stolen: 'local' }));
assert(keys(said).includes('steal') && keys(said).includes('robbedCar'), 'driver and owner: ' + keys(said));
assert.deepEqual(keys(go()), [], 'said once');
said = go((w) => (w.cars[0].impact = { tick: w.tick, speed: 12, metal: 1 }));
assert(keys(said).includes('crash'));
assert(keys(go((w) => (w.cars[0].damage = 0.7))).includes('wreck'));
assert(keys(go((w) => (w.cars[0].damage = 0.9))).includes('blow'));
assert(keys(go((w) => (w.cars[0].sinking = { time: 0 }))).includes('sink'));

go = stage((w) => w.cars.push(car({ ai: false })));
said = go((w) => Object.assign(w.cars[0], { driver: 'local', stolen: 'local' }));
assert(keys(said).includes('found') && !keys(said).includes('robbedCar'), 'nobody was in it');

go = stage((w) => w.people.push(person(-4), person(-9, { x: 5 })));
assert.equal(go((w) => (w.people[0].panic = { at: w.tick })).find((c) => c.key === 'panic').pack, voiceOf({ id: -4 }));
said = go((w) => (w.people[1].robbedUntil = w.tick + 1800));
assert(['rob', 'victim', 'robbed'].every((k) => keys(said).includes(k)));

go = stage();
assert(keys(go((w, p) => Object.assign(p, { hitAt: w.tick, damage: 0.3 }))).includes('hit'));
assert(keys(go((w, p) => (p.damage = 0.8))).includes('weak'));
assert(!keys(go((w, p) => Object.assign(p, { hitAt: w.tick, fall: { tick: w.tick, fatal: true } }))).length, 'nobody talks after the last shot');

// The police: a call on the radio only when a patrol car is there to hear it.
go = stage((w, p) => {
  w.people.push(person(-20, { officer: true, duty: 'local', x: 12 }));
  p.pursuit = undefined;
});
said = go((w, p) => (p.pursuit = { order: 'stop', nearest: 12, active: 1, limit: 500, want: 1, trail: [] }));
assert(keys(said).includes('cops') && keys(said).includes('halt') && !keys(said).includes('hq'));
assert(said.find((c) => c.key === 'halt').pack.startsWith('police-'));
said = go((w) => w.cars.push(car({ id: 'unit1', police: 'local', x: 20 })));
assert.deepEqual(said.find((c) => c.key === 'hq').say, ['hq6'], 'no shots, so no gunfire on the radio');
assert(keys(go((w, p) => (p.arrest = { stage: 'hands', cop: -20 }))).includes('caught'));
assert(keys(go((w, p) => (p.arrest.stage = 'cuff'))).includes('cuff'));
said = go((w, p) => (p.arrest = { exitUntil: w.tick + 90 }));
assert(keys(said).includes('release') && keys(said).includes('fresh'));

for (const [cause, line] of [[(w) => (w.shots = [{ by: 'local', tick: w.tick }]), 'hq3'], [(w) => (w.people[0].robbedUntil = w.tick + 1800), 'hq2']]) {
  go = stage((w) => {
    w.people.push(person(-4));
    w.cars.push(car({ id: 'unit1', police: 'local', x: 20 }));
  });
  said = go((w, p) => {
    cause(w);
    p.pursuit = { nearest: 20, active: 1, limit: 500, want: 1, trail: [] };
  });
  assert.deepEqual(said.find((c) => c.key === 'hq').say, [line]);
}

// What the page reports, also while a menu holds the clock.
go = stage();
go();
const still = cues();
still(go.w, go.p, {});
assert.deepEqual(keys(checked(still(go.w, go.p, { events: ['poor'] }))), ['poor']);
assert.deepEqual(keys(still(go.w, go.p, {})), []);

// The tutor: a hello, the answer, the choice of a task and its end.
const tour = { met: false, hidden: false, task: null, done: [], who: 'leo' };
const guide = { way: 'foot', who: 'leo', x: 1, y: 0, z: 1 };
go = stage(() => {}, { tour, guide: { ...guide, way: 'away' }, welcomed: false });
assert.deepEqual(keys(go()), [], 'not before the first questions');
said = go(() => {}, { tour, guide: { ...guide, way: 'away' }, welcomed: true });
assert.deepEqual(keys(said), ['hello']);
assert.equal(said[0].pack, 'leo');
assert.deepEqual(keys(go(() => (tour.met = true), { tour, guide })), ['hello']);
assert.deepEqual(keys(go(() => (tour.task = 'walk'), { tour, guide })).filter((k) => k !== 'choice'), []);
assert(keys(go(() => ((tour.task = null), tour.done.push('walk')), { tour, guide })).includes('done'));
assert.deepEqual(keys(go(() => (tour.hidden = true), { tour, guide: { ...guide, way: 'away' } })), ['bye']);

// A loaded game, another player or a long pause must not set off everything.
go = stage();
assert.deepEqual(keys(go((w, p) => ((w.tick += 900), Object.assign(p, { hitAt: w.tick, dischargedAt: w.tick, damage: 0.9 })))), []);

// Half an hour of ordinary life says only what exists, and never floods.
{
  const w = world(), p = join(w, 'local', 'Test'), listen = cues(), rest = new Map();
  let count = 0;
  for (let i = 0; i < 9000; i++) {
    step(w, { local: { up: i % 400 < 200, right: i % 90 < 12 } });
    for (const cue of checked(listen(w, p, { tour, guide: { ...guide, way: 'away' } }))) {
      if (w.tick < (rest.get(cue.key) ?? 0)) continue;
      rest.set(cue.key, w.tick + cue.gap * 30);
      count++;
    }
  }
  assert(count < 60, count + ' lines in five minutes of walking');
  assert(wanted(w, p).has(ownVoice(p)));
  assert([...wanted(w, p)].length < 8, 'only the voices of who is around');
}

// ------------------------------------------------------------------ Radio
const host = new Set();
for (let turn = 0; turn < 60; turn++)
  for (const station of [1, 2, 3])
    for (const hour of [1, 8, 14, 21])
      for (const rain of [0, 1])
        for (const part of talks.keys()) {
          const [pack, id] = talk({ tick: turn * 3600 + talks[part] * 30, hour, rain, weather: 'auto' }, station, part);
          assert(packs[pack][id], pack + ' ' + id);
          host.add(id);
        }
for (const station of [1, 2, 3]) {
  // The forecast is what the clock brings next: clear, clouds, rain, fog.
  for (const [turn, line] of [[0, 5], [1, 6], [2, 7], [3, 8]])
    assert.equal(talk({ tick: turn * 3600, hour: 12, rain: 0, weather: 'auto' }, station, 2)[1], `fm${station}-${line}`);
  assert.deepEqual(playing(0, station), { song: songs[station - 1][0], at: 0 });
  assert.deepEqual(playing(2700 + 300, station), { song: songs[station - 1][1], at: 10 });
}
// Nobody promises the sun in the middle of the night, or the stars by day. From
// the first light on the sun is fine.
for (const station of [1, 2, 3])
  for (let hour = 0; hour < 24; hour += 0.25)
    for (let turn = 0; turn < 12; turn++)
      for (const rain of [0, 1]) {
        const say = (part) => talk({ tick: turn * 3600 + talks[part] * 30, hour, rain, weather: 'auto' }, station, part)[1];
        const day = hour >= 5 && hour < 17, dark = hour >= 18.5 || hour < 5, forecast = say(2);
        for (const id of [say(0), forecast])
          if (/sun is coming|sunshine|perfect light/i.test(lines[id][0])) assert(day, `${id} at ${hour}`);
        if (/stars|moon|clear night/i.test(lines[forecast][0])) assert(dark, `${forecast} at ${hour}`);
        const about = [/cloud/i, /rain/i, /fog/i, /clear|lifting/i][turn % 4];
        if (dark) assert.match(lines[forecast][0], about, 'at night too');
        if (day) assert.equal(forecast, `fm${station}-${[5, 6, 7, 8][turn % 4]}`, 'by day the forecast is complete');
        else assert.notEqual(forecast, say(0), `the same line twice at ${hour}`);
      }
for (const w of [{ tick: 900, alarm: -999, ambulances: [{}] }, { tick: 900, alarm: 800 }])
  for (const station of [1, 2, 3]) if (breaking(w, station)) host.add(breaking(w, station).say[1]);
for (const id of [...Object.keys(packs.ads), ...['fm1', 'fm2', 'fm3'].flatMap((k) => Object.keys(packs[k]))])
  assert(host.has(id), id + ' is on the air at some time');
console.log(`PASS voices: ${Object.keys(packs).length} packs, ${Object.keys(lines).length} texts in three languages, ${new Set(every.map((c) => c.key)).size} moments and the radio`);
