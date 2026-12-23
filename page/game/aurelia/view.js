import * as T from 'three';
import { skirmish } from './skirmish.js';
import { clamp, RINGS } from './world.js';
import { season } from './rules.js';
import { foreign, ids, town, army, capital, isCity } from './realms.js';
import { disposeGroup } from './forms.js';
import { modelMaterial, parameters } from './materials.js';
import { trailMap, pathsBetween, populate, floraKit } from './land.js';
import { compositor } from './light.js';
import { parcel } from './architecture.js';
import { life } from './life.js';
import { borders } from './borders.js';
import { convoys } from './convoys.js';
import { orbit } from './camera.js';

export function valley(canvas, settings, events) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.68, 425);
  const u = parameters(),
    material = modelMaterial(u);
  const comp = compositor(canvas, scene, camera, u);
  camera.layers.enable(1);
  const terrain = trailMap(u),
    flora = floraKit(),
    parcels = new Map();
  const boundary = borders(scene),
    village = life(scene, material, u),
    traffic = convoys(scene, boundary.root, material);
  scene.add(terrain.ground, terrain.outer);
  let battle,
    priorPose,
    following,
    previousShadow = 0;
  let activeWorld,
    g,
    signature,
    foliage,
    sel = null,
    hint = null,
    preview = null,
    dirty = true;
  let last = 0,
    clock = 0,
    width = 1,
    height = 1,
    quality = '',
    scale = 1,
    avg = 0,
    rateTime = 0;
  let fpsSamples = 0,
    slow = 0,
    hidden = false,
    halt = false,
    instant = true;
  const objects = [],
    contact = new T.Vector3();
  const controls = orbit(canvas, camera, {
    active: events.active,
    objectAt(caster) {
      const hit = caster.intersectObjects(objects, false)[0];
      let nearest = hit?.distance ?? caster.far,
        key = hit?.object.userData.parcel;
      for (const target of foliage.userData.targets) {
        if (!caster.ray.intersectSphere(target.sphere, contact)) continue;
        const distance = contact.distanceTo(caster.ray.origin);
        if (distance < nearest) {
          key = target.key;
          nearest = distance;
        }
      }
      return key;
    },
    select(key) {
      events.select(activeWorld.has(key) ? key : null);
    },
    hover(key) {
      hint = activeWorld.has(key) ? key : null;
      boundary.hover(hint && !hidden ? activeWorld.get(hint) : null);
      events.hover(hint);
    },
  });
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    quality = settings.quality;
    width = w;
    height = h;
    controls.resize(w, h);
    if (battle) controls.frame(battle.frame(w, h));
    comp.resize(w, h, settings, scale);
    dirty = true;
  }
  function sync(world, game, choice, tool, spark) {
    const reset = activeWorld !== world;
    g = game;
    activeWorld = world;
    controls.setSeat(world.get(capital(g, 0) || army(g, 0).fallen?.site));
    controls.setRings(RINGS + Number(g.politics.extended));
    u.era.value = g.age;
    traffic.sync(world, g, reset, settings.grid);
    if (battle) traffic.visible(false);
    const others = ids.map((i) => town(g, i));
    const next = JSON.stringify([
      g.seed,
      g.buildings,
      g.cooldowns,
      g.cleared,
      g.owned,
      g.pop,
      others.map((r) => [r.owned, r.cleared, r.buildings]),
    ]);
    const change = signature !== next || reset;
    if (change) {
      const buildings = Object.assign({}, g.buildings, ...others.map((r) => r.buildings));
      const landscape = { ...g, buildings, cleared: g.cleared.concat(...others.map((r) => r.cleared)) };
      // Local roads stay within a single realm. Sharing the landscape
      // prevents trees and natural deposits showing through foreign buildings.
      const roads = [g, ...others].map((r) => pathsBetween(r, world));
      const paths = roads.flat();
      const land = JSON.stringify([g.seed, g.age, Object.keys(buildings), g.cooldowns, landscape.cleared]);
      if (!foliage || land !== foliage.userData.land || reset) {
        if (foliage) disposeGroup(foliage);
        terrain.reset(landscape, world, paths);
        foliage = populate(world, landscape, flora, material, terrain, paths);
        foliage.userData.land = land;
        scene.add(foliage);
      }
      for (const [key, p] of parcels) {
        const b = buildings[key];
        if (reset || !b || p.code !== b.kind + b.level + ':' + foreign(g, key)) {
          p.dispose();
          parcels.delete(key);
        }
      }
      for (const [key, b] of Object.entries(buildings)) {
        if (parcels.has(key)) continue;
        const realm = foreign(g, key);
        const item = parcel(world.get(key), b, material, realm, g.politics.cities[key]?.founder);
        item.code = b.kind + b.level + ':' + realm;
        parcels.set(key, item);
        scene.add(item.group);
      }
      objects.length = 0;
      for (const [key, item] of parcels)
        item.group.traverse((child) => {
          if (child.isMesh) {
            child.userData.parcel = key;
            objects.push(child);
          }
        });
      const footpaths = roads.flatMap((routes, i) =>
        routes.length
          ? Array.from({ length: i ? 3 : Math.min(19, g.pop + 1) }, (_, j) => routes[j % routes.length])
          : [],
      );
      village.refresh(g, world, parcels, footpaths, foliage.userData.lights);
      comp.mark();
      signature = next;
    }
    if (spark) {
      const c = world.get(spark);
      if (c) village.burst({ x: c.x, y: Math.max(0, c.y), z: c.z }, isCity(g, spark));
    }
    if (choice !== sel || change) boundary.select(world.get(choice));
    if (change || preview !== tool || settings.grid !== boundary.grid) {
      boundary.rebuild(world, g, tool, settings.grid);
      boundary.grid = settings.grid;
    }
    if (!quality || quality !== settings.quality) {
      scale = 1;
      resize();
    }
    sel = choice;
    preview = tool;
    if (reset) {
      controls.home(true);
      instant = true;
    }
    dirty = true;
  }
  function project(key, lift = 0) {
    const c = activeWorld.get(key);
    if (!c) return null;
    return controls.project(c.x, Math.max(0, c.y) + lift, c.z);
  }
  function go(key, zoom = false) {
    const c = activeWorld.get(key);
    if (!c) return;
    const compact = width < 720;
    const offset = compact && zoom ? 5.95 : compact ? 2.4 : 0;
    controls.aim(
      c.x + Math.sin(controls.yaw) * offset,
      c.z + Math.cos(controls.yaw) * offset,
      zoom ? clamp((35 * height) / width, isCity(g, key) ? 44 : 35, 58) : undefined,
    );
    dirty = true;
  }
  function draw(dt) {
    clock += dt;
    const { moving, shadows } = traffic.animate(clock, dt, u.wind.value, controls);
    if (shadows && clock - previousShadow > 0.071) {
      comp.mark();
      previousShadow = clock;
    }
    if (following) controls.follow(following);
    const shifted = controls.update(dt);
    const s = season(g),
      k = instant ? 1 : 1 - Math.exp(-dt * 2.9);
    u.snow.value += ((s === 3 ? 0.93 : 0) - u.snow.value) * k;
    u.autumn.value += ((s === 2 ? 1 : 0) - u.autumn.value) * k;
    instant = false;
    for (const p of parcels.values()) for (const animate of p.animations) animate(clock, u.wind.value);
    if (battle) {
      const progress = battle.animate(dt, u.wind.value);
      if (battle.ceremony) controls.frame(battle.frame(width, height));
      if (progress < 1 && clock - previousShadow > 0.073) {
        comp.mark();
        previousShadow = clock;
      }
      events.playback?.(progress);
    }
    village.animate(clock, dt, camera, controls.look, canvas.height * 1.53, settings);
    comp.draw(clock, settings, controls.look, controls.distance, foliage.userData.prepare);
    if (!battle && !following && (shifted || dirty || moving))
      events.camera(controls, project, traffic.columns, !shifted && !dirty);
    dirty = false;
  }
  function frame(now) {
    if (halt) return;
    requestAnimationFrame(frame);
    if (!g || document.hidden || canvas.clientHeight === 0) {
      last = 0;
      return;
    }
    const gap = now - last;
    const modal = !events.active();
    if (last && !dirty && gap < (modal ? 79 : settings.quality === 'eco' ? 31 : 15)) return;
    const dt = last ? Math.min(gap / 1000, 0.091) : 0.016;
    if (last && !modal && gap < 260) {
      avg += gap;
      fpsSamples++;
      if (now - rateTime > 3300 && fpsSamples > 22) {
        const fps = (fpsSamples * 1000) / avg;
        if (quality === 'auto') {
          slow = fps < 26 ? slow + 1 : 0;
          const next = clamp(scale + (slow >= 2 ? -0.115 : fps > 50 ? 0.047 : 0), 0.62, 1);
          if (scale !== next) {
            scale = next;
            resize();
          }
        }
        avg = fpsSamples = 0;
        rateTime = now;
      }
    }
    last = now;
    draw(dt);
  }
  const sizeWatch = new ResizeObserver(() => resize());
  sizeWatch.observe(canvas);
  // Release the GPU context immediately on a real navigation. A page in
  // the back/forward cache retains its drawing surface and can resume.
  window.addEventListener('pagehide', (e) => {
    if (e.persisted) return;
    halt = true;
    sizeWatch.disconnect();
    comp.dispose();
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    if (halt) return;
    e.preventDefault();
    halt = true;
    events.lost();
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  resize();
  requestAnimationFrame(frame);
  return {
    sync,
    go,
    follow({ from, to, trade }) {
      const position = traffic.locate(from, to, trade);
      if (!position) return false;
      following = position;
      priorPose = controls.bookmark();
      controls.frame({ ...priorPose, pitch: 0.82, distance: width < 500 ? 23 : 16.5 });
      boundary.root.visible = false;
      // Keep the moving model visible beneath the nearby canopy.
      foliage.userData.sightline((x, z) => {
        const dx = x - position.x,
          dz = z - position.z;
        if (Math.abs(dx) > 16 || Math.abs(dz) > 16) return false;
        const cos = Math.cos(controls.yaw),
          sin = Math.sin(controls.yaw);
        const front = dx * sin + dz * cos;
        return front > -2.7 && front < 14.8 && Math.abs(dx * cos - dz * sin) < 3.62;
      });
      dirty = true;
      return true;
    },
    stopFollowing(restore) {
      following = null;
      if (restore) controls.frame(priorPose);
      boundary.root.visible = !hidden;
      foliage.userData.sightline(null);
      dirty = true;
      comp.mark();
    },
    replay(event) {
      if (battle) battle.dispose();
      else priorPose = controls.bookmark();
      battle = skirmish(
        scene,
        material,
        activeWorld.get(event.site),
        parcels,
        event,
        (n) => events.strike?.(n),
        () => events.hoist?.(),
      );
      controls.frame(battle.frame(width, height));
      foliage.userData.sightline(battle.omit);
      village.visible(false);
      traffic.visible(false);
      boundary.root.visible = false;
      dirty = true;
      comp.mark();
    },
    stopReplay() {
      if (!battle) return;
      battle.dispose();
      battle = null;
      controls.frame(priorPose);
      foliage.userData.sightline(null);
      village.visible(true);
      traffic.visible(true);
      boundary.root.visible = !hidden;
      dirty = true;
      comp.mark();
    },
    project,
    controls,
    visible(visible) {
      hidden = !visible;
      boundary.root.visible = visible;
      dirty = true;
    },
    refresh() {
      dirty = true;
      comp.mark();
    },
    render() {
      draw(0.001);
    },
    photo() {
      const enabled = boundary.root.visible;
      boundary.root.visible = false;
      comp.draw(clock, settings, controls.look, controls.distance, foliage.userData.prepare);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement('a');
        a.download = 'Aurelia-' + g.turn + '.png';
        a.href = URL.createObjectURL(blob);
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }, 'image/png');
      boundary.root.visible = enabled;
    },
  };
}
