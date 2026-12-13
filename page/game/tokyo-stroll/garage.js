// Create the showroom only when opened, and redraw only when the view changes.
Tokyo.garage = ({ player, fares, makeBike }, hud) => {
  const { T, bikes, yen } = Tokyo;
  const { $, t } = UI;
  const dialog = $('garage'),
    view = $('bike-view'),
    confirm = $('bike-confirm');
  const money = (n) => (n < 0 ? '−' : '') + yen(Math.abs(n));
  let selected, render, lastX;
  function studio() {
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
    const renderer = new T.WebGLRenderer({ canvas: view, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const bike = makeBike(scene);
    bike.hasDriver = false;
    Tokyo.rideScooter(bike, 0, 0, 0, false, 0, 0);
    bike.body.rotation.set(0, 0, 0);
    scene.add(new T.HemisphereLight(0xf5fbff, 0xcbdbf9, 1.65));
    const light = (x, y, z, tint, intensity) => {
      const lamp = new T.DirectionalLight(tint, intensity);
      lamp.position.set(x, y, z);
      scene.add(lamp);
    };
    light(3, 5, 2, 0xfff6e6, 2.18);
    light(-1, 2, -4, 0xe2f4ff, 2.6);
    camera.position.set(0, 1.72, 5);
    camera.lookAt(0, 0.76, 0);
    const size = new T.Vector2();
    let angle = -0.54;
    return (turn = 0) => {
      if (!dialog.open) return;
      const w = view.clientWidth,
        h = view.clientHeight;
      if (!w || !h) return;
      renderer.getSize(size);
      if (w !== size.x || h !== size.y) renderer.setSize(w, h, false);
      const half = Math.max(1, (1.32 * h) / w);
      camera.top = half;
      camera.bottom = -half;
      camera.left = (-half * w) / h;
      camera.right = -camera.left;
      camera.updateProjectionMatrix();
      bike.equip(selected);
      angle += turn;
      bike.g.rotation.y = angle;
      renderer.render(scene, camera);
    };
  }
  const options = bikes.map((spec) => {
    const button = document.createElement('button');
    button.dataset.model = spec.id;
    button.style.setProperty('--paint', '#' + spec.color.toString(16).padStart(6, '0'));
    button.innerHTML = '<span></span><small></small>';
    button.onclick = () => {
      selected = spec;
      update();
    };
    $('bike-list').append(button);
    return button;
  });
  function update() {
    if (!dialog.open) return;
    const current = player.car.spec;
    bikes.forEach((spec, i) => {
      const b = options[i];
      b.firstChild.textContent = spec.name || t('stock');
      b.lastChild.textContent =
        spec === current
          ? t('equipped')
          : fares.owns(spec.id)
            ? spec.price
              ? t('owned')
              : t('included')
            : yen(spec.price);
      b.setAttribute('aria-pressed', String(spec === selected));
    });
    const speed = Math.round(selected.speed * 3.6);
    $('bike-speed').textContent = speed + ' km/h';
    $('bike-speed').nextElementSibling.value = speed;
    $('bike-strength').textContent = selected.strength.toLocaleString(document.documentElement.lang) + '×';
    $('bike-strength').nextElementSibling.value = selected.strength;
    const owned = fares.owns(selected.id);
    const loan = owned ? 0 : Math.max(0, selected.price - Math.max(0, fares.balance));
    const after = fares.balance - selected.price;
    $('bike-balance').textContent = money(fares.balance);
    $('bike-balance').classList.toggle('owing', fares.balance < 0);
    $('bike-loan').hidden = !loan;
    $('bike-loan').lastElementChild.textContent = yen(loan);
    $('bike-after').hidden = owned;
    $('bike-after').lastElementChild.textContent = money(after);
    $('bike-after').classList.toggle('owing', after < 0);
    $('bike-terms').hidden = !loan;
    confirm.disabled = selected === current;
    confirm.textContent = t(confirm.disabled ? 'equipped' : owned ? 'equip' : loan ? 'financeBike' : 'buyBike');
    render ??= studio();
    render();
  }
  function open() {
    if (player.car?.type !== 'scooter' || dialog.open) return;
    selected = player.car.spec;
    dialog.showModal();
    update();
    options[bikes.indexOf(selected)].focus();
  }
  $('garage-open').onclick = open;
  confirm.onclick = () => {
    if (!dialog.open || !fares.changeBike(selected.id)) return;
    dialog.close();
    hud();
  };
  view.onpointerdown = (e) => {
    lastX = e.clientX;
    view.setPointerCapture(e.pointerId);
  };
  view.onpointermove = (e) => {
    if (!view.hasPointerCapture(e.pointerId)) return;
    render((e.clientX - lastX) * 0.015);
    lastX = e.clientX;
  };
  view.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      render(e.key === 'ArrowLeft' ? -0.25 : 0.25);
    }
  };
  new ResizeObserver(() => render?.()).observe(view);
  addEventListener('translate', update);
  return open;
};
