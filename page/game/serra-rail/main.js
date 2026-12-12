(() => {
  const { $, t, tip, icon, toast, menu, close } = RailUI;
  const canvas = $('world');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  } catch {
    $('loading').textContent = t('error');
    window.addEventListener('translate', () => ($('loading').textContent = t('error')));
    return;
  }
  const T = THREE;
  const { vec, clamp, dispose, ops } = Serra;
  const key = 'vc.serraRail.v1';
  const scenes = Object.keys(Serra.scenarios).map(Number),
    times = ['day', 'dusk', 'night', 'dawn'];
  const climates = ['clear', 'cloudy', 'rain', 'heavy', 'snowing', 'fog'];
  const views = ['orbit', 'cab', 'chase', 'side', 'aerial', 'overview'];
  const rates = [0.5, 1, 2, 4],
    names = Serra.fleet.map((model) => model.name);
  const difficulties = Object.keys(ops.levels);
  const store = { id: 0, time: 0, weather: 'clear', difficulty: 'easy', lines: {}, copies: {} };
  const baseId = () => store.copies[store.id]?.base ?? store.id;
  const sceneName = (i) => store.copies[i]?.name ?? t(Serra.scenarios[i].name);
  function validLayout(l) {
    const extent = l?.extent ?? 1;
    if (![1, 1.5, 2].includes(extent)) return false;
    if (!l || !Serra.valid(l.nodes, extent)) return false;
    Serra.upgrade(l);
    if (
      !Array.isArray(l.extra) ||
      !Array.isArray(l.structures) ||
      l.structures.length > 48 ||
      !l.structures.every(
        (s) =>
          s &&
          ['bridge', 'tunnel', 'climb'].includes(s.kind) &&
          Number.isInteger(s.track) &&
          s.track >= 0 &&
          s.track <= l.extra.length &&
          Number.isFinite(s.at) &&
          s.at >= 0 &&
          s.at < 1 &&
          Number.isFinite(s.length) &&
          s.length >= (s.kind === 'bridge' ? 10 : 4) &&
          s.length <= 3900
      )
    )
      return false;
    if (
      !l ||
      !Number.isFinite(l.density) ||
      l.density < 0 ||
      l.density > 100 ||
      !Array.isArray(l.items) ||
      l.items.length > 360 ||
      !l.items.every(
        (o) =>
          o &&
          typeof o.kind === 'string' &&
          Object.hasOwn(Serra.spacing, o.kind) &&
          [o.x, o.z, o.angle, o.size].every(Number.isFinite) &&
          Math.abs(o.x) <= 190 * extent &&
          Math.abs(o.z) <= 125 * extent &&
          o.size >= 0.5 &&
          o.size <= 2
      ) ||
      !Array.isArray(l.hills) ||
      l.hills.length > 90 ||
      !l.hills.every(
        (v) =>
          Array.isArray(v) &&
          v.length === 3 &&
          v.every(Number.isFinite) &&
          Math.abs(v[0]) <= 190 * extent &&
          Math.abs(v[1]) <= 125 * extent &&
          Math.abs(v[2]) <= 5
      )
    )
      return false;
    const index = (i) => Number.isInteger(i) && i >= 0 && i <= l.extra.length;
    return (
      Array.isArray(l.extra) &&
      l.extra.length >= 1 &&
      l.extra.length <= 5 &&
      l.extra.every((n) => Serra.valid(n, extent)) &&
      (l.sky === undefined || (Number.isInteger(l.sky?.time) && times[l.sky.time] && climates.includes(l.sky.weather))) &&
      (l.flat === undefined || typeof l.flat === 'boolean') &&
      (l.fuji === undefined || typeof l.fuji === 'boolean') &&
      Array.isArray(l.stops) &&
      l.stops.length <= 36 &&
      l.stops.every(
        (s) =>
          s &&
          index(s.track) &&
          Number.isFinite(s.at) &&
          s.at >= 0 &&
          s.at < 1 &&
          typeof s.name === 'string' &&
          s.name.length <= 20
      ) &&
      Array.isArray(l.links) &&
      l.links.length <= 16 &&
      l.links.every(
        (s) =>
          s &&
          index(s.track) &&
          index(s.to) &&
          s.track !== s.to &&
          [s.at, s.exit].every((v) => Number.isFinite(v) && v >= 0 && v < 1)
      ) &&
      Array.isArray(l.pilots) &&
      l.pilots.length <= Serra.fleet.length &&
      l.pilots.every((id) => Number.isInteger(id) && Serra.fleet[id]) &&
      Array.isArray(l.scores) &&
      l.scores.length <= 6 * Serra.service.profiles.length &&
      l.scores.every((n) => n === null || (Number.isInteger(n) && n >= 0 && n <= 3000)) &&
      Array.isArray(l.assign) &&
      l.assign.length >= 2 &&
      l.assign.length <= Serra.fleet.length &&
      new Set(l.assign).size === l.assign.length &&
      Array.isArray(l.models) &&
      l.models.length === l.assign.length &&
      new Set(l.models).size === l.models.length &&
      l.models.every((i) => Number.isInteger(i) && i >= 0 && i < Serra.fleet.length) &&
      l.assign.every(index) &&
      Array.isArray(l.strokes) &&
      l.strokes.length <= 1200 &&
      l.strokes.every(
        (v) =>
          Array.isArray(v) &&
          v.length === 4 &&
          [v[0], v[1], v[2]].every(Number.isFinite) &&
          Math.abs(v[0]) <= 190 * extent &&
          Math.abs(v[1]) <= 125 * extent &&
          v[2] >= 5 &&
          v[2] <= 46 &&
          ['raise', 'lower', 'flatten', 'water'].includes(v[3])
      ) &&
      [undefined, 0, 1, 2, 3].includes(l.biome) &&
      typeof l.wires === 'boolean' &&
      typeof l.signals === 'boolean' &&
      Serra.streets.valid(l.streets, extent) &&
      Array.isArray(l.crossings) &&
      l.crossings.length <= 24 &&
      l.crossings.every((r) => r && index(r.track) && Number.isFinite(r.at) && r.at >= 0 && r.at < 1) &&
      Array.isArray(l.records) &&
      l.records.length <= l.extra.length + 1 &&
      l.records.every(
        (r) =>
          r &&
          index(r.track) &&
          Number.isSafeInteger(r.count) &&
          r.count > 0 &&
          Number.isFinite(r.best) &&
          Number.isFinite(r.last) &&
          r.best > 0 &&
          r.last >= r.best
      ) &&
      Array.isArray(l.sidings) &&
      l.sidings.length <= 18 &&
      l.sidings.every(
        (o) =>
          o &&
          index(o.track) &&
          Number.isFinite(o.at) &&
          o.at >= 0 &&
          o.at < 1 &&
          Number.isFinite(o.length) &&
          o.length >= 80 &&
          o.length <= 1950 * extent &&
          Serra.validSiding(o, extent) &&
          [-1, 1].includes(o.side) &&
          typeof o.spur === 'boolean' &&
          typeof o.enabled === 'boolean'
      )
    );
  }
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (data) {
      for (const i of [...scenes, ...Array.from({ length: 20 }, (_, j) => j + 3)]) {
        const l = data.lines?.[i],
          entry = data.copies?.[i];
        if (!validLayout(l)) continue;
        // Old versions drew artificial mounds in Viaduct Valley. Only replace
        // them with the new terrain on the unmodified demonstration layout.
        if (i === 23 && !l.strokes.length && !l.hills.length) {
          const preset = Serra.initial(23);
          const original = [
            'nodes',
            'extra',
            'items',
            'structures',
            'sidings',
            'extent',
            'streets',
            'crossings',
            'density',
            'wires',
            'signals',
            'biome',
          ].every((k) => JSON.stringify(l[k]) === JSON.stringify(preset[k]));
          if (original) l.strokes = preset.strokes;
        }
        if (!scenes.includes(i)) {
          if (!scenes.includes(entry?.base) || typeof entry.name !== 'string') continue;
          store.copies[i] = { base: entry.base, name: entry.name.slice(0, 36) };
          const start = entry.starter;
          if ([1, 1.5, 2].includes(start?.extent) && [0, 1, 2, 3].includes(start.biome))
            store.copies[i].starter = { extent: start.extent, biome: start.biome };
        }
        if (data.branch === true && l.sidings.length) l.sidings[0].enabled = true;
        store.lines[i] = l;
      }
      if (Number.isInteger(data.id) && store.lines[data.id]) store.id = data.id;
      if ([0, 1, 2, 3].includes(data.time)) store.time = data.time;
      if (difficulties.includes(data.difficulty)) store.difficulty = data.difficulty;
      else if (data.physics === false) store.difficulty = 'off';
      if (climates.includes(data.weather)) store.weather = data.weather;
      else if (store.time === 3) store.weather = 'rain';
    }
  } catch {
    toast('storage');
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(store));
      $('saved').hidden = false;
      return true;
    } catch {
      $('saved').hidden = true;
      toast('storage');
      return false;
    }
  }

  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(30, 1, 0.42, 750);
  const drawCab = Serra.cab(renderer);
  const look = { yaw: 0, pitch: 0 };
  function ahead() {
    look.yaw = look.pitch = 0;
    invalidate();
  }
  const photograph = Serra.optics(renderer, scene);
  const overhead = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 810);
  const sun = new T.DirectionalLight(),
    sky = new T.HemisphereLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -51, right: 51, top: 51, bottom: -51, near: 2, far: 380 });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.000055;
  const strip = new T.DirectionalLight();
  strip.position.set(-6.8, 2.75, -7.2);
  scene.add(sun, sun.target, sky, strip);
  // Haze, direct light, sky, ground bounce, room exposure and window glow.
  const lightModes = [
    [0xf8e1c0, 0xffecc8, 2.37, 0xeaf4ff, 0xb5a28a, 1.41, 1.04, 0x080907],
    [0xf0ae7b, 0xffaf67, 2.22, 0xffe5df, 0x9b796b, 0.84, 0.58, 0xf6a64d],
    [0x263852, 0xa6caff, 0.67, 0x9ebff4, 0x817d97, 0.36, 0.055, 0xffb253],
    [0x877264, 0xffd898, 0.79, 0xe0e8fc, 0x998678, 1.03, 0.2, 0xe0a35f],
  ];
  let fog;
  // Presets with their own sky keep time and weather local to that layout.
  const conditions = () => layout?.sky ?? store;
  function sunlight() {
    const { time, weather } = conditions();
    const [haze, tint, intensity, top, base, fill, exposure, glow] = lightModes[time];
    const strength = [1, 0.72, 0.56, 0.35, 0.74, 0.54][climates.indexOf(weather)];
    const mist = weather === 'fog',
      snow = weather === 'snowing';
    const overcast = weather !== 'clear';
    const cloudColor = new T.Color(haze).lerp(
      new T.Color(time === 2 ? 0x343f5b : snow ? 0xe7edf3 : 0xa5afb6),
      overcast ? 0.76 : 0
    );
    scene.backgroundIntensity = exposure * (0.58 + 0.42 * strength);
    fog = new T.Fog(
      layout?.fuji && !overcast && time === 0 ? new T.Color(0xb9d8ed) : cloudColor,
      mist ? 5 : overcast ? 26 : 75,
      [742, 445, 304, 164, 228, 102][climates.indexOf(weather)]
    );
    scene.userData.sky = scene.userData.sky || scene.background;
    scene.background = layout?.fuji
      ? new T.Color([0x96ceef, 0xfec68d, 0x122039, 0xebae91][time]).lerp(cloudColor, overcast ? 0.83 : 0.13)
      : mist
        ? cloudColor
        : scene.userData.sky;
    Serra.trackSteel.roughness = ['rain', 'heavy'].includes(weather) ? 0.14 : 0.32;
    Serra.stones.roughness = weather === 'heavy' ? 0.35 : 0.9;
    Serra.turf.color.set(snow ? 0xe2efff : overcast ? 0xcad5e2 : 0xffffff);
    Serra.turf.emissive.set(snow ? (time === 2 ? 0x242a37 : 0x888f93) : 0x000000);
    sun.color.set(tint);
    sun.intensity = intensity * strength;
    sky.color.set(top);
    sky.groundColor.set(base);
    sky.intensity = fill * (0.73 + 0.27 * strength);
    if (overcast) sky.color.lerp(new T.Color(0xd6e5ff), 0.42);
    Serra.windows.emissive.set(glow);
    Serra.windows.envMapIntensity = 0.14 * exposure;
    Serra.paint.envMapIntensity = 0.69 * exposure;
    Serra.alloy.envMapIntensity = 1.35 * exposure;
    strip.color.set(tint);
    strip.intensity = [0.21, 0.39, 0.045, 0.31][time] * strength;
    Serra.glassLight(time);
    Serra.trackSteel.envMapIntensity = 0.9 * exposure;
  }

  let layout, lines, land, world, rail;
  let build = false,
    running = false,
    active = 0,
    rate = 1,
    view = 0,
    hidden = false;
  const focus = vec(0, 0, 0);
  let yaw, pitch, distance, zoom;
  let trackside;
  const swatches = ['#ffb534', '#ff8781', '#53e3bf', '#84b9ff', '#f8a2de'];
  const depot = new Map();
  let trains = [];
  function dispatch() {
    for (const tr of trains) for (const car of tr.cars) car.removeFromParent();
    trains = layout.models.map((model, id) => {
      if (!depot.has(model)) depot.set(model, Serra.train(model));
      const tr = depot.get(model);
      scene.add(...tr.cars);
      return { ...tr, id, lit: true };
    });
    active = Math.min(active, trains.length - 1);
    for (let i = 0; i < Serra.fleet.length; i++) {
      let el = $('t' + i);
      if (!el) {
        el = document.createElement('button');
        el.id = 't' + i;
        el.innerHTML = '<b>' + (i + 1) + '</b><span></span>';
        $('switch').before(el);
      }
      el.hidden = i >= trains.length;
      el.querySelector('b').style.background = swatches[i];
      el.onclick = () => selectTrain(i);
    }
    $('traffic').classList.toggle('many', trains.length > 2);
  }
  const current = () => trains[active];
  const line = (tr) => lines[tr.track ?? layout.assign[tr.id]];
  const context = () => ({
    lines,
    layout,
    stops: land.stops,
    physics: ops.levels[store.difficulty],
    weather: conditions().weather,
    events,
    save,
    onCall(tr, call) {
      if (tr === current()) toast(tr.mission.done ? 'finished' : call.missed ? 'missed' : 'served');
    },
  });
  function restart() {
    running = false;
    dispatch();
    for (const tr of trains) {
      ops.place(tr, lines[layout.assign[tr.id]]);
      Serra.service.reset(tr, layout);
    }
    for (const route of lines) for (const b of route.branches) b.active = b.config.enabled;
    Serra.roads.animate(rail.gates, lines, trains, layout.assign, 0, true);
    trackside = null;
    update();
  }
  function rebuild(replaceRails = true, keepTurnouts = false) {
    if (world) {
      dispose(world.scene);
      if (replaceRails) Object.values(rail).forEach(dispose);
    }
    const previous = lines;
    lines = Serra.routes(layout);
    // A scenic edit must not switch an occupied siding underneath a train.
    if (previous && keepTurnouts)
      lines.forEach((r, i) => r.branches.forEach((b, j) => (b.active = previous[i].branches[j].active)));
    const paths = lines.flatMap((l) => [l, ...l.branches, ...l.links]);
    const biome = layout.biome ?? (baseId() < 3 ? baseId() : 0);
    land = Serra.ground(layout, paths);
    land.biome = biome;
    land.roads = Serra.roads.plans(layout, lines, land) || [];
    land.naturalHeight = land.height;
    land.network = Serra.streets.network(layout, lines, land, land.roads);
    if (land.network.error) land.network = Serra.streets.network({ ...layout, streets: [] }, lines, land, land.roads);
    land.height = land.network.height;
    land.onRoad = land.network.covers;
    land.stops = Serra.stations.plan(layout, lines, land);
    world = Serra.landscape(layout, biome, land, paths);
    world.scene.add(Serra.stations.build(land.stops, lines));
    if (layout.fuji) world.scene.add(Serra.fuji.scenery(land));
    if (keepTurnouts)
      for (const tr of trains) {
        for (const key of ['served', 'platform'])
          if (tr[key]) tr[key] = land.stops.find((s) => s.track === tr[key].track && s.at === tr[key].at);
        if (!tr.platform) tr.open = false;
        if (tr.transfer)
          tr.transfer.link = lines[tr.transfer.link.track].links.find((l) => l.index === tr.transfer.link.index);
      }
    if (replaceRails) rail = { ...Serra.tracks(paths, land), ...Serra.roads.install(lines, land) };
    for (const line of lines) line.signals = [];
    for (const signal of rail.signals.children) lines[signal.userData.line].signals.push(signal.userData);
    rail.masts.visible = rail.wires.visible = layout.wires;
    rail.signals.visible = layout.signals;
    scene.add(world.scene);
    if (replaceRails) scene.add(...Object.values(rail));
    if (replaceRails && keepTurnouts) Serra.roads.animate(rail.gates, lines, trains, layout.assign, 0, true);
    $('density').value = layout.density;
    fill($('density'));
  }
  function changeScene(i) {
    store.id = i;
    layout = store.lines[i] ??= Serra.initial(i);
    sunlight();
    editor.reset();
    active = 0;
    rebuild();
    recenter();
    restart();
  }

  // Mechanical control and synthetic sound. Trains keep running when the cab changes.
  let audio,
    volume,
    motor,
    engine,
    enabled = false;
  function sound(on) {
    if (on && !audio) {
      audio = new AudioContext();
      volume = audio.createGain();
      volume.connect(audio.destination);
      motor = audio.createOscillator();
      engine = audio.createGain();
      engine.gain.value = 0;
      motor.type = 'triangle';
      motor.connect(engine).connect(volume);
      motor.start();
    }
    if (on) audio.resume();
    enabled = on;
    if (audio) volume.gain.value = enabled ? 0.45 : 0;
    icon($('sound').firstElementChild, on ? 'sound' : 'mute');
    $('sound').classList.toggle('on', on);
  }
  function chime(bell) {
    sound(true);
    const start = audio.currentTime;
    (bell
      ? [832, 1667, 2480]
      : [
          [277, 349, 414],
          [313, 465, 621],
          [520, 660, 780],
          [179, 230, 291],
          [391, 493, 584],
        ][current().model]
    ).forEach((frequency, i) => {
      const osc = audio.createOscillator(),
        gain = audio.createGain();
      osc.type = bell ? 'sine' : 'triangle';
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.22 / (1 + i * 0.5), start + 0.025);
      gain.gain.setTargetAtTime(0.0001, start + (bell ? 0.04 : 0.69), bell ? 0.49 : 0.11);
      osc.connect(gain).connect(volume);
      osc.start(start);
      osc.stop(start + 3);
    });
  }
  $('sound').onclick = () => sound(!enabled);
  $('horn').onclick = () => chime(false);
  $('bell').onclick = () => chime(true);
  $('direction').onclick = () => {
    if (current().platform || current().transfer || panel.onDuty(current())) return toast('locked');
    if (current().speed > 0.01) return toast('halt');
    panel.take(current());
    current().request = -1;
    current().direction *= -1;
    syncSwitches(current(), line(current()));
    trackside = null;
    update();
  };
  function setBrake(value, emergency = false) {
    const tr = current();
    if (tr.derail) return;
    panel.take(tr);
    ops.brake(tr, Serra.junctions.route(tr, lines), ops.levels[store.difficulty], value, emergency);
    if (tr.derail) events.derailed(tr);
    else if (emergency) update();
  }
  $('stop').onclick = () => setBrake(100, true);
  $('physics').onclick = () =>
    menu('physics', difficulties, difficulties.indexOf(store.difficulty), (i) => {
      if (store.difficulty === difficulties[i]) return;
      store.difficulty = difficulties[i];
      for (const tr of trains) tr.load = tr.shock = 0;
      save();
      update();
    });
  $('rerail').onclick = () => {
    const tr = current();
    if (!tr.derail) return;
    tr.derail = null;
    tr.brake = tr.power = 0;
    trackside = null;
    update();
  };
  $('lights').onclick = () => {
    current().lit = !current().lit;
    update();
  };
  function fill(input) {
    input.style.setProperty('--pct', input.value + '%');
    if (input.previousElementSibling?.tagName === 'OUTPUT') input.previousElementSibling.value = input.value + '%';
  }
  for (const id of ['power', 'brake'])
    $(id).oninput = (e) => {
      if (id === 'brake') setBrake(Number(e.target.value));
      else {
        panel.take(current());
        current()[id] = Number(e.target.value);
      }
      fill(e.target);
    };
  const events = {
    buffer(tr) {
      if (tr === current()) {
        toast('buffer');
        update();
      }
    },
    derailed(tr) {
      if (tr === current()) {
        if (view === 1) recenter();
        hidden = false;
      }
      update();
    },
    lap(tr, time) {
      const track = tr.track;
      let record = layout.records.find((r) => r.track === track);
      if (!record) {
        record = { track, count: 0, best: time };
        layout.records.push(record);
      }
      record.count++;
      record.last = time;
      record.best = Math.min(record.best, time);
      save();
    },
  };
  // Keep the actual turnout locked under the entire consist. A changed
  // preference can be saved immediately without moving cars sideways.
  function syncSwitches(tr, route) {
    for (const b of route.branches) {
      const canEnter = !(b.config.spur && tr?.direction === -1);
      const desired = b.config.enabled && canEnter;
      if (b.active !== desired && !trains.some((o) => line(o) === route && ops.occupied(o, b, route.length))) {
        b.active = desired;
        refreshSignals();
      }
    }
  }
  function advanceTime(dt) {
    const ctx = context(),
      steps = Math.ceil(dt * 40);
    for (let i = 0; i < steps; i++) {
      let blocks = Serra.junctions.traffic(trains, lines);
      for (const tr of trains) {
        const route = line(tr);
        syncSwitches(tr, route);
        Serra.service.step(tr, ctx, blocks, dt / steps);
        if (line(tr) !== route) blocks = Serra.junctions.traffic(trains, lines);
      }
    }
    for (const tr of trains) {
      if (!running && tr.derail) tr.derail.elapsed = 1.5;
      ops.pose(tr, Serra.junctions.route(tr, lines));
    }
    Serra.stations.animate(land.stops, trains);
    refreshSignals();
  }
  // Layout edits clone the configuration even when the track mesh can be
  // reused. Keep each branch linked to its current switch without resetting it.
  function bindSidings() {
    for (const [j, r] of lines.entries()) {
      const configs = layout.sidings.filter((s) => s.track === j);
      r.branches.forEach((branch, k) => (branch.config = configs[k]));
    }
  }
  function toggleSwitch(i) {
    const config = layout.sidings[i],
      route = lines[config.track];
    const tr = trains.find((tr) => tr.track === config.track);
    const b = route.branches.find((item) => item.config === config);
    const next = structuredClone(layout);
    next.sidings[i].enabled = !config.enabled;
    layout = store.lines[store.id] = next;
    bindSidings();
    syncSwitches(tr, route);
    if (b.active !== b.config.enabled) toast('queued');
    save();
    update();
  }
  function chooseFork(side) {
    const fork = ops.nextFork(current(), line(current()));
    if (fork && fork.chosen !== side) toggleSwitch(layout.sidings.indexOf(fork.b.config));
  }
  $('goLeft').onclick = () => chooseFork(-1);
  $('goRight').onclick = () => chooseFork(1);
  $('switch').onclick = () => {
    if (layout.sidings.length === 1) return toggleSwitch(0);
    menu(
      'switch',
      layout.sidings.map(
        (o, i) =>
          'S' +
          (i + 1) +
          ' · ' +
          t('line') +
          ' ' +
          (o.track + 1) +
          ' · ' +
          t(o.spur ? 'spur' : 'passing') +
          ' · ' +
          t(o.enabled ? 'loop' : 'main')
      ),
      -1,
      toggleSwitch
    );
  };

  function recenter() {
    view = 0;
    [yaw, pitch, distance] = layout.fuji ? [0.47, 0.055, 53] : Serra.scenarios[baseId()].orbit ?? [0.77, 0.215, 38];
    trackside = null;
    focus.set(0, 0, 0);
    zoom = 1;
  }
  function selectView(i) {
    if (i === 6) hidden = !hidden;
    else {
      if (i === 1) ahead();
      view = i;
      trackside = null;
    }
    update();
  }
  function selectTrain(i) {
    active = i;
    ahead();
    trackside = null;
    update();
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  let focusDistance;
  const sight = new T.Ray(),
    hit = vec();
  function frameCamera() {
    const tr = current(),
      p = tr.cars[0].position,
      dir = tr.dir;
    const seat = tr.seat;
    const side = vec(-dir.z, 0, dir.x);
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const eye = camera.position,
      target = p.clone().setY(p.y + 2.1);
    const topView = build || view === 5;
    if (topView) {
      const bottomEditor = build && $('editor').offsetWidth > w * 0.7;
      const gap = build && !bottomEditor ? $('editor').offsetWidth + 18 : 0;
      const bottom = build ? (bottomEditor ? $('editor').offsetHeight + 12 : 0) : $('hud').offsetHeight;
      // The overhead driving view also needs room for curves beyond the
      // outermost control points and for the width of the train.
      const available = Math.max(1, h - bottom);
      const unit = layout.extent * (build
        ? Math.max(378 / (w - gap), 248 / available) * zoom
        : Math.max(412 / w, 274 / available));
      // A shallow angle keeps the sides of models visible in the builder.
      const tilt = build ? Math.PI / 7 : 0;
      overhead.userData.slope = Math.tan(tilt);
      const rise = unit * Math.cos(tilt);
      Object.assign(overhead, {
        left: (-unit * (w + gap)) / 2,
        right: (unit * (w - gap)) / 2,
        top: ((h - bottom) * rise) / 2,
        bottom: (-(h + bottom) * rise) / 2,
      });
      overhead.up.set(0, 0, -1);
      const center = build ? focus : vec(0, 0, 0);
      overhead.position.set(center.x, 420, center.z + 420 * overhead.userData.slope);
      overhead.lookAt(center);
      overhead.updateProjectionMatrix();
      overhead.updateMatrixWorld();
    } else {
      const offset =
        view === 1
          ? Math.min(h * 0.218, hidden ? h * 0.077 : $('hud').offsetHeight * 0.5 + h * 0.055)
          : hidden
            ? 0
            : Math.max(0, Math.min(h * 0.14, (950 - h) * 0.175));
      const scale =
        layout.fuji && view === 0
          ? Math.min(1.49, Math.max(1, 1.48 / camera.aspect))
          : Math.max(1, 1.56 / camera.aspect);
      camera.fov = view === 0 ? 29 : view === 1 ? seat.fov : 39;
      if (layout.fuji && view === 0 && camera.aspect < 1) camera.fov = 41;
      const scenic = view === 0 && Serra.scenarios[baseId()].orbit;
      camera.userData.focusScale = view === 0 && layout.fuji ? 0.34 : scenic ? 0.42 : 1;
      const range = distance * scale;
      camera.setViewOffset(w, h, 0, layout.fuji && view === 0 ? offset * 0.22 : offset, w, h);
      if (layout.fuji && view === 0) target.y += 2.5;
      else if (scenic) target.y += Math.min(5, distance * 0.052);
      if (view === 0) {
        eye
          .copy(target)
          .addScaledVector(dir, range * Math.sin(yaw) * Math.cos(pitch))
          .addScaledVector(side, range * Math.cos(yaw) * Math.cos(pitch));
        eye.y += range * Math.sin(pitch);
      } else if (view === 1) {
        eye.copy(seat.eye).applyQuaternion(tr.cars[0].quaternion).add(p);
      } else if (view === 2) {
        eye
          .copy(p)
          .addScaledVector(dir, -24)
          .addScaledVector(side, 5)
          .setY(p.y + 10);
        target.addScaledVector(dir, 9);
      } else if (view === 3) {
        if (!trackside || trackside.distanceTo(p) > 58) {
          const d = line(tr).advance(tr.distance, line(tr).sign * tr.direction * 36);
          const ahead = line(tr).travel(d);
          const delta = line(tr)
            .travel(d + 1)
            .sub(ahead)
            .normalize();
          trackside = ahead.addScaledVector(vec(-delta.z, 0, delta.x), active ? -8 : 8).setY(ahead.y + 3);
        }
        eye.copy(trackside);
      } else {
        eye
          .copy(p)
          .addScaledVector(dir, -33)
          .addScaledVector(side, 31)
          .setY(p.y + 43);
        target.addScaledVector(dir, -13);
      }
      // From outside, watch the train disappear and then emerge. Following
      // the buried locomotive directly would leave the camera facing dirt.
      const route = line(tr);
      const bore = view !== 1 && route.tunnelAt(tr.distance);
      if (bore) {
        const mid = bore.at * route.length;
        const side = Serra.wrap(tr.distance - mid, route.length) < route.length / 2 ? 1 : -1;
        const mouth = mid + (side * bore.length) / 2;
        target.copy(route.point(mouth));
        target.y += 2.3;
        const outward = route
          .point(mouth + side * 3)
          .sub(route.point(mouth))
          .normalize();
        const range = view === 0 ? clamp(distance * 0.72, 15, 54) : 28;
        eye
          .copy(target)
          .addScaledVector(outward, range)
          .addScaledVector(vec(-outward.z, 0, outward.x), range * 0.55 * Math.sin(yaw));
        eye.y += range * (view === 4 ? 1.2 : clamp(pitch, 0.12, 0.75));
      }
      if (view !== 1 && view !== 5) eye.y = Math.max(eye.y, land.height(eye.x, eye.z) + 1);
      if (view === 1) {
        camera.quaternion.copy(tr.cars[0].quaternion);
        camera.rotateY(-Math.PI / 2 - look.yaw);
        camera.rotateX(look.pitch - seat.tilt);
      } else camera.lookAt(target);
      focusDistance = eye.distanceTo(bore ? target : p.clone().setY(p.y + 2));
    }
    const check = !build && [0, 2, 3].includes(view);
    sight.set(eye, target.clone().sub(eye).normalize());
    const extent = eye.distanceTo(target);
    for (const tile of world.forest.children) {
      tile.visible = !check || !sight.intersectBox(tile.userData.bounds, hit) || hit.distanceTo(eye) > extent;
      if (check && tile.userData.bounds.containsPoint(eye)) tile.visible = false;
    }
    for (const obj of world.scenery.children) {
      const size = layout.items[obj.userData.index];
      const radius = Math.min(11, Serra.spacing[size.kind] * 0.65) * size.size;
      const v = obj.position.clone().sub(eye),
        along = v.dot(sight.direction);
      v.addScaledVector(sight.direction, -along);
      obj.visible = !check || along < -radius || along > extent || v.y < -20 || Math.hypot(v.x, v.z) > radius + 2;
    }
    for (const mast of rail.masts.children) {
      const delta = mast.position.clone().sub(p);
      const ray = eye.clone().sub(p);
      ray.y = 0;
      const along = delta.dot(ray) / Math.max(0.1, ray.lengthSq());
      mast.visible =
        build || view !== 0 || along < 0.04 || along > 1.1 || delta.addScaledVector(ray, -along).length() > 6;
    }
    const shadowSize = build ? clamp(190 * zoom * layout.extent, 51, 400) : 51;
    if (sun.shadow.camera.right !== shadowSize) {
      Object.assign(sun.shadow.camera, {
        left: -shadowSize,
        right: shadowSize,
        bottom: -shadowSize,
        top: shadowSize,
        far: build ? 1080 : 380,
      });
      sun.shadow.camera.updateProjectionMatrix();
    }
    sun.target.position.copy(build ? focus : p);
    sun.position
      .copy(sun.target.position)
      .addScaledVector(vec(77, conditions().time === 0 ? 112 : 54, -61), build ? 2.16 * layout.extent : 1);
    return topView ? overhead : camera;
  }

  function map() {
    const el = $('map');
    if (el.hidden) return;
    const ctx = el.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 270, 160);
    ctx.clearRect(-270, -160, 540, 320);
    ctx.scale(1.26 / layout.extent, 1.16 / layout.extent);
    ctx.lineWidth = 4 * layout.extent;
    ctx.strokeStyle = '#a8acb6';
    for (const street of land.network.roads) {
      ctx.beginPath();
      for (const p of street.path) ctx.lineTo(p.x, p.z);
      ctx.stroke();
    }
    ctx.lineWidth = 3 * layout.extent;
    for (const [i, route] of lines.entries()) {
      const ink = swatches[trains.findIndex((tr) => tr.track === i)] || '#9abec9';
      for (const section of [route, ...route.branches, ...route.links]) {
        ctx.beginPath();
        for (const p of section.path) ctx.lineTo(p.x, p.z);
        ctx.strokeStyle = section.config && !section.active ? '#79828b' : ink;
        ctx.stroke();
      }
    }
    for (const route of lines) {
      const p = route.point(route.start);
      const r = 4 * layout.extent;
      ctx.fillStyle = '#fff';
      ctx.fillRect(p.x - r, p.z - r, 2 * r, 2 * r);
      ctx.fillStyle = '#101a20';
      ctx.fillRect(p.x - r, p.z - r, r, r);
      ctx.fillRect(p.x, p.z, r, r);
    }
    for (const stop of land.stops) {
      const p = lines[stop.track].point(stop.marker),
        size = layout.extent * 4;
      ctx.fillStyle = '#78ffcc';
      ctx.fillRect(p.x - size, p.z - size, 2 * size, 2 * size);
    }
    for (const gate of rail.gates.children) {
      const { r, closed } = gate.userData;
      const a = r.at(r.a),
        b = r.at(r.b);
      ctx.beginPath();
      ctx.moveTo(a.x, a.z);
      ctx.lineTo(b.x, b.z);
      ctx.strokeStyle = closed > 0 ? '#ff5846' : '#fff5ca';
      ctx.stroke();
    }
    for (const tr of trains) {
      const p = tr.cars[0].position;
      ctx.fillStyle = swatches[tr.id];
      ctx.beginPath();
      ctx.arc(p.x, p.z, 9 * layout.extent, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#10202c';
      ctx.font = 'bold ' + 14 * layout.extent + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tr.id + 1, p.x, p.z + 5 * layout.extent);
    }
  }

  const label = (id, name) => ($(id).querySelector('span').textContent = t(name));
  function action(id, key, image) {
    const span = $(id).querySelector('span');
    span.dataset.t = key;
    span.textContent = t(key);
    icon($(id).firstElementChild, image);
    tip($(id), t(key));
  }
  function miniature() {
    const model = current().model;
    const wheels = Array.from(
      { length: 6 },
      (_, i) =>
        '<circle cx="' +
        (14 + i * 14) +
        '" cy="35" r="' +
        (model === 1 ? 6 : 4) +
        '" fill="#26313c" stroke="#a4adb1" stroke-width="1.4"/>'
    ).join('');
    $('mini').innerHTML =
      wheels +
      (model === 2
        ? '<path fill="#e4e8e7" d="M3 31V10H56Q63 10 72 18Q79 23 91 24L104 31Z"/><path fill="#00998f" d="M3 23V10H56Q63 10 72 18Q80 22 91 24L101 28Z"/><path fill="#13304a" d="M8 14h42v5H8zm48-2 6 0 10 7H58z"/><path stroke="#f24a88" stroke-width="2" d="M3 23H72L101 28"/>'
        : model === 3
          ? '<path fill="#34444b" d="M4 32V12H64V7H90V21H99V32Z"/><path fill="#ff8323" d="M4 20H64V9H90V21H99V29H4Z"/><path fill="#1c313a" d="M69 12h17v8H69Z"/>'
          : model === 4
            ? '<path fill="#dde5e9" d="M4 32V8H97V32Z"/><path fill="#20435c" d="M4 12H97V21H4Z"/><path stroke="#226ec2" stroke-width="4" d="M4 25H97M14 11V31M49 11V31M84 11V31"/>'
            : model === 1
              ? '<path fill="#b83535" d="M6 31V11h26v17h66v4H6"/><path fill="#3a464b" d="M4 8h31v4H4zm27 8h62v12H31zm44 0L72 5h12l-3 11"/><path fill="#abd8e5" d="M10 14h16v8H10z"/><path stroke="#edba63" stroke-width="2" d="M40 16v12m14-12v12m14-12v12m14-12v12"/>'
              : '<path fill="#ffb734" d="M4 30v-9l4-9h83l7 11v7Z"/><path fill="#15384d" d="M5 22l4-8h80l6 8ZM4 29h94v3H4z"/><path stroke="#fff6dc" stroke-width="2" d="M4 23h92"/><path stroke="#899ba4" stroke-width="2" fill="none" d="M10 11h77M30 10l11-5-10-4m-5 0h14"/><path stroke="#ffb734" stroke-width="4" d="M17 14v8m64-8v8"/>');
  }
  function meters() {
    for (const tr of trains) {
      const s = tr.derail ? '⚠' : Math.round(tr.speed) + ' km/h';
      const el = $('t' + tr.id).querySelector('span');
      if (el.textContent !== s) el.textContent = s;
    }
    const tr = current(),
      route = line(tr);
    const record = layout.records.find((r) => r.track === tr.track);
    const showText = (id, value) => {
      if ($(id).textContent !== value) $(id).textContent = value;
    };
    showText('lapNumber', String((record?.count || 0) + 1));
    showText('lapTime', ops.formatTime(tr.lap.armed ? tr.lap.clock : null));
    showText('lastLap', ops.formatTime(record?.last));
    showText('bestLap', ops.formatTime(record?.best));
    const physics = ops.levels[store.difficulty];
    const safe = physics ? ops.advisory(tr, Serra.junctions.route(tr, lines), physics) : null;
    showText('limit', physics ? safe + ' km/h' : t('off'));
    $('physics').classList.toggle('warning', safe !== null && tr.speed >= safe * 0.88);
    $('physics').classList.toggle('danger', safe !== null && tr.speed > safe);
    panel.meters();
    const fork = tr.transfer ? null : ops.nextFork(tr, route);
    $('nextFork').hidden = !fork || !!tr.derail;
    if (fork) {
      const n = layout.sidings.indexOf(fork.b.config) + 1;
      showText('forkInfo', 'S' + n + ' · ' + Math.ceil(fork.distance) + ' m');
      for (const side of [-1, 1]) {
        const el = $(side < 0 ? 'goLeft' : 'goRight');
        const chosen = fork.chosen === side;
        if (el.getAttribute('aria-pressed') !== String(chosen)) {
          el.classList.toggle('active', chosen);
          el.setAttribute('aria-pressed', chosen);
        }
        const title =
          t(side < 0 ? 'leftSide' : 'rightSide') +
          ' · ' +
          t(side === fork.side ? (fork.b.config.spur ? 'spur' : 'passing') : 'main');
        if (el.title !== title) tip(el, title);
      }
    }
    const k = Math.round(tr.speed);
    if ($('speed').textContent !== String(k)) $('speed').textContent = k;
    $('arc').style.strokeDasharray = Math.max(0.5, (k * 100) / Serra.fleet[current().model].max) + ' 100';
  }
  function refreshSignals() {
    const blocks = Serra.junctions.traffic(trains, lines);
    for (const signal of rail.signals.children) {
      const led = signal.getObjectByName('aspect');
      const { line, index, d, departure, arrival } = signal.userData;
      const r = lines[line],
        link = r.links.find((l) => l.index === departure);
      let aspect = Serra.junctions.aspect(r, d, blocks);
      const requesting = link && trains.find((tr) => tr.track === line && tr.request === departure);
      if (requesting) aspect = Serra.junctions.clear(link, lines, blocks, requesting) ? Math.max(1, aspect) : 2;
      if (arrival != null && trains.some((tr) => tr.transfer?.link.index === arrival)) aspect = 2;
      if (!aspect && r.branches[index]?.active) aspect = 1;
      led.position.y = [4.48, 3.95, 3.42][aspect];
      led.material.color.set([0x4cff80, 0xffad25, 0xff4740][aspect]);
    }
  }
  function update() {
    const tr = current();
    tr.grip = Serra.service.adhesion(conditions().weather);
    $('instruments').hidden = $('hud').hidden = hidden || build;
    $('incident').hidden = hidden || build || !tr.derail;
    $('reason').textContent = tr.derail ? t(tr.derail.cause) : '';
    $('difficulty').textContent = t(store.difficulty);
    $('physics').classList.toggle('off', store.difficulty === 'off');
    tip($('physics'), [t('physics'), t(store.difficulty), t('physicsTip')].join(' · '));
    for (const id of ['direction', 'power', 'brake', 'stop']) $(id).disabled = !!tr.derail;
    $('show').hidden = !hidden || build;
    $('map').hidden = build || hidden || !$('showMap').classList.contains('on');
    $('zoom').hidden = !build;
    $('drive').classList.toggle('active', !build);
    $('build').classList.toggle('active', build);
    $('scene').querySelector('span').textContent = sceneName(store.id);
    label('time', times[conditions().time]);
    icon($('time').firstElementChild, 'clock');
    label('weather', conditions().weather);
    icon($('weather').firstElementChild, conditions().weather);
    tip($('weather'), t('weather') + ' · ' + t(conditions().weather));
    tip($('time'), t('time') + ' · ' + t(times[conditions().time]));
    label('camera', views[view]);
    label('rate', rates[rate] + '×');
    action('play', running ? 'pause' : 'play', running ? 'pause' : 'play');
    action('direction', tr.direction === 1 ? 'forward' : 'reverse', tr.direction === 1 ? 'forward' : 'reverse');
    const diverging = layout.sidings.some((s) => s.enabled);
    $('switch').disabled = !layout.sidings.length;
    $('switch').hidden = !layout.sidings.length && layout.links.length > 0;
    label('switch', layout.sidings.length === 1 ? (diverging ? 'loop' : 'main') : 'switch');
    $('switch').classList.toggle('on', diverging);
    refreshSignals();
    $('name').textContent = names[tr.model];
    $('spec').textContent = t(Serra.fleet[tr.model].spec);
    miniature();
    for (const id of ['power', 'brake']) {
      $(id).value = tr[id];
      fill($(id));
    }
    for (const item of trains) {
      const el = $('t' + item.id);
      el.classList.toggle('selected', item === tr);
      el.classList.toggle('fault', !!item.derail);
      tip(el, names[item.model]);
      item.lenses.material.color.set(item.lit ? 0xfff6cd : 0x394250);
      item.light.intensity = item.lit ? 240 : 0;
    }
    $('lights').classList.toggle('on', tr.lit);
    for (const id of ['lights', 'bell', 'horn', 'stop']) tip($(id), t(id));
    meters();
    editor.refresh();
  }

  $('scene').onclick = () => {
    if (editor.drawing()) return toast('unfinished');
    const ids = [...scenes, ...Object.keys(store.copies).map(Number)];
    menu(
      'scene',
      [...ids.map((i) => ({ label: sceneName(i) })), { label: t('newScene'), action: true }],
      ids.indexOf(store.id),
      (i) => {
        if (i === ids.length) return editor.createScene();
        if (ids[i] !== store.id) {
          changeScene(ids[i]);
          save();
        }
      }
    );
  };
  $('time').onclick = () =>
    menu('time', times, conditions().time, (i) => {
      conditions().time = i;
      sunlight();
      save();
      update();
    });
  $('weather').onclick = () =>
    menu('weather', climates, climates.indexOf(conditions().weather), (i) => {
      conditions().weather = climates[i];
      sunlight();
      save();
      update();
    });
  $('camera').onclick = () => menu('camera', [...views, 'hide'], view, selectView);
  $('rate').onclick = () =>
    menu(
      'rate',
      rates.map((n) => n + '×'),
      rate,
      (i) => {
        rate = i;
        update();
      }
    );
  $('train').onclick = () =>
    menu(
      'train',
      names.map((name, i) => {
        const slot = layout.models.indexOf(i);
        return (slot < 0 ? '' : slot + 1 + ' · ') + name + ' · ' + Serra.fleet[i].max + ' km/h';
      }),
      current().model,
      (model) => {
        const slot = layout.models.indexOf(model);
        if (slot >= 0) return selectTrain(slot);
        if (current().transfer || current().platform || panel.onDuty(current())) return toast('locked');
        const previous = trains;
        layout = store.lines[store.id] = structuredClone(layout);
        layout.models[active] = model;
        bindSidings();
        dispatch();
        trains.forEach((tr, id) => {
          const old = previous[id];
          for (const key of [
            'track',
            'transfer',
            'auto',
            'doors',
            'open',
            'dwell',
            'served',
            'platform',
            'boarded',
            'controlIn',
            'blocked',
            'passengers',
            'mass',
            'grip',
            'grade',
            'mission',
            'request',
            'aspect',
            'direction',
            'power',
            'brake',
            'distance',
            'speed',
            'angle',
            'lit',
            'load',
            'shock',
            'lap',
            'derail',
          ])
            tr[key] = old[key];
          if (tr.model !== old.model) {
            const route = line(tr);
            Serra.service.reset(tr, layout);
            tr.passengers = 0;
            tr.mass = Serra.fleet[tr.model].mass;
            tr.grade = 0;
            tr.lap = ops.newLap(Math.abs(tr.distance - route.start) < 0.001);
            tr.load = tr.shock = 0;
          }
          tr.speed = Math.min(tr.speed, Serra.fleet[tr.model].max);
        });
        save();
        selectTrain(active);
      }
    );
  $('play').onclick = () => {
    running = !running;
    update();
  };
  $('reset').onclick = restart;
  $('showMap').onclick = () => {
    $('showMap').classList.toggle('on');
    update();
  };
  $('center').onclick = () => {
    if (view === 1) return ahead();
    recenter();
    update();
  };
  $('show').onclick = () => selectView(6);
  window.addEventListener('translate', update);

  const panel = Serra.servicePanel({
    context,
    current,
    selectTrain,
    update,
    save,
    fill,
    get trains() {
      return trains;
    },
    begin() {
      running = true;
      hidden = false;
      update();
    },
  });
  const editor = Serra.editor({
    renderer,
    overhead,
    store,
    baseId,
    sceneName,
    changeScene,
    build: () => mode(true),
    save,
    validLayout,
    fill,
    invalidate,
    get building() {
      return build;
    },
    get layout() {
      return layout;
    },
    get lines() {
      return lines;
    },
    get land() {
      return land;
    },
    apply(next) {
      const changed = (keys) => keys.some((k) => JSON.stringify(next[k]) !== JSON.stringify(layout[k]));
      const geometryChanged = changed([
        'nodes',
        'extra',
        'sidings',
        'structures',
        'crossings',
        'assign',
        'models',
        'links',
        'stops',
        'fuji',
      ]);
      if (layout.extent !== next.extent) {
        zoom = 1;
        focus.set(0, 0, 0);
      }
      const terrainChanged = changed(['strokes', 'hills', 'biome', 'flat', 'extent', 'streets']);
      const objectsChanged = changed(['items', 'density']);
      const panoramaChanged = changed(['fuji', 'sky']);
      layout = store.lines[store.id] = next;
      if (panoramaChanged) {
        sunlight();
        recenter();
      }
      if (geometryChanged || terrainChanged || objectsChanged)
        rebuild(
          geometryChanged ||
            terrainChanged ||
            (objectsChanged && (layout.crossings.length > 0 || layout.streets.length > 0)),
          !geometryChanged
        );
      else {
        bindSidings();
        rail.masts.visible = rail.wires.visible = layout.wires;
        rail.signals.visible = layout.signals;
      }
      if (geometryChanged) restart();
      else update();
      save();
      invalidate();
    },
  });
  const pointers = new Map();
  let drag = null;
  function mode(next) {
    if (next === build) return;
    if (editor.drawing()) return toast('unfinished');
    build = next;
    $('toast').hidden = true;
    hidden = false;
    if (build) {
      running = false;
      focus.set(0, 0, 0);
      zoom = 1;
    }
    editor.cancel();
    canvas.classList.remove('painting');
    update();
  }
  $('build').onclick = () => mode(true);
  $('drive').onclick = $('quickDrive').onclick = () => mode(false);
  function magnify(factor) {
    if (build) zoom = clamp(zoom * factor, 0.16 / layout.extent, 1.4);
    else if (view === 0) distance = clamp(distance * factor, 10, 112);
  }
  $('in').onclick = () => magnify(0.76);
  $('out').onclick = () => magnify(1.32);
  $('fit').onclick = () => {
    zoom = 1;
    focus.set(0, 0, 0);
  };
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      magnify(Math.exp(e.deltaY * 0.0014));
    },
    { passive: false }
  );
  const pointer = (e) => ({
    x: e.clientX - canvas.getBoundingClientRect().left,
    y: e.clientY - canvas.getBoundingClientRect().top,
  });
  function separation() {
    const [a, b] = pointers.values();
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    const p = pointer(e);
    pointers.set(e.pointerId, p);
    if (pointers.size > 1) {
      drag = null;
      editor.cancel();
      if (build) editor.refresh();
      return;
    }
    drag = { ...p, origin: p };
    if (build) editor.down(drag, e);
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) {
      if (build) editor.hover(pointer(e));
      return;
    }
    invalidate();
    const p = pointer(e);
    if (pointers.size > 1) {
      const before = separation();
      pointers.set(e.pointerId, p);
      magnify(before / separation());
      return;
    }
    pointers.set(e.pointerId, p);
    if (!drag) return;
    const dx = p.x - drag.x,
      dy = p.y - drag.y;
    Object.assign(drag, p);
    if (Math.hypot(drag.origin.x - p.x, drag.origin.y - p.y) > 4) drag.moved = true;
    if (build) {
      if (!editor.move(drag)) {
        const scale = (overhead.right - overhead.left) / canvas.clientWidth;
        focus.x = clamp(focus.x - dx * scale, -170 * layout.extent, 170 * layout.extent);
        focus.z = clamp(focus.z - dy * scale, -110 * layout.extent, 110 * layout.extent);
      }
    } else if (view === 1) {
      const sensitivity = 3.6 / clamp(canvas.clientWidth, 440, 1200);
      look.yaw = clamp(look.yaw - dx * sensitivity, -1.94, 1.94);
      look.pitch = clamp(look.pitch + dy * sensitivity, -0.5, 0.46);
    } else if (view === 0) {
      yaw -= dx * 0.007;
      pitch = clamp(pitch + dy * 0.005, 0.026, 1.5);
    }
  };
  canvas.ondblclick = () => {
    if (!build && view === 1) ahead();
  };
  canvas.onpointercancel = (e) => {
    pointers.delete(e.pointerId);
    editor.cancel();
    if (build) editor.refresh();
    drag = null;
  };
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId);
    const op = drag;
    drag = null;
    if (!build || !op) return;
    editor.up(op);
  };
  canvas.onpointerleave = () => editor.hover(null);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      close();
      if (hidden) selectView(6);
    }
    if ($('dutyDialog').open && !e.repeat && e.key.toLowerCase() === 'm') return $('dutyDialog').close();
    if (document.querySelector('dialog[open]') || e.altKey) return;
    if (e.target.tagName === 'SELECT' && !e.ctrlKey && !e.metaKey && e.key !== '?') return;
    if (build && editor.key(e)) return;
    if (e.metaKey || e.ctrlKey) return;
    if (e.key === '?') return $('help').click();
    if (build) return;
    if (
      (e.key === 'ArrowLeft' || e.key === 'ArrowRight') &&
      e.target.tagName !== 'INPUT' &&
      !$('nextFork').hidden &&
      !hidden
    ) {
      e.preventDefault();
      if (!e.repeat) chooseFork(e.key === 'ArrowLeft' ? -1 : 1);
      return;
    }
    if (!e.repeat && e.key.toLowerCase() === 'd') $('doors').click();
    if (!e.repeat && e.key.toLowerCase() === 'a') $('pilot').click();
    if (!e.repeat && e.key.toLowerCase() === 'm') $('duty').click();
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) $('play').click();
    }
    if (e.key.toLowerCase() === 'r') $('center').click();
    if (e.key.toLowerCase() === 'h') selectView(6);
    if (/^[1-6]$/.test(e.key)) selectView(Number(e.key) - 1);
  });

  // Small steam clouds drift up from the moving chimney in world space.
  function vapourMap() {
    const img = document.createElement('canvas');
    img.width = img.height = 128;
    const ctx = img.getContext('2d'),
      rng = Serra.random(708);
    for (let i = 0; i < 192; i++) {
      const a = rng() * 6.28,
        d = rng() * 39;
      const x = 64 + d * Math.cos(a),
        y = 64 + d * Math.sin(a),
        r = 6 + rng() * 17;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, '#fefcf967');
      g.addColorStop(1, '#eef2ff00');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return new T.CanvasTexture(img);
  }
  const vapour = vapourMap();
  const clouds = Array.from({ length: 30 }, (_, index) => {
    const puff = new T.Sprite(
      new T.SpriteMaterial({ map: vapour, transparent: true, depthWrite: false, rotation: index * 2.4 })
    );
    scene.add(puff);
    puff.visible = false;
    return puff;
  });
  let nextCloud = 0,
    smokeClock = 0;
  function steam(dt) {
    const tr = trains.find((tr) => tr.model === 1);
    if (!tr) {
      for (const puff of clouds) puff.visible = false;
      return;
    }
    if (!running) {
      if (build || tr.speed === 0) for (const puff of clouds) puff.visible = false;
      return;
    }
    smokeClock += dt;
    if (tr.speed > 1 && smokeClock > 0.1 && !line(tr).tunnelAt(tr.distance)) {
      smokeClock = 0;
      const puff = clouds[nextCloud++ % clouds.length];
      puff.position.set(5.5, 4.62, 0).applyQuaternion(tr.cars[0].quaternion).add(tr.cars[0].position);
      puff.visible = true;
      puff.userData.age = 0;
    }
    for (const puff of clouds)
      if (puff.visible) {
        const age = (puff.userData.age += dt);
        puff.position.y += dt * 1.88;
        puff.position.x += dt * 0.68;
        puff.material.rotation += dt * 0.38;
        puff.scale.setScalar(0.975 + age * 1.67);
        puff.material.color.set([0xe8e3dc, 0xd8c5aa, 0x506379, 0xb3b2ab][conditions().time]);
        puff.material.opacity = 0.54 * Math.max(0, 1 - age / 2.65) ** 1.34;
        puff.visible = age < 2.65;
      }
  }
  let elapsed = 0,
    last = performance.now(),
    dirty = true;
  function invalidate() {
    dirty = true;
  }
  resize();
  sunlight();
  changeScene(store.id);
  for (const event of ['input', 'click', 'pointerup', 'wheel', 'keydown', 'resize', 'change']) {
    window.addEventListener(event, invalidate, { passive: true });
  }
  const resizeObserver = new ResizeObserver((entries) => {
    if (entries.some((entry) => entry.target === canvas)) resize();
    invalidate();
  });
  for (const el of [canvas, $('editor'), $('hud')]) resizeObserver.observe(el);
  function render(now) {
    requestAnimationFrame(render);
    const paused = $('dutyDialog').open || $('copyDialog').open;
    const dt = paused ? 0 : Math.max(0, Math.min(0.25, (now - last) / 1000)) * rates[rate];
    last = now;
    const weatherMoves = !build && view !== 5 && ['rain', 'heavy', 'snowing'].includes(conditions().weather);
    if ((!running && !dirty && !weatherMoves) || (paused && !dirty)) return;
    dirty = false;
    if (running || weatherMoves) elapsed += dt / rates[rate];
    advanceTime(running ? dt : 0);
    if (running) for (const model of world.scenery.children) model.userData.animate?.(dt);
    Serra.roads.animate(rail.gates, lines, trains, layout.assign, running ? dt : 0, false);
    if (audio) {
      motor.frequency.value = 40 + current().speed * 1.42;
      engine.gain.setTargetAtTime(running ? current().speed * 0.001 : 0, audio.currentTime, 0.12);
    }
    steam(dt);
    const cam = frameCamera();
    scene.fog = cam === overhead ? null : fog;
    scene.backgroundBlurriness = cam === overhead ? 1 : 0.056;
    const inside = !build && view === 1;
    const train = current();
    const sheltered = inside && line(train).tunnelAt(train.distance + train.seat.eye.x * line(train).sign);
    if (inside) for (const part of train.cabShell) part.layers.set(1);
    photograph(cam, view, focusDistance, sheltered ? 'clear' : conditions().weather, elapsed);
    if (inside) {
      for (const part of train.cabShell) part.layers.set(0);
      drawCab(camera, look, train, conditions().time, elapsed, conditions().weather);
    }
    meters();
    editor.draw();
    map();
    $('loading').hidden = true;
  }
  requestAnimationFrame(render);
})();
