import * as T from 'three';
import { clamp, smooth, hexAt, relief, TAU, W, RINGS } from './world.js';

const DEG = TAU / 360,
  limit = (a, b) => clamp(a, -b, b);
export function orbit(canvas, camera, events) {
  const look = new T.Vector3(),
    goal = new T.Vector3();
  const pointer = new T.Vector2(),
    ray = new T.Raycaster(),
    surface = new T.Vector3();
  const touches = new Map(),
    keys = new Set();
  let distance,
    yaw,
    pitch,
    zoomGoal,
    yawGoal,
    pitchGoal,
    border = RINGS;
  let width = 1,
    height = 1,
    drag = false,
    cancelTap = false,
    start,
    tag = '',
    gesture;
  let seat = null;
  const homeDistance = () => clamp(51 * Math.max(1, ((width < 650 ? 0.94 : 1.47) * height) / width), 48, 118);
  function bounds() {
    goal.x = limit(goal.x, W * border);
    goal.z = limit(goal.z, border * W * 0.865);
    goal.x = limit(goal.x, W * border - Math.abs(goal.z) * 0.561);
    goal.y = 1.04 + Math.max(0.66, relief(goal.x, goal.z));
  }
  function home(jump = false) {
    if (seat && seat.key !== '0,0') aim(seat.x, seat.z);
    else goal.set(-1.26, 1.86, 1.48);
    zoomGoal = homeDistance();
    yawGoal = -10 * DEG;
    pitchGoal = 37 * DEG;
    if (jump) {
      look.copy(goal);
      yaw = yawGoal;
      pitch = pitchGoal;
      distance = zoomGoal;
    }
  }
  function resize(w, h) {
    const atHome = !distance || Math.abs(homeDistance() - zoomGoal) < 0.06;
    width = w;
    height = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!distance) home(true);
    else if (atHome) zoomGoal = homeDistance();
  }
  function aim(x, z, dist) {
    goal.set(x, 1.74, z);
    bounds();
    if (dist) zoomGoal = clamp(dist, 15, 139);
  }
  function direct(dx, dz) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    goal.x += dx * c + dz * s;
    goal.z += dz * c - dx * s;
    bounds();
  }
  // At map scale, raise the camera above the foreground canopy. Keep the
  // requested elevation so that returning to a close view restores it.
  const elevation = () => Math.max(pitch, DEG * (16 + 23 * smooth(54, 138, distance)));
  function move(dx, dy) {
    const k = (2 * Math.tan(camera.fov * 0.5 * DEG) * distance) / height;
    direct(-dx * k, (-dy * k) / Math.max(0.24, Math.sin(elevation())));
  }
  function rotate(dx, dy = 0) {
    yawGoal += dx;
    pitchGoal = clamp(pitchGoal + dy, 16 * DEG, 79 * DEG);
  }
  function zoom(f, p) {
    const prev = zoomGoal;
    zoomGoal = clamp(zoomGoal * f, 15, 139);
    if (p && zoomGoal < prev) {
      goal.lerp(p, (1 - zoomGoal / prev) * 0.84);
      bounds();
    }
  }
  function pointerRay(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((2 * (e.clientX - rect.left)) / width - 1, 1 - (2 * (e.clientY - rect.top)) / height);
    ray.setFromCamera(pointer, camera);
    return ray;
  }
  function onGround(r) {
    // Intersect the actual relief function, including the zero-height river.
    if (r.direction.y > -0.018) return null;
    const at = (d) => {
      r.at(d, surface);
      return surface.y - Math.max(0, relief(surface.x, surface.z));
    };
    let a = Math.max(0, (r.origin.y - 9.9) / -r.direction.y),
      b = r.origin.y / -r.direction.y;
    while (a < b && at(a) > 0) a += 1.27;
    b = Math.min(a, b);
    a = Math.max(0, b - 1.29);
    for (let j = 0; j < 10; j++) {
      const d = (a + b) * 0.5;
      if (at(d) > 0) a = d;
      else b = d;
    }
    return r.at(b, new T.Vector3());
  }
  function pick(e) {
    const caster = pointerRay(e);
    const p = onGround(caster.ray);
    if (!p || !events.active()) return null;
    caster.far = p.distanceTo(caster.ray.origin) + 0.34;
    const plot = events.objectAt(caster);
    if (plot) return plot;
    return p ? hexAt(p.x, p.z) : null;
  }
  function hover(e) {
    const key = e ? pick(e) : null;
    if (key !== tag) {
      tag = key;
      events.hover(key, e);
    }
  }
  function pair() {
    const [a, b] = [...touches.values()];
    const dx = a.x - b.x,
      dy = a.y - b.y;
    return {
      x: (a.x + b.x) * 0.5,
      y: (a.y + b.y) * 0.5,
      d: Math.max(1, Math.hypot(dx, dy)),
      a: Math.atan2(dy, dx),
    };
  }
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    const p = { x: e.clientX, y: e.clientY };
    touches.set(e.pointerId, p);
    if (touches.size === 1) {
      start = { ...p, orbit: e.button !== 0 || e.shiftKey };
      drag = false;
      cancelTap = start.orbit;
    } else {
      gesture = pair();
      cancelTap = drag = true;
    }
    hover(null);
  });
  canvas.addEventListener('pointermove', (e) => {
    const prev = touches.get(e.pointerId);
    if (!prev) {
      if (e.pointerType !== 'touch') hover(e);
      return;
    }
    const x = e.clientX,
      y = e.clientY;
    touches.set(e.pointerId, { x, y });
    const dx = x - prev.x,
      dy = y - prev.y;
    if (touches.size >= 2) {
      const next = pair();
      move(next.x - gesture.x, next.y - gesture.y);
      zoom(gesture.d / next.d);
      rotate(Math.atan2(Math.sin(next.a - gesture.a), Math.cos(next.a - gesture.a)));
      gesture = next;
      return;
    }
    if (!drag && Math.hypot(x - start.x, y - start.y) < 5) return;
    drag = true;
    canvas.classList.add('moving');
    if (start.orbit) rotate(-dx * 0.006, dy * 0.005);
    else move(dx, dy);
  });
  function finish(e) {
    if (!touches.has(e.pointerId)) return;
    touches.delete(e.pointerId);
    if (touches.size >= 2) gesture = pair();
    if (touches.size) return;
    if (e.type === 'pointerup' && !drag && !cancelTap) events.select(pick(e));
    drag = false;
    canvas.classList.remove('moving');
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(type, finish);
  canvas.addEventListener('pointerleave', () => hover(null));
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      hover(null);
      const dy = e.deltaY * (e.deltaMode === 1 ? 17 : 1);
      zoom(Math.exp(limit(dy * 0.00123, 0.38)), onGround(pointerRay(e).ray));
    },
    { passive: false },
  );
  const relevant = [
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'KeyQ',
    'KeyE',
    'KeyR',
    'KeyF',
    'ArrowLeft',
    'ArrowRight',
    'ArrowDown',
    'ArrowUp',
    'Equal',
    'Minus',
    'NumpadAdd',
    'NumpadSubtract',
  ];
  window.addEventListener('keydown', (e) => {
    if (
      !events.active() ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)
    )
      return;
    if (relevant.includes(e.code)) {
      e.preventDefault();
      keys.add(e.code);
      hover(null);
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => {
    keys.clear();
    touches.clear();
    drag = false;
    canvas.classList.remove('moving');
  });
  function update(dt) {
    if (!events.active()) keys.clear();
    if (keys.size) {
      const axis = (yes, no) => Number(keys.has(yes)) - Number(keys.has(no));
      const k = dt * distance * 0.61;
      direct(
        (axis('KeyD', 'KeyA') + axis('ArrowRight', 'ArrowLeft')) * k,
        (axis('KeyS', 'KeyW') + axis('ArrowDown', 'ArrowUp')) * k,
      );
      rotate(axis('KeyE', 'KeyQ') * dt * 1.51, axis('KeyR', 'KeyF') * dt);
      zoom(Math.exp((axis('Minus', 'Equal') + axis('NumpadSubtract', 'NumpadAdd')) * dt * 1.76));
    }
    const blend = 1 - Math.exp(-(drag ? 24 : 11) * dt);
    const step = (a, b) => (Math.abs(a - b) < 0.00008 ? b : a + (b - a) * blend);
    const shifted = distance !== zoomGoal || yaw !== yawGoal || pitch !== pitchGoal || !look.equals(goal);
    yaw = step(yaw, yawGoal);
    pitch = step(pitch, pitchGoal);
    distance = step(distance, zoomGoal);
    if (look.distanceToSquared(goal) < 0.000001) look.copy(goal);
    else look.lerp(goal, blend);
    camera.position.setFromSphericalCoords(distance, Math.PI / 2 - elevation(), yaw).add(look);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    return shifted;
  }
  function project(x, y, z) {
    surface.set(x, y, z).project(camera);
    return {
      x: ((surface.x + 1) * width) / 2,
      y: ((1 - surface.y) * height) / 2,
      visible: Math.abs(surface.x) <= 1 && Math.abs(surface.y) <= 1 && Math.abs(surface.z) <= 1,
    };
  }
  return {
    look,
    resize,
    update,
    aim,
    follow(position) {
      goal.copy(position);
      goal.y += 1.12;
    },
    rotate,
    zoom,
    home,
    project,
    setSeat(cell) {
      seat = cell;
    },
    setRings(n) {
      border = n;
    },
    bookmark() {
      return { position: goal.clone(), distance: zoomGoal, yaw: yawGoal, pitch: pitchGoal };
    },
    frame(pose) {
      goal.copy(pose.position);
      zoomGoal = pose.distance;
      yawGoal = pose.yaw;
      pitchGoal = pose.pitch;
    },
    get distance() {
      return distance;
    },
    get yaw() {
      return yaw;
    },
    get pitch() {
      return elevation();
    },
  };
}
