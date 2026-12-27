// Photo mode. The scene stands still, the camera flies around the player and
// the picture is saved larger than the screen. In a room only this screen
// stops: it draws a copy of the world while everybody else goes on.
const { asin, atan2, cos, exp, hypot, max, min, sin, tan, PI } = Math;
const clamp = (x, a, b) => max(a, min(b, x));
const wrap = (a) => atan2(sin(a), cos(a));

export const reach = 25; // metres between the camera and the player
const wide = 90, tele = 14, pace = 3.4;
// The slider goes from 0 to 100 and every step magnifies by the same amount.
export const fovAt = (zoom) => wide * (tele / wide) ** (zoom / 100);
export const zoomOf = (fov) => (100 * Math.log(fov / wide)) / Math.log(tele / wide);

// Camera that the view places. `free` tells whether a point is outside walls
// and above the ground.
export function freeCamera({ far = reach, fast = pace } = {}) {
  const eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 63, ready: false };
  const speed = [0, 0, 0], subject = { x: 0, y: 0, z: 0, a: 0 };
  // The circle that the slider follows, until the camera moves by itself.
  let ring = null;
  const face = () => {
    const dx = subject.x - eye.x, dy = subject.y - eye.y, dz = subject.z - eye.z;
    eye.yaw = atan2(dz, dx);
    eye.pitch = clamp(atan2(dy, hypot(dx, dz)), -1.5, 1.5);
  };
  const look = (dx, dy) => {
    if (dx || dy) ring = null;
    const rate = (0.004 * eye.fov) / 63;
    eye.yaw += dx * rate;
    eye.pitch = clamp(eye.pitch - dy * rate, -1.5, 1.5);
  };
  // `go`, `side` and `lift` from -1 to 1.
  function fly({ go = 0, side = 0, lift = 0, run }, delta, free) {
    const length = max(1, hypot(go, side)), ease = 1 - exp(-delta * 9), top = fast * (run ? 3 : 1);
    const c = cos(eye.yaw), s = sin(eye.yaw);
    [(c * go - s * side) / length, lift * 0.7, (s * go + c * side) / length].forEach((aim, i) => {
      speed[i] += (aim * top - speed[i]) * ease;
      if (Math.abs(speed[i]) < 0.002) speed[i] = 0;
    });
    // A camera that starts in a tight spot may still leave it.
    const stuck = !free(eye.x, eye.y, eye.z);
    ['x', 'y', 'z'].forEach((axis, i) => {
      if (!speed[i]) return;
      const next = { x: eye.x, y: eye.y, z: eye.z };
      next[axis] += speed[i] * delta;
      const away = hypot(next.x - subject.x, next.y - subject.y, next.z - subject.z);
      const before = hypot(eye.x - subject.x, eye.y - subject.y, eye.z - subject.z);
      if ((away > far && away > before) || !(stuck || free(next.x, next.y, next.z))) speed[i] = 0;
      else eye[axis] = next[axis];
    });
  }
  // Where the camera is around the player, in radians: 0 behind, PI in front
  // and PI / 2 on the right-hand side.
  const bearing = () => (ring ? wrap(ring.angle) : -wrap(atan2(eye.z - subject.z, eye.x - subject.x) - subject.a - PI));
  // Around the player at the same distance and height. A wall in the way brings
  // the camera closer, only while it is there.
  function circle(free) {
    ring.angle = ring.to - wrap(ring.to - ring.angle) * exp(-ring.glide);
    const a = subject.a + PI - ring.angle, long = hypot(ring.r, ring.y), step = max(0.1, long / 50);
    const at = (d) => [subject.x + (cos(a) * ring.r * d) / long, subject.y + (ring.y * d) / long, subject.z + (sin(a) * ring.r * d) / long];
    let d = min(0.7, long);
    while (d < long && free(...at(min(long, d + step)))) d = min(long, d + step);
    [eye.x, eye.y, eye.z] = at(d);
    face();
  }
  return {
    eye, look, face, fly, bearing,
    input: {}, delta: 0,
    // The slider is being dragged, and not one of its names was pressed.
    get held() {
      return !!ring && !ring.glides;
    },
    orbit(angle, glides = false) {
      ring ??= { r: max(1.5, hypot(eye.x - subject.x, eye.z - subject.z)), y: eye.y - subject.y, angle: bearing() };
      Object.assign(ring, { to: angle, glides });
      speed.fill(0);
    },
    zoom(value) {
      eye.fov = fovAt(clamp(value, 0, 100));
    },
    // Called by the view once the usual camera is in place. The first time it
    // takes over from there, so nothing jumps.
    place(camera, direction, q, free) {
      Object.assign(subject, { x: q.x, y: q.y + 1.15, z: q.z, a: q.a ?? 0 });
      if (!eye.ready) {
        const { x, y, z } = camera.position;
        Object.assign(eye, {
          x, y, z, ready: true, yaw: atan2(direction.z, direction.x), pitch: asin(clamp(direction.y, -1, 1)),
        });
      }
      const { turn = 0, tilt = 0 } = this.input;
      look(turn * this.delta * 320, tilt * this.delta * 320);
      const { go = 0, side = 0, lift = 0 } = this.input;
      if (go || side || lift) ring = null;
      if (ring) {
        ring.glide = ring.glides ? this.delta * 8 : Infinity;
        circle(free);
      } else fly(this.input, this.delta, free);
      camera.position.set(eye.x, eye.y, eye.z);
      camera.lookAt(eye.x + cos(eye.yaw), eye.y + tan(eye.pitch), eye.z + sin(eye.yaw));
    },
  };
}

// The controls of the page around that camera.
export function photoMode({ $, city, t, notice, controls, reset, taken }) {
  const bar = $('photo'), slider = $('photo-zoom'), around = $('photo-orbit');
  const sliders = [slider, around];
  const fingers = new Map();
  let scene = null, wanted = false, busy = false;
  const coarse = matchMedia('(pointer: coarse)');
  const mode = {
    get on() {
      return !!scene;
    },
    // `shared` worlds go on in the room, so the picture needs its own copy.
    // `eye` starts from the camera of a replay instead of the usual one.
    open({ w, p, cam, time, shared, eye }) {
      if (scene) return;
      reset();
      const world = shared ? structuredClone(w) : w;
      const camera = freeCamera();
      if (eye) Object.assign(camera.eye, eye, { ready: true });
      scene = {
        time, w: world, p: shared ? world.players[p.id] : p,
        cam: {
          ...cam, first: false, cinema: false, zoom: false, parking: null, reticle: null,
          neonPreview: undefined, appearancePreview: undefined, preview: undefined, previewSlot: undefined,
          flight: cam.flight && { ...cam.flight, first: false },
          motion: null, previous: shared ? null : cam.previous, photo: camera,
        },
      };
      slider.value = zoomOf(camera.eye.fov);
      bar.hidden = false;
      document.body.classList.add('photo');
      city.focus({ preventScroll: true });
      if (!coarse.matches) notice(t('photoHint'));
    },
    close() {
      if (!scene) return;
      scene = null;
      wanted = false;
      fingers.clear();
      reset();
      bar.hidden = true;
      document.body.classList.remove('photo');
      city.focus({ preventScroll: true });
    },
    face() {
      scene?.cam.photo.face();
      city.focus({ preventScroll: true });
    },
    // One finger or the mouse turns the camera and two fingers zoom.
    touch: (e) => fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }),
    lift: (e) => fingers.delete(e.pointerId),
    drag(e) {
      const last = fingers.get(e.pointerId);
      if (!last) return;
      const now = { x: e.clientX, y: e.clientY };
      const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
      fingers.set(e.pointerId, now);
      if (!other) return scene.cam.photo.look(now.x - last.x, now.y - last.y);
      const apart = (a) => max(20, hypot(a.x - other.x, a.y - other.y));
      mode.zoomBy(zoomOf((wide * apart(last)) / apart(now)));
    },
    // Whether the key moves the camera.
    key(e, name) {
      if (sliders.includes(e.target) && /^(Arrow|Home|End|Page)/.test(e.code)) return false;
      if (bar.contains(e.target) && !sliders.includes(e.target) && /^(Enter|Space|Tab)$/.test(e.code)) return false;
      if (name === 'Tab') return false;
      const run = { Escape: mode.close, '[': mode.close, Enter: mode.save, ' ': mode.save, R: mode.face }[name];
      const zoom = { '+': 4, '-': -4 }[name], turn = { 1: 180, 2: 90, 3: 0, 4: -90 }[name];
      if (run || zoom || e.code.startsWith('Arrow')) e.preventDefault();
      if (zoom) mode.zoomBy(zoom);
      if (turn !== undefined) mode.turnTo(turn);
      if (run && !e.repeat) run();
      return !run && !zoom && turn === undefined;
    },
    zoomBy(amount) {
      slider.value = +slider.value + amount;
      slider.oninput();
    },
    // In degrees: 180 is the front, 90 the right, 0 the back and -90 the left.
    turnTo(degrees) {
      scene?.cam.photo.orbit((degrees * PI) / 180, true);
      city.focus({ preventScroll: true });
    },
    save() {
      if (scene && !busy) wanted = true;
      city.focus({ preventScroll: true });
    },
    draw(view, delta) {
      const { w, p, cam, time } = scene, { photo } = cam;
      photo.delta = delta;
      photo.input = controls();
      photo.pixels = wanted ? (coarse.matches ? 2560 : 3840) : 0;
      view(w, p, cam, time, 0, null);
      follow(photo);
      if (!wanted) return;
      wanted = false;
      busy = true;
      // The drawing buffer only holds the picture until this task ends.
      city.toBlob((blob) => {
        deliver(blob).finally(() => (busy = false));
      }, 'image/jpeg', 0.95);
    },
  };
  // The slider shows where the camera is, however it got there.
  function follow(photo) {
    if (!photo.held) around.value = (photo.bearing() * 180) / PI;
    const side = Math.round(+around.value / 90) + 2;
    around.setAttribute('aria-valuetext', t(['photoFront', 'photoLeft', 'photoBack', 'photoRight', 'photoFront'][side]));
    names.forEach((o, i) => o.classList.toggle('on', i === side));
  }
  async function deliver(blob) {
    if (!blob) return notice(t('photoFailed'));
    taken?.();
    const now = new Date(), two = (n) => String(n).padStart(2, '0');
    const name =
      ['hydratation-city', now.getFullYear(), two(now.getMonth() + 1), two(now.getDate())].join('-') +
      '-' + two(now.getHours()) + two(now.getMinutes()) + two(now.getSeconds()) + '.jpg';
    // Phones offer the photo album through the share sheet.
    const file = new File([blob], name, { type: blob.type });
    if (coarse.matches && navigator.canShare?.({ files: [file] })) {
      try {
        return await navigator.share({ files: [file] });
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 20000);
    notice(t('photoSaved'));
  }
  slider.oninput = () => scene?.cam.photo.zoom(+slider.value);
  around.oninput = () => scene?.cam.photo.orbit((+around.value * PI) / 180);
  // Give the arrow keys back to the camera after a drag.
  for (const o of sliders) o.onpointerup = () => city.focus({ preventScroll: true });
  const names = [...bar.querySelectorAll('[data-orbit]')];
  for (const o of names) o.onclick = () => mode.turnTo(+o.dataset.orbit);
  $('photo-save').onclick = mode.save;
  $('photo-frame').onclick = mode.face;
  $('photo-close').onclick = mode.close;
  return mode;
}
