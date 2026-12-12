// Simulation coordinates use metres on the X/Z plane. North is -Z.
const Dive = (() => {
  const halfX = 12,
    halfZ = 8;
  const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
  const distance = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
  const heading = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);
  const direction = (angle) => ({ x: Math.sin(angle), z: -Math.cos(angle) });
  const delta = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

  // The first two arenas teach pursuit and ranged attacks. Later arenas combine them.
  const levels = [
    {
      name: 'port',
      depth: 80,
      pad: [0, -5.6],
      boxes: [
        [-6, -3, 2.8, 2],
        [6, -3, 2.8, 2],
        [-7, 3.6, 2, 2],
        [7, 3.6, 2, 2],
      ],
      drones: 'ccs',
      spawns: [
        [-4, 0],
        [4, 0],
        [0, -4],
      ],
    },
    {
      name: 'locks',
      depth: 140,
      pad: [8, -5],
      boxes: [
        [0, 0, 3.2, 2],
        [-7, 0, 2, 4],
        [7, 0, 2, 4],
      ],
      drones: 'sscc',
      reinforcements: 'ccss',
      spawns: [
        [-4, -4],
        [4, -4],
        [-10, 2],
        [10, 2],
      ],
    },
    {
      name: 'reefs',
      depth: 260,
      pad: [-8, -5],
      boxes: [
        [-5, 1, 2, 4],
        [5, -2, 2, 4],
        [-1, -4, 3, 2],
        [7, 4, 3, 2],
      ],
      drones: 'fscss',
      reinforcements: 'ccsff',
      spawns: [
        [-6, -5],
        [8, -4],
        [9, 0],
        [-9, 4],
        [2, -1],
      ],
    },
    {
      name: 'thermal',
      depth: 380,
      pad: [0, -5.7],
      boxes: [
        [-5, -2, 4, 2],
        [5, -2, 4, 2],
        [-4, 4, 2, 2],
        [4, 4, 2, 2],
      ],
      drones: 'ffccss',
      reinforcements: 'csscfs',
      spawns: [
        [-9, -5],
        [9, -5],
        [0, -2],
        [0, 0],
        [-9, 2],
        [9, 2],
      ],
    },
    {
      name: 'trench',
      depth: 540,
      pad: [9, 0],
      boxes: [
        [-6, -3, 2, 4],
        [6, 3, 2, 4],
        [-1, 0, 2, 3],
        [-6, 4, 2, 2],
        [6, -4, 2, 2],
      ],
      drones: 'fcssscc',
      reinforcements: 'sfscfcc',
      spawns: [
        [9, -5],
        [-9, 0],
        [0, -5],
        [4, 0],
        [-4, 1],
        [-10, 5],
        [10, 5],
      ],
    },
    {
      name: 'vault',
      depth: 720,
      pad: [-9, 0],
      boxes: [
        [-6, -2, 3, 2],
        [6, -2, 3, 2],
        [-5, 3, 2, 2],
        [5, 3, 2, 2],
        [0, -5, 3, 2],
      ],
      drones: 'ffccsssf',
      reinforcements: 'scssfcff',
      spawns: [
        [-9, -4],
        [9, -4],
        [-3, 0],
        [3, 0],
        [-10, 3],
        [10, 3],
        [0, -2],
        [4, -5],
      ],
    },
    {
      name: 'core',
      depth: 1000,
      pad: [0, -5],
      boxes: [
        [-7.5, -3, 2, 2],
        [7.5, -3, 2, 2],
        [-7.5, 3, 2, 2],
        [7.5, 3, 2, 2],
      ],
      drones: 'bss',
      spawns: [
        [0, -3],
        [-5, -5],
        [5, -5],
      ],
    },
  ];
  const types = {
    c: { hp: 63, speed: 2.35, radius: 0.58, points: 120 },
    s: { hp: 92, speed: 1.65, radius: 0.61, points: 185 },
    f: { hp: 142, speed: 1.8, radius: 0.78, points: 260 },
    b: { hp: 1550, speed: 1.35, radius: 1.62, points: 2500 },
  };
  const upgrades = ['power', 'shell', 'tide'];
  const initial = () => ({ index: 0, hp: 100, score: 0, powers: [0, 0, 0], mode: 0 });
  function valid(save) {
    return (
      save &&
      Number.isInteger(save.index) &&
      !!levels[save.index] &&
      Number.isInteger(save.hp) &&
      save.hp > 0 &&
      save.hp <= 100 &&
      Number.isSafeInteger(save.score) &&
      save.score >= 0 &&
      [0, 1].includes(save.mode) &&
      Array.isArray(save.powers) &&
      save.powers.length === 3 &&
      save.powers.every((n) => Number.isInteger(n) && n >= 0 && n <= 3)
    );
  }
  function drone(type, x, z, id, level) {
    const { hp, speed, radius, points } = types[type];
    return {
      type,
      x,
      z,
      id,
      hp,
      max: hp,
      speed: speed * (1 + level * 0.045),
      radius,
      points,
      angle: Math.PI,
      wait: 1.16 + (id % 5) * 0.29,
      flash: 0,
      phase: 0,
      volleys: 0,
    };
  }
  function enter(save) {
    const { index, hp, score, powers, mode } = save;
    const level = levels[index],
      maxShield = 40 + 20 * powers[1];
    return {
      index,
      level,
      score,
      powers,
      time: 0,
      state: 'play',
      charge: 0,
      pad: { x: level.pad[0], z: level.pad[1] },
      boxes: level.boxes.map(([x, z, w, d]) => ({ x, z, w, d })),
      pilot: {
        x: 0,
        z: 5,
        radius: 0.42,
        angle: 0,
        hp,
        shield: maxShield,
        maxShield,
        mode,
        delay: 0,
        guard: 0,
        hurt: 0,
        boost: 0,
        dash: 0,
        wave: 0,
        stride: 0,
        walking: false,
      },
      enemies: level.spawns.map(([x, z], i) => drone(level.drones[i], x, z, i, index)),
      round: 1,
      countdown: 0,
      incoming: [],
      vent: null,
      ventDelay: index >= 2 ? 3.6 : Infinity,
      shots: [],
      effects: [],
      pickups: [],
      sounds: [],
    };
  }
  function advance(game, upgrade) {
    const powers = game.powers.slice();
    if (upgrade !== undefined) powers[upgrade]++;
    return {
      index: game.index + 1,
      hp: clamp(game.pilot.hp + 25, 65, 100),
      score: game.score,
      powers,
      mode: game.pilot.mode,
    };
  }

  function move(game, body, dx, dz) {
    const r = body.radius;
    for (const axis of ['x', 'z']) {
      const bound = (axis === 'x' ? halfX : halfZ) - r;
      body[axis] = clamp(body[axis] + (axis === 'x' ? dx : dz), -bound, bound);
      for (const b of game.boxes) {
        if (Math.abs(body.x - b.x) < b.w / 2 + r && Math.abs(body.z - b.z) < b.d / 2 + r) {
          const extent = (axis === 'x' ? b.w : b.d) / 2 + r;
          body[axis] = b[axis] + (body[axis] < b[axis] ? -extent : extent);
        }
      }
    }
  }
  // Distance along a ray to a crate, expanded by the actor radius for navigation.
  function hitBox(origin, dir, box, r = 0) {
    let near = 0,
      far = Infinity;
    for (const axis of ['x', 'z']) {
      const size = (axis === 'x' ? box.w : box.d) / 2 + r;
      const offset = box[axis] - origin[axis];
      if (Math.abs(dir[axis]) < 1e-7) {
        if (Math.abs(offset) > size) return Infinity;
        continue;
      }
      const a = (offset - size) / dir[axis],
        b = (offset + size) / dir[axis];
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
    }
    return near <= far ? near : Infinity;
  }
  function clear(g, a, b, r = 0) {
    const d = direction(heading(a, b)),
      length = distance(a, b);
    return g.boxes.every((box) => hitBox(a, d, box, r) >= length);
  }
  function nearest(g, origin, max = Infinity, exclude = []) {
    let picked;
    for (const e of g.enemies) {
      if (e.hp <= 0 || exclude.includes(e)) continue;
      const d = distance(e, origin);
      if (d < max && clear(g, origin, e)) {
        picked = e;
        max = d;
      }
    }
    return picked;
  }

  function effect(g, kind, pos, color, duration, extra = {}) {
    g.effects.push({ kind, x: pos.x, z: pos.z, color, duration, age: 0, ...extra });
  }
  function damage(g, dmg) {
    const p = g.pilot;
    if (p.guard > 0 || p.boost > 0 || p.hp <= 0) return;
    p.hp = Math.max(0, p.hp - Math.max(0, dmg - Math.floor(p.shield)));
    p.shield = Math.max(0, p.shield - dmg);
    p.hurt = 4.5;
    p.guard = 0.54;
    g.sounds.push('hurt');
    effect(g, 'ring', p, 0xff7355, 0.28, { size: 1.6 });
  }
  function strike(g, e, dmg) {
    if (e.hp <= 0) return;
    e.hp -= dmg;
    e.flash = 0.09;
    if (e.hp > 0) return;
    g.score += e.points;
    effect(g, 'burst', e, 0xffbf52, 0.55, { size: e.radius * 2.5 });
    g.sounds.push('pop');
    if (e.id % 5 === 1) g.pickups.push({ x: e.x, z: e.z });
  }
  function fire(g) {
    const p = g.pilot,
      dir = direction(p.angle);
    const chain = p.mode === 1,
      color = chain ? 0xcb9bff : 0x5affff;
    p.delay = chain ? 0.48 : 0.155;
    let length = Math.min(30, ...g.boxes.map((b) => hitBox(p, dir, b)));
    let target;
    for (const e of g.enemies) {
      if (e.hp <= 0) continue;
      const x = e.x - p.x,
        z = e.z - p.z,
        along = x * dir.x + z * dir.z;
      if (along >= 0 && along < length && Math.abs(x * dir.z - z * dir.x) < e.radius + 0.17) {
        target = e;
        length = along;
      }
    }
    g.sounds.push(chain ? 'arc' : 'ray');
    const end = { x: p.x + length * dir.x, z: p.z + length * dir.z };
    let from = p;
    const struck = [];
    do {
      effect(g, 'beam', from, color, chain ? 0.17 : 0.092, {
        toX: end.x,
        toZ: end.z,
        chain,
        fromPilot: from === p,
        targetType: target?.type,
      });
      if (!target) break;
      strike(g, target, (chain ? 28 : 16) * (1 + g.powers[0] * 0.25));
      struck.push(target);
      from = target;
      target = chain && struck.length < 3 && nearest(g, from, 6, struck);
      if (target) {
        end.x = target.x;
        end.z = target.z;
      }
    } while (target);
  }
  function wave(g) {
    const p = g.pilot;
    p.wave = 7 - g.powers[2] * 1.35;
    p.guard = Math.max(p.guard, 0.6);
    effect(g, 'ring', p, 0x52ffea, 0.54, { size: 9 });
    g.sounds.push('wave');
    for (const e of g.enemies) if (distance(e, p) < 7) strike(g, e, 36 + g.powers[2] * 10);
    for (const shot of g.shots) {
      if (shot.friendly) continue;
      const target = nearest(g, shot);
      shot.dir = target ? direction(heading(shot, target)) : { x: -shot.dir.x, z: -shot.dir.z };
      shot.speed = 14;
      shot.friendly = true;
    }
  }
  function volley(g, e) {
    const boss = e.type === 'b';
    const spread = e.type === 'f' ? [-0.28, 0, 0.28] : [0];
    if (boss) {
      if (e.volleys % 2 === 0) spread.push(-0.42, -0.21, 0.21, 0.42);
      else for (let i = 1; i < 16; i++) spread.push((i * Math.PI) / 8);
    }
    for (const offset of spread) {
      g.shots.push({
        x: e.x,
        z: e.z,
        dir: direction(e.angle + offset),
        speed: (boss ? 5.4 : 4.7) + g.index * 0.15,
        friendly: false,
        dmg: boss ? 16 : 12,
      });
    }
    e.volleys++;
    e.wait = boss ? (e.phase ? 0.98 : 1.4) : 2.25 - g.index * 0.075;
    g.sounds.push('orb');
  }

  // Route to the closest reachable corner when an obstacle blocks a pursuer.
  function pursuit(g, e) {
    const p = g.pilot,
      dir = direction(e.angle);
    let closest = distance(e, p),
      obstacle;
    for (const b of g.boxes) {
      const t = hitBox(e, dir, b, e.radius - 0.01);
      if (t < closest) {
        closest = t;
        obstacle = b;
      }
    }
    if (!obstacle) {
      e.corner = null;
      return dir;
    }
    if (e.corner && distance(e, e.corner) > 0.1 && clear(g, e, e.corner, e.radius - 0.02))
      return direction(heading(e, e.corner));
    e.corner = null;
    let best = Infinity,
      result = dir;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const q = {
          x: obstacle.x + sx * (obstacle.w / 2 + e.radius + 0.14),
          z: obstacle.z + sz * (obstacle.d / 2 + e.radius + 0.14),
        };
        const d = distance(q, e);
        if (d < 0.12 || !clear(g, e, q, e.radius - 0.02)) continue;
        const cost = d + distance(p, q) + (clear(g, q, p, e.radius - 0.02) ? 0 : 2);
        if (cost < best) {
          best = cost;
          e.corner = q;
          result = direction(heading(e, q));
        }
      }
    return result;
  }
  function updateDrone(g, e, dt) {
    const p = g.pilot,
      dist = distance(e, p);
    e.angle = heading(e, p);
    e.wait -= dt;
    e.flash = Math.max(0, e.flash - dt);
    const visible = clear(g, e, p);
    const crawler = e.type === 'c';
    let dir = pursuit(g, e);
    if (!crawler && visible && dist < 8) {
      e.corner = null;
      const side = (e.id % 2 ? 1 : -1) * Math.cos(g.time * 0.86 + e.id * 0.7);
      const f = dist < 4 ? -1 : 0;
      dir = { x: dir.x * f - dir.z * side, z: dir.z * f + dir.x * side };
    }
    let dx = dir.x,
      dz = dir.z;
    for (const other of g.enemies) {
      if (e === other) continue;
      const d = distance(e, other);
      if (d > 0 && d < e.radius + other.radius + 0.12) {
        dx += (e.x - other.x) / d;
        dz += (e.z - other.z) / d;
      }
    }
    move(g, e, dx * dt * e.speed, dz * dt * e.speed);
    if (dist < e.radius + p.radius + 0.12) {
      damage(g, crawler ? 10 : 15);
      move(g, e, (e.x - p.x) * dt * 4, (e.z - p.z) * dt * 4);
    }
    if (!crawler && e.wait <= 0 && visible) volley(g, e);
    if (e.type === 'b' && e.hp < e.max * 0.5 && !e.phase) {
      e.phase = 1;
      effect(g, 'ring', e, 0xff566b, 0.6, { size: 5 });
      g.enemies.push(drone('c', -9, -5, 6, g.index), drone('c', 9, -5, 7, g.index));
    }
  }
  function reinforce(g, dt) {
    if (!g.countdown) {
      g.countdown = 1.55;
      // Warn before dropping the second wave. Keep spawn points away from the pilot.
      const choices = g.level.spawns.concat([
        [-10, 6],
        [10, 6],
        [-10, -6],
        [10, -6],
        [0, 5],
      ]);
      for (const [x, z] of choices) {
        const n = g.incoming.length;
        if (n === g.level.reinforcements.length) break;
        const unit = drone(g.level.reinforcements[n], x, z, n + 10, g.index);
        if (distance(unit, g.pilot) < 3 || g.incoming.some((e) => distance(e, unit) < 2)) continue;
        if (
          g.boxes.some(
            (b) => Math.abs(b.x - x) < b.w / 2 + unit.radius && Math.abs(b.z - z) < b.d / 2 + unit.radius
          )
        )
          continue;
        g.incoming.push(unit);
      }
      g.sounds.push('start');
    }
    g.countdown = Math.max(0, g.countdown - dt);
    if (!g.countdown) {
      g.round = 2;
      g.enemies = g.incoming;
      g.incoming = [];
      for (const e of g.enemies) effect(g, 'ring', e, 0xff6254, 0.32, { size: 1.2 });
    }
  }
  // A pressure leak marks the pilot's position before the deck erupts.
  function pressure(g, dt) {
    if (g.vent) {
      const v = g.vent;
      v.wait -= dt;
      if (v.wait > 0) return;
      if (distance(g.pilot, v) < 1.9) damage(g, 27);
      effect(g, 'burst', v, 0xff7428, 0.6, { size: 2.6 });
      g.sounds.push('pop');
      g.vent = null;
    } else if ((g.ventDelay -= dt) <= 0) {
      g.vent = { x: g.pilot.x, z: g.pilot.z, wait: 1.65 };
      g.ventDelay = 4.6 - g.index * 0.37;
      g.sounds.push('warning');
    }
  }
  function step(g, input, dt) {
    if (g.state !== 'play') return;
    const p = g.pilot;
    g.time += dt;
    g.effects = g.effects.filter((fx) => (fx.age += dt) < fx.duration);
    for (const key of ['delay', 'guard', 'hurt', 'boost', 'dash', 'wave']) p[key] = Math.max(0, p[key] - dt);
    if (!p.hurt) p.shield = Math.min(p.maxShield, p.shield + dt * 10);
    if (input.swap) {
      p.mode = 1 - p.mode;
      g.sounds.push('swap');
    }
    if (input.wave && !p.wave) wave(g);
    if (input.angle != null) p.angle = input.angle;
    p.angle += input.turn || 0;
    if (input.auto) {
      const target = nearest(g, p) || (!g.enemies.length && !g.countdown && g.pad);
      if (target) p.angle = heading(p, target);
    }
    let x = input.x,
      z = input.z;
    if (input.first) {
      const c = Math.cos(p.angle),
        s = Math.sin(p.angle);
      [x, z] = [x * c - z * s, x * s + z * c];
    }
    const length = Math.hypot(x, z);
    p.walking = length > 0.05;
    if (length > 1) {
      x /= length;
      z /= length;
    }
    // The stride follows the direction of travel even while aiming sideways.
    p.moveX = x;
    p.moveZ = z;
    if (input.dash && !p.dash) {
      p.dash = 1.7;
      p.boost = 0.17;
      p.dashDir = p.walking ? { x, z } : direction(p.angle);
      g.sounds.push('dash');
    }
    if (p.boost) {
      move(g, p, p.dashDir.x * dt * 24, p.dashDir.z * dt * 24);
      effect(g, 'ring', p, 0x63faff, 0.19, { size: 0.86 });
    } else if (p.walking) {
      move(g, p, x * dt * 5.8, z * dt * 5.8);
      p.stride += dt * 13;
    }
    if ((input.auto || input.fire) && !p.delay && g.enemies.length) fire(g);
    for (const e of g.enemies) if (e.hp > 0) updateDrone(g, e, dt);
    g.shots = g.shots.filter((s) => {
      s.x += s.dir.x * dt * s.speed;
      s.z += s.dir.z * dt * s.speed;
      if (
        Math.abs(s.x) > halfX ||
        Math.abs(s.z) > halfZ ||
        g.boxes.some((b) => Math.abs(b.x - s.x) < b.w / 2 && Math.abs(b.z - s.z) < b.d / 2)
      )
        return false;
      if (s.friendly) {
        const target = g.enemies.find((e) => e.hp > 0 && distance(e, s) < e.radius + 0.24);
        if (target) {
          strike(g, target, 50);
          return false;
        }
      } else if (distance(s, p) < p.radius + 0.2) {
        damage(g, s.dmg);
        return false;
      }
      return true;
    });
    if (g.enemies.some((e) => e.hp > 0)) pressure(g, dt);
    else g.vent = null;
    if (p.hp <= 0) {
      g.state = 'lost';
      return;
    }
    g.pickups = g.pickups.filter((item) => {
      if (distance(p, item) > 1) return true;
      p.hp = Math.min(100, p.hp + 18);
      p.shield = Math.min(p.maxShield, p.shield + 12);
      g.sounds.push('heal');
      effect(g, 'ring', p, 0x4dff97, 0.4, { size: 1.4 });
      return false;
    });
    const before = g.enemies.length;
    g.enemies = g.enemies.filter((e) => e.hp > 0);
    if (!g.enemies.length) {
      if (g.round === 1 && g.level.reinforcements) {
        if (before) g.shots = [];
        reinforce(g, dt);
        return;
      }
      if (before) {
        g.shots = [];
        g.sounds.push('clear');
      }
      const last = g.index === levels.length - 1;
      if (last || distance(p, g.pad) < 1.68 + p.radius) g.charge += dt;
      else g.charge = 0;
      if (g.charge >= 1.15) {
        g.score += 500 + Math.ceil(p.hp * 2) + Math.max(0, 600 - Math.round(g.time * 20));
        g.state = last ? 'won' : 'cleared';
      }
    }
  }
  return { levels, halfX, halfZ, upgrades, initial, valid, enter, step, advance, heading, delta, clamp };
})();
