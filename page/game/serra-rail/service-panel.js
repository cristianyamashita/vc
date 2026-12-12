Serra.servicePanel = (app) => {
  const { $, t, tip, toast } = RailUI;
  const { service, stations, junctions, fleet } = Serra;
  const dialog = $('dutyDialog');
  const onDuty = (tr) => !!tr.mission && !tr.mission.done;
  const clock = (time) =>
    [Math.floor(time / 60), Math.floor(time % 60)].map((n) => String(n).padStart(2, '0')).join(':');
  const set = (el, value) => {
    if (el.textContent !== value) el.textContent = value;
  };
  const text = (id, value) => set($(id), String(value));
  function pilot(tr, value) {
    if (tr.derail || onDuty(tr)) return;
    tr.auto = value;
    tr.controlIn = 0;
    const { layout } = app.context();
    layout.pilots = app.trains.filter((o) => o.auto).map((o) => o.model);
    app.save();
  }
  function take(tr) {
    if (tr.auto) pilot(tr, false);
  }
  function toggle(tr) {
    if (tr.auto) take(tr);
    else if (tr.direction < 0 || tr.derail || onDuty(tr)) return toast('locked');
    else pilot(tr, true);
    app.update();
  }
  $('pilot').onclick = () => toggle(app.current());
  $('doors').onclick = () => {
    const tr = app.current();
    const note = service.openCommand(tr, app.context());
    if (note) return toast(note);
    take(tr);
    app.update();
  };
  $('transfer').onclick = () => {
    const tr = app.current(),
      { lines } = app.context();
    const turn = junctions.nearest(tr, lines[tr.track]);
    if (!turn || onDuty(tr) || tr.derail) return toast('locked');
    if (tr.request === turn.link.index) tr.request = -1;
    else if (turn.d < 9) return toast('tooClose');
    else tr.request = turn.link.index;
    tr.controlIn = 0;
    app.update();
  };
  const selectedType = () => Number($('serviceType').value);
  $('serviceType').onchange = inspect;
  $('duty').onclick = () => {
    $('serviceType').value = String(app.current().mission?.type ?? 0);
    inspect();
    dialog.showModal();
  };
  $('otherPilots').onclick = () => {
    for (const tr of app.trains) if (tr !== app.current() && tr.direction > 0) pilot(tr, true);
    app.update();
    inspect();
  };
  $('mission').onclick = () => {
    const tr = app.current(),
      ctx = app.context();
    if (onDuty(tr)) {
      tr.mission = null;
      dialog.close();
      app.update();
      return;
    }
    const calls = service.schedule(tr, ctx.lines[tr.track], ctx.stops, selectedType());
    if (!calls.length || tr.platform || tr.derail) return;
    take(tr);
    service.start(tr, calls, selectedType());
    dialog.close();
    app.begin();
  };
  function inspect() {
    const tr = app.current(),
      { lines, stops, layout, weather } = app.context(),
      r = lines[tr.track];
    const type = selectedType();
    const profile = service.profiles[type];
    $('serviceType').disabled = onDuty(tr);
    const m = tr.mission?.type === type ? tr.mission : null;
    const calls = m?.calls || service.schedule(tr, r, stops, type);
    const total = profile.count * 1000;
    text('dutyTrain', fleet[tr.model].name);
    text('dutyLine', t('line') + ' ' + (tr.track + 1) + ' · ' + (tr.auto ? t('automatic') : t('manual')));
    text('dutyGrade', (tr.grade >= 0 ? '+' : '') + (100 * tr.grade).toFixed(1) + '%');
    text('dutyMass', Math.round(tr.mass) + ' t');
    text('dutyGrip', Math.round(100 * service.adhesion(weather)) + '%');
    text('dutyRiders', tr.model === 3 ? '–' : tr.passengers);
    text(
      'highScore',
      t('bestScore') + ' · ' + (layout.scores[tr.track * service.profiles.length + type] || 0) + ' / ' + total
    );
    $('calls').replaceChildren(
      ...calls.map((call, i) => {
        const row = document.createElement('div');
        const stop = document.createElement('b'),
          arrival = document.createElement('span'),
          pts = document.createElement('small');
        stop.textContent = call.name;
        arrival.textContent = clock(call.due);
        pts.textContent = call.missed
          ? t('missed')
          : call.points != null
            ? call.points + ' pts · ' + call.error.toFixed(1) + ' m'
            : Math.round(call.metres) + ' m';
        if (m?.index === i) row.className = 'due';
        row.append(stop, arrival, pts);
        return row;
      })
    );
    const eligible =
      tr.model !== 3 && tr.direction === 1 && !tr.transfer && !tr.derail && stops.some((s) => s.track === tr.track);
    const hint =
      tr.model === 3
        ? 'freightOnly'
        : tr.direction < 0 || tr.transfer || tr.derail
          ? 'locked'
          : !eligible
            ? 'addStops'
            : tr.platform
              ? 'closeDoors'
              : profile.hint;
    text('dutyHint', m?.done ? t('finished') + ' · ' + m.score + ' / ' + total : t(hint));
    text('mission', t(onDuty(tr) ? 'quitRun' : m?.done ? 'retryRun' : 'startDuty'));
    $('mission').disabled = !onDuty(tr) && (!eligible || !!tr.platform);
    $('roster').replaceChildren(
      ...app.trains.map((o) => {
        const row = document.createElement('div');
        row.className = 'row';
        const pick = document.createElement('button'),
          automatic = document.createElement('button');
        pick.textContent = o.id + 1 + ' · ' + fleet[o.model].name + ' · L' + (o.track + 1);
        pick.classList.toggle('selected', o === tr);
        pick.onclick = () => {
          app.selectTrain(o.id);
          dialog.close();
        };
        automatic.textContent = t(o.auto ? 'automatic' : 'manual');
        automatic.classList.toggle('active', o.auto);
        automatic.disabled = !!o.derail || onDuty(o) || o.direction < 0;
        automatic.onclick = () => {
          toggle(o);
          inspect();
        };
        row.append(pick, automatic);
        return row;
      })
    );
  }
  function meters() {
    const tr = app.current(),
      ctx = app.context(),
      r = ctx.lines[tr.track];
    const point = service.next(tr, r, ctx.stops);
    const near =
      point && Math.abs(point.d) <= (onDuty(tr) ? service.profiles[tr.mission.type].margin : stations.tolerance);
    const turn = junctions.nearest(tr, r);
    const waiting = tr.aspect === 2 && tr.speed < 1;
    const duty = onDuty(tr);
    const active = turn && tr.request === turn.link.index;
    const signal = tr.blocked && turn?.d < 55 ? 2 : tr.aspect;
    $('aspect').dataset.aspect = signal;
    tip($('aspect'), t(['clearLine', 'caution', 'redSignal'][signal]));
    text('dutyLabel', t('driver') + ' · L' + (tr.track + 1) + (tr.auto ? ' · ' + t('automatic') : ''));
    const info = tr.platform
      ? tr.boarded
        ? t('closeDoors')
        : t('boarding') + ' ' + Math.ceil(4 - tr.dwell) + ' s'
      : waiting
        ? t('redSignal')
        : tr.transfer
          ? t('connection') + ' → L' + (tr.track + 1)
          : tr.slip
            ? t('slipping')
            : point
              ? point.stop.name + ' · ' + (point.d < -0.5 ? '−' : '') + Math.round(Math.abs(point.d)) + ' m'
              : t('freeRide');
    text('nextStation', info);
    $('doors').classList.toggle('active', !!tr.open);
    $('doors').classList.toggle('available', !!near && tr.speed < 0.1 && !tr.open);
    $('doors').disabled = !!tr.derail || tr.model === 3;
    $('doors').setAttribute('aria-pressed', String(!!tr.open));
    tip($('doors'), t(tr.open ? 'closeDoors' : 'doors') + ' · D');
    $('pilot').classList.toggle('active', tr.auto);
    set($('doors').querySelector('span'), t(tr.open ? 'closeShort' : 'doors'));
    $('pilot').setAttribute('aria-pressed', String(tr.auto));
    tip($('pilot'), t(tr.auto ? 'takeover' : 'pilot') + ' · A');
    $('pilot').disabled = duty || tr.direction < 0 || !!tr.derail;
    $('transfer').hidden = !turn;
    if (turn) {
      $('transfer').classList.toggle('active', !!active);
      $('transfer').disabled = duty || !!tr.derail;
      $('transfer').setAttribute('aria-pressed', String(!!active));
      set($('transfer').querySelector('span'), 'L' + (turn.link.to + 1) + ' · ' + Math.ceil(turn.d) + ' m');
      tip($('transfer'), t(active ? 'stay' : 'transfer') + ' · ' + t('line') + ' ' + (turn.link.to + 1));
    }
    for (const id of ['power', 'brake']) {
      const el = $(id);
      el.disabled = !!tr.platform || !!tr.derail;
      if (tr.auto || tr.platform) {
        el.value = Math.round(tr[id]);
        app.fill(el);
      }
    }
    for (const o of app.trains) $('t' + o.id).classList.toggle('autonomous', o.auto);
    const m = tr.mission;
    const visible = !$('instruments').hidden && !tr.derail;
    $('runBar').hidden =
      !visible ||
      !(m || tr.platform || tr.blocked || tr.transfer || tr.slip || Math.abs(tr.grade) > 0.01 || tr.grip < 1);
    if (!$('runBar').hidden) {
      const call = m?.calls[m.index];
      text('runClock', m ? clock(m.clock) : Math.round(tr.mass) + ' t');
      text(
        'runTask',
        tr.blocked && signal === 2
          ? t('redSignal')
          : tr.platform
            ? t(tr.boarded ? 'closeDoors' : 'boarding') + ' · ' + tr.passengers + ' ' + t('riders')
            : call
              ? m.index + 1 + '/' + m.calls.length + ' · ' + call.name + ' · ' + clock(call.due)
              : m?.done
                ? t('finished')
                : t('grade') +
                  ' ' +
                  (100 * tr.grade).toFixed(1) +
                  '% · ' +
                  t('grip') +
                  ' ' +
                  Math.round(100 * tr.grip) +
                  '%'
      );
      text(
        'runPoints',
        m
          ? m.score + ' pts' + (duty ? ' · ' + (tr.allowed || 90) + ' km/h' : ' / ' + m.calls.length * 1000)
          : tr.slip
            ? t('slipping')
            : tr.auto
              ? t('automatic')
              : ''
      );
    }
  }
  return { meters, take, onDuty };
};
