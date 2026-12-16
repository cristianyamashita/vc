(() => {
  const { $, t, icon, toast, progress } = UI;
  const canvas = $('world');
  const loading = $('loading');
  let error = false;
  function fail(e) {
    console.error(e);
    error = true;
    loading.hidden = false;
    progress(null, 'error');
  }
  // Yield a paint before each synchronous part of scene construction.
  function stage(value, key) {
    progress(value, key);
    return new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
  }
  function launch() {
    start().catch(fail);
  }
  // WebGL cannot sample sibling file: images. Only local launches need
  // the self-contained texture bundle, before any loaders start.
  if (location.protocol === 'file:') {
    const bundle = document.createElement('script');
    bundle.setAttribute('src', './assets/local.js');
    bundle.onload = () => {
      Tokyo.T.DefaultLoadingManager.setURLModifier((url) => Tokyo.fileTextures[url] || url);
      launch();
    };
    bundle.onerror = fail;
    document.head.append(bundle);
  } else launch();
  async function start() {
    await stage(25, 'loadScene');
    const { T, clamp } = Tokyo;
    const gpu = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    gpu.shadowMap.enabled = true;
    gpu.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(64, 1, 0.095, 4100);
    const lighting = Tokyo.lighting(gpu, scene, camera);
    await stage(35, 'loading');
    const stream = Tokyo.streets(scene, lighting);
    await stage(55, 'loadTraffic');
    const trains = Tokyo.railway(scene, lighting);
    const sound = Tokyo.audio();
    const life = Tokyo.life(scene, lighting, sound, savePosition),
      p = life.player,
      drone = life.drone;
    let first = false,
      drag = null,
      clock = 0,
      stationArrival = 0,
      last = performance.now(),
      lastMap = -1,
      holdLook = 0,
      edge = false;
    await stage(70, 'loadMap');
    const map = Tokyo.map(life, travel, stream, () => first);
    const keys = new Set(),
      pressed = (...codes) => Number(codes.some((c) => keys.has(c)));
    function resize() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      gpu.setPixelRatio(Math.min(devicePixelRatio, 1.5, Math.sqrt(1800000 / (w * h))));
      gpu.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w / h < 1 ? 76 : 64;
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(canvas);
    resize();
    const formatTime = (m) => [Math.floor(m / 60), m % 60].map((v) => String(v).padStart(2, '0')).join(':');
    function climate() {
      const m = Number($('hour').value),
        weather = $('weather').value;
      $('time').value = formatTime(m);
      $('hour').setAttribute('aria-valuetext', $('time').value);
      $('weather-icon').innerHTML = icon(weather);
      lighting.update(m / 60, weather);
    }
    $('hour').oninput = $('weather').onchange = climate;
    const initialHour = new URLSearchParams(location.search).get('hour');
    if (/^([01]?\d|2[0-3])$/.test(initialHour)) $('hour').value = Number(initialHour) * 60;
    climate();
    let pendingTravel,
      starting = true;
    function travel(place) {
      if (drone.active) endFlight();
      keys.clear();
      drag = null;
      if ($('repair').open) $('repair').close();
      if ($('garage').open) $('garage').close();
      map.navigate();
      // Commit a jump synchronously so a key pressed right after a map
      // click always acts on the destination. Only gate its first draw.
      const pending = (pendingTravel = stream.prepare(place));
      if (pending) {
        if (!starting) progress(null, 'loading');
        loading.hidden = false;
        pending.then(() => {
          if (pendingTravel === pending) pendingTravel = null;
        });
      }
      if (place.firstPerson !== undefined && place.firstPerson !== first) view();
      if (place.key === 'ryogoku') stationArrival = clock;
      // Travel can move the player, but cannot clear an active pursuit.
      life.reset(life.pursuit.wanted ? { ...place, wanted: life.pursuit.wanted } : place);
      sound.reset(life);
      stream(p);
      map.draw();
      // Refresh the mission and vehicle indicators on the first frame after a jump.
      lastMap = -1;
      holdLook = 0;
      last = performance.now();
      canvas.focus({ preventScroll: true });
    }
    const idle = () =>
      $('guide').open || $('atlas').open || $('share-dialog').open || $('repair').open || $('garage').open || document.hidden;
    const openGarage = Tokyo.garage(life, hud);
    const openWorkshop = UI.workshop(life, () => {
      savePosition();
      hud();
    });
    const custody = $('custody');
    const main = canvas.parentElement;
    const toolbar = document.querySelector('header');
    let hours, releaseTime;
    function showArrest(scene) {
      if (custody.hidden) {
        keys.clear();
        drag = null;
        if (drone.active) endFlight();
        toolbar.inert = true;
        main.classList.add('detained');
        custody.hidden = false;
        const before = Number($('hour').value);
        // Preserve the game's overnight release window, including midnight.
        hours = 5;
        releaseTime = (before + 60 * hours) % 1440;
        while (releaseTime >= 240 && releaseTime < 1200) {
          hours++;
          releaseTime += 60;
        }
        $('custody-time').textContent = $('time').value + ' → ' + formatTime(releaseTime);
      }
      custody.style.setProperty('--fade', Tokyo.smoothstep(scene.age, scene.duration - 1, scene.duration));
    }
    function release() {
      toolbar.inert = false;
      main.classList.remove('detained');
      custody.hidden = true;
      $('hour').value = releaseTime;
      climate();
      travel(map.policeStation);
      canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 850, easing: 'ease-out' });
      toast('caught', hours);
      hud();
      savePosition();
    }
    function action() {
      if (drone.active) return;
      if (!life.enterExit() && p.car) toast(life.fares.busy ? life.fares.phase : 'noExit');
      hud();
      canvas.focus();
    }
    function cameraLabel() {
      const onboard = drone.active ? drone.first : first;
      const el = $('camera').querySelector('span');
      el.dataset.t = onboard ? 'first' : 'third';
      el.textContent = t(el.dataset.t);
      $('camera').setAttribute('aria-pressed', String(onboard));
    }
    function view() {
      if (drone.active) drone.first = !drone.first;
      else {
        first = !first;
        if (!first || p.car) p.pitch = 0;
      }
      cameraLabel();
    }
    function flightControls() {
      keys.clear();
      drag = null;
      holdLook = 0;
      canvas.style.cursor = '';
      for (const id of ['drone', 'share', 'goal']) $(id).hidden = drone.active;
      $('flight').hidden = !drone.active;
      $('flight-controls').hidden = !drone.active || drone.returning;
      $('drone-home').disabled = drone.returning;
      $('drone-home').querySelector('span').textContent = drone.returning ? t('returning') : 'Home';
      for (const [i, button] of [...$('touch').children].entries()) {
        button.dataset.key = drone.active
          ? ['KeyA', 'KeyD', 'KeyS', 'KeyW'][i]
          : ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'][i];
      }
      cameraLabel();
      canvas.focus({ preventScroll: true });
    }
    function endFlight() {
      if (drone.active) drone.store();
      flightControls();
      hud();
    }
    function launchDrone() {
      if (idle() || drone.active || pendingTravel) return;
      if (p.car) return toast('droneFoot');
      $('status').hidden = true;
      drone.launch();
      flightControls();
      hud();
    }
    function recall() {
      if (!drone.active || drone.returning) return;
      drone.home();
      flightControls();
    }
    $('drone').onclick = launchDrone;
    $('drone-home').onclick = recall;
    $('nadir').onclick = () => {
      drone.pitch = drone.pitch < -1.56 ? 0 : -Math.PI / 2;
      canvas.focus();
    };
    function driveMode(slow) {
      if (!p.car || Tokyo.twoWheels(p.car)) return;
      if (slow) life.pilot.hacked = false;
      p.slow = slow;
      hud();
      canvas.focus();
    }
    $('slow').onclick = () => driveMode(true);
    $('fast').onclick = () => driveMode(false);
    $('horn').onclick = () => {
      if (p.car && !idle()) sound.honk();
      canvas.focus({ preventScroll: true });
    };
    function ramp() {
      if (!p.car || p.car.type === 'bicycle' || life.fares.busy || drone.active) return;
      if (p.express) Tokyo.express.toggle(p);
      else {
        const r = Tokyo.express.gate(p);
        if (!r) return;
        life.pilot.cancel();
        Object.assign(p, Tokyo.express.pose(r), { view: r.segs[0].angle });
      }
      hud();
      canvas.focus();
    }
    $('ramp').onclick = ramp;
    $('hacked').onclick = () => {
      life.pilot.hacked = !life.pilot.hacked;
      hud();
      canvas.focus();
    };
    $('pilot').onclick = () => {
      if (life.pilot.active) {
        life.pilot.cancel('manual');
        hud();
        canvas.focus();
      } else map.open();
    };
    $('action').onclick = action;
    $('camera').onclick = view;
    $('share').onclick = () => UI.copyLink(Tokyo.position.link(life, first));
    $('share').disabled = false;
    for (const id of ['weather', 'lang-switcher', 'hour'])
      $(id).addEventListener('change', () => canvas.focus({ preventScroll: true }));
    for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', () => canvas.focus());
    const moves = [
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'ShiftLeft',
      'ShiftRight',
      'Space',
      'KeyQ',
      'KeyE',
    ];
    addEventListener('keydown', (e) => {
      if (life.pursuit.arrest) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target === $('query') || e.target === $('place-name')) {
        if (e.isComposing) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          $('atlas').close();
        }
        return;
      }
      if (e.key === '?' && !e.repeat) {
        if ($('guide').open) $('guide').close();
        else if (!idle()) $('guide').showModal();
        return;
      }
      if (e.code === 'KeyM' && $('atlas').open && !e.repeat) {
        $('atlas').close();
        return;
      }
      if (idle()) return;
      if (e.code === 'Space' && e.target.matches('#condition, #garage-open, #horn')) return;
      if (e.target.matches('select,input') && e.code.startsWith('Arrow')) return;
      if (moves.includes(e.code)) {
        e.preventDefault();
        if (life.pilot.active && !['ShiftLeft', 'ShiftRight'].includes(e.code)) life.pilot.cancel('manual');
        keys.add(e.code);
        return;
      }
      if (e.repeat) return;
      if (e.code === 'KeyG') openGarage();
      if (e.code === 'KeyV') sound.toggle();
      if (e.code === 'KeyH' && p.car) sound.honk();
      if (e.code === 'KeyB') launchDrone();
      if (drone.active && ['Home', 'KeyH'].includes(e.code)) {
        e.preventDefault();
        recall();
      }
      if (e.code === 'KeyF') action();
      if (e.code === 'KeyX') ramp();
      if (e.code === 'Digit1' || e.code === 'Numpad1') driveMode(true);
      if (e.code === 'Digit2' || e.code === 'Numpad2') driveMode(false);
      if (e.code === 'KeyC') view();
      if (e.code === 'KeyM') map.open();
      if (e.code === 'KeyR') travel(map.home);
    });
    addEventListener('keyup', (e) => keys.delete(e.code));
    addEventListener('blur', () => {
      keys.clear();
      drag = null;
    });
    const pointer = new T.Raycaster();
    function pick(e) {
      if (drone.active) return;
      const box = canvas.getBoundingClientRect();
      pointer.setFromCamera(
        { x: ((e.clientX - box.left) / box.width) * 2 - 1, y: 1 - ((e.clientY - box.top) / box.height) * 2 },
        camera,
      );
      const car = p.car;
      if (
        car?.g.visible && car.type !== 'bicycle' &&
        pointer.intersectObject(car.g).some(({ object }) => {
          if (!object.isMesh) return false;
          for (let node = object; node; node = node.parent) if (!node.visible) return false;
          return true;
        })
      )
        return car;
      return Tokyo.shopAt(pointer);
    }
    canvas.onpointerdown = (e) => {
      canvas.focus();
      canvas.style.cursor = '';
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, travel: 0 };
    };
    canvas.onpointermove = (e) => {
      if (!drag && e.pointerType === 'mouse') canvas.style.cursor = pick(e) ? 'pointer' : '';
      if (!drag || drag.id !== e.pointerId) return;
      drag.travel += Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
      if (drone.returning) return;
      const aim = drone.active ? drone : p;
      aim.view += (e.clientX - drag.x) * 0.005;
      aim.pitch = clamp(aim.pitch + (drag.y - e.clientY) * 0.004, drone.active ? -Math.PI / 2 : -0.91, 1.42);
      drag.x = e.clientX;
      drag.y = e.clientY;
      holdLook = clock + 1.6;
    };
    canvas.onpointerup = (e) => {
      if (drag?.id !== e.pointerId || drag.travel > 6 || e.button !== 0 || idle()) return;
      const item = pick(e);
      if (item && item === p.car) openWorkshop();
      else if (item) map.inspect(item);
    };
    canvas.onlostpointercapture = () => (drag = null);
    for (const button of document.querySelectorAll('[data-key]')) {
      button.onpointerdown = (e) => {
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        keys.add(button.dataset.key);
      };
      button.onlostpointercapture = () => keys.delete(button.dataset.key);
    }
    function hud() {
      const action = !drone.active && life.interaction();
      if (drone.active) {
        $('altitude').textContent = drone.y.toFixed(1) + ' m';
        $('range').textContent = Math.round(Tokyo.distance(drone, p)) + ' m';
        $('nadir').setAttribute('aria-pressed', String(drone.pitch < -1.56));
      }
      $('action').classList.toggle('riding', (action === 'dismount' || action === 'parkBicycle') && first);
      $('action').hidden = !action;
      if (action) {
        $('action').querySelector('span').textContent = t(action);
        const symbol = action === 'rideBicycle' || action === 'parkBicycle' ? 'bicycle'
          : action === 'rideScooter' || action === 'dismount' ? 'courier' : 'car';
        const glyph = $('action').querySelector('i');
        if (glyph.dataset.icon !== symbol) {
          glyph.dataset.icon = symbol;
          glyph.innerHTML = icon(symbol);
        }
      }
      $('speed').hidden = !p.car;
      $('speed').querySelector('b').textContent = Math.round(Math.abs(p.speed) * 3.6);
      if (p.car) {
        $('speed-unit').textContent = Tokyo.twoWheels(p.car)
          ? 'km/h'
          : '/ ' + Math.round(Tokyo.carLimit(p.car, p.slow) * 3.6) + ' km/h';
      }
      const { fares, pursuit } = life;
      $('action').disabled = fares.busy;
      $('dashboard').hidden = !p.car && !pursuit.wanted;
      const cycling = p.car?.type === 'bicycle';
      $('condition').hidden = !p.car || cycling;
      const delivery = fares.phase === 'deliver';
      const food = fares.phase === 'collect' || fares.phase === 'serve';
      const detour = map.manualRoute || (life.pilot.active && life.pilot.destination !== fares.target);
      $('reward').hidden = detour || (!delivery && !food);
      if (delivery || food) $('reward').querySelector('b').textContent = Tokyo.yen(fares.fare);
      const wallet = $('wallet');
      const parent = $('dashboard').hidden ? canvas.parentElement : $('dashboard');
      if (wallet.parentElement !== parent) {
        parent.insertBefore(wallet, parent === $('dashboard') ? $('reward') : $('dashboard'));
      }
      $('cash').hidden = fares.balance < 0;
      $('debt').hidden = fares.balance >= 0;
      if (fares.balance < 0) $('debt').querySelector('b').textContent = Tokyo.yen(-fares.balance);
      else $('cash').textContent = fares.amount;
      $('garage-open').hidden = p.car?.type !== 'scooter';
      const road = p.express && Tokyo.express.tracks[p.express.id];
      const exit = road && Tokyo.express.exitFor(p.express);
      const entry = !road && p.car && !cycling && Tokyo.express.gate(p);
      $('ramp').hidden = drone.active || !(entry || (exit && !exit.extra && road !== exit));
      if (!$('ramp').hidden) {
        $('ramp').setAttribute('aria-pressed', String(!!p.express?.take));
        $('ramp').querySelector('span').textContent = entry
          ? t('enterRamp') + ' ' + Tokyo.express.label(entry.road.name)
          : t(p.express.take ? 'stayRamp' : 'exitRamp') + ' ' + Tokyo.express.label(exit.name);
      }
      $('drive-modes').hidden = !p.car || Tokyo.twoWheels(p.car);
      $('hacked').hidden = $('pilot').hidden = !Tokyo.isTesla(p.car);
      $('hacked').setAttribute('aria-pressed', String(life.pilot.hacked));
      if (!$('drive-modes').hidden) {
        $('slow').setAttribute('aria-pressed', String(!!p.slow));
        $('fast').setAttribute('aria-pressed', String(!p.slow));
        if (!$('pilot').hidden) {
          $('pilot').setAttribute('aria-pressed', String(life.pilot.active));
          $('pilot').querySelector('span').textContent = t(life.pilot.active ? 'disablePilot' : 'choosePilot');
        }
      }
      if (p.car || pursuit.wanted) {
        const mode = pursuit.wanted
          ? 'fugitive'
          : cycling ? 'bicycle'
          : p.car?.type === 'scooter'
            ? 'courier'
            : p.car?.type === 'taxi'
              ? 'taxi'
              : 'fugitive';
        const panel = $('dashboard');
        if (panel.dataset.mode !== mode) {
          panel.dataset.mode = mode;
          $('mode-icon').innerHTML = icon(mode);
        }
        $('mode').textContent = Tokyo.carTune[p.car?.type]?.name || t(mode);
        $('garage-open').querySelector('span').textContent = p.car?.spec?.name || t('garage');
        $('score').hidden = mode !== 'fugitive';
        if (mode === 'fugitive') $('score').textContent = '★'.repeat(pursuit.wanted) + '☆'.repeat(3 - pursuit.wanted);
        if (p.car && !cycling) {
          const health = Tokyo.damage.health(p.car);
          $('health').value = health;
          $('percent').textContent = health + '%';
          $('condition').setAttribute(
            'aria-label',
            t('workshop') +
              ' · ' +
              t(UI.vehicleText(p.car, 'Condition', 'condition')) +
              ' ' +
              health +
              '%',
          );
        }
        let mission = mode === 'bicycle' ? t('pedal') : mode !== 'fugitive' ? fares.hint : pursuit.hint;
        if (delivery && !pursuit.wanted) mission = t('parkCar');
        if (detour && !pursuit.wanted) mission = t(map.manualRoute ? 'manual' : 'traceAuto');
        $('mission').textContent = road ? Tokyo.express.label((road.road || road).name) : mission;
      }
      const focus = drone.active ? drone : p;
      const nearEdge = !focus.express && !Tokyo.inBounds(focus, 4);
      if (nearEdge && !edge) toast('edge');
      edge = nearEdge;
      map.draw();
    }
    function frame(now) {
      if (error) return;
      const dt = clamp((now - last) / 1000, 0.001, 0.1);
      last = now;
      requestAnimationFrame(frame);
      if (pendingTravel) return;
      const paused = idle();
      sound.pause(paused);
      if (paused) {
        keys.clear();
        return;
      }
      clock += dt;
      if (drone.active) {
        drone.step(dt, pressed);
        if (!drone.active) {
          endFlight();
          toast('stored');
        }
      }
      const side = pressed('KeyD') - pressed('KeyA');
      const input = {
        drive: pressed('KeyW', 'ArrowUp') - pressed('KeyS', 'ArrowDown'),
        brakeTurn: pressed('KeyS', 'ArrowDown'),
        turn: clamp(pressed('ArrowRight') - pressed('ArrowLeft') + (p.car ? side : 0), -1, 1),
        strafe: p.car ? 0 : side,
        run: pressed('ShiftLeft', 'ShiftRight'),
        brake: pressed('Space') || (pressed('KeyW', 'ArrowUp') && pressed('KeyS', 'ArrowDown')),
        looking: drag || clock < holdLook,
        drift: p.car && !Tokyo.twoWheels(p.car) ? pressed('KeyE') - pressed('KeyQ') : 0,
        look: !p.car || Tokyo.twoWheels(p.car) ? pressed('KeyE') - pressed('KeyQ') : 0,
      };
      const phase = life.fares.phase;
      const count = Math.ceil(dt * 60);
      for (let i = 0; i < count && !p.caught; i++) life.step(dt / count, clock, input);
      if (life.pursuit.arrest) showArrest(life.pursuit.arrest);
      else if (p.caught) release();
      const focus = drone.active ? drone : p;
      stream(focus);
      Tokyo.signals.refresh(clock);
      const train = trains(clock - stationArrival, focus);
      sound.update(life, lighting.uniforms, train, first, clock);
      life.follow(camera, first, clock);
      lighting.render(clock, life);
      if (!life.pursuit.arrest && (phase !== life.fares.phase || clock - lastMap > 0.07)) {
        hud();
        lastMap = clock;
      }
      if (starting) {
        starting = false;
        progress(100);
      } else if (!loading.hidden) loading.hidden = true;
    }
    await stage(80, 'loadArea');
    travel(Tokyo.position.load(life, stream) || map.start);
    if (pendingTravel) await pendingTravel;
    await stage(92, 'loadFrame');
    function savePosition() {
      if (error) return;
      Tokyo.position.save(life, first);
    }
    addEventListener('pagehide', savePosition);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) savePosition();
    });
    // Start inside a frame so 100% paints before the overlay disappears.
    frame(await new Promise(requestAnimationFrame));
  }
})();
