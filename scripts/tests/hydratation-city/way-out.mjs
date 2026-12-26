// The camera after the hospital and the police station: in front of the player
// until they move, and then around to their back.
import assert from 'node:assert/strict';
const { wayOut } = await import('../../../page/game/hydratation-city/way-out.js');
const w = { tick: 1000 }, at = { x: 126, z: -14, a: Math.PI / 2 }, frame = 1 / 60;
// After the hospital it waits for as long as they stand there.
{
  const p = { ...at }, out = {};
  assert.equal(wayOut(out, w, p, false, frame).front, 0, 'nothing happened yet');
  p.dischargedAt = w.tick;
  for (let i = 0; i < 6000; i++, w.tick++) assert.equal(wayOut(out, w, p, false, frame).front, 1);
  p.z += 0.1;
  let frames = 0, last = 1;
  for (; wayOut(out, w, p, false, frame).front > 0; frames++) {
    assert(out.front <= last && last - out.front < 0.03, 'no jump');
    last = out.front;
  }
  assert(frames * frame > 0.8 && frames * frame < 1.3, 'about a second');
  // Standing still again does not bring it back.
  for (let i = 0; i < 300; i++, w.tick++) assert.equal(wayOut(out, w, p, false, frame).front, 0);
  // Turning around counts as well, also across the half turn.
  p.dischargedAt = w.tick;
  p.a = Math.PI;
  assert(wayOut(out, w, p, false, frame).waiting);
  p.a = -Math.PI;
  assert(wayOut(out, w, p, false, frame).waiting);
  p.a = -Math.PI + 0.1;
  assert(!wayOut(out, w, p, false, frame).waiting);
  // A vehicle or a weapon needs its own camera at once.
  w.tick += 10;
  p.dischargedAt = w.tick;
  assert.equal(wayOut(out, w, p, false, frame).front, 1);
  wayOut(out, w, p, true, frame);
  assert.equal(wayOut(out, w, p, true, frame).front, 0);
}
// From the police station they walk by themselves, and the camera stays in front.
{
  const p = { x: -531, z: -19.2, a: Math.PI / 2 }, out = {};
  p.arrest = { at: w.tick - 400, stage: 'drive' };
  assert.equal(wayOut(out, w, p, true, frame).front, 0, 'the arrest has its own camera');
  p.arrest = { at: w.tick, fine: 0, exitUntil: w.tick + 72 };
  for (let i = 0; i < 400; i++, w.tick++) {
    p.z = Math.min(-14.7, p.z + 2 / 30);
    assert.equal(wayOut(out, w, p, false, 1 / 30).front, 1);
  }
  p.z += 0.2;
  assert(!wayOut(out, w, p, false, frame).waiting);
}
// A reload shows it again only right after the exit, and another room, with a
// younger clock, starts anew.
{
  const p = { ...at, dischargedAt: w.tick - 60 };
  assert.equal(wayOut({}, w, p, false, frame).front, 1);
  p.dischargedAt = w.tick - 3000;
  const out = wayOut({}, w, p, false, frame);
  assert.equal(out.front, 0);
  assert.equal(wayOut(out, { tick: 90 }, { ...at, dischargedAt: 90 }, false, frame).front, 1);
}
console.log('PASS the camera waits in front after the hospital and the police station, and goes around when they move');
