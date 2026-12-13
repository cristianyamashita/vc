// A bookmark is a view on foot, independent of the last session, vehicle and jobs.
Tokyo.bookmarks = (life, firstPerson, travel, navigate, drawPlan) => {
  const { $, t, icon } = UI;
  const key = 'vc.tokyoStroll.bookmarks.v1';
  const form = $('save-place'),
    input = $('place-name'),
    list = $('saved-places');
  const status = $('place-status');
  let entries = [];

  function read() {
    try {
      const data = JSON.parse(localStorage.getItem(key) || '[]');
      return data.filter(
        (p) =>
          p &&
          typeof p.name === 'string' &&
          p.name.trim() &&
          [p.x, p.z, p.view, p.pitch].every(Number.isFinite) &&
          p.x >= -Tokyo.border &&
          p.x <= Tokyo.east &&
          Math.abs(p.z) <= Tokyo.border &&
          typeof p.upper === 'boolean' &&
          typeof p.firstPerson === 'boolean',
      );
    } catch {
      return [];
    }
  }
  function message(id) {
    status.hidden = !id;
    status.textContent = id ? t(id) : '';
  }
  function write(next) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      message('placeError');
      return false;
    }
    entries = next;
    message();
    render();
    drawPlan();
    return true;
  }
  function select({ name, x, z, view, pitch, firstPerson, upper }) {
    // Route to the nearest street on the correct level. For fast travel
    // keep the exact pose, even when the viewpoint is far from a road.
    if ($('trace').checked) return navigate({ name, x, z, parking: { x, z, upper } });
    travel({ x, z, view, angle: view, pitch, firstPerson, upper });
  }
  function render() {
    input.placeholder = t('placeName');
    list.replaceChildren();
    for (const entry of entries) {
      const row = document.createElement('div');
      const visit = document.createElement('button');
      visit.innerHTML = icon('bookmark');
      const name = document.createElement('span');
      visit.title = name.textContent = entry.name;
      visit.append(name);
      visit.onclick = () => select(entry);
      const remove = document.createElement('button');
      remove.innerHTML = icon('trash');
      remove.title = t('removePlace');
      remove.setAttribute('aria-label', remove.title + ' · ' + entry.name);
      remove.onclick = () => {
        if (confirm(t('removePrompt').replace('{name}', () => entry.name)))
          write(entries.filter((p) => p !== entry));
      };
      row.append(visit, remove);
      list.append(row);
    }
  }
  function onFoot() {
    return !life.player.car && !life.drone.active;
  }
  input.oninput = () => {
    form.querySelector('button').disabled = !input.value.trim();
    message();
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name || !onFoot()) return;
    if (entries.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      message('usedName');
      input.select();
      return;
    }
    const { x, z, view, pitch, upper } = life.player;
    if (!write([{ name, x, z, view, pitch, upper: !!upper, firstPerson: firstPerson() }, ...entries])) return;
    input.value = '';
    input.oninput();
    $('travel-list').scrollTop = 0;
    list.querySelector('button').focus({ preventScroll: true });
  };
  function open() {
    entries = read();
    form.hidden = !onFoot();
    input.value = '';
    input.oninput();
    render();
    $('travel-list').scrollTop = 0;
  }
  addEventListener('translate', render);
  addEventListener('storage', (e) => {
    if (!$('atlas').open || (e.key !== key && e.key !== null)) return;
    entries = read();
    render();
    if ($('shops').hidden) drawPlan();
  });
  return {
    open,
    select,
    get entries() {
      return entries;
    },
  };
};
