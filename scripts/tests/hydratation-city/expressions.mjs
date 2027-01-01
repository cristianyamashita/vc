// The faces of the player and of who goes along: the mood of each moment, every
// recorded line, blinking, speech, and how the points of both heads move.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const game = new URL('../../../page/game/hydratation-city/', import.meta.url);
const { countenance, feelings, loudness, moodOf, moods, shapes, syllables } = await import(new URL('expressions.js', game));
const { movable, mould, shaded, teeth, visage } = await import(new URL('face.js', game));
const { lines } = await import(new URL('voice-lines.js', game));
const { join, world } = await import(new URL('core.js', game));

// ------------------------------------------------------------------ Moods
for (const [mood, look] of Object.entries(moods))
  for (const [shape, v] of Object.entries(look)) assert(shapes.includes(shape) && v > 0 && v <= 1, mood + ' ' + shape);
for (const id of Object.keys(lines).filter((id) => /^(tour|you)\d/.test(id))) assert(moods[feelings[id]], id + ' has an expression');
for (const id of Object.keys(feelings)) assert(lines[id] || ['you64', 'you65', 'you66', 'you67'].includes(id), id + ' is a line');
{
  const w = world(), p = join(w, 'local', 'A');
  w.hour = 12;
  const noa = { way: 'foot', act: null, sits: null, x: p.x + 1, z: p.z, y: p.y };
  const mood = (more) => moodOf(w, p, noa, more);
  assert.equal(mood(), 'friendly');
  assert.equal(moodOf(w, p, null), 'calm');
  assert.equal(mood({ winded: 0.8 }), 'tired');
  assert.equal(mood({ posing: true, winded: 0.8 }), 'happy');
  noa.act = { kind: 'cheer', at: w.tick };
  assert.equal(mood(), 'thrilled');
  noa.act = null;
  noa.sits = { pose: 'sleep' };
  assert.equal(mood(), 'asleep');
  noa.sits = null;
  p.pursuit = { active: 1 };
  assert.equal(mood(), 'scared');
  assert.equal(mood({ shoots: true }), 'intent');
  delete p.pursuit;
  p.hitAt = w.tick;
  assert.equal(moodOf(w, p, null), 'hurt');
  assert.equal(mood(), 'scared');
}

// -------------------------------------------------------- A face over time
const at = (weights, shape) => weights[shapes.indexOf(shape)];
{
  const face = countenance(() => 0.5);
  let blinks = 0, closed = false, last;
  for (let i = 0; i < 60 * 30; i++) {
    last = face.step(1 / 60, { now: 'friendly' });
    for (const v of last) assert(Number.isFinite(v) && v >= -1 && v <= 1);
    const shut = at(last, 'blink') > 0.8;
    if (shut && !closed) blinks++;
    closed = shut;
  }
  assert(blinks >= 5 && blinks <= 15, blinks + ' blinks in 30 seconds');
  assert(at(last, 'smile') > 0.35 && at(last, 'open') < 0.02, 'friendly, with the mouth closed');
  // A line moves the mouth and brings its own mood, which stays a moment longer.
  let most = 0, least = 1;
  for (let i = 0; i < 90; i++) {
    const open = at(face.step(1 / 60, { now: 'friendly', talk: { id: 'tour17', ...syllables(i / 60) } }), 'open');
    if (i > 20) [most, least] = [Math.max(most, open), Math.min(least, open)];
  }
  assert(most > 0.4 && least < 0.25, 'the mouth opens and closes ' + [most, least]);
  assert.equal(face.mood, 'scared');
  for (let i = 0; i < 60; i++) face.step(1 / 60, { now: 'friendly' });
  assert.equal(face.mood, 'scared');
  for (let i = 0; i < 60; i++) last = face.step(1 / 60, { now: 'friendly' });
  assert.equal(face.mood, 'friendly');
  assert(at(last, 'open') < 0.05, 'quiet again');
  // Running takes the breath, and resting gives it back.
  for (let i = 0; i < 60 * 18; i++) last = face.step(1 / 60, { now: 'friendly', pace: 5 });
  assert(face.winded > 0.7 && at(last, 'open') > 0.05 && at(last, 'plead') > 0.3, 'out of breath');
  for (let i = 0; i < 60 * 15; i++) face.step(1 / 60, { now: 'friendly' });
  assert(face.winded < 0.05);
  // Nothing moves while a replay stands still, and nobody blinks in a photo.
  const before = [...face.step(0, { now: 'friendly' })];
  assert.deepEqual([...face.step(0, { now: 'friendly' })], before);
  assert.equal(at(face.still('happy'), 'blink'), 0);
  assert(at(face.still('happy'), 'smile') > 0.7);
}
// Silence closes the mouth, and a hiss is brighter than a hum.
{
  const rate = 48000, tone = (hz, loud) => Float32Array.from({ length: rate }, (_, i) => loud * Math.sin((i / rate) * 2 * Math.PI * hz));
  assert.equal(loudness(new Float32Array(rate), rate, 0.5).level, 0);
  assert(loudness(tone(200, 0.3), rate, 0.5).level > loudness(tone(200, 0.06), rate, 0.5).level);
  assert(loudness(tone(2400, 0.3), rate, 0.5).bright > 0.8 && loudness(tone(200, 0.3), rate, 0.5).bright < 0.2);
}

// --------------------------------------------------------------- The heads
const file = readFileSync(new URL('models/people.glb', game)), size = file.readUInt32LE(12);
const json = JSON.parse(file.toString('utf8', 20, 20 + size));
const types = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array };
const read = (i) => {
  const a = json.accessors[i], v = json.bufferViews[a.bufferView], type = types[a.componentType];
  const width = v.byteStride ? v.byteStride / type.BYTES_PER_ELEMENT : { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const from = file.byteOffset + 28 + size + (v.byteOffset ?? 0);
  return new type(file.buffer.slice(from, from + a.count * width * type.BYTES_PER_ELEMENT));
};
const metre = 32767 / 2;
for (const sex of ['f', 'm']) {
  const pieces = movable.map((name) => {
    if (name === 'teeth') return [name, teeth(sex, [200, 190, 180], 8)];
    const mesh = json.meshes.find((m) => m.name === sex + '.' + name);
    if (!mesh) return null;
    const { attributes: a, indices } = mesh.primitives[0];
    return [name, { position: read(a.POSITION), normal: read(a.NORMAL), index: read(indices) }];
  }).filter(Boolean);
  for (const [name, piece] of pieces) {
    const m = mould(sex, name, piece), still = Int16Array.from(piece.position), normals = Int8Array.from(piece.normal);
    assert(m.list.length, sex + name);
    for (const way of m.shapes) if (way) assert(way.every(Number.isFinite) && way.every((v, i) => i % 6 > 2 || Math.abs(v) < 0.024 * metre), name + ' moves by less than 24 mm');
    const attribute = (array) => ({ array, clearUpdateRanges() {}, addUpdateRange() {} });
    const g = { attributes: { position: attribute(piece.position), normal: attribute(piece.normal) } };
    const face = visage(g, [{ mould: m, base: 0 }]), weights = new Float32Array(shapes.length).fill(0.7);
    assert(face.show(weights) && !face.show(weights), 'drawn again only after a change');
    assert(piece.position.some((v, i) => v !== still[i]));
    // Back to rest without a trace, or a face would drift over hours.
    face.show(new Float32Array(shapes.length));
    assert.deepEqual(piece.position, still, sex + name);
    assert(piece.normal.every((v, i) => Math.abs(v - normals[i]) <= 1), sex + name);
    if (name === 'skin.head') {
      const open = m.shapes[shapes.indexOf('open')], drop = (test) => {
        const all = m.list.map((i, o) => [still.slice(i * 4, i * 4 + 3).map((v) => v), open[o * 6 + 1] / metre, normals[i * 4 + 1]]).filter(([p, , n]) => test(p[0] / metre, p[1] / metre, Math.abs(p[2] / metre), n));
        return all.reduce((sum, [, v]) => sum + v, 0) / all.length;
      };
      const line = sex === 'f' ? 1.587 : 1.6255;
      assert(drop((x, y, z, n) => x > 0.09 && z < 0.01 && y < line - 0.004 && y > line - 0.02) < -0.012, 'the lower lip goes down');
      assert(Math.abs(drop((x, y, z) => x > 0.09 && z < 0.012 && y > line + 0.006 && y < line + 0.03) || 0) < 0.0005, 'the upper one stays');
      assert(shaded(sex, 0.073 * metre, line * metre, 0) < 0.2 && shaded(sex, 0.103 * metre, line * metre, 0) === 1, 'dark inside only');
      assert.equal(shaded(sex, -0.09 * metre, line * metre, 0), 1, 'no dark spot on the nape');
      // The neck is under the clothes and has to stay with them.
      for (let i = 0; i < m.list.length; i++) assert(still[m.list[i] * 4 + 1] / metre > line - 0.085, 'the neck stays');
    }
  }
}
console.log('PASS moods, the expression of every line, blinking, speech, breath, photos and both heads');
