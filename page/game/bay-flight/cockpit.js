import * as T from 'three';
import { clamp, rad } from './geography.js';
import { sampleFlight } from './avionics.js';
import { eyePoint } from './aircraft.js';
import { decks, buildDeck } from './flight-decks.js';
import { disposePanel, panelKit } from './panel-kit.js';

const gaze = 0.116;
const ranges = [2, 5, 10, 20, 40];
const adjustments = { range: 1, speed: 1, altitude: 100, hdg: 1, throttle: 1, trim: 0.25, flaps: -1 };
const damp = (v, target, dt) => T.MathUtils.damp(v, target, 12, dt);

// Draw the cabin at display resolution independently of adaptive scenery
// resolution. A single transparent WebGL surface is shared by all 12 aircraft.
export function cockpit(canvas, onControl, viewChanged, click) {
  const camera = new T.PerspectiveCamera((Math.atan(0.5) * 2) / rad, 1, 12, 4600);
  const ray = new T.Raycaster(),
    point = new T.Vector2(),
    destPos = new T.Vector3(),
    candidates = [];
  const local = new T.Quaternion(),
    look = new T.Quaternion(),
    eye = new T.Vector3(),
    axis = new T.Vector3(1, 0, 0);
  const axes = { bank: 0, pitch: 0, yaw: 0 };
  let renderer, current, scene, sky, sun, fill, kit, animate;
  const frameRotation = new T.Quaternion();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const gazeRotation = new T.Euler(0, 0, 0, 'YXZ');
  let sample,
    settings,
    lastReadout,
    pausedAt = -1,
    lastDraw = -100,
    lastModel,
    dirty = true,
    focus = null;
  let drag = null,
    yaw = 0,
    tilt = 0,
    zoom = 1,
    aspect = 1,
    aiming = false;
  const instruments = () => kit?.targets.filter((m) => m.userData.focus).map((m) => m.userData) ?? [];
  function select(next = null, instant = false) {
    focus = next;
    zoom = 1;
    yaw = tilt = 0;
    if (instant) aiming = true;
    dirty = true;
    viewChanged(focus?.id || '');
  }
  function reset() {
    up(null, true);
    select(null, true);
    lastDraw = -100;
    sample = null;
  }
  function setup(a, map) {
    if (!renderer)
      renderer = new T.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    if (scene) {
      fill.shadow.dispose();
      disposePanel(scene);
    }
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    current = a;
    const deck = decks[a.name];
    settings = {
      range: 5,
      terrain: !!deck.terrain,
      synthetic: !!deck.synthetic,
      rose: !!deck.rose,
      light: 1,
    };
    scene = new T.Scene();
    sky = new T.HemisphereLight(0xe2f0ff, 0x546074, 1.6);
    sun = new T.DirectionalLight(0xfff0d3, 1.8);
    fill = new T.DirectionalLight(0xe8f2ff, 1.1);
    fill.target.position.set(0, -245, 0);
    fill.position.set(-830, 775, 1340);
    fill.castShadow = true;
    fill.shadow.mapSize.set(2048, 1024);
    Object.assign(fill.shadow.camera, {
      left: -1080,
      right: 1080,
      top: 590,
      bottom: -590,
      near: 300,
      far: 3400,
    });
    fill.shadow.camera.updateProjectionMatrix();
    fill.shadow.bias = -0.00035;
    fill.shadow.normalBias = 0.55;
    fill.shadow.radius = 3;
    scene.add(sky, sun, fill, fill.target);
    kit = panelKit(scene);
    animate = buildDeck(kit, deck, a, settings, map);
    // Only fixed parts cast a baked shadow. Do not leave silhouettes behind
    // when the yoke turns, a lever moves or a gauge is inspected.
    kit.moving.traverse((item) => {
      if (item.isMesh) item.castShadow = false;
    });
    scene.updateMatrixWorld(true);
    eye.copy(eyePoint(a));
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!(w && h)) return;
    const dpr = Math.min(2, Math.max(1, devicePixelRatio), Math.sqrt(3700000 / (w * h)));
    const width = Math.round(w * dpr),
      height = Math.round(h * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      renderer.setSize(width, height, false);
      dirty = true;
      aiming = true;
    }
    aspect = w / h;
    camera.aspect = aspect;
  }
  // Bind the instrument list immediately when switching cameras. A fast
  // C followed by X must also work before the first WebGL frame is drawn.
  function attach(s, map) {
    if (current !== s.a) setup(s.a, map);
    if (s !== lastModel) {
      lastModel = s;
      axes.pitch = axes.bank = axes.yaw = 0;
      settings.range = s.final || s.ground ? 5 : 10;
      reset();
    }
  }
  function prepare(cam, aircraft, s, map, dt, shake) {
    attach(s, map);
    resize();
    kit.controls.visible = !focus;
    const first = decks[s.a.name].panel[0];
    const center = first[1];
    const portrait = clamp((1.46 - aspect) / 0.68, 0, 1);
    const object = focus && kit.targets.find((m) => m.userData === focus);
    if (object) {
      const six = focus.id === 'six';
      const distance = Math.max(
        focus.h * (six && aspect > 2 ? 1.28 : 1.58),
        (focus.w * (six ? 1.17 : 1.26)) / aspect,
      );
      destPos.set(0, 0, distance);
      object.localToWorld(destPos);
      object.getWorldQuaternion(look);
    } else {
      destPos.set(center * portrait, 99, 1014);
      // Head movement is in millimetres. Lean slightly into a turn, compress
      // the seat under load and follow the small bumps in a takeoff roll.
      if (!reducedMotion.matches) {
        const bump = s.ground ? Math.min(1, s.gs / 26) * Math.sin(s.time * 33) : 0;
        destPos.x += clamp(s.roll * 15 + s.bank * 8, -22, 22);
        destPos.y += clamp((1 - s.gLoad) * 13, -18, 15) + shake * 570 + bump * 2.5;
        destPos.z += clamp(s.alpha - s.trim, -8, 8);
      }
      look.setFromEuler(gazeRotation.set(tilt - gaze, yaw, 0));
    }
    const change = aiming || reducedMotion.matches ? 1 : 1 - Math.exp(-dt * 11);
    camera.position.lerp(destPos, change);
    camera.quaternion.slerp(look, change);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    aiming = false;
    // Same seat and attitude as the external model. Tilt the pilot's gaze in
    // aircraft coordinates so the horizon and instruments agree during rolls.
    cam.position.copy(eye).applyQuaternion(aircraft.quaternion).add(aircraft.position);
    local.setFromAxisAngle(axis, gaze - 0.221 + (reducedMotion.matches ? 0 : shake));
    frameRotation.copy(aircraft.quaternion).multiply(local);
    cam.quaternion.copy(frameRotation).multiply(camera.quaternion);
    cam.fov = camera.getEffectiveFOV();
  }
  function draw(s, dest, input, env, time, dt, light) {
    const night = light === 'night',
      dusk = light === 'sunset';
    // Buttons on the deck, keyboard and system dialog all work while paused.
    // The flight clock alone cannot tell us when those readouts need redrawing.
    const readout = [
      s.flaps,
      s.gearDown,
      s.lights,
      s.trim,
      s.fuel,
      s.throttle,
      s.wheelBrake,
      s.airbrake,
      s.groundSpoilers,
      s.linked,
      s.ap?.dest?.id,
      s.ap?.h,
      s.ap?.speed,
      s.ap?.altitude,
      light,
    ].join('/');
    const stale =
      dirty || sample?.s !== s || sample?.dest !== dest || (pausedAt === s.time && lastReadout !== readout);
    const fresh = stale || (time - lastDraw > 1 / 24 && (pausedAt !== s.time || input.yaw !== sample?.yaw));
    const level = settings.light * (night ? 0.78 : dusk ? 0.9 : 1);
    if (fresh) {
      sample = sampleFlight(s, dest, input);
      kit.update(sample, level);
      lastDraw = time;
      lastReadout = readout;
      pausedAt = s.time;
      dirty = false;
    }
    const cloud = env.cloud.value;
    sky.intensity = night ? 0.38 : dusk ? 0.95 : 1.25;
    sky.color.setHex(night ? 0x789ace : dusk ? 0xffd2aa : 0xe4f1ff);
    fill.intensity = night ? 0.82 : dusk ? 1.45 : 1.86;
    fill.color.setHex(night ? 0x9bb8cc : dusk ? 0xf2ba8e : 0xfff9ec);
    sun.position.copy(env.sun.value).applyQuaternion(local.copy(frameRotation).invert());
    sun.intensity = (night ? 0.25 : dusk ? 1.63 : 2.07) * (1 - cloud * 0.8);
    sun.color.setHex(dusk ? 0xffad75 : 0xfff3de);
    axes.bank = damp(axes.bank, input.bank || clamp(s.roll * 0.85, -1, 1), dt);
    axes.pitch = damp(axes.pitch, input.pitch || clamp((s.alpha - s.trim) * 0.08, -0.4, 0.4), dt);
    axes.yaw = damp(axes.yaw, input.yaw || 0, dt);
    axes.wet = env.wet.value > 0 && cloud > 0.2;
    axes.night = night;
    animate(sample, axes);
    renderer.render(scene, camera);
  }
  function pick(event) {
    if (!kit) return;
    const bounds = canvas.getBoundingClientRect();
    point.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - (2 * (event.clientY - bounds.top)) / bounds.height,
    );
    ray.setFromCamera(point, camera);
    candidates.length = 0;
    const hit = ray
      .intersectObjects(kit.targets, false, candidates)
      .find((hit) => !focus || !['stick', 'pedalL', 'pedalR'].includes(hit.object.userData.id));
    return hit?.object.userData;
  }
  function stepFocus(dir = 1) {
    const list = instruments();
    if (!list.length) return;
    select(
      list[
        !focus ? (dir > 0 ? 0 : list.length - 1) : (list.indexOf(focus) + dir + list.length) % list.length
      ],
    );
  }
  function inspect() {
    if (focus || yaw || tilt || zoom !== 1) select();
    else stepFocus();
  }
  function adjust({ id, index }, amount) {
    if (id !== 'throttle') click(true);
    if (id === 'range') {
      settings.range = ranges[clamp(ranges.indexOf(settings.range) + amount, 0, ranges.length - 1)];
    } else onControl(id, amount * adjustments[id], index);
    dirty = true;
  }
  function activate(target) {
    const { id } = target;
    if (!target.focus && id !== 'throttle') click(false);
    if (target.focus) select(focus === target ? null : target);
    else if (id === 'terrain') settings.terrain = !settings.terrain;
    else if (id === 'rose') settings.rose = !settings.rose;
    else if (id === 'synthetic') settings.synthetic = !settings.synthetic;
    else if (id === 'brightness')
      settings.light = settings.light === 1 ? 0.55 : settings.light < 1 ? 1.28 : 1;
    else if (id === 'range') settings.range = ranges[(ranges.indexOf(settings.range) + 1) % ranges.length];
    else if (target.dial && !['throttle', 'flaps'].includes(id)) onControl('systems');
    else if (!target.hold && id !== 'throttle') onControl(id);
    dirty = true;
  }
  function down(e, live) {
    const target = pick(e);
    // The upper glass stays a virtual stick in flight on touchscreens.
    if (!focus && (target?.id === 'stick' || (!target && live && e.pointerType !== 'mouse'))) return false;
    if (drag) return true;
    drag = { pointer: e.pointerId, x: e.clientX, y: e.clientY, yaw, tilt, target, n: 0, moved: false };
    if (target?.hold) onControl(target.id, true);
    return true;
  }
  function move(e) {
    if (!drag || drag.pointer !== e.pointerId) return false;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return true;
    drag.moved = true;
    if (drag.target?.dial) {
      const id = drag.target.id;
      const delta = Math.abs(dx) > Math.abs(dy) ? dx : -dy;
      const n = Math.trunc(
        delta / (id === 'range' ? 21 : id === 'flaps' ? 30 : id === 'throttle' ? 1.45 : 5),
      );
      if (n !== drag.n) adjust(drag.target, n - drag.n);
      drag.n = n;
    } else if (!focus && !drag.target?.hold) {
      const k = 1 / (canvas.clientHeight * zoom);
      yaw = clamp(drag.yaw + dx * k, -0.48, 0.48);
      tilt = clamp(drag.tilt + dy * k, -0.51, 0.083);
      if (!drag.looking) {
        viewChanged('look');
        drag.looking = true;
      }
    }
    return true;
  }
  function up(e, cancel = false) {
    if (!drag || (e && drag.pointer !== e.pointerId)) return;
    const { target, moved } = drag;
    drag = null;
    if (target?.hold) onControl(target.id, false);
    else if (!cancel && !moved) {
      if (target) activate(target);
      else if (focus || yaw || tilt || zoom !== 1) select();
    }
  }
  function wheel(e) {
    const target = pick(e);
    if (target?.dial) adjust(target, e.deltaY < 0 ? 1 : -1);
    else if (!focus && target?.focus && e.deltaY < 0) select(target);
    else if (focus && e.deltaY > 0 && zoom === 1) select();
    else {
      zoom = clamp(zoom * Math.exp(-e.deltaY * 0.0017), 1, 2.5);
      if (!focus) viewChanged(zoom !== 1 || tilt || yaw ? 'look' : '');
    }
  }
  return {
    attach,
    prepare,
    draw,
    reset,
    inspect,
    stepFocus,
    pick,
    down,
    move,
    up,
    wheel,
    get list() {
      return instruments().map((item) => item.id);
    },
    get range() {
      return settings?.range;
    },
    get rose() {
      return settings?.rose;
    },
    get adjusting() {
      return drag?.target?.dial ? drag.target : null;
    },
    focusInstrument(id) {
      select(instruments().find((item) => item.id === id));
    },
    invalidate() {
      dirty = true;
    },
    get focused() {
      return !!focus;
    },
    get shifted() {
      return !!focus || !!tilt || !!yaw || zoom !== 1;
    },
  };
}
