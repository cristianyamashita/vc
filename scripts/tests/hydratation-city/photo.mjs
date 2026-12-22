// The free camera of photo mode: how far it goes, what stops it and the zoom.
import assert from 'node:assert/strict';
const { freeCamera, fovAt, zoomOf, reach } = await import(
  new URL('../../../page/game/hydratation-city/photo.js', import.meta.url)
);

for (const zoom of [0, 19, 50, 100]) assert.ok(Math.abs(zoomOf(fovAt(zoom)) - zoom) < 1e-9);
assert.ok(fovAt(0) > fovAt(50) && fovAt(50) > fovAt(100), 'the slider zooms in');

// Stands in for the camera of three.js.
const lens = () => ({
  position: { x: -4, y: 3, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } },
  lookAt(x, y, z) { this.target = { x, y, z }; },
});
const q = { x: 0, y: 0, z: 0 }, open = () => true;
const distance = ({ x, y, z }) => Math.hypot(x - q.x, y - q.y - 1.15, z - q.z);
const start = () => {
  const cam = freeCamera(), camera = lens();
  cam.place(camera, { x: 1, y: 0, z: 0 }, q, open);
  return { cam, camera };
};
const run = ({ cam, camera }, input, seconds, free = open) => {
  cam.input = input;
  cam.delta = 1 / 60;
  for (let i = 0; i < seconds * 60; i++) cam.place(camera, { x: 1, y: 0, z: 0 }, q, free);
};

// It begins exactly where the usual camera was.
{
  const { cam, camera } = start();
  assert.deepEqual([camera.position.x, camera.position.y, camera.position.z], [-4, 3, 0]);
  assert.ok(Math.abs(camera.target.x + 3) < 1e-9 && Math.abs(camera.target.z) < 1e-9);
  cam.face();
  assert.ok(cam.eye.pitch < -0.3, 'framing looks down at the player');
  cam.zoom(500);
  assert.equal(cam.eye.fov, fovAt(100));
  for (let i = 0; i < 90; i++) cam.look(0, 100);
  assert.ok(cam.eye.pitch >= -1.5, 'the view never turns upside down');
}
// Forward, sideways and up follow the direction of the view. Shift is faster.
{
  const slow = start(), fast = start(), side = start();
  run(slow, { go: 1 }, 1);
  run(fast, { go: 1, run: true }, 1);
  assert.ok(slow.cam.eye.x > -2 && Math.abs(slow.cam.eye.z) < 0.01);
  assert.ok(fast.cam.eye.x > slow.cam.eye.x + 3);
  run(side, { side: 1, lift: 1 }, 1);
  assert.ok(side.cam.eye.z > 1.5 && side.cam.eye.y > 4);
  // A diagonal is not faster.
  const both = start();
  run(both, { go: 1, side: 1 }, 1);
  assert.ok(Math.abs(Math.hypot(both.cam.eye.x + 4, both.cam.eye.z) - (slow.cam.eye.x + 4)) < 0.02);
}
// It stays near the player, and can come back from the limit.
{
  const s = start();
  run(s, { go: -1, run: true }, 6);
  assert.ok(distance(s.cam.eye) <= reach + 1e-6 && distance(s.cam.eye) > reach - 0.5);
  run(s, { go: 1 }, 1);
  assert.ok(distance(s.cam.eye) < reach - 2);
}
// Walls and the ground stop it, and it slides along them.
{
  const s = start(), wall = (x, y, z) => x < -2 && y > 0.2;
  run(s, { go: 1, side: 1, lift: -1 }, 3, wall);
  assert.ok(s.cam.eye.x < -2 && s.cam.eye.x > -2.1);
  assert.ok(s.cam.eye.y > 0.2 && s.cam.eye.y < 0.3);
  assert.ok(s.cam.eye.z > 3);
}
// A camera that starts inside something is not trapped.
{
  const s = start();
  run(s, { go: -1 }, 1, (x) => x < -5);
  assert.ok(s.cam.eye.x < -5);
}
console.log('photo ok');
