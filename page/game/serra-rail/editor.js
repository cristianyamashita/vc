Serra.editor = (app) => {
  const { $, t, icon, tip, toast } = RailUI;
  const { vec, clamp, wrap, palette, spacing } = Serra;
  const { renderer, overhead, store, invalidate } = app;
  const canvas = renderer.domElement;
  const marks = document.createElement('canvas');
  marks.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  canvas.after(marks);
  const ctx = marks.getContext('2d');
  const undo = [],
    redo = [];
  let tab = 'select',
    group = 'buildings',
    model = 'house',
    sculpt = 'raise',
    folded = false;
  let route = 0,
    street = 0,
    selected = -1,
    sidingIndex = -1,
    sidingHandle = -1,
    sidingPreview = null,
    angle = 0,
    size = 1,
    placing = false,
    draft = null,
    drag = null,
    cursor = null;
  const biome = () => app.layout.biome ?? (app.baseId() < 3 ? app.baseId() : 0);
  const track = () => app.lines[route];
  const nodes = (l) => (route ? l.extra[route - 1] : l.nodes);
  const terrain = ['raise', 'lower', 'flatten', 'water'];
  const biomes = ['meadow', 'snow', 'desert', 'coast'];
  function cancel() {
    drag = cursor = null;
    sidingIndex = sidingHandle = -1;
    sidingPreview = null;
    canvas.classList.remove('grabSiding');
    selected = -1;
    placing = false;
    invalidate();
  }
  function reset() {
    undo.length = redo.length = 0;
    route = street = 0;
    hill = null;
    draft = null;
    cancel();
  }
  function open(name) {
    if (draft) return toast('unfinished');
    cancel();
    tab = name;
    $('editBody').scrollTop = 0;
    refresh();
  }
  function button(parent, key, action, glyph) {
    const el = document.createElement('button');
    el.type = 'button';
    el.dataset.tid = key;
    if (glyph) {
      const i = document.createElement('i');
      icon(i, glyph);
      el.append(i);
    }
    const label = document.createElement('span');
    label.dataset.t = key;
    label.textContent = t(key);
    el.append(label);
    el.onclick = action;
    parent.append(el);
    return el;
  }
  for (const name of ['select', 'scenery', 'track', 'streets', 'terrain']) {
    button($('brushes'), name, () => open(name), name);
    if (name !== 'select') {
      const b = button($('shortcuts'), name, () => open(name), name);
      const arrow = document.createElement('i');
      icon(arrow, 'right');
      b.append(arrow);
    }
  }
  for (const key of Object.keys(palette))
    button($('groups'), key, () => {
      group = key;
      model = palette[key][0];
      refresh();
    });
  for (const key of terrain)
    button(
      $('sculpt'),
      key,
      () => {
        sculpt = key;
        refresh();
      },
      { raise: 'up', lower: 'down' }[key] || key
    );
  biomes.forEach((name, i) => {
    const b = button($('biomes'), name, () => edit((l) => (l.biome = i)));
    b.style.setProperty('--sample', '#' + Serra.themes[i].ground.toString(16));
  });
  function choice(id, key) {
    for (const b of $(id).children) {
      const picked = b.dataset.tid === key;
      b.classList.toggle('active', picked);
      b.setAttribute('aria-pressed', picked);
    }
  }
  function paletteView() {
    choice('groups', group);
    const key = group + biome();
    if ($('models').dataset.group !== key) {
      $('models').replaceChildren();
      for (const k of palette[group]) {
        const el = button($('models'), k, () => {
          model = k;
          refresh();
        });
        const image = new Image();
        image.alt = '';
        image.src = Serra.thumbnail(renderer, k, biome());
        el.prepend(image);
      }
      $('models').dataset.group = key;
    }
    choice('models', model);
  }
  const lineLabel = (i) => t('line') + ' ' + (i + 1);
  let hill = null,
    sites = [];
  const metres = (value) =>
    value.toLocaleString(document.documentElement.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' m';
  function profileView(area) {
    const chart = $('hillProfile'),
      c = chart.getContext('2d');
    const style = getComputedStyle(chart);
    const ink = (key) => style.getPropertyValue('--' + key).trim();
    const line = app.lines[area.track];
    const margin = Math.max(15, area.mode === 'climb' ? area.height / 0.24 + 6 : area.length * 0.27);
    const extent = Math.min(line.length, area.length + 2 * margin);
    const samples = Array.from({ length: 125 }, (_, i) => {
      const d = area.start + area.length / 2 + extent * (i / 124 - 0.5);
      const p = line.point(d);
      return {
        x: 8 + 2 * i,
        land: Math.max(0, app.land.rawHeight(p.x, p.z) + 0.47),
        rail: p.y,
        covered: line.tunnelAt(d),
      };
    });
    const max = Math.max(5, ...samples.map((s) => Math.max(s.land, s.rail)));
    const y = (v) => 55 - (44 * v) / max;
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.clearRect(0, 0, 264, 67);
    c.beginPath();
    c.moveTo(8, 60);
    for (const s of samples) c.lineTo(s.x, y(s.land));
    c.lineTo(256, 60);
    c.fillStyle = ink('mint');
    c.globalAlpha = 0.21;
    c.fill();
    c.globalAlpha = 1;
    c.beginPath();
    for (const s of samples) c.lineTo(s.x, y(s.land));
    c.strokeStyle = ink('mint');
    c.lineWidth = 1.25;
    c.stroke();
    c.beginPath();
    for (const s of samples) c.lineTo(s.x, y(s.rail));
    c.lineWidth = 2.6;
    c.strokeStyle = ink('warm');
    c.stroke();
    for (const s of samples)
      if (s.covered) {
        c.fillStyle = ink('text');
        c.fillRect(s.x - 1, y(s.rail) - 2, 2, 4);
      }
    c.fillStyle = ink('text');
    c.font = 'bold 10px sans-serif';
    c.fillText(t(area.mode), 9, 13);
    const span = area.mode === 'tunnel' ? area.bores.reduce((n, b) => n + b.length, 0) : area.length;
    const label = Math.round(span) + ' m';
    c.fillText(label, 255 - c.measureText(label).width, 13);
    chart.setAttribute('aria-label', t(area.mode) + ' · ' + label + ' · ' + $('hillHeight').value);
  }
  function hillsView() {
    const parent = tab === 'track' ? $('trackRelief') : $('terrainRelief');
    if ($('hillWorks').parentElement !== parent) parent.append($('hillWorks'));
    sites = tab === 'track' ? track().areas : app.lines.flatMap((l) => l.areas);
    hill = sites.find((a) => hill && a.track === hill.track && a.contains(hill)) ?? sites[0];
    $('noHills').hidden = !!hill;
    for (const id of ['hillSite', 'hillProfile', 'hillChoices']) $(id).hidden = !hill;
    $('hillHeight').value = hill ? '↑ ' + metres(hill.height) : '';
    if (!hill) return;
    $('hillSite').replaceChildren(
      ...sites.map((a, i) => {
        const number = app.lines[a.track].areas.indexOf(a) + 1;
        return new Option(
          lineLabel(a.track) +
            ' · ' +
            t('hill') +
            ' ' +
            number +
            ' · ' +
            Math.round(a.at * app.lines[a.track].length) +
            ' m',
          i,
          false,
          a === hill
        );
      })
    );
    for (const btn of $('hillChoices').children) {
      const mode = btn.dataset.mode;
      btn.hidden = mode === 'tunnel' && !hill.bores.length;
      btn.classList.toggle('active', mode === hill.mode);
      btn.setAttribute('aria-pressed', mode === hill.mode);
    }
    profileView(hill);
  }
  $('hillSite').onchange = (e) => {
    hill = sites[Number(e.target.value)];
    route = hill.track;
    cancel();
    refresh();
  };
  for (const btn of $('hillChoices').children)
    btn.onclick = () => {
      const mode = btn.dataset.mode;
      if (!hill || mode === hill.mode || (mode === 'tunnel' && !hill.bores.length)) return;
      cancel();
      const { track, at, length, contains } = hill;
      edit((l) => {
        l.structures = l.structures.filter((s) => s.track !== track || s.kind === 'bridge' || !contains(s));
        if (mode !== 'cut') l.structures.push({ track, at, length, kind: mode });
      });
    };
  // A siding's start is measured along the parent loop. Keep the preview
  // separate from the layout so a drag creates just one undo step.
  const chosenSiding = () => app.layout.sidings[sidingIndex];
  const currentBranch = () => track().branches.find((b) => b.config === chosenSiding());
  function selectSiding(index) {
    selected = sidingHandle = -1;
    placing = false;
    sidingIndex = index;
    sidingPreview = null;
    route = chosenSiding().track;
    tab = 'track';
    refresh();
    $('sidingTools').scrollIntoView({
      block: $('sidingTools').offsetHeight > $('editBody').clientHeight ? 'start' : 'center',
    });
  }
  function removeSiding(index) {
    cancel();
    if (!edit((l) => l.sidings.splice(index, 1))) refresh();
  }
  function showStart(at) {
    const metres = Math.min(Number($('sidingAt').max), Math.round(at * track().length));
    $('sidingAt').value = $('sidingMetres').value = metres;
    const el = $('sidingAt');
    el.style.setProperty('--pct', (100 * metres) / Number(el.max) + '%');
  }
  function showPath(branch) {
    $('sidingPoints').textContent = branch.nodes.length + ' ' + t(branch.nodes.length === 1 ? 'point' : 'points');
    $('sidingDistance').value = metres(branch.distance);
  }
  function sidingView() {
    const s = chosenSiding();
    $('sidingTools').classList.toggle('editing', !!s);
    $('sidingTools').classList.toggle('blocked', !!sidingPreview?.blocked);
    $('sidingPosition').hidden = !s;
    const spur = s?.spur ?? $('junction').value === 'spur';
    $('length').max = Math.max(80, Math.floor(track().length) - (spur ? 98 : 45));
    $('length').step = s ? '1' : '5';
    if (s) {
      $('sidingNumber').textContent = t('editSiding') + ' S' + (sidingIndex + 1);
      showPath(currentBranch());
      $('addSidingPoint').classList.toggle('active', placing === 'point');
      $('addSidingPoint').setAttribute('aria-pressed', String(placing === 'point'));
      $('dropSidingPoint').disabled = sidingHandle < 0;
      $('resetSiding').disabled = !s.nodes && !s.tip;
      $('sidingAt').max = $('sidingMetres').max = Math.ceil(track().length) - 1;
      showStart(s.at);
      $('junction').value = s.spur ? 'spur' : 'loop';
      $('side').value = s.side;
      $('length').value = s.length;
    }
    rangeLabel($('length'));
    $('place').classList.toggle('active', placing === 'siding');
    $('place').querySelector('span').textContent = t(placing === 'siding' ? 'pickTrack' : s ? 'addSiding' : 'place');
  }
  // Carry the edited shape with its switches when sliding, stretching
  // or mirroring the entire siding. Direct point edits use map coordinates.
  function sidingPatch(patch) {
    const old = chosenSiding();
    if (!old.nodes || !('at' in patch || 'side' in patch || 'length' in patch)) return patch;
    const next = { ...old, ...patch },
      line = track();
    function frame(s, fraction) {
      const d = s.at * line.length + line.sign * fraction * s.length;
      const dir = line
        .point(d + 1)
        .sub(line.point(d - 1))
        .setY(0)
        .normalize();
      return { p: line.point(d), dir, side: vec(-dir.z, 0, dir.x).multiplyScalar(s.side) };
    }
    function moveNode([x, z], fraction) {
      const a = frame(old, fraction),
        b = frame(next, fraction);
      const delta = vec(x, 0, z).sub(a.p);
      const p = b.p.addScaledVector(b.dir, delta.dot(a.dir)).addScaledVector(b.side, delta.dot(a.side));
      return [p.x, p.z];
    }
    const nodes = old.nodes.map((node, i) => moveNode(node, (i + 1) / (old.nodes.length + 1)));
    return { ...patch, nodes, tip: old.tip && moveNode(old.tip, 1) };
  }
  function previewSiding(patch, offTrack = false, handle = -1) {
    const config = { ...chosenSiding(), ...sidingPatch(patch) };
    const branch = Serra.siding(track(), config);
    const branches = track().branches.map((b) => (b.config === chosenSiding() ? branch : b));
    const lines = app.lines.map((l) => (l === track() ? { ...l, branches } : l));
    const blocked = offTrack || Serra.conflicts(lines);
    sidingPreview = { branch, blocked, patch, handle };
    showPath(branch);
    $('sidingTools').classList.toggle('blocked', blocked);
    invalidate();
  }
  function changeSiding(patch, handle = -1) {
    sidingPreview = null;
    const old = sidingHandle;
    sidingHandle = handle;
    if (chosenSiding() && Object.entries(patch).some(([k, v]) => chosenSiding()[k] !== v)) {
      if (edit((l) => Object.assign(l.sidings[sidingIndex], sidingPatch(patch)))) return;
      sidingHandle = old;
    }
    sidingView();
    invalidate();
  }
  $('addSidingPoint').onclick = () => {
    placing = placing === 'point' ? false : 'point';
    sidingHandle = -1;
    sidingPreview = null;
    refresh();
  };
  $('dropSidingPoint').onclick = () => {
    const nodes = currentBranch().nodes.slice();
    nodes.splice(sidingHandle, 1);
    changeSiding({ nodes });
  };
  $('resetSiding').onclick = () => {
    placing = false;
    changeSiding({ nodes: undefined, tip: undefined });
  };
  $('endSiding').onclick = () => {
    cancel();
    refresh();
  };
  $('sidingAt').oninput = (e) => {
    const at = Number(e.target.value) / track().length;
    showStart(at);
    previewSiding({ at });
  };
  for (const id of ['sidingAt', 'sidingMetres'])
    $(id).onchange = (e) => {
      const el = e.target;
      if (!el.value || !el.validity.valid) {
        sidingView();
        return;
      }
      changeSiding({ at: Number(el.value) / track().length });
    };
  $('sidingMetres').onkeydown = (e) => {
    if (e.key === 'Escape') sidingView();
    if (e.key === 'Enter' || e.key === 'Escape') e.target.blur();
  };
  $('junction').onchange = (e) => {
    if (chosenSiding()) changeSiding({ spur: e.target.value === 'spur', tip: undefined });
    else sidingView();
  };
  $('side').onchange = (e) => {
    if (chosenSiding()) changeSiding({ side: Number(e.target.value) });
  };
  $('length').onchange = (e) => {
    if (chosenSiding()) changeSiding({ length: Math.round(e.target.value) });
  };
  function tracksView() {
    $('trackSettings').hidden = !!draft;
    if (draft) {
      $('drawingTitle').textContent = t(draft.fresh ? 'newTrack' : 'redraw');
      $('points').textContent = draft.path.length + ' ' + t('points');
      $('finish').disabled = draft.path.length < 4;
      return;
    }
    $('route').replaceChildren(
      ...app.lines.map(
        (l, i) =>
          new Option(lineLabel(i) + ' · ' + Math.round(l.length) + ' m · ' + l.nodes.length + ' ' + t('points'), i)
      )
    );
    $('route').value = route;
    $('dropTrack').disabled = route < 2;
    $('newTrack').disabled = app.lines.length >= 6;
    $('platformList').replaceChildren();
    $('connectionList').replaceChildren();
    const prev = $('linkTo').value;
    $('linkTo').replaceChildren(...app.lines.flatMap((r, i) => (i === route ? [] : [new Option(lineLabel(i), i)])));
    if ([...$('linkTo').options].some((o) => o.value === prev)) $('linkTo').value = prev;
    $('stopName').placeholder = t('station') + ' ' + (app.layout.stops.length + 1);
    for (const [key, id, action] of [
      ['stops', 'addStation', 'platform'],
      ['links', 'addLink', 'link'],
    ]) {
      $(id).textContent = t(placing === action ? 'cancel' : id);
      $(id).classList.toggle('active', placing === action);
      const list = key === 'links' ? $('connectionList') : $('platformList');
      const values = key === 'links' ? app.layout.links : app.land.stops;
      for (const [j, s] of values.entries()) {
        if (s.track !== route) continue;
        const i = key === 'links' ? j : s.index;
        const row = document.createElement('div'),
          label = document.createElement('span');
        row.className = 'row';
        label.textContent =
          (key === 'links' ? '→ ' + lineLabel(s.to) : s.name) + ' · ' + Math.round(s.at * track().length) + ' m';
        row.append(label);
        if (i >= 0)
          tip(
            button(row, '', () => edit((l) => l[key].splice(i, 1)), 'delete'),
            t('delete') + ' ' + label.textContent
          );
        list.append(row);
      }
    }
    $('crossings').replaceChildren();
    app.layout.crossings.forEach((r, i) => {
      if (r.track !== route) return;
      const row = document.createElement('div');
      row.className = 'row';
      const label = document.createElement('span');
      label.textContent = t('road') + ' ' + (i + 1) + ' · ' + Math.round(track().length * r.at) + ' m';
      row.append(label);
      tip(
        button(row, '', () => edit((l) => l.crossings.splice(i, 1)), 'delete'),
        t('delete') + ' ' + t('road')
      );
      $('crossings').append(row);
    });
    $('addRoad').classList.toggle('active', placing === 'road');
    $('addRoad').querySelector('span').textContent = t(placing === 'road' ? 'cancel' : 'addRoad');
    $('structures').replaceChildren();
    app.layout.structures.forEach((s, i) => {
      if (s.track !== route || s.kind !== 'bridge') return;
      const row = document.createElement('div');
      row.className = 'row';
      const label = document.createElement('span');
      label.textContent = i + 1 + ' · ' + t(s.kind) + ' · ' + s.length + ' m';
      row.append(label);
      const remove = button(row, '', () => edit((l) => l.structures.splice(i, 1)), 'delete');
      tip(remove, t('delete') + ' ' + t(s.kind));
      $('structures').append(row);
    });
    $('addSpan').textContent = t(placing === 'span' ? 'cancel' : 'addSpan');
    $('addSpan').classList.toggle('active', placing === 'span');
    $('signals').checked = app.layout.signals;
    $('wires').checked = app.layout.wires;
    $('sidings').replaceChildren();
    app.layout.sidings.forEach((s, i) => {
      if (s.track !== route) return;
      const row = document.createElement('div');
      row.className = 'row';
      const pick = button(row, s.spur ? 'spur' : 'passing', () => selectSiding(i));
      pick.classList.add('pickSiding');
      pick.classList.toggle('active', i === sidingIndex);
      pick.setAttribute('aria-pressed', String(i === sidingIndex));
      const num = document.createElement('b');
      num.textContent = 'S' + (i + 1);
      const size = document.createElement('small');
      size.textContent = Math.round(track().branches.find((b) => b.config === s).distance) + ' m';
      pick.prepend(num);
      pick.append(size);
      tip(pick, t('editSiding') + ' ' + num.textContent);
      const b = button(row, '', () => removeSiding(i), 'delete');
      tip(b, t('delete') + ' S' + (i + 1));
      $('sidings').append(row);
    });
    sidingView();
    $('assignments').replaceChildren();
    Serra.fleet.forEach((tr, i) => {
      const label = document.createElement('label');
      label.textContent = tr.name;
      const select = document.createElement('select');
      const slot = app.layout.models.indexOf(i);
      const idle = new Option(t('depot'), -1);
      idle.disabled = slot >= 0 && app.layout.models.length <= 2;
      select.add(idle);
      app.lines.forEach((l, j) => select.add(new Option(lineLabel(j), j)));
      select.value = slot < 0 ? -1 : app.layout.assign[slot];
      select.onchange = () =>
        edit((l) => {
          const next = Number(select.value);
          if (next < 0) {
            l.models.splice(slot, 1);
            l.assign.splice(slot, 1);
            return;
          }
          const occupant = l.assign.indexOf(next);
          if (slot < 0) {
            if (occupant >= 0) l.models[occupant] = i;
            else {
              l.models.push(i);
              l.assign.push(next);
            }
          } else {
            if (occupant >= 0) l.assign[occupant] = l.assign[slot];
            l.assign[slot] = next;
          }
        });
      label.append(select);
      $('assignments').append(label);
    });
  }
  const streets = () => app.land.network.roads;
  const currentStreet = () => streets()[street];
  const roadSpot = (p) => project(p.x, p.z, Math.max(-0.78, app.land.height(p.x, p.z) + 0.16));
  const handleSpot = ([x, z]) => roadSpot({ x, z });
  function streetStats(road) {
    $('streetSummary').hidden = !road;
    if (!road) return;
    $('streetLength').value = Math.round(road.length) + ' m';
    $('streetGates').value = road.groups.length;
    $('streetAccess').value = road.access.length;
  }
  function streetsView() {
    street = Math.max(0, Math.min(street, streets().length - 1));
    const road = currentStreet();
    $('streetSettings').hidden = !!draft;
    $('streetSelection').hidden = !road;
    $('newStreet').disabled = app.layout.streets.length >= Serra.streets.maxStreets;
    if (draft) {
      $('drawingTitle').textContent = t(draft.title);
      $('points').textContent = draft.path.length + ' ' + t('points');
      $('finish').disabled = draft.path.length < 2;
      // Preview only committed clicks. The cursor may still be moving the
      // provisional end while we show counts for the last fixed point.
      const key = JSON.stringify(draft.path);
      if (draft.previewKey !== key) {
        draft.previewKey = key;
        draft.preview = null;
        if (Serra.streets.valid([draft.path], app.layout.extent)) {
          const layout = { ...app.layout, streets: app.layout.streets.slice() };
          const legacy = app.land.roads.slice();
          if (!draft.fresh) {
            if (street < layout.streets.length) layout.streets.splice(street, 1);
            else legacy.splice(street - layout.streets.length, 1);
          }
          layout.streets.unshift(draft.path);
          const net = Serra.streets.network(layout, app.lines, app.land, legacy);
          draft.preview = net.roads?.[0];
        }
      }
      streetStats(draft.preview);
      return;
    }
    $('streetList').replaceChildren(
      ...streets().map(
        (r, i) =>
          new Option(
            t('road') + ' ' + (i + 1) + ' · ' + Math.round(r.length) + ' m · ' + r.nodes.length + ' ' + t('points'),
            i
          )
      )
    );
    $('streetList').value = street;
    streetStats(road);
  }
  $('streetList').onchange = (e) => {
    street = Number(e.target.value);
    cancel();
    refresh();
  };
  function streetDraft(title, path = []) {
    cancel();
    draft = { title, path, fresh: title === 'newStreet' };
    refresh();
  }
  $('newStreet').onclick = () => streetDraft('newStreet');
  $('redrawStreet').onclick = () => streetDraft('redraw');
  $('extendStreet').onclick = () => {
    const path = structuredClone(currentStreet().nodes);
    if (selected === 0) path.reverse();
    streetDraft('extendStreet', path);
  };
  function removeStreet(layout) {
    if (street < layout.streets.length) layout.streets.splice(street, 1);
    else layout.crossings.splice(street - layout.streets.length, 1);
  }
  $('dropStreet').onclick = () => edit(removeStreet);
  function saveStreet(path, fresh = false, keep = -1) {
    if (path.some(([x, z], i) => i && Math.hypot(x - path[i - 1][0], z - path[i - 1][1]) < 2)) {
      toast('streetSpacing');
      return false;
    }
    const index = fresh ? app.layout.streets.length : Math.min(street, app.layout.streets.length);
    if (
      !edit((l) => {
        if (!fresh) removeStreet(l);
        l.streets.splice(index, 0, path);
      }, keep)
    )
      return false;
    street = index;
    draft = null;
    $('toast').hidden = true;
    refresh();
    return true;
  }
  function refresh() {
    $('editor').hidden = !app.building || folded;
    $('unfold').hidden = !app.building || !folded;
    if (!app.building) return;
    route = Math.min(route, app.lines.length - 1);
    choice('brushes', tab);
    $('undo').disabled = draft ? !draft.path.length : !undo.length;
    $('redo').disabled = !!draft || !redo.length;
    $('dropCopy').hidden = !store.copies[store.id];
    $('extent').value = app.layout.extent;
    $('restore').disabled =
      $('copy').disabled =
      $('import').disabled =
      $('export').disabled =
      $('dropCopy').disabled =
        !!draft;
    const item = tab === 'select' ? app.layout.items[selected] : null;
    $('selection').hidden = tab !== 'select' || !!item;
    $('transform').hidden = tab !== 'scenery' && !item;
    $('chosen').hidden = !item;
    $('chosen').textContent = item ? t(item.kind) : '';
    $('delete').hidden = selected < 0 || !!draft || !['select', 'track', 'streets'].includes(tab);
    $('delete').disabled =
      (tab === 'track' && track().nodes.length <= 4) || (tab === 'streets' && currentStreet()?.nodes.length <= 2);
    $('angle').textContent = (Math.round((wrap(item?.angle ?? angle, Math.PI * 2) * 180) / Math.PI) % 360) + '°';
    $('scale').textContent = (item?.size ?? size).toFixed(1) + '×';
    $('catalog').hidden = tab !== 'scenery';
    $('trackTools').hidden = tab !== 'track';
    $('streetTools').hidden = tab !== 'streets';
    $('drawing').hidden = !draft;
    $('autoLabel').hidden = tab === 'streets';
    $('finish').textContent = t(tab === 'streets' ? 'saveStreet' : 'finish');
    if (tab === 'streets') streetsView();
    $('terrain').hidden = tab !== 'terrain';
    canvas.classList.toggle('painting', tab === 'scenery' || tab === 'terrain' || !!draft || placing);
    if (tab === 'scenery') paletteView();
    if (tab === 'track') tracksView();
    if (!draft && (tab === 'track' || tab === 'terrain')) hillsView();
    if (tab === 'terrain') {
      choice('sculpt', sculpt);
      choice('biomes', biomes[biome()]);
    }
    invalidate();
  }
  function edit(change, keep = -1, importRecords = false) {
    const copy = structuredClone(app.layout);
    change(copy);
    if (
      copy.crossings.length > 24 ||
      copy.items.length > 360 ||
      copy.strokes.length > 1200 ||
      copy.sidings.length > 18
    ) {
      toast('limit');
      return false;
    }
    if (!app.validLayout(copy)) {
      toast('invalid');
      return false;
    }
    const trackEdit = [
      'nodes',
      'extra',
      'sidings',
      'structures',
      'strokes',
      'hills',
      'extent',
      'biome',
      'stops',
      'links',
    ].some((k) => JSON.stringify(app.layout[k]) !== JSON.stringify(copy[k]));
    const lines =
      trackEdit || copy.crossings.length || copy.streets.length || copy.stops.length || copy.links.length
        ? Serra.routes(copy)
        : null;
    if (trackEdit) {
      // A flattened hill must not leave a dormant tunnel behind. Keep the
      // anchor on the actual summit if a brush has moved it.
      copy.structures = copy.structures.filter((s) => {
        if (s.kind === 'bridge') return true;
        const site = lines[s.track].areas.find((a) => a.choice === s);
        if (!site || site.mode === 'cut') return false;
        s.at = site.at;
        s.length = site.length;
        return true;
      });
      if (Serra.conflicts(lines)) {
        toast(
          chosenSiding() && copy.sidings[sidingIndex]?.nodes
            ? 'sidingPathError'
            : copy.structures.some((s) => s.kind !== 'bridge')
              ? 'hillConflict'
              : 'crossing'
        );
        return false;
      }
    }
    if (trackEdit && !importRecords && copy.records.length) {
      const course = (l, route, i) =>
        JSON.stringify([
          i ? l.extra[i - 1] : l.nodes,
          l.sidings.filter((s) => s.track === i),
          route.structures,
          route.path.map((p) => p.y),
        ]);
      copy.records = copy.records.filter(
        ({ track: i }) => app.lines[i] && course(copy, lines[i], i) === course(app.layout, app.lines[i], i)
      );
    }
    if (trackEdit && lines.flatMap((r) => r.links).length !== copy.links.length) {
      toast('linkError');
      return false;
    }
    if (trackEdit && !importRecords) copy.scores = [];
    if (copy.crossings.length || copy.streets.length || copy.stops.length || copy.links.length) {
      const land = Serra.ground(
        copy,
        lines.flatMap((l) => [l, ...l.branches, ...l.links])
      );
      const legacy = Serra.roads.plans(copy, lines, land);
      if (!legacy) {
        toast('roadBlocked');
        return false;
      }
      const { error, covers } = Serra.streets.network(copy, lines, land, legacy);
      if (!error) {
        land.onRoad = covers;
        if (lines.some((r) => r.links.some((link) => link.path.some((p) => covers(p.x, p.z, 2))))) {
          toast('linkError');
          return false;
        }
        if (Serra.stations.plan(copy, lines, land).filter((s) => s.index >= 0).length !== copy.stops.length) {
          toast('stationError');
          return false;
        }
      }
      if (error) {
        toast(error);
        return false;
      }
    }
    undo.push(app.layout);
    if (undo.length > 45) undo.shift();
    redo.length = 0;
    selected = keep;
    if (
      copy.sidings.length !== app.layout.sidings.length ||
      importRecords ||
      copy.sidings[sidingIndex]?.track !== route
    )
      sidingIndex = -1;
    app.apply(copy);
    return true;
  }
  function history(from, to) {
    if (!from.length) return;
    cancel();
    to.push(app.layout);
    app.apply(from.pop());
  }
  $('undo').onclick = () => {
    if (draft) {
      draft.path.pop();
      refresh();
    } else history(undo, redo);
  };
  $('redo').onclick = () => history(redo, undo);
  $('fold').onclick = $('unfold').onclick = () => {
    folded = !folded;
    refresh();
  };
  $('delete').onclick = () => {
    if (tab === 'streets') {
      const path = currentStreet().nodes.slice();
      path.splice(selected, 1);
      saveStreet(path);
    } else edit((l) => (tab === 'track' ? nodes(l) : l.items).splice(selected, 1));
  };
  function transform(turn, scale) {
    const rotate = (a) => wrap(a + (turn * Math.PI) / 12, Math.PI * 2);
    const resize = (v) => clamp(v + scale, 0.5, 2);
    if (tab === 'scenery') {
      angle = rotate(angle);
      size = resize(size);
      refresh();
    } else if (tab === 'select' && selected >= 0)
      edit((l) => {
        const o = l.items[selected];
        o.angle = rotate(o.angle);
        o.size = resize(o.size);
      }, selected);
  }
  $('leftTurn').onclick = () => transform(-1, 0);
  $('rotate').onclick = () => transform(1, 0);
  $('smaller').onclick = () => transform(0, -0.1);
  $('bigger').onclick = () => transform(0, 0.1);
  $('extent').onchange = (e) => {
    const value = Number(e.target.value);
    if (!edit((l) => (l.extent = value))) {
      $('extent').value = app.layout.extent;
      toast('tooSmall');
    }
  };
  for (const [id, action] of [
    ['addStation', 'platform'],
    ['addLink', 'link'],
  ]) {
    $(id).onclick = () => {
      const enable = placing !== action;
      cancel();
      placing = enable && action;
      if (placing) toast('pickTrack');
      refresh();
    };
  }
  $('addRoad').onclick = () => {
    const enable = placing !== 'road';
    cancel();
    placing = enable && 'road';
    if (placing) toast('pickTrack');
    refresh();
  };
  $('addSpan').onclick = () => {
    const enable = placing !== 'span';
    cancel();
    placing = enable && 'span';
    if (placing) toast('pickTrack');
    refresh();
  };
  $('density').oninput = (e) => app.fill(e.target);
  $('density').onchange = (e) => edit((l) => (l.density = Number(e.target.value)));
  function rangeLabel(el) {
    el.style.setProperty('--pct', (100 * (el.value - el.min)) / (el.max - el.min) + '%');
    el.previousElementSibling.value = el.value + ' m';
  }
  for (const id of ['radius', 'length', 'spanLength']) {
    const el = $(id);
    el.oninput = () => {
      rangeLabel(el);
      if (id === 'length' && chosenSiding()) previewSiding({ length: Number(el.value) });
    };
    rangeLabel(el);
  }
  $('route').onchange = (e) => {
    route = Number(e.target.value);
    cancel();
    refresh();
  };
  function drawLoop(fresh) {
    cancel();
    draft = { fresh, path: [] };
    refresh();
  }
  $('newTrack').onclick = () => drawLoop(true);
  $('redraw').onclick = () => drawLoop(false);
  $('cancel').onclick = () => {
    draft = null;
    cancel();
    refresh();
  };
  $('finish').onclick = () => {
    const { fresh, path } = draft;
    if (tab === 'streets') return saveStreet(path, fresh);
    if (
      edit((l) => {
        if (fresh) l.extra.push(path);
        else if (route) l.extra[route - 1] = path;
        else l.nodes = path;
        const index = fresh ? l.extra.length : route;
        if (!fresh) {
          l.stops = l.stops.filter((s) => s.track !== index);
          l.links = l.links.filter((s) => s.track !== index && s.to !== index);
        }
        if (!fresh) l.crossings = l.crossings.filter((s) => s.track !== index);
        if (!fresh) l.structures = l.structures.filter((s) => s.track !== index);
        if ($('autoBridges').checked && Serra.valid(path, l.extent)) Serra.autoBridges(l, index);
      })
    ) {
      if (fresh) route = app.lines.length - 1;
      draft = null;
      refresh();
    }
  };
  $('dropTrack').onclick = () => {
    if (route < 2) return;
    edit(
      (l) => {
        l.extra.splice(route - 1, 1);
        l.links = l.links.filter((s) => s.track !== route && s.to !== route);
        for (const s of l.links) {
          if (s.track > route) s.track--;
          if (s.to > route) s.to--;
        }
        for (const key of ['crossings', 'records', 'stops']) {
          l[key] = l[key].filter((s) => s.track !== route);
          for (const s of l[key]) if (s.track > route) s.track--;
        }
        l.structures = l.structures.filter((s) => s.track !== route);
        for (const s of l.structures) if (s.track > route) s.track--;
        l.sidings = l.sidings.filter((s) => s.track !== route);
        for (const s of l.sidings) if (s.track > route) s.track--;
        l.assign = l.assign.map((n) => (n > route ? n - 1 : n === route ? -1 : n));
        const vacant = l.assign.indexOf(-1);
        if (vacant >= 0) {
          const free = Array.from({ length: l.extra.length + 1 }, (_, i) => i).find((i) => !l.assign.includes(i));
          if (free == null) {
            l.assign.splice(vacant, 1);
            l.models.splice(vacant, 1);
          } else l.assign[vacant] = free;
        }
      },
      -1,
      true
    );
  };
  for (const id of ['wires', 'signals']) $(id).onchange = (e) => edit((l) => (l[id] = e.target.checked));
  $('place').onclick = () => {
    const enable = placing !== 'siding';
    cancel();
    placing = enable && 'siding';
    refresh();
  };
  $('restore').onclick = () => {
    if (confirm(t('confirm')))
      edit((l) => {
        const start = store.copies[store.id]?.starter;
        const original = start ? Serra.newLayout(start) : Serra.initial(app.baseId());
        delete l.sky;
        delete l.flat;
        delete l.biome;
        delete l.fuji;
        Object.assign(l, original);
      });
  };
  $('export').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(app.layout, null, 2)], { type: 'application/json' }));
    a.download = 'serra-rail-' + app.sceneName(store.id) + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('import').onclick = () => $('file').click();
  $('file').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 512000) return toast('bad');
      const l = JSON.parse(await file.text());
      if (!app.validLayout(l)) return toast('bad');
      if (confirm(t('confirm')))
        edit(
          (copy) => {
            for (const k of [
              'stops',
              'links',
              'pilots',
              'scores',
              'sky',
              'fuji',
              'flat',
              'nodes',
              'extra',
              'sidings',
              'assign',
              'models',
              'structures',
              'crossings',
              'streets',
              'records',
              'extent',
              'hills',
              'items',
              'density',
              'strokes',
              'biome',
              'wires',
              'signals',
            ]) {
              if (k in l) copy[k] = l[k];
              else delete copy[k];
            }
          },
          -1,
          true
        );
    } catch {
      toast('bad');
    }
  };
  function sceneDialog(fresh) {
    const count = Object.keys(store.copies).length;
    if (count >= 20) return toast('limit');
    $('sceneTitle').textContent = t(fresh ? 'newSceneTitle' : 'copy');
    $('saveScene').textContent = t(fresh ? 'create' : 'save');
    $('sceneOptions').hidden = !fresh;
    if (fresh) {
      $('sceneSize').replaceChildren(...Array.from($('extent').options, (o) => new Option(o.text, o.value)));
      $('sceneBiome').replaceChildren(...biomes.map((key, i) => new Option(t(key), i)));
    }
    const prefix = fresh ? t('newSceneTitle') : app.sceneName(store.id).slice(0, 31);
    let n = count + 1;
    const names = new Set(Object.values(store.copies).map((c) => c.name));
    while (names.has(prefix + ' ' + n)) n++;
    $('layoutName').value = prefix + ' ' + n;
    $('copyDialog').showModal();
    $('layoutName').select();
  }
  $('copy').onclick = () => sceneDialog(false);
  $('cancelCopy').onclick = () => $('copyDialog').close();
  $('copyForm').onsubmit = (e) => {
    e.preventDefault();
    const name = $('layoutName').value.trim();
    if (!name) return;
    let id = 3;
    while (store.copies[id]) id++;
    const old = store.id;
    const fresh = !$('sceneOptions').hidden;
    const starter = fresh
      ? { extent: Number($('sceneSize').value), biome: Number($('sceneBiome').value) }
      : store.copies[old]?.starter;
    store.copies[id] = { name, base: fresh ? 0 : app.baseId(), starter };
    store.lines[id] = fresh ? Serra.newLayout(starter) : structuredClone(app.layout);
    store.id = id;
    $('copyDialog').close();
    if (!app.save()) {
      delete store.lines[id];
      delete store.copies[id];
      store.id = old;
      return;
    }
    app.changeScene(id);
    if (fresh) {
      folded = false;
      app.build();
      open('track');
    }
  };
  $('dropCopy').onclick = () => {
    if (!store.copies[store.id] || !confirm(t('confirmCopy'))) return;
    const base = app.baseId();
    delete store.copies[store.id];
    delete store.lines[store.id];
    app.changeScene(base);
    app.save();
  };
  function key(e) {
    if (e.target === $('stopName') || e.target === $('sidingMetres')) return true;
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (!['y', 'z'].includes(k)) return false;
      e.preventDefault();
      $(k === 'y' || e.shiftKey ? 'redo' : 'undo').click();
      return true;
    }
    if (k === 'escape') {
      if (draft) $('cancel').click();
      else {
        cancel();
        refresh();
      }
      return false;
    }
    if (k === 'enter' && draft) {
      $('finish').click();
      return true;
    }
    if (['delete', 'backspace'].includes(k) && (selected >= 0 || chosenSiding())) {
      e.preventDefault();
      if (placing === 'point') $('addSidingPoint').click();
      else if (chosenSiding() && sidingHandle >= 0) $('dropSidingPoint').click();
      else if (chosenSiding()) removeSiding(sidingIndex);
      else $('delete').click();
      return true;
    }
    if (k === 'q' || k === 'e') {
      transform(k === 'e' ? 1 : -1, 0);
      return true;
    }
    return false;
  }
  // Convert the tilted orthographic frustum back to map coordinates.
  // Handles lie on the rail plane. Objects rest on the sculpted terrain.
  const unit = () => (overhead.right - overhead.left) / canvas.clientWidth;
  const slope = () => overhead.userData.slope || 0;
  const origin = () => overhead.position.z - overhead.position.y * slope() - overhead.top * Math.hypot(1, slope());
  const project = (x, z, y = 0) => ({
    x: (x - overhead.position.x - overhead.left) / unit(),
    y: (z - origin() - y * slope()) / unit(),
  });
  const ground = (p) => [
    clamp(p.x * unit() + overhead.position.x + overhead.left, -188 * app.layout.extent, 188 * app.layout.extent),
    clamp(p.y * unit() + origin(), -122 * app.layout.extent, 122 * app.layout.extent),
  ];
  function surface(p) {
    const [x, z] = ground(p);
    let depth = z;
    for (let i = 0; i < 3; i++)
      depth = clamp(
        z + slope() * Math.max(-1.4, app.land.height(x, depth)),
        -122 * app.layout.extent,
        122 * app.layout.extent
      );
    return [x, depth];
  }
  const itemSpot = (v) => project(v.x, v.z, app.land.height(v.x, v.z) + Math.min(3, spacing[v.kind] * 0.26) * v.size);
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function closest(points, p, radius) {
    let best = -1;
    points.forEach((v, i) => {
      const q = Array.isArray(v) ? project(...v, pointHeight(v)) : v.kind ? itemSpot(v) : project(v.x, v.z, v.y);
      const d = distance(q, p);
      if (d < radius) {
        radius = d;
        best = i;
      }
    });
    return best;
  }
  function pointHeight(v) {
    const [a, b] = v;
    let min = Infinity,
      height = 0;
    for (const q of track().path) {
      const d = (q.x - a) ** 2 + (q.z - b) ** 2;
      if (d < min) {
        height = q.y;
        min = d;
      }
    }
    return height;
  }
  function onLine(p) {
    const index = closest(track().path, p, Math.max(13, 2 / unit()));
    if (index < 0) return null;
    const at = index / (track().path.length - 1);
    return { at: at === 1 ? 0 : at, point: track().path[index] };
  }
  const railSpot = (p) => project(p.x, p.z, p.y);
  function sidingPin(b, active) {
    const p = railSpot(b.path[Math.floor(b.path.length / 2)]);
    // Offset the badge while editing so even a handle at the midpoint
    // can be grabbed without dragging the entire turnout.
    if (active) {
      const toolbar = $('zoom');
      const edge = p.x + 14 > toolbar.offsetLeft ? toolbar.offsetTop + toolbar.offsetHeight : 0;
      p.y += p.y > edge + 42 ? -28 : 28;
    }
    return p;
  }
  const handlePin = (b, i) => project(...b.nodes[i], b.path[b.handles[i]].y);
  function hitSiding(p) {
    if (!p || draft || placing || (tab !== 'track' && tab !== 'select')) return null;
    const lines = tab === 'track' ? [track()] : app.lines;
    const current = chosenSiding() && currentBranch();
    if (current) {
      const handle = current.nodes.findIndex((_, i) => distance(p, handlePin(current, i)) < 10);
      if (handle >= 0) return { branch: current, handle };
      if (distance(p, railSpot(current.path[0])) < 9) return { branch: current };
      if (distance(p, railSpot(current.path.at(-1))) < 9) return { branch: current, resize: true };
    }
    let best = null,
      radius = 8;
    for (const line of lines)
      for (const b of line.branches) {
        if (distance(p, sidingPin(b, b === current)) <= 13) return { branch: b, badge: true };
        const index = closest(b.path, p, radius);
        if (index < 0) continue;
        const d = distance(p, railSpot(b.path[index]));
        // Keep the main line and its control points selectable at a turnout.
        if (b !== current && closest(line.path, p, d + 1) >= 0) continue;
        best = b === current ? { branch: b, insert: index } : { branch: b };
        radius = d;
      }
    return best;
  }
  function previewPoint(op) {
    const branch = currentBranch();
    const nodes = branch.nodes.slice();
    const index = op.insert ?? branch.handles[op.handle] ?? branch.path.length - 1;
    const p = branch.path[index];
    const [x, z] = ground({ x: op.x, y: op.y + (slope() * p.y) / unit() });
    if (op.resize) return previewSiding({ nodes, tip: [x, z] });
    let handle = op.handle;
    if (op.insert != null) {
      handle = branch.handles.filter((i) => i < index).length;
      const snap = !op.moved && distance(railSpot(p), op) < 8;
      nodes.splice(handle, 0, snap ? [p.x, p.z] : [x, z]);
    } else nodes[handle] = [x, z];
    previewSiding({ nodes }, false, handle);
  }
  function dragSiding(op) {
    if (!op.moved || op.siding !== sidingIndex) return;
    if (op.handle != null || op.insert != null || (op.resize && chosenSiding().spur)) return previewPoint(op);
    const line = track();
    const pointer = op.offset ? { x: op.x - op.offset.x, y: op.y - op.offset.y } : op;
    const index = closest(line.path, pointer, Infinity);
    const offTrack = distance(pointer, railSpot(line.path[index])) > 16 + 14 / unit();
    if (op.lastSample === index && op.offTrack === offTrack) return;
    op.lastSample = index;
    op.offTrack = offTrack;
    // Subtract the grab point, so dragging the middle doesn't shift
    // the entrance under the pointer. Both directions wrap at the lap post.
    const delta = (index - op.anchor) / (line.path.length - 1);
    if (op.resize) {
      const shift = Serra.junctions.delta(delta, 1) * line.sign * line.length;
      const length = clamp(Math.round(chosenSiding().length + shift), 80, Number($('length').max));
      $('length').value = length;
      rangeLabel($('length'));
      previewSiding({ length }, offTrack);
    } else {
      const at = delta === 0 ? chosenSiding().at : wrap(chosenSiding().at + delta, 1);
      showStart(at);
      previewSiding({ at }, offTrack);
    }
  }
  function streetDown(op) {
    const nodes = draft?.path ?? currentStreet()?.nodes ?? [];
    const handle = nodes.findIndex((p) => distance(handleSpot(p), op) < 10);
    if (handle >= 0) {
      op.move = true;
      if (draft) op.handle = handle;
      else selected = handle;
    } else if (!draft) {
      selected = -1;
      let best = Math.max(10, 4 / unit());
      for (const [index, road] of streets().entries()) {
        road.path.forEach((p, i) => {
          const d = distance(roadSpot(p), op);
          if (d >= best) return;
          best = d;
          op.hit = { index, i };
        });
      }
    }
    refresh();
  }
  function streetUp(op, point) {
    if (draft) {
      if (op.move) {
        if (op.moved) draft.path[op.handle] = point;
        else if (op.handle === draft.path.length - 1 && draft.path.length >= 2) $('finish').click();
      } else if (draft.path.length < Serra.streets.maxPoints) draft.path.push(point);
      else toast('limit');
      refresh();
      return;
    }
    if (op.move && op.moved) {
      const path = currentStreet().nodes.slice();
      path[selected] = point;
      return saveStreet(path, false, selected);
    }
    if (op.hit && !op.moved) {
      const { index, i } = op.hit;
      if (street !== index) {
        street = index;
        refresh();
        return;
      }
      const road = currentStreet(),
        path = road.nodes.slice();
      if (path.length >= Serra.streets.maxPoints) return toast('limit');
      const insert = road.segments[i],
        p = road.path[i];
      path.splice(insert, 0, [p.x, p.z]);
      return saveStreet(path, false, insert);
    }
    if (!op.moved && !op.move && !currentStreet()) streetDraft('newStreet', [point]);
  }
  function down(op, e) {
    drag = op;
    cursor = op;
    op.pan = e.button !== 0 || e.shiftKey;
    if (op.pan) return;
    if (tab === 'streets') return streetDown(op);
    const [x, z] = tab === 'track' ? ground(op) : surface(op);
    if (tab === 'scenery' || tab === 'terrain') {
      op.samples = [[x, z]];
      return;
    }
    if (placing === 'point') {
      op.siding = sidingIndex;
      op.insert = closest(currentBranch().path, op, Infinity);
      previewPoint(op);
      return;
    }
    if (draft || placing) return;
    const hit = hitSiding(op);
    if (hit) {
      op.resize = hit.resize;
      op.handle = hit.handle;
      op.insert = hit.insert;
      op.siding = app.layout.sidings.indexOf(hit.branch.config);
      if (op.siding !== sidingIndex) selectSiding(op.siding);
      sidingHandle = op.handle ?? -1;
      sidingView();
      op.anchor = closest(track().path, op, Infinity);
      if (hit.badge) {
        const line = track();
        const d = line.length * chosenSiding().at + (line.sign * chosenSiding().length) / 2;
        const mid = railSpot(line.point(d));
        op.anchor = closest(line.path, mid, Infinity);
        op.offset = { x: op.x - mid.x, y: op.y - mid.y };
      }
      if (op.insert != null) previewPoint(op);
      canvas.classList.add('grabSiding');
      invalidate();
      return;
    }
    const wasEditing = !!chosenSiding();
    sidingIndex = sidingHandle = -1;
    sidingPreview = null;
    const trackMode = tab === 'track';
    selected = wasEditing ? -1 : closest(trackMode ? track().nodes : app.layout.items, op, trackMode ? 10 : 13);
    op.move = selected >= 0;
    if (!op.move && trackMode && !wasEditing) op.insert = onLine(op);
    refresh();
  }
  function move(op) {
    if (op.pan) return false;
    if (op.siding != null) {
      dragSiding(op);
      return true;
    }
    if (op.samples) {
      const step = tab === 'terrain' ? Number($('radius').value) * 0.54 : spacing[model] * size;
      const [x, z] = tab === 'track' ? ground(op) : surface(op);
      const [a, b] = op.samples.at(-1);
      const length = Math.hypot(x - a, z - b);
      for (let d = step; d <= length; d += step)
        op.samples.push([a + ((x - a) * d) / length, b + ((z - b) * d) / length]);
      return true;
    }
    return op.move || !!draft || placing;
  }
  function allowed(x, z, kind) {
    return (
      !app.land.network.onStreet(x, z, Math.min(8, spacing[kind] * 0.4)) &&
      app.land.clearance(x, z) >= Math.min(8, 2.65 + spacing[kind] * 0.35) &&
      app.land.lake(x, z) >= 1.05
    );
  }
  function up(op) {
    drag = cursor = null;
    if (op.pan) return;
    if (op.siding != null) {
      if (!sidingPreview || op.siding !== sidingIndex) return;
      if (op.offTrack) {
        sidingPreview = null;
        sidingView();
        invalidate();
        return toast('pickTrack');
      }
      const { patch, handle, blocked } = sidingPreview;
      if (placing === 'point') {
        placing = false;
        canvas.classList.remove('painting');
      }
      if (blocked && patch.nodes) {
        sidingPreview = null;
        sidingView();
        invalidate();
        return toast('sidingPathError');
      }
      return changeSiding(patch, handle);
    }
    if (tab === 'streets') return streetUp(op, surface(op));
    const [x, z] = tab === 'track' ? ground(op) : surface(op);
    if (draft) {
      if (draft.path.length >= 4 && distance(project(...draft.path[0]), op) < 14) return $('finish').click();
      if (draft.path.length === 64) return toast('limit');
      draft.path.push([x, z]);
      refresh();
      return;
    }
    if (placing) {
      const hit = onLine(op);
      if (!hit) return toast('pickTrack');
      if (placing === 'platform' || placing === 'link') {
        const at = hit.at;
        const link =
          placing === 'link'
            ? Serra.junctions.suggest(app.layout, app.lines, route, at, Number($('linkTo').value))
            : null;
        if (placing === 'link' && !link) return toast('linkError');
        const name = $('stopName').value.trim() || 'P' + (app.layout.stops.length + 1);
        if (edit((l) => (link ? l.links.push(link) : l.stops.push({ track: route, at, name })))) {
          if (!link) $('stopName').value = '';
          placing = false;
          $('toast').hidden = true;
          refresh();
        }
        return;
      }
      if (placing === 'road') {
        if (edit((l) => l.crossings.push({ track: route, at: hit.at }))) {
          placing = false;
          $('toast').hidden = true;
          refresh();
        }
        return;
      }
      if (placing === 'span') {
        const span = { track: route, at: hit.at, kind: 'bridge', length: Number($('spanLength').value) };
        if (edit((l) => l.structures.push(span))) {
          placing = false;
          $('toast').hidden = true;
          refresh();
        }
        return;
      }
      const config = {
        track: route,
        at: hit.at,
        length: Number($('length').value),
        side: Number($('side').value),
        spur: $('junction').value === 'spur',
        enabled: false,
      };
      if (edit((l) => l.sidings.push(config))) selectSiding(app.layout.sidings.length - 1);
      return;
    }
    if (op.move && op.moved) {
      if (tab === 'track')
        return edit((l) => {
          const height = pointHeight(track().nodes[selected]);
          nodes(l)[selected] = [x, clamp(z + slope() * height, -122 * l.extent, 122 * l.extent)];
        }, selected);
      if (!allowed(x, z, app.layout.items[selected].kind)) return toast('blocked');
      return edit((l) => Object.assign(l.items[selected], { x, z }), selected);
    }
    if (op.insert && !op.moved) {
      // A point can be closer to the next control vertex on an uneven curve.
      // Associate it with the preceding arc-length sample instead.
      const indices = track().nodes.map(([a, b]) =>
        closest(track().path, project(a, b, pointHeight([a, b])), Infinity)
      );
      const n = indices.filter((i) => i <= op.insert.at * (track().path.length - 1) + 0.001).length;
      const p = op.insert.point;
      return edit((l) => nodes(l).splice(n, 0, [p.x, p.z]), n);
    }
    if (!op.samples) return;
    if (tab === 'terrain') {
      const radius = Number($('radius').value);
      if (
        edit((l) => {
          for (const [a, b] of op.samples) l.strokes.push([a, b, radius, sculpt]);
        })
      ) {
        const [a, b] = op.samples.at(-1);
        let best = radius * 2;
        for (const area of sites) {
          const p = app.lines[area.track].point(area.at * app.lines[area.track].length);
          const distance = Math.hypot(a - p.x, b - p.z);
          if (distance < best) {
            hill = area;
            route = area.track;
            best = distance;
          }
        }
        hillsView();
      }
    } else {
      const valid = op.samples.filter(([a, b]) => allowed(a, b, model));
      if (!valid.length) return toast('blocked');
      edit((l) => {
        for (const [x, z] of valid) l.items.push({ x, z, kind: model, size, angle });
      });
    }
  }
  function hover(p) {
    if (cursor === p) return;
    cursor = p;
    if (placing === 'point') {
      if (p) previewPoint({ ...p, insert: closest(currentBranch().path, p, Infinity) });
      else {
        sidingPreview = null;
        sidingView();
        invalidate();
      }
      return;
    }
    canvas.classList.toggle('grabSiding', !!hitSiding(p));
    if (tab === 'terrain' || tab === 'scenery' || draft || placing) draw();
  }
  function dot(p, r, fill, stroke = '#fff', width = 1.3) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function stroke(path, tint, width) {
    ctx.beginPath();
    for (const v of path) ctx.lineTo(v.x, v.y);
    ctx.strokeStyle = tint;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function drawStreets() {
    const dark = '#152834',
      mint = '#64f9d3',
      amber = '#ffbf4f';
    const screen = (path) => path.map(roadSpot);
    const ribbon = (path, ink) => {
      const points = screen(path);
      ctx.lineJoin = 'round';
      stroke(points, ink, Math.max(7, 8 / unit()) + 2);
      stroke(points, dark, Math.max(5, 8 / unit()) - 1);
      ctx.setLineDash([6, 4]);
      stroke(points, ink, 1.6);
      ctx.setLineDash([]);
    };
    function markers(r, active) {
      for (const g of r.groups) {
        for (const d of [g.a, g.b]) dot(roadSpot(r.at(d)), 4.4, dark, '#ff786b', 2.4);
      }
      for (const a of r.access) {
        const path = screen(a.path);
        stroke(path, dark, 5);
        stroke(path, active ? mint : '#acc1bb', 2.6);
        dot(path[0], 3.4, mint, dark);
      }
    }
    for (const [i, r] of streets().entries()) {
      const active = street === i && !draft;
      if ((active && drag?.move && drag.moved) || (draft && !draft.fresh && street === i)) continue;
      ribbon(r.path, active ? amber : '#9cb6c1');
      markers(r, active);
    }
    const nodes = (draft?.path ?? currentStreet()?.nodes ?? []).slice();
    if (drag?.move && drag.moved) nodes[draft ? drag.handle : selected] = surface(drag);
    const handles = nodes.map(handleSpot);
    if (draft && cursor && !drag && nodes.length && distance(handles.at(-1), cursor) > 10) nodes.push(surface(cursor));
    if (nodes.length >= 2 && (draft || (drag?.move && drag.moved))) ribbon(Serra.streets.curve(nodes).path, mint);
    if (draft?.preview && !drag?.moved) markers(draft.preview, true);
    handles.forEach((p, i) => {
      const end = i === 0 || i === handles.length - 1;
      dot(p, i === selected ? 9 : end ? 7.5 : 6, i === selected || end ? mint : amber, dark, 1.6);
      dot(p, 2.5, dark, dark, 0.5);
    });
  }
  function draw() {
    marks.hidden = !app.building;
    if (!app.building) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (marks.width !== w * 2 || marks.height !== h * 2) {
      marks.width = w * 2;
      marks.height = h * 2;
      marks.style.width = w + 'px';
      marks.style.height = h + 'px';
    }
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const amber = '#ffba42',
      dark = '#132328',
      mint = '#64f9d3';
    if (tab === 'streets') drawStreets();
    function markSiding(b) {
      const index = app.layout.sidings.indexOf(b.config);
      const active = index === sidingIndex;
      const branch = (active && sidingPreview?.branch) || b;
      const ink = active && sidingPreview?.blocked ? '#ff655a' : mint;
      const points = branch.path.map(railSpot);
      if (active && sidingPreview) {
        ctx.setLineDash([4, 4]);
        stroke(b.path.map(railSpot), '#ffffffaa', 2);
        ctx.setLineDash([]);
      }
      if (tab === 'track') {
        stroke(points, dark, active ? 6 : 3.5);
        stroke(points, ink, active ? 3.5 : 1.7);
      }
      if (active) {
        dot(points[0], 6.5, ink, dark, 2);
        dot(points.at(-1), 6, dark, ink, 2);
      }
      const p = sidingPin(branch, active);
      if (active) {
        const mid = sidingPin(branch, false);
        stroke([mid, p], dark, 3);
        stroke([mid, p], ink, 1.5);
        branch.nodes.forEach((_, i) => {
          const pt = handlePin(branch, i);
          const picked = (sidingPreview?.handle ?? sidingHandle) === i;
          if (picked) dot(pt, 11, ink + '45', ink, 1.5);
          dot(pt, picked ? 7.5 : 6.5, picked ? '#fff' : ink, dark, 1.8);
          dot(pt, 2.4, dark, dark, 0.5);
        });
      }
      dot(p, active ? 13 : 11, active ? ink : dark, active ? dark : ink, active ? 2 : 1.3);
      ctx.fillStyle = active ? dark : ink;
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('S' + (index + 1), p.x, p.y + 3.5);
    }
    if (tab === 'select') {
      for (const line of app.lines) for (const b of line.branches) markSiding(b);
      app.layout.items.forEach((o, i) => {
        const chosen = i === selected;
        const p = chosen && drag?.move ? drag : itemSpot(o);
        if (chosen) dot(p, Math.max(10, (spacing[o.kind] * o.size * 0.55) / unit()), '#ffbf432b', amber, 2);
        else dot(p, 2.6, '#a4ffe7', dark, 1);
      });
    }
    if (tab === 'track') {
      const line = track();
      const drawLink = (link) => {
        const points = link.path.map((p) => project(p.x, p.z, p.y));
        stroke(points, dark, 5);
        stroke(points, '#c697ff', 3);
        dot(points.at(-1), 4, '#c697ff', dark);
      };
      for (const l of app.lines) for (const link of l.links) drawLink(link);
      if (!draft)
        for (const station of app.land.stops.filter((s) => s.track === route)) {
          const r = app.lines[station.track],
            p = r.point(station.center);
          const pin = project(p.x, p.z, 3);
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = dark;
          const w = ctx.measureText(station.name).width + 12;
          ctx.fillRect(pin.x - w / 2, pin.y - 22, w, 16);
          ctx.fillStyle = mint;
          ctx.fillText(station.name, pin.x, pin.y - 10);
        }
      if (cursor && (placing === 'platform' || placing === 'link')) {
        const hit = onLine(cursor);
        if (hit) {
          const suggestion =
            placing === 'link' &&
            Serra.junctions.suggest(app.layout, app.lines, route, hit.at, Number($('linkTo').value));
          if (suggestion) {
            const path = Serra.junctions.preview(suggestion, app.lines);
            if (path) drawLink(path);
          } else if (placing === 'platform') {
            stroke(
              Array.from({ length: 63 }, (_, i) => {
                const q = line.point(hit.at * line.length + i - 31);
                return project(q.x, q.z, q.y);
              }),
              mint,
              10
            );
          }
        }
      }
      let curve = line.path;
      if (draft || (drag?.move && drag.moved)) {
        const path = draft ? draft.path : line.nodes.map((v, i) => (i === selected ? ground(drag) : v));
        if (path.length > 2)
          curve = new THREE.CatmullRomCurve3(
            path.map(([a, b]) => vec(a, 0, b)),
            true
          ).getPoints(320);
        else curve = path.map(([a, b]) => vec(a, 0, b));
      }
      const path = curve.map((p) => project(p.x, p.z, p.y));
      stroke(path, '#131a20bb', 4.5);
      stroke(path, amber, 2);
      if (draft && cursor && draft.path.length) {
        ctx.setLineDash([6, 4]);
        stroke([project(...draft.path.at(-1)), cursor], mint, 2);
        ctx.setLineDash([]);
      }
      function markSpan(s, number) {
        const color = s.kind === 'bridge' ? '#7cdaff' : '#efafff';
        const path = Array.from({ length: 72 }, (_, j) => {
          const p = line.point(s.at * line.length + (j / 71 - 0.5) * s.length);
          return project(p.x, p.z, p.y);
        });
        stroke(path, dark, 6);
        stroke(path, color, 3);
        if (number) {
          const p = path[36];
          dot(p, 9, dark, color);
          ctx.fillStyle = color;
          ctx.textAlign = 'center';
          ctx.font = 'bold 11px sans-serif';
          ctx.fillText(number, p.x, p.y + 4);
        }
      }
      if (!draft && !drag?.move)
        app.layout.structures.forEach((s, i) => {
          if (s.track === route && s.kind === 'bridge') markSpan(s, i + 1);
        });
      if (!draft && !drag?.move) {
        const start = line.point(line.start),
          pin = project(start.x, start.z, start.y);
        stroke([pin, { x: pin.x, y: pin.y - 23 }], dark, 3);
        for (let j = 0; j < 3; j++)
          for (let k = 0; k < 5; k++) {
            ctx.fillStyle = (j + k) % 2 ? dark : '#fff';
            ctx.fillRect(pin.x + k * 3, pin.y - 23 + j * 3, 3, 3);
          }
        const roadMark = (road, preview) => {
          const path = [road.at(road.from), road.at(road.to)].map((p) => project(p.x, p.z, p.y));
          stroke(path, dark, Math.max(7, 7 / unit()));
          ctx.setLineDash([4, 3]);
          stroke(path, preview ? mint : '#f6e3a0', 1.8);
          ctx.setLineDash([]);
          for (const z of [road.a, road.b]) {
            const p = road.at(z);
            dot(project(p.x, p.z), 4.2, preview ? mint : '#ff655a');
          }
        };
        for (const r of app.land.roads) roadMark(r, false);
        if (placing === 'road' && cursor) {
          const hit = onLine(cursor);
          if (hit) {
            const r = Serra.roads.plan({ track: route, at: hit.at }, app.lines, app.land, app.layout.items);
            if (r && !app.land.onRoad(r.origin.x, r.origin.z, 7)) roadMark(r, true);
            else dot(cursor, 9, '#ff655aaa');
          }
        }
      }
      if (placing === 'span' && cursor) {
        const hit = onLine(cursor);
        if (hit) markSpan({ kind: 'bridge', at: hit.at, length: Number($('spanLength').value) });
      }
      if (placing === 'siding' && cursor) {
        const hit = onLine(cursor);
        if (hit) {
          const branch = Serra.siding(line, {
            at: hit.at,
            track: route,
            length: Number($('length').value),
            side: Number($('side').value),
            spur: $('junction').value === 'spur',
          });
          stroke(
            branch.path.map((p) => project(p.x, p.z, p.y)),
            mint,
            4
          );
        }
      }
      if (!placing && !chosenSiding())
        (draft?.path ?? line.nodes).forEach((v, i) => {
          const chosen = i === selected || (draft && i === 0);
          const p = chosen && drag?.move ? drag : project(...v, draft ? 0 : pointHeight(v));
          dot(p, chosen ? 9 : 6, chosen ? mint : amber, dark, 1.5);
          dot(p, 2.5, dark, dark, 0.5);
        });
      if (!draft) for (const b of line.branches) markSiding(b);
    }
    if (hill && (tab === 'track' || tab === 'terrain') && !draft && !placing && !drag?.move) {
      const route = app.lines[hill.track];
      const color = hill.mode === 'tunnel' ? '#e9aaff' : hill.mode === 'climb' ? mint : amber;
      const path = Array.from({ length: 75 }, (_, i) => {
        const p = route.point(hill.start + (hill.length * i) / 74);
        return project(p.x, p.z, p.y);
      });
      stroke(path, dark, 5.5);
      stroke(path, color, 2.8);
      const peak = route.point(hill.at * route.length);
      const p = project(peak.x, peak.z, peak.y);
      const label = metres(hill.height);
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      const w = ctx.measureText(label).width + 14;
      ctx.strokeStyle = color;
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.roundRect(p.x - w / 2, p.y - 34, w, 19, 5);
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillText(label, p.x, p.y - 21);
      stroke([{ x: p.x, y: p.y - 15 }, p], color, 1.6);
    }
    if (cursor && (tab === 'scenery' || tab === 'terrain') && !drag?.pan) {
      const painting = tab === 'terrain';
      const samples = drag?.samples ?? [surface(cursor)];
      const radius = painting ? Number($('radius').value) : spacing[model] * size * 0.5;
      for (const [x, z] of samples) {
        const p = project(x, z, Math.max(-1.4, app.land.height(x, z)));
        const ink = painting ? (sculpt === 'water' ? '#75ceff' : amber) : allowed(x, z, model) ? mint : '#ff655a';
        dot(p, Math.max(4, radius / unit()), ink + '37', ink);
        if (!painting) stroke([p, { x: p.x + Math.sin(angle) * 12, y: p.y + Math.cos(angle) * 12 }], ink, 2);
      }
    }
  }
  return {
    reset,
    cancel,
    refresh,
    key,
    down,
    move,
    up,
    draw,
    hover,
    drawing: () => !!draft,
    createScene: () => sceneDialog(true),
  };
};
