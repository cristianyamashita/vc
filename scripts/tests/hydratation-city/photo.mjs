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
// The slider goes around the player at the same distance, looking at them.
{
  const s = start(), { cam } = s, far = distance(cam.eye);
  const seen = () => {
    const { x, y, z, yaw, pitch } = cam.eye, d = distance(cam.eye);
    return -(x * Math.cos(yaw) + z * Math.sin(yaw)) / Math.hypot(x, z) > 0.9999 && Math.abs(Math.sin(pitch) - (1.15 - y) / d) < 1e-6;
  };
  assert.ok(Math.abs(cam.bearing()) < 1e-9, 'it opens behind the player');
  for (const [angle, x, z] of [[Math.PI, 4, 0], [Math.PI / 2, 0, 4], [-Math.PI / 2, 0, -4], [0, -4, 0], [-Math.PI, 4, 0]]) {
    cam.orbit(angle);
    run(s, {}, 1 / 60);
    assert.ok(Math.hypot(cam.eye.x - x, cam.eye.z - z) < 1e-6 && Math.abs(cam.eye.y - 3) < 1e-6, 'at ' + angle);
    assert.ok(seen() && cam.held);
  }
  // It follows the heading of the player: the front is always the front.
  q.a = 1.1;
  cam.orbit(Math.PI);
  run(s, {}, 1 / 60);
  assert.ok(Math.hypot(cam.eye.x - 4 * Math.cos(1.1), cam.eye.z - 4 * Math.sin(1.1)) < 1e-6);
  delete q.a;
  // A name under the bar glides there, by the shorter way.
  cam.orbit(-Math.PI / 2);
  run(s, {}, 1 / 60);
  cam.orbit(Math.PI, true);
  run(s, {}, 0.1);
  assert.ok(!cam.held && cam.eye.x > 0.5 && cam.eye.z < -0.5, 'on the way');
  run(s, {}, 2);
  assert.ok(Math.hypot(cam.eye.x - 4, cam.eye.z) < 1e-3 && seen());
  // A wall brings it closer only while it is in the way.
  const wall = (x) => x < 2;
  cam.orbit(Math.PI);
  run(s, {}, 1 / 60, wall);
  assert.ok(cam.eye.x < 2 && cam.eye.x > 1.7 && seen());
  cam.orbit(0);
  run(s, {}, 1 / 60, wall);
  assert.ok(Math.abs(distance(cam.eye) - far) < 1e-6, 'back at the first distance');
  // Any other movement takes over from there.
  run(s, { side: 1 }, 0.5);
  assert.ok(!cam.held && Math.abs(cam.bearing()) > 0.1);
  // From right above, it still goes to the side.
  Object.assign(cam.eye, { x: 0.01, y: 9, z: 0 });
  cam.orbit(Math.PI / 2);
  run(s, {}, 1 / 60);
  assert.ok(cam.eye.z > 1.49 && seen());
}
console.log('photo ok');
