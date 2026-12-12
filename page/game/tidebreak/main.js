(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const paths = {
    volume: 'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
    mute: 'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
    full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
    exitFull: 'M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6',
    sun: 'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0 M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
    moon: 'M20 15A9 9 0 0 1 9 3a9.2 9.2 0 1 0 11 12z',
    play: 'M6 4l14 8L6 20z',
    go: 'M5 5l6 7-6 7m8-14 6 7-6 7',
    pause: 'M7 5h3v14H7zm7 0h3v14h-3z',
    pad: 'M7 5h10q3 0 4 6l1 6q-1 4-5 0l-2-2H9l-2 2q-4 4-5 0l1-6q1-6 4-6z M6 10h4m-2-2v4m7-1h.2m2-2h.2',
    cup: 'M6 3h12v6a6 6 0 0 1-12 0z M6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v5m-4 1h8',
    close: 'M5 5l14 14M5 19 19 5',
    down: 'M5 5l7 6 7-6M5 13l7 6 7-6',
    view: 'M1.5 12Q12-5 22.5 12 12 29 1.5 12z M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    aim: 'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0 M12 1v6m0 10v6M1 12h6m10 0h6',
    heart: 'M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5z',
    shield: 'M12 2 3 6v5q0 7 9 11 9-4 9-11V6z',
    dash: 'M3 6h9l-4 6h8l-4 6m1-12h8l-4 6h5M2 12h3m-4 6h7',
    wave: 'M2 17q4 3 7 0t7 0q3 2 6 0M2 13Q9-3 18 7q2 3 0 5-3 2-5-1-3 4-7 4',
    beam: 'M3 21 18 6M3 15l9-9M9 21l9-9M17 2l5 5M21 3l-3 3',
    chain: 'M13 2 4 14h7l-1 8 10-13h-8z',
    power: 'M4 14 12 6l8 8M4 21l8-8 8 8',
    shell: 'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM12 7v10m-4-5h8',
  };
  function icon(el, key) {
    if (el.dataset.drawn === key) return;
    el.dataset.drawn = key;
    el.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
      paths[key] +
      '"/></svg>';
  }
  document.querySelectorAll('[data-icon]').forEach((el) => icon(el, el.dataset.icon));
  for (let i = 0; i < 64; i++) {
    const bubble = document.createElement('i');
    const d = 1 + Math.random() * 2;
    bubble.style.cssText =
      'left:' +
      Math.random() * 100 +
      '%;bottom:' +
      Math.random() * 80 +
      '%;width:' +
      d +
      'px;height:' +
      d +
      'px;animation-duration:' +
      (8 + Math.random() * 10) +
      's;animation-delay:' +
      -Math.random() * 16 +
      's';
    $('motes').append(bubble);
  }

  const storeKey = 'vc.tidebreak.v1';
  const read = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  let preferences = {};
  try {
    preferences = JSON.parse(read(storeKey)) || {};
  } catch {}
  let checkpoint = Dive.valid(preferences.checkpoint) ? preferences.checkpoint : null;
  let best = Number.isSafeInteger(preferences.best) ? preferences.best : 0;
  let muted = preferences.muted === true;
  let lang = read('app_lang') || navigator.language.slice(0, 2);
  if (!Object.hasOwn(tideText, lang)) lang = 'en';
  let light = read('app_theme') === 'light';
  const t = (key) => tideText[lang][key];
  const digits = (n) => String(n).padStart(6, '0');
  const gamePanel = $('panel'),
    help = $('helpBox'),
    sea = $('sea');
  let ocean,
    game,
    first = false,
    running = false,
    loading = false,
    timer,
    previous;
  let canStore = true;
  function message(key, duration = 1500) {
    clearTimeout(timer);
    $('message').textContent = t(key);
    $('message').hidden = false;
    timer = setTimeout(() => ($('message').hidden = true), duration);
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      if (canStore) message('storage', 4000);
      canStore = false;
    }
  }
  function save() {
    if (game) best = Math.max(best, game.score);
    write(storeKey, JSON.stringify({ checkpoint, best, muted }));
  }
  function menuLabels() {
    $('best').textContent = digits(best);
    $('continue').hidden = !checkpoint;
    $('start').classList.toggle('primary', !checkpoint);
    if (checkpoint) $('continue').querySelector('b').textContent = Dive.levels[checkpoint.index].depth + ' m';
  }
  function translate() {
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    $('lang-switcher').value = lang;
    icon($('theme-switcher'), light ? 'moon' : 'sun');
    icon($('sound'), muted ? 'mute' : 'volume');
    $('sound').dataset.label = muted ? 'unmute' : 'mute';
    $('full').dataset.label = document.fullscreenElement ? 'exitFull' : 'full';
    icon($('full'), $('full').dataset.label);
    document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));
    document.querySelectorAll('[data-label]').forEach((el) => {
      el.title = t(el.dataset.label);
      el.setAttribute('aria-label', el.title);
    });
    menuLabels();
    if (game) hud();
  }
  $('lang-switcher').onchange = (e) => {
    lang = e.target.value;
    write('app_lang', lang);
    translate();
    e.target.blur();
  };
  $('theme-switcher').onclick = () => {
    light = !light;
    write('app_theme', light ? 'light' : 'dark');
    translate();
  };
  $('full').hidden = !document.fullscreenEnabled;
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      $('full').hidden = true;
    }
  };
  document.addEventListener('fullscreenchange', translate);

  let audio;
  function unlock() {
    if (muted || !window.AudioContext) return;
    if (!audio) audio = new AudioContext();
    if (audio.state === 'suspended') audio.resume();
  }
  const tones = {
    warning: [300, 620, 0.45, 0.075],
    ray: [825, 240, 0.085, 0.035],
    arc: [340, 1300, 0.15, 0.035],
    orb: [210, 85, 0.27, 0.05],
    hurt: [140, 42, 0.19, 0.09],
    dash: [125, 560, 0.22, 0.06],
    wave: [78, 740, 0.44, 0.09],
    swap: [620, 950, 0.09, 0.045],
    pop: [165, 31, 0.23, 0.12],
    heal: [524, 1048, 0.29, 0.06],
    clear: [440, 880, 0.54, 0.08],
    start: [980, 980, 0.84, 0.052],
  };
  function sound(key) {
    if (!audio || muted) return;
    const [from, to, duration, volume] = tones[key],
      now = audio.currentTime;
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.type = ['pop', 'hurt', 'arc'].includes(key) ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(now + duration);
  }
  $('sound').onclick = () => {
    muted = !muted;
    if (muted) audio?.suspend();
    else {
      unlock();
      sound('swap');
    }
    save();
    translate();
  };

  const keys = new Set();
  let press = {},
    mouse = null,
    fireId = null,
    aimId = null,
    autoId = null,
    stickId = null,
    turn = 0,
    stickX = 0,
    stickZ = 0;
  function resetInput() {
    keys.clear();
    press = {};
    mouse = null;
    turn = stickX = stickZ = 0;
    fireId = aimId = autoId = stickId = null;
    $('stick').firstElementChild.style.transform = '';
  }
  function input() {
    const held = (...codes) => Number(codes.some((c) => keys.has(c)));
    const x = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft') + stickX;
    const z = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp') + stickZ;
    const angle = !first && mouse ? ocean.aim(mouse.x, mouse.y, game.pilot) : null;
    const state = {
      ...press,
      x,
      z,
      angle,
      first,
      turn,
      fire: fireId !== null,
      auto: keys.has('KeyF') || autoId !== null,
    };
    press = {};
    turn = 0;
    return state;
  }
  function pointer(e) {
    const rect = sea.getBoundingClientRect();
    const pos = { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height };
    if (first && mouse && aimId === e.pointerId) turn += (pos.x - mouse.x) * 5;
    mouse = pos;
  }
  sea.onpointerdown = (e) => {
    if (!running || e.button !== 0 || aimId !== null) return;
    sea.setPointerCapture(e.pointerId);
    mouse = null;
    pointer(e);
    aimId = fireId = e.pointerId;
  };
  sea.onpointermove = (e) => {
    if (running && (aimId === e.pointerId || (e.pointerType === 'mouse' && !first))) pointer(e);
  };
  sea.onlostpointercapture = (e) => {
    if (aimId === e.pointerId) aimId = fireId = null;
  };
  sea.oncontextmenu = (e) => e.preventDefault();
  $('fire').onpointerdown = (e) => {
    if (!running) return;
    $('fire').setPointerCapture(e.pointerId);
    autoId = e.pointerId;
  };
  $('fire').onlostpointercapture = () => (autoId = null);
  function stick(e) {
    if (e.pointerId !== stickId) return;
    const r = $('stick').getBoundingClientRect();
    const dx = e.clientX - r.left - r.width / 2,
      dz = e.clientY - r.top - r.height / 2;
    const size = r.width * 0.32,
      ratio = Math.max(size, Math.hypot(dx, dz));
    stickX = dx / ratio;
    stickZ = dz / ratio;
    $('stick').firstElementChild.style.transform = 'translate(' + stickX * size + 'px,' + stickZ * size + 'px)';
  }
  $('stick').onpointerdown = (e) => {
    if (!running) return;
    $('stick').setPointerCapture(e.pointerId);
    stickId = e.pointerId;
    stick(e);
  };
  $('stick').onpointermove = stick;
  $('stick').onlostpointercapture = () => {
    stickId = null;
    stickX = stickZ = 0;
    $('stick').firstElementChild.style.transform = '';
  };
  for (const [id, action] of [
    ['switch', 'swap'],
    ['dash', 'dash'],
    ['wave', 'wave'],
  ]) {
    $(id).onclick = () => {
      if (running) press[action] = true;
    };
  }
  function view() {
    if (!running) return;
    first = !first;
    mouse = null;
    $('target').hidden = !first;
    message(first ? 'first' : 'above', 950);
  }
  $('view').onclick = view;
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.target.tagName === 'SELECT') return;
    if (e.key === '?' && !e.repeat) {
      e.preventDefault();
      if (help.open) closeHelp();
      else if (!gamePanel.open) openHelp();
      return;
    }
    if (help.open || gamePanel.open) return;
    if (e.code === 'KeyM' && !e.repeat) {
      $('sound').click();
      return;
    }
    if (!running) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      pause();
    }
    if (e.code === 'KeyV') view();
    if (e.code === 'Space') press.dash = true;
    if (e.code === 'KeyQ') press.swap = true;
    if (e.code === 'KeyE') press.wave = true;
  });
  document.addEventListener('keyup', (e) => keys.delete(e.code));

  const radar = $('radar').getContext('2d');
  function map() {
    radar.setTransform(10, 0, 0, 10, 140, 92);
    radar.clearRect(-14, -10, 28, 20);
    radar.strokeStyle = '#7db7c3';
    radar.lineWidth = 0.19;
    radar.strokeRect(-12, -8, 24, 16);
    radar.fillStyle = '#58717e';
    for (const b of game.boxes) radar.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
    for (const e of game.enemies) {
      radar.fillStyle = '#ff6656';
      radar.beginPath();
      radar.arc(e.x, e.z, e.radius * 0.98, 0, Math.PI * 2);
      radar.fill();
    }
    if (!game.enemies.length && !game.countdown) {
      radar.strokeStyle = '#ffdc33';
      radar.lineWidth = 0.42;
      radar.beginPath();
      radar.arc(game.pad.x, game.pad.z, 1.55, 0, Math.PI * 2);
      radar.stroke();
    }
    const p = game.pilot;
    radar.translate(p.x, p.z);
    radar.rotate(p.angle);
    radar.fillStyle = '#46ffec';
    radar.beginPath();
    radar.moveTo(0, -1.53);
    radar.lineTo(1.11, 1);
    radar.lineTo(0, 0.56);
    radar.lineTo(-1.11, 1);
    radar.fill();
  }
  function label(el, value) {
    if (el.textContent !== value) el.textContent = value;
  }
  function bar(id, n, max) {
    const meter = $(id);
    meter.style.width = (n / max) * 100 + '%';
    label(meter.parentElement.nextElementSibling, String(Math.ceil(n)));
  }
  function hud() {
    const g = game,
      p = g.pilot;
    label($('sector'), g.level.depth + ' m');
    label($('location'), t(g.level.name) + ' · ' + (g.index + 1) + '/7');
    label($('score'), digits(g.score));
    const n = g.enemies.length;
    const round = g.level.reinforcements ? t('round') + ' ' + g.round + '/2 · ' : '';
    const danger = g.vent && Math.hypot(p.x - g.vent.x, p.z - g.vent.z) < 1.9;
    $('goal').classList.toggle('danger', !!danger);
    label(
      $('goal'),
      danger
        ? t('danger') + ' ' + g.vent.wait.toFixed(1) + ' s'
        : g.countdown
          ? t('incoming') + ' ' + g.countdown.toFixed(1) + ' s'
          : n
            ? round + t('enemies') + ' × ' + n
            : g.charge
              ? t('hold') + ' ' + Math.min(100, Math.round((g.charge / 1.15) * 100)) + '%'
              : t('enter')
    );
    $('damage').style.opacity = Math.max(0, (p.hurt - 4.12) * 2.56);
    bar('life', p.hp, 100);
    bar('armor', p.shield, p.maxShield);
    const mode = p.mode ? 'chain' : 'beam';
    icon($('switch').querySelector('i'), mode);
    label($('switch').querySelector('span'), t(mode));
    $('switch').title = t('switch');
    for (const action of ['dash', 'wave']) {
      const el = $(action);
      el.disabled = p[action] > 0;
      el.title = t(action);
      label(el.querySelector('span'), p[action] ? p[action].toFixed(1) + ' s' : t(action));
    }
    const boss = g.enemies.find((e) => e.type === 'b');
    $('boss').hidden = !boss;
    if (boss) $('boss').querySelector('.track div').style.width = (boss.hp / boss.max) * 100 + '%';
    $('beacon').hidden = !!n || !!g.countdown || g.index === 6;
    if (!$('beacon').hidden) {
      const b = ocean.beacon(g, first);
      $('beacon').style.left = b.x * 100 + '%';
      $('beacon').style.top = b.y * 100 + '%';
      $('beacon').querySelector('i').style.transform =
        'rotate(' + (first && Math.abs(b.angle) > 0.74 ? (b.angle > 0 ? -90 : 90) : 0) + 'deg)';
      label(
        $('beacon').querySelector('span'),
        g.charge ? Math.min(100, Math.ceil((g.charge / 1.15) * 100)) + '%' : ''
      );
    }
    map();
  }

  let animation, escapeAction;
  function halt() {
    running = false;
    cancelAnimationFrame(animation);
    resetInput();
  }
  function frame(now) {
    if (!running) return;
    let elapsed = Math.min(0.1, (now - previous) / 1000);
    previous = now;
    while (elapsed > 0) {
      const dt = Math.min(1 / 60, elapsed);
      Dive.step(game, input(), dt);
      elapsed -= dt;
    }
    ocean.draw(game, first);
    hud();
    for (const key of new Set(game.sounds)) sound(key);
    game.sounds.length = 0;
    if (game.state !== 'play') result();
    else animation = requestAnimationFrame(frame);
  }
  function resume() {
    if (!game || running || help.open || gamePanel.open) return;
    sea.focus({ preventScroll: true });
    previous = performance.now();
    running = true;
    animation = requestAnimationFrame(frame);
  }
  function showMission(active) {
    document.body.classList.toggle('inGame', active);
    $('menu').hidden = active;
    for (const key of ['mission', 'pause', 'view']) $(key).hidden = !active;
    $('target').hidden = !first;
  }
  function home() {
    halt();
    save();
    game = null;
    first = false;
    showMission(false);
    menuLabels();
    $('message').hidden = true;
  }
  function panel(title, symbol, description, options, onEscape) {
    halt();
    icon(gamePanel.querySelector('i'), symbol);
    gamePanel.querySelector('h2').textContent = t(title);
    gamePanel.querySelector('p').textContent = description;
    const list = gamePanel.querySelector('.options');
    list.replaceChildren();
    for (const [key, action, art] of options) {
      const button = document.createElement('button');
      button.dataset.action = key;
      if (art) {
        button.className = 'upgrade';
        const i = document.createElement('i');
        icon(i, art);
        const info = document.createElement('small');
        info.textContent = t(key + 'Info');
        button.append(i, t(key), info);
      } else {
        if (!list.children.length) button.className = 'primary';
        button.textContent = t(key);
      }
      button.onclick = () => {
        gamePanel.close();
        action();
      };
      list.append(button);
    }
    escapeAction = onEscape;
    gamePanel.showModal();
  }
  gamePanel.oncancel = (e) => {
    e.preventDefault();
    if (escapeAction) {
      gamePanel.close();
      escapeAction();
    }
  };
  function pause() {
    if (!running) return;
    save();
    panel(
      'paused',
      'pause',
      canStore ? t('saved') : t('storage'),
      [
        ['resume', resume],
        ['help', () => openHelp(true)],
        ['menu', home],
      ],
      resume
    );
  }
  $('pause').onclick = pause;
  let returnToPause = false;
  function openHelp(fromPause = false) {
    if (loading) return;
    returnToPause = fromPause;
    halt();
    help.showModal();
  }
  function closeHelp() {
    help.close();
    if (!game) return;
    resume();
    if (returnToPause) pause();
  }
  help.oncancel = (e) => {
    e.preventDefault();
    closeHelp();
  };
  help.querySelectorAll('[data-close]').forEach((el) => (el.onclick = closeHelp));
  $('guide').onclick = $('help').onclick = () => openHelp();
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  window.addEventListener('pagehide', () => {
    if (game) save();
  });
  function result() {
    halt();
    const state = game.state;
    if (state === 'won') checkpoint = null;
    save();
    const stats = t('score') + ' ' + digits(game.score) + '   ·   ' + t('best') + ' ' + digits(best);
    if (state === 'lost')
      panel(
        'lost',
        'heart',
        stats,
        [
          ['retry', () => start(checkpoint)],
          ['menu', home],
        ],
        home
      );
    else if (state === 'won')
      panel(
        'won',
        'cup',
        stats,
        [
          ['start', () => start(Dive.initial())],
          ['menu', home],
        ],
        home
      );
    else {
      const levelUp = [0, 2, 4].includes(game.index);
      const next = (upgrade) => start(Dive.advance(game, upgrade));
      const options = levelUp
        ? Dive.upgrades.map((key, i) => [key, () => next(i), i === 2 ? 'wave' : key])
        : [['next', () => next()]];
      panel('complete', 'down', levelUp ? t('upgrade') : stats, options);
    }
  }
  const engine = import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js').catch(() => null);
  async function start(savePoint) {
    if (loading) return;
    loading = true;
    unlock();
    sound('start');
    if (!ocean) {
      $('start').disabled = $('continue').disabled = true;
      message('loading', 8500);
      const three = await Promise.race([engine, new Promise((resolve) => setTimeout(resolve, 8000))]);
      $('start').disabled = $('continue').disabled = false;
      try {
        if (!three) throw new Error('Three.js unavailable');
        ocean = createOcean(sea, three, await oceanSurfaces);
      } catch (error) {
        console.error(error);
        loading = false;
        $('message').hidden = true;
        panel(
          'start',
          'wave',
          t('error'),
          [
            ['reload', () => location.reload()],
            ['back', () => {}],
          ],
          () => {}
        );
        return;
      }
    }
    $('message').hidden = true;
    game = Dive.enter(savePoint);
    showMission(true);
    ocean.resize();
    ocean.buildStation(game);
    ocean.draw(game, first);
    hud();
    checkpoint = savePoint;
    save();
    loading = false;
    resume();
  }
  $('continue').onclick = () => start(checkpoint);
  $('start').onclick = () => {
    if (loading) return;
    const fresh = () => start(Dive.initial());
    if (checkpoint)
      panel(
        'reset',
        'down',
        t('replace'),
        [
          ['reset', fresh],
          ['cancel', () => {}],
        ],
        () => {}
      );
    else fresh();
  };
  new ResizeObserver(() => {
    if (!game) return;
    ocean.resize();
    ocean.draw(game, first);
    hud();
  }).observe(sea);
  translate();
})();
