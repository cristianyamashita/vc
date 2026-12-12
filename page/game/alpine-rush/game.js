(() => {
  const { $, t, icon, translate, hud, clock, map } = Interface;
  const { courses, course, step, jump, trick, fresh } = Downhill;
  const jackets = [0xff520b, 0x10b4ef, 0xed133c, 0xa5fa22, 0xac41ed];
  const store = 'vc.alpineRush.v1';
  function read(name) {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* Private browsing can disable storage. */
    }
  }
  let prefs;
  try {
    prefs = JSON.parse(read(store));
  } catch {}
  prefs = {
    id: Number.isInteger(prefs?.id) && courses[prefs.id] ? prefs.id : 0,
    board: prefs?.board === true,
    relax: prefs?.relax === true,
    jacket: Number.isInteger(prefs?.jacket) && jackets[prefs.jacket] ? prefs.jacket : 0,
    sound: prefs?.sound === true,
    weather: [0, 1, 2].includes(prefs?.weather) ? prefs.weather : null,
    daytime: [0, 1, 2, 3].includes(prefs?.daytime) ? prefs.daytime : null,
    records: prefs?.records && !Array.isArray(prefs.records) && typeof prefs.records === 'object' ? prefs.records : {},
  };
  const save = () => write(store, JSON.stringify(prefs));
  const language = () =>
    [read('app_lang'), navigator.language.slice(0, 2), 'en'].find((i) => ['en', 'pt', 'ja'].includes(i));
  let lang = language(),
    theme = read('app_theme') === 'light' ? 'light' : 'dark';
  translate(lang, theme, prefs.sound);
  let scene,
    r,
    phase = 'ready',
    noticeTimer,
    splits;
  const panel = $('panel'),
    content = $('content'),
    stage = $('game');
  const keys = {};
  const keyMap = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
    Space: 'jump',
    KeyQ: 'back',
    KeyE: 'front',
    KeyX: 'spin',
  };
  const recordKey = (id) => id + (prefs.board ? '-board' : '-ski');
  const record = (id) => prefs.records[recordKey(id)] || {};
  function clearKeys() {
    for (const key of Object.values(keyMap)) keys[key] = false;
    if (r) r.charge = 0;
  }
  function soundscape() {
    let audio, wind, filter;
    function init() {
      if (!prefs.sound || !window.AudioContext) return;
      if (audio) {
        audio.resume();
        return;
      }
      audio = new AudioContext();
      const buf = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
      const samples = buf.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      const source = audio.createBufferSource();
      source.buffer = buf;
      source.loop = true;
      filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 600;
      wind = audio.createGain();
      wind.gain.value = 0;
      source.connect(filter).connect(wind).connect(audio.destination);
      source.start();
    }
    function note(hz, duration = 0.14, delay = 0) {
      if (!prefs.sound || !audio) return;
      const start = audio.currentTime + delay;
      const oscillator = audio.createOscillator(),
        gain = audio.createGain();
      oscillator.frequency.value = hz;
      oscillator.type = hz < 160 ? 'triangle' : 'sine';
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.11, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + duration);
    }
    function update() {
      if (!wind) return;
      const on = prefs.sound && phase === 'running' && !panel.open;
      wind.gain.setTargetAtTime(on ? r.v * (r.brake ? 0.012 : 0.005) : 0, audio.currentTime, 0.05);
      filter.frequency.setTargetAtTime(
        280 + r.v * (r.height ? 6 : 23 + Math.abs(r.turn) * 37),
        audio.currentTime,
        0.06
      );
    }
    return { init, note, update };
  }
  const audio = soundscape();
  function phaseTo(state) {
    phase = stage.dataset.phase = state;
    $('launch').hidden = state !== 'ready';
    clearKeys();
    $('notice').hidden = true;
    audio.update();
  }
  function load(id = prefs.id, board = prefs.board) {
    prefs.id = id;
    prefs.board = board;
    $('split').hidden = true;
    splits = [];
    const reuse = r?.course.id === id && !r.course.relax && !prefs.relax;
    r = fresh(reuse ? r.course : course(id, prefs.relax), board);
    stage.classList.toggle('relax', prefs.relax);
    $('race').setAttribute('aria-pressed', !prefs.relax);
    $('relax').setAttribute('aria-pressed', prefs.relax);
    phaseTo('ready');
    $('trailName').textContent = r.course.name;
    $('skis').setAttribute('aria-pressed', !board);
    $('board').setAttribute('aria-pressed', board);
    scene.reset(r, t('finish'));
    setConditions();
    hud(r);
  }
  function start() {
    if (panel.open) panel.close();
    if (phase !== 'ready') load();
    audio.init();
    audio.note(650);
    phaseTo('running');
    r.v = 4;
  }
  function notify(text, points) {
    window.clearTimeout(noticeTimer);
    $('notice').innerHTML = text + (points ? ' <strong>+' + points + '</strong>' : '');
    $('notice').hidden = false;
    noticeTimer = setTimeout(() => ($('notice').hidden = true), 1150);
  }
  function emit(event, value) {
    if (event === 'gate' || event === 'miss') {
      const bestSplit = record(prefs.id).splits?.[splits.length];
      splits.push(Math.round(r.elapsed * 1000));
      if (Number.isFinite(bestSplit)) {
        const delta = (splits.at(-1) - bestSplit) / 1000;
        $('split').hidden = false;
        $('split').classList.toggle('behind', delta > 0);
        $('split').textContent = (delta > 0 ? '+' : delta < 0 ? '−' : '±') + Math.abs(delta).toFixed(2) + ' s';
      }
    }
    switch (event) {
      case 'gate':
        audio.note(660 + Math.min(r.streak, 5) * 62);
        notify(t(event) + (r.streak > 1 ? ' ×' + r.streak : ''), value);
        break;
      case 'miss':
        audio.note(194);
        notify(t(event));
        break;
      case 'bump':
        audio.note(114, 0.19);
        notify(t('bump'));
        break;
      case 'land':
        audio.note(80, 0.11);
        break;
      case 'crash':
        audio.note(63, 0.38);
        notify(t(event));
        break;
      case 'finish':
        finish();
        break;
      default:
        audio.note(940);
        audio.note(1320, 0.22, 0.1);
        notify(t(event), value);
    }
  }
  function show(title, html) {
    clearKeys();
    $('dialogTitle').textContent = title;
    content.innerHTML = html;
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    audio.update();
  }
  const btn = (id, key, main = false) =>
    '<button id="' + id + '" class="' + (main ? 'primary' : 'secondary') + '">' + t(key) + '</button>';
  const actions = (html) => '<div class="actions">' + html + '</div>';
  const rows = (items, cls = 'results') =>
    '<div class="' +
    cls +
    '">' +
    items.map(([k, v]) => '<span>' + t(k) + '</span><b>' + v + '</b>').join('') +
    '</div>';
  function finish() {
    phaseTo('finished');
    const best = record(prefs.id);
    const newBest = !best.time || r.elapsed < best.time || r.score > best.score;
    const time = Math.min(best.time || Infinity, r.elapsed);
    const score = Math.max(best.score || 0, r.score);
    prefs.records[recordKey(prefs.id)] = { time, score, splits: time === r.elapsed ? splits : best.splits };
    save();
    [494, 622, 740, 988].forEach((f, i) => audio.note(f, 0.35, i * 0.105));
    show(
      t('finish') + ' · ' + r.course.name,
      (newBest ? '<h3>★ ' + t('record') + '</h3>' : '') +
        rows([
          ['time', clock(r.elapsed)],
          ['score', r.score],
          ['gates', r.passed + ' / ' + r.next],
          ['tricks', r.tricks],
          ['speed', Math.round(3.6 * r.maxSpeed) + ' km/h'],
        ]) +
        rows([
          ['best', clock(time)],
          ['high', score],
        ]) +
        actions(btn('other', 'courses') + btn('repeat', 'again', true))
    );
    $('repeat').onclick = start;
    $('other').onclick = selectCourse;
  }
  function relaxStats() {
    return rows([
      ['distance', Interface.distance(r)],
      ['drop', Math.round(r.course.origin * r.course.grade - r.course.elevation(r.s)) + ' m'],
      ['speed', Math.round(3.6 * r.maxSpeed) + ' km/h'],
    ]);
  }
  function pause() {
    if (phase !== 'running' || panel.open) return;
    show(
      t('paused'),
      (prefs.relax
        ? relaxStats()
        : rows([
            ['time', clock(r.elapsed)],
            ['score', r.score],
            ['gates', r.passed + ' / ' + r.course.gates.length],
          ])) +
        actions(btn('restart', 'restart') + btn('resume', 'resume', true)) +
        btn('reset', 'reset')
    );
    $('resume').onclick = () => panel.close();
    $('restart').onclick = start;
    $('reset').onclick = () => {
      load();
      panel.close();
    };
  }
  function selectCourse() {
    show(
      t('courses'),
      (phase === 'running' ? '<p>' + t('change') + '</p>' : '') +
        courses
          .map((item, i) => {
            const best = record(i);
            return (
              '<button class="selection" data-id="' +
              i +
              '" aria-pressed="' +
              (prefs.id === i) +
              '"><canvas width="276" height="304"></canvas>' +
              '<span><b>' +
              item.name +
              '</b><small>' +
              (prefs.relax ? t('relax') + ' · ' + t('endless') : t('difficulty')[i] + ' · ' + item.length + ' m') +
              ' · ' +
              t('weather')[weatherFor(i)] +
              ' · ' +
              t('hours')[hourFor(i)] +
              '</small>' +
              (prefs.relax
                ? ''
                : '<small>' +
                  t('best') +
                  ' ' +
                  (best.time ? clock(best.time) : '—') +
                  ' · ' +
                  (Number(best.score) || 0) +
                  ' ' +
                  t('pts') +
                  '</small>') +
              '</span>' +
              (i === prefs.id ? '<i>' + icon('check') + '</i>' : '') +
              '</button>'
            );
          })
          .join('')
    );
    content.querySelectorAll('.selection').forEach((el, i) => {
      map(el.querySelector('canvas'), course(i, prefs.relax));
      el.onclick = () => {
        if (prefs.id !== i || phase !== 'running') {
          load(i);
          save();
        }
        panel.close();
      };
    });
  }
  function overview() {
    const c = r.course;
    show(
      c.name + ' · ' + (c.relax ? t('endless') : t('difficulty')[c.id]),
      '<canvas id="bigMap" class="map" width="552" height="608"></canvas>' +
        (c.relax
          ? relaxStats()
          : rows([
              ['distance', c.length + ' m'],
              ['drop', Math.round(-c.elevation(c.length)) + ' m'],
              ['gates', c.gates.length],
              ['best', record(c.id).time ? clock(record(c.id).time) : '—'],
            ])) +
        actions(btn('other', 'courses') + btn('ok', 'close', true))
    );
    map($('bigMap'), c, r);
    $('ok').onclick = () => panel.close();
    $('other').onclick = selectCourse;
  }
  function equip(board) {
    if (board === prefs.board) return;
    if (phase === 'running') {
      show(
        t(board ? 'board' : 'ski'),
        '<p>' + t('change') + '</p>' + actions(btn('cancel', 'cancel') + btn('confirm', 'reset', true))
      );
      $('cancel').onclick = () => panel.close();
      $('confirm').onclick = () => {
        load(prefs.id, board);
        save();
        panel.close();
      };
    } else {
      load(prefs.id, board);
      save();
    }
  }
  function wardrobe() {
    show(
      t('outfit'),
      '<div class="swatches">' +
        jackets
          .map(
            (color, i) =>
              '<button style="background:#' +
              color.toString(16) +
              '" aria-label="' +
              t('colors')[i] +
              '" title="' +
              t('colors')[i] +
              '" aria-pressed="' +
              (prefs.jacket === i) +
              '"></button>'
          )
          .join('') +
        '</div>'
    );
    content.querySelectorAll('.swatches button').forEach((el, i) => {
      el.onclick = () => {
        prefs.jacket = i;
        save();
        panel.close();
      };
    });
  }
  const weatherFor = (id) => prefs.weather ?? (id === 1 ? 1 : 0);
  const hourFor = (id) => prefs.daytime ?? [1, 0, 2][id];
  function setConditions() {
    const weather = weatherFor(prefs.id),
      hour = hourFor(prefs.id);
    const select = (id, active, labels, icons, stem) => {
      $(stem + 'Name').textContent = labels[active];
      $(stem + 'Icon').innerHTML = icon(icons[active]);
      const group = $(id);
      if (group.childElementCount === 0) {
        labels.forEach((_, i) => {
          const button = document.createElement('button');
          button.innerHTML = '<i>' + icon(icons[i]) + '</i><span></span>';
          button.onclick = () => {
            prefs[id] = i;
            save();
            setConditions();
          };
          group.append(button);
        });
      }
      Array.from(group.children).forEach((el, i) => {
        el.lastElementChild.textContent = labels[i];
        el.setAttribute('aria-pressed', i === active);
      });
    };
    select('weather', weather, t('weather'), ['clear', 'flake', 'storm'], 'weather');
    select('daytime', hour, t('hours'), ['morning', 'afternoon', 'evening', 'moon'], 'hour');
    const title = t('climate') + ' · ' + t('weather')[weather] + ' / ' + t('timeOfDay') + ' · ' + t('hours')[hour];
    $('conditions').title = title;
    $('conditions').setAttribute('aria-label', title);
    scene.setConditions(weather, hour);
  }
  $('defaults').onclick = () => {
    prefs.weather = prefs.daytime = null;
    save();
    setConditions();
  };
  function alignForecast() {
    const anchor = $('conditions').getBoundingClientRect();
    $('forecast').style.left = Math.max(6, Math.min(innerWidth - 348, anchor.left + anchor.width / 2 - 168)) + 'px';
  }
  $('forecast').addEventListener('beforetoggle', alignForecast);
  window.addEventListener('resize', alignForecast);
  function help() {
    const author =
      '<a href="https://www.youtube.com/@matthew_berman" target="_blank" rel="noopener noreferrer">Matthew Berman</a>';
    show(
      t('help'),
      '<p>' +
        t('relaxGuide') +
        '</p><p>' +
        t('balance') +
        '</p><h3>' +
        t('race') +
        '</h3><p>' +
        t('guide') +
        '</p><h3>' +
        t('controls') +
        '</h3>' +
        rows(
          [
            ['steer', '← → / A D'],
            ['push', '↑ / W'],
            ['brake', '↓ / S'],
            ['jump', t('space')],
            ['spin', 'X'],
            ['back', 'Q'],
            ['front', 'E'],
            ['cam', 'C'],
            ['map', 'M'],
            ['pause', 'Esc / P'],
            ['restart', 'R'],
          ],
          'controls'
        ) +
        '<p>' +
        t('orbit') +
        '</p><p>' +
        t('airtime') +
        '</p><p>' +
        t('splits') +
        '</p>' +
        (navigator.maxTouchPoints ? '<p>' + t('touch') + '</p>' : '') +
        '<p>' +
        t('inspiration').replace('{author}', author) +
        '</p>' +
        btn('ok', 'ok', true)
    );
    $('ok').onclick = () => panel.close();
  }
  const camera = () => notify(t('views')[scene.cycle()]);
  function localize() {
    translate(lang, theme, prefs.sound);
    if (scene && r) {
      scene.setFinish(t('finish'));
      setConditions();
    }
  }
  $('close').onclick = () => panel.close();
  panel.addEventListener('close', () => {
    if (phase === 'finished') load();
    audio.update();
    document.activeElement?.blur();
    if (document.hidden && phase === 'running') pause();
  });
  function mode(relax) {
    if (phase !== 'ready' || prefs.relax === relax) return;
    prefs.relax = relax;
    load();
    save();
  }
  $('relax').onclick = () => mode(true);
  $('race').onclick = () => mode(false);
  $('start').onclick = start;
  $('pause').onclick = pause;
  $('help').onclick = help;
  $('choose').onclick = selectCourse;
  $('courseMap').onclick = overview;
  $('camera').onclick = camera;
  $('skis').onclick = () => equip(false);
  $('board').onclick = () => equip(true);
  $('outfit').onclick = wardrobe;
  $('sound').onclick = () => {
    prefs.sound = !prefs.sound;
    save();
    audio.init();
    audio.note(740);
    audio.update();
    translate(lang, theme, prefs.sound);
  };
  $('lang-switcher').onchange = (e) => {
    lang = e.target.value;
    write('app_lang', lang);
    localize();
    e.target.blur();
  };
  $('theme-switcher').onclick = () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    write('app_theme', theme);
    localize();
  };
  $('full').hidden = !document.fullscreenEnabled;
  $('full').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.data?.type !== 'os-host-sync') return;
    lang = language();
    theme = read('app_theme') === 'light' ? 'light' : 'dark';
    localize();
  });
  function control(key, pressed) {
    if ((key === 'up' || key === 'jump') && pressed && phase === 'ready') start();
    if (phase !== 'running' || panel.open) return;
    if (pressed && ['spin', 'front', 'back'].includes(key)) trick(r, key);
    if (!pressed && keys.jump && key === 'jump') jump(r);
    keys[key] = pressed;
  }
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.target.tagName === 'SELECT') return;
    if (e.code === 'Escape' && $('forecast').matches(':popover-open')) return;
    if (panel.open) {
      if (e.key === '?' || (e.code === 'KeyP' && $('resume')) || (e.code === 'KeyM' && $('bigMap'))) panel.close();
      return;
    }
    if ((e.code === 'Enter' || e.code === 'Space') && e.target.matches('button:focus-visible')) return;
    if (keyMap[e.code] || ['Enter', 'Escape', 'KeyP', 'KeyM', 'KeyC', 'KeyR'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (e.key === '?') help();
    else if (keyMap[e.code]) control(keyMap[e.code], true);
    else if (e.code === 'Enter' && phase === 'ready') start();
    else if (e.code === 'KeyP' || e.code === 'Escape') pause();
    else if (e.code === 'KeyC') camera();
    else if (e.code === 'KeyM') overview();
    else if (e.code === 'KeyR') load();
  });
  window.addEventListener('keyup', (e) => {
    if (keyMap[e.code]) control(keyMap[e.code], false);
  });
  document.querySelectorAll('[data-key]').forEach((el) => {
    el.onpointerdown = (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      control(el.dataset.key, true);
    };
    el.onlostpointercapture = () => control(el.dataset.key, false);
  });
  document.addEventListener('pointerup', (e) => {
    if (e.target.closest('button')) document.activeElement?.blur();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  window.addEventListener('blur', () => {
    clearKeys();
    pause();
  });
  try {
    scene = createScene($('scene'), $('sky'));
    load();
    scene.draw(r, 0, 0, jackets[prefs.jacket], true);
    $('loading').hidden = true;
  } catch (error) {
    console.error(error);
    $('loading').innerHTML = '<span>' + t('error') + '</span>' + btn('reload', 'restart', true);
    $('reload').onclick = () => location.reload();
    return;
  }
  let last = performance.now(),
    time = 0;
  function frame(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) * 0.001));
    if ((phase === 'ready' || panel.open) && dt < 0.03) {
      requestAnimationFrame(frame);
      return;
    }
    last = now;
    if (!panel.open) {
      time += dt;
      if (phase === 'running') {
        // Resolve narrow gates and ramp lips even at low frame rates.
        for (let left = dt; left > 0; left -= 1 / 120) step(r, keys, Math.min(left, 1 / 120), emit);
        hud(r);
        audio.update();
      }
    }
    scene.draw(r, time, panel.open ? 0 : dt, jackets[prefs.jacket], phase === 'ready');
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
