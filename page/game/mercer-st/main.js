(() => {
  const $ = (id) => document.getElementById(id);
  const strings = {
    en: {
      location: 'Choose location',
      sumida: 'Sumida',
      day: 'Daylight',
      bridge: 'Viaduct',
      sumidaHelp: 'Explore Sumida',
      sumidaIntro:
        'Explore Sumida, Tokyo, from the tiled office building to the railway bridge. Double-click or double-tap a spot to zoom in.',
      sumidaHints: [
        'Check the red vending machine.',
        'Look near the bicycles.',
        'Search the hedge by the entrance.',
        'Look up at the blue rooftop sign.',
        'Try the bridge railing.',
      ],

      block: 'Block',
      street: 'Street',
      train: 'Subway',
      corner: 'Corner',
      pause: 'Pause',
      play: 'Resume',
      full: 'Full screen',
      theme: 'Switch theme',
      language: 'Language',
      hour: 'Time of day',
      time: 'Change time',
      weather: 'Weather',
      climate: 'Change weather',
      help: 'Explore Mercer St',
      close: 'Close',
      city: 'Interactive 3D city block',
      home: 'Reset camera',
      in: 'Zoom in',
      out: 'Zoom out',
      cats: 'Find the cats · Show a hint',
      orbit: 'Orbit',
      drag: 'Drag or use arrow keys',
      pan: 'Pan',
      shift: 'Shift + drag or two fingers',
      zoom: 'Zoom',
      wheel: 'Wheel, pinch or + / −',
      views: 'Camera views',
      space: 'Space',
      intro:
        'Look around a miniature neighborhood, from the water tower down to the subway. Double-click or double-tap a spot to zoom in.',
      hunt: 'Five cats are hiding here. Tap each one to find it. The cat counter gives hints and starts a new round after you find them all.',
      credit: 'This page was heavily inspired by a YouTube video by {author}.',
      hints: [
        'One cat loves the diner.',
        'Try the front steps near the bookstore.',
        'Look up near the water tower.',
        'A passenger is waiting on the right of the platform.',
        'Check the fire escape above the bakery.',
      ],
      win: 'All five cats found!',
      found: 'Cat found',
      again: 'New search',
      loading: 'Lighting the scene…',
      error: 'The scene could not load. Check WebGL and your connection, then reload.',
      clear: 'After the rain',
      rain: 'Rain',
      dry: 'Dry streets',
      night: 'Night',
      twilight: 'Twilight',
      sunset: 'Sunset',
    },
    pt: {
      location: 'Escolher local',
      sumida: 'Sumida',
      day: 'Dia',
      bridge: 'Viaduto',
      sumidaHelp: 'Explorar Sumida',
      sumidaIntro:
        'Explore Sumida, em Tóquio, do prédio de pastilhas ao viaduto ferroviário. Dê dois cliques ou dois toques em um ponto para aproximar a câmera.',
      sumidaHints: [
        'Procure na máquina de bebidas vermelha.',
        'Olhe perto das bicicletas.',
        'Procure na cerca viva da entrada.',
        'Olhe para a placa azul na cobertura.',
        'Veja a mureta do viaduto.',
      ],

      block: 'Quarteirão',
      street: 'Rua',
      train: 'Metrô',
      corner: 'Esquina',
      pause: 'Pausar',
      play: 'Continuar',
      full: 'Tela cheia',
      theme: 'Trocar tema',
      language: 'Idioma',
      hour: 'Horário',
      time: 'Mudar horário',
      weather: 'Clima',
      climate: 'Mudar clima',
      help: 'Explorar Mercer St',
      close: 'Fechar',
      city: 'Quarteirão interativo em 3D',
      home: 'Restaurar câmera',
      in: 'Aproximar',
      out: 'Afastar',
      cats: 'Encontre os gatos · Ver dica',
      orbit: 'Girar',
      drag: 'Arraste ou use as setas',
      pan: 'Deslocar',
      shift: 'Shift + arrastar ou dois dedos',
      zoom: 'Zoom',
      wheel: 'Roda do mouse, pinça ou + / −',
      views: 'Vistas',
      space: 'Espaço',
      intro:
        'Explore o bairro em miniatura, da caixa-d’água até o metrô. Dê dois cliques ou dois toques em um ponto para aproximar a câmera.',
      hunt: 'Há cinco gatos escondidos. Toque em cada um para encontrá-lo. O contador de gatos dá dicas e permite jogar de novo depois de encontrar todos.',
      credit: 'Esta página foi fortemente inspirada em um vídeo de {author} no YouTube.',
      hints: [
        'Um gato adora a lanchonete.',
        'Procure nos degraus perto da livraria.',
        'Olhe para o alto, perto da caixa-d’água.',
        'Um passageiro espera à direita na plataforma.',
        'Veja a escada de incêndio acima da padaria.',
      ],
      win: 'Você encontrou os cinco gatos!',
      found: 'Gato encontrado',
      again: 'Nova busca',
      loading: 'Iluminando a cena…',
      error: 'Não foi possível abrir a cena. Confira o WebGL e a conexão e recarregue a página.',
      clear: 'Após a chuva',
      rain: 'Chuva',
      dry: 'Rua seca',
      night: 'Noite',
      twilight: 'Crepúsculo',
      sunset: 'Pôr do sol',
    },
    ja: {
      location: '場所を選択',
      sumida: '墨田区',
      day: '昼',
      bridge: '高架橋',
      sumidaHelp: '墨田区の探索',
      sumidaIntro:
        'タイル張りのビルから鉄道の高架橋まで、東京の墨田区を探索しましょう。ダブルクリックかダブルタップでその場所に近づけます。',
      sumidaHints: [
        '赤い自動販売機を見てみよう。',
        '自転車の近くを探そう。',
        '入口の生け垣を探してみよう。',
        '屋上の青い看板を見上げてみよう。',
        '高架橋の手すりを見てみよう。',
      ],

      block: '街区',
      street: '通り',
      train: '地下鉄',
      corner: '街角',
      pause: '一時停止',
      play: '再開',
      full: '全画面表示',
      theme: 'テーマを切り替える',
      language: '言語',
      hour: '時間帯',
      time: '時間帯を変える',
      weather: '天気',
      climate: '天気を変える',
      help: 'Mercer St の探索',
      close: '閉じる',
      city: '操作できる3Dの街並み',
      home: 'カメラを戻す',
      in: '拡大',
      out: '縮小',
      cats: '猫を探す・ヒントを見る',
      orbit: '回転',
      drag: 'ドラッグまたは矢印キー',
      pan: '移動',
      shift: 'Shift＋ドラッグまたは指2本',
      zoom: 'ズーム',
      wheel: 'ホイール、ピンチまたは ＋ / −',
      views: '視点',
      space: 'スペース',
      intro: '給水塔から地下鉄までミニチュアの街を見てみましょう。ダブルクリックかダブルタップでその場所に近づけます。',
      hunt: '隠れた猫は5匹。見つけたらタップしましょう。猫のカウンターを押すとヒントが表示され、全員見つけた後はもう一度遊べます。',
      credit: 'このページは、{author} さんの YouTube 動画に強く影響を受けて制作しました。',
      hints: [
        '食堂が大好きな猫がいます。',
        '本屋の近くの階段を見てみよう。',
        '給水塔の近くの屋上を見上げてみよう。',
        'ホームの右側で電車を待っています。',
        'パン屋の上の非常階段を探そう。',
      ],
      win: '5匹全部見つけました！',
      found: '猫を発見',
      again: 'もう一度探す',
      loading: '街に明かりを灯しています…',
      error: '読み込めませんでした。WebGLと接続を確認し、再読み込みしてください。',
      clear: '雨上がり',
      rain: '雨',
      dry: '晴れ',
      night: '夜',
      twilight: '夕暮れ',
      sunset: '夕日',
    },
  };
  const paths = {
    block: 'm12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
    street: 'M3 21V6l9-3v18M12 9h8v12M1 21h22M7 9v1m0 4v1m9-2v1m0 3v1',
    train: 'M5 15V6q0-3 3-3h8q3 0 3 3v9q0 3-3 3H8q-3 0-3-3ZM5 11h14M8 15h.5m7 0h.5M8 18l-3 4m11-4 3 4',
    corner: 'M3 21V9l10-5v17M3 13l10-4M17 21V3m0 4h5l-2 2 2 2h-5M1 21h21',
    full: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
    minus: 'M5 12h14',
    plus: 'M5 12h14M12 5v14',
    close: 'M6 6l12 12M18 6 6 18',
    home: 'M4 11a8 8 0 1 1 2 7M4 5v6h6',
    cat: 'M3 4l5 3q4-1.5 8 0l5-3v9q0 7-9 7t-9-7ZM8 12v1m8-1v1m-5 2h2',
    pause: 'M8 5v14m8-14v14',
    play: 'M6 4v16l13-8Z',
    moon: 'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
    sun: 'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M19 5l-1.4 1.4M5 19l1.4-1.4M19 19l-1.4-1.4',
    sunset: 'M6 15a6 6 0 1 1 12 0M3 15h18M6 19h12M12 3v2M3 7l2 2m16-2-2 2',
    rain: 'M5 15a4 4 0 0 1 1-8 6 6 0 0 1 11 1 4 4 0 0 1 2 7M9 15l-2 5m7-5-2 5m7-2-1 3',
    clear: 'M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0c0-4-5-8-7-12ZM9 14q0 3 3 3',
    dry: 'M6 18a5 5 0 0 1 0-10 6 6 0 0 1 11 1 4.5 4.5 0 0 1 1 9Z',
  };
  const icon = (key) =>
    `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${key === 'pause' ? 3.5 : 1.8}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
  document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  let tokyo = location.hash === '#sumida';
  let lang,
    theme,
    weather = tokyo ? 2 : 0,
    hour = tokyo ? 3 : 0,
    paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const times = ['night', 'sunset', 'twilight', 'day'],
    skies = ['clear', 'rain', 'dry'];
  let dirty = true,
    timeout;
  const localText = { help: 'sumidaHelp', intro: 'sumidaIntro', hints: 'sumidaHints', train: 'bridge' };
  const t = (key) => strings[lang][(tokyo && localText[key]) || key];
  function describe(el, s) {
    el.title = s;
    el.setAttribute('aria-label', s);
  }
  function update() {
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = theme;
    $('lang-switcher').value = lang;
    $('location').value = tokyo ? 'sumida' : 'mercer';
    document.title = tokyo ? t('sumida') + ' · Mercer St' : 'Mercer St';
    document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));
    const [before, after] = t('credit').split('{author}');
    const credit = $('credit');
    credit.replaceChildren(before, credit.querySelector('a'), after);
    document.querySelectorAll('[data-label]').forEach((el) => describe(el, t(el.dataset.label)));
    $('pause').innerHTML = icon(paused ? 'play' : 'pause');
    describe($('pause'), t(paused ? 'play' : 'pause'));
    $('weather').innerHTML = icon(skies[weather]);
    describe($('weather'), t('climate') + ' · ' + t(skies[weather]));
    $('hour').querySelector('i').innerHTML = icon(['moon', 'sun', 'sunset', 'sun'][hour]);
    $('hour').querySelector('span').textContent = ['21:40', '18:10', '19:20', '10:30'][hour];
    describe($('hour'), t('time') + ' · ' + t(times[hour]));
    $('theme-switcher').innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
    $('loading').textContent = t($('loading').dataset.error ? 'error' : 'loading');
    $('message').hidden = true;
    dirty = true;
  }
  function sync() {
    try {
      lang = localStorage.getItem('app_lang');
      theme = localStorage.getItem('app_theme');
    } catch {}
    lang = lang || navigator.language.slice(0, 2);
    if (!Object.hasOwn(strings, lang)) lang = 'en';
    theme = theme === 'light' ? 'light' : 'dark';
    update();
  }
  function save(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {}
    update();
  }
  sync();
  addEventListener('storage', (e) => {
    if (['app_theme', 'app_lang'].includes(e.key)) sync();
  });
  addEventListener('message', (e) => {
    if (e.origin === location.origin && e.data?.type === 'os-host-sync') sync();
  });
  $('lang-switcher').onchange = (e) => save('app_lang', (lang = e.target.value));
  $('theme-switcher').onclick = () => save('app_theme', (theme = theme === 'dark' ? 'light' : 'dark'));
  function message(s) {
    clearTimeout(timeout);
    $('message').textContent = s;
    $('message').hidden = false;
    timeout = setTimeout(() => ($('message').hidden = true), 3400);
  }
  const guide = $('guide');
  $('help').onclick = () => guide.showModal();
  guide.onclick = (e) => {
    const box = guide.getBoundingClientRect();
    if (
      e.target === guide &&
      (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
    )
      guide.close();
  };
  $('full').hidden = !document.fullscreenEnabled;
  $('full').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  $('pause').onclick = () => {
    paused = !paused;
    update();
  };
  function lighting() {
    if (!Mercer.uniforms) return;
    const u = Mercer.uniforms;
    u.tokyo.value = Number(tokyo);
    u.day.value = Number(hour === 3);
    u.dusk.value = [0, 1, 0.34, 0][hour];
    u.wet.value = [1, 1.28, 0][weather];
  }
  $('hour').onclick = () => {
    hour = (hour + 1) % (tokyo ? 4 : 3);
    lighting();
    update();
    message(t(times[hour]));
  };
  $('weather').onclick = () => {
    weather = (weather + 1) % 3;
    lighting();
    update();
    message(t(skies[weather]));
  };
  async function start() {
    const { renderer, T } = Mercer;
    const canvas = $('city'),
      gpu = renderer(canvas);
    await Mercer.textures();
    const places = new Map();
    let place, cats;
    let width,
      height,
      shot = 0,
      manual = false,
      clock = 0;
    const mercerViews = [
      [0, 4.5, 0, 0.47, 0.335, 44.4, 55],
      [4.72, 2.42, 4.12, 0.185, 0.144, 11.54, 12.7],
      [2.2, -3.92, 7, 0.181, 0.076, 8.33, 10.5],
      [9.35, 2.42, 4.41, 1.466, 0.057, 6.84, 7.62],
    ];
    const sumidaViews = [
      [0, 9.3, -1.6, 0.38, 0.322, 44.8, 57],
      [-2.5, 2.65, 2, 0.27, 0.126, 10.8, 13],
      [11.46, 3.87, -9.2, 0.04, 0.044, 12.1, 11, 0.51],
      [6.42, 10.99, -0.82, 0.447, -0.402, 29.2, 18.2, 1],
    ];
    const current = {},
      goal = {},
      focus = new T.Vector3();
    const clamp = T.MathUtils.clamp;
    function view(i) {
      shot = i;
      manual = false;
      const [x, y, z, a, e, high, wide, lens = 0] = (tokyo ? sumidaViews : mercerViews)[i];
      const size = Math.max(high, (wide * height) / width);
      Object.assign(goal, { x, y, z, a, e, size, lens });
      if (current.a !== undefined) current.a = a + Math.atan2(Math.sin(current.a - a), Math.cos(current.a - a));
      document.querySelectorAll('[data-shot]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.shot === i)));
      dirty = true;
    }
    function resize() {
      width = canvas.clientWidth || 1;
      height = canvas.clientHeight || 1;
      gpu.resize(width, height);
      if (!manual) view(shot);
      dirty = true;
    }

    function pan(dx, dy) {
      const k = goal.size / height;
      goal.x = clamp(goal.x - k * (dx * Math.cos(goal.a) + dy * Math.sin(goal.e) * Math.sin(goal.a)), -23, 23);
      goal.y = clamp(goal.y + k * dy * Math.cos(goal.e), -7.5, tokyo ? 31 : 22);
      goal.z = clamp(goal.z + k * (dx * Math.sin(goal.a) - dy * Math.sin(goal.e) * Math.cos(goal.a)), tokyo ? -16 : -11, 12);
      manual = dirty = true;
    }
    function orbit(dx, dy) {
      const turn = clamp(4.2 / width, 0.003, 0.008);
      goal.a -= dx * turn;
      goal.e = clamp(goal.e + dy * clamp(1.75 / height, 0.00165, 0.004), tokyo && goal.lens ? -0.62 : 0, 1.32);
      manual = dirty = true;
    }
    function zoom(f, x = width / 2, y = height / 2) {
      const old = goal.size;
      const next = clamp(old * f, 2.35, Math.max(70, (60 * height) / width));
      pan((width / 2 - x) * (1 - next / old), (height / 2 - y) * (1 - next / old));
      goal.size = next;
    }
    $('in').onclick = () => zoom(0.78);
    $('out').onclick = () => zoom(1 / 0.78);
    $('home').onclick = () => view(0);
    document.querySelectorAll('[data-shot]').forEach((b) => (b.onclick = () => view(+b.dataset.shot)));
    const count = () => cats.filter((c) => c.found).length;
    function score() {
      $('cats').querySelector('span').textContent = count() + ' / ' + cats.length;
      dirty = true;
    }
    $('cats').onclick = () => {
      if (count() === cats.length) {
        cats.forEach((c) => (c.light.visible = c.found = false));
        score();
        message(t('again'));
        view(0);
      } else message(t('hints')[cats.findIndex((c) => !c.found)]);
    };
    const ray = new T.Raycaster();
    function visible(object) {
      for (let o = object; o; o = o.parent) if (!o.visible) return false;
      return true;
    }
    function firstHit() {
      return ray.intersectObjects(Mercer.scene.children, true).find((hit) => visible(hit.object));
    }
    function pickCat(x, y) {
      const { camera } = Mercer;
      const candidates = cats
        .map((c) => {
          const v = c.point.clone().project(camera);
          return { cat: c, dist: Math.hypot(x - ((v.x + 1) * width) / 2, y - ((1 - v.y) * height) / 2), v };
        })
        .filter(({ cat, dist }) => !cat.found && visible(cat.g) && dist < Math.max(14, (0.49 * height) / current.size));
      for (const { cat, v } of candidates.sort((a, b) => a.dist - b.dist)) {
        ray.setFromCamera(v, camera);
        const hit = firstHit();
        if (hit && hit.distance + 0.68 < ray.ray.origin.distanceTo(cat.point)) continue;
        cat.light.visible = cat.found = true;
        score();
        message(t(count() === cats.length ? 'win' : 'found'));
        return true;
      }
      return false;
    }
    const points = new Map();
    let drag, previousTap;
    function gesture() {
      const [p, q] = points.values();
      return q ? { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, d: Math.hypot(p.x - q.x, p.y - q.y) } : p;
    }
    function coords(e) {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }
    canvas.oncontextmenu = (e) => e.preventDefault();
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      const p = coords(e);
      points.set(e.pointerId, p);
      drag = { ...p, pan: e.shiftKey || e.button !== 0, moved: points.size > 1 };
    };
    canvas.onpointermove = (e) => {
      if (!points.has(e.pointerId)) return;
      const before = gesture();
      points.set(e.pointerId, coords(e));
      const after = gesture();
      const dx = after.x - before.x,
        dy = after.y - before.y;
      const mx = Math.abs(after.x - drag.x),
        my = Math.abs(after.y - drag.y);
      if (!drag.moved && Math.hypot(mx, my) > 4) {
        drag.moved = true;
        drag.axis = mx > my * 2 ? 'yaw' : my > mx * 2 ? 'pitch' : 'free';
      }
      if (!drag.moved) return;
      if (points.size > 1) {
        pan(dx, dy);
        if (after.d > 3 && before.d > 3) zoom(before.d / after.d, after.x, after.y);
      } else if (drag.pan || e.shiftKey) pan(dx, dy);
      else {
        // Ignore small deviations in a horizontal swipe. A deliberate
        // change of direction releases the axis without a jump.
        if (drag.axis === 'yaw' && my > Math.max(18, mx * 0.36)) drag.axis = 'free';
        if (drag.axis === 'pitch' && mx > Math.max(18, my * 0.36)) drag.axis = 'free';
        orbit(drag.axis === 'pitch' ? 0 : dx, drag.axis === 'yaw' ? 0 : dy);
      }
    };
    canvas.onpointerup = (e) => {
      points.delete(e.pointerId);
      if (drag.moved || drag.pan) return;
      const { x, y } = coords(e),
        now = performance.now();
      if (pickCat(x, y)) previousTap = null;
      else if (previousTap && now - previousTap.time < 370 && Math.hypot(x - previousTap.x, y - previousTap.y) < 22) {
        ray.setFromCamera({ x: (x * 2) / width - 1, y: 1 - (y * 2) / height }, Mercer.camera);
        const hit = firstHit();
        if (hit) Object.assign(goal, { x: hit.point.x, y: hit.point.y, z: hit.point.z });
        else pan(width / 2 - x, height / 2 - y);
        zoom(0.5);
        previousTap = null;
      } else previousTap = { x, y, time: now };
    };
    canvas.onlostpointercapture = canvas.onpointercancel = (e) => points.delete(e.pointerId);
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const { x, y } = coords(e);
        zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 0.035 : 0.0014), -0.48, 0.48)), x, y);
      },
      { passive: false },
    );
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'SELECT') return;
      if (e.key === '?') {
        e.preventDefault();
        if (guide.open) guide.close();
        else guide.showModal();
        return;
      }
      if (guide.open) return;
      const key = e.key.toLowerCase();
      if (['1', '2', '3', '4'].includes(key)) view(+key - 1);
      else if (key.startsWith('arrow')) {
        const dx = key === 'arrowleft' ? 35 : key === 'arrowright' ? -35 : 0;
        const dy = key === 'arrowup' ? 25 : key === 'arrowdown' ? -25 : 0;
        if (e.shiftKey) pan(dx, dy);
        else orbit(dx, dy);
      } else {
        const id = { ' ': 'pause', f: 'full', r: 'home', t: 'hour', w: 'weather', '+': 'in', '=': 'in', '-': 'out' }[key];
        if (!id || $(id).hidden) return;
        $(id).click();
      }
      e.preventDefault();
    });
    // Build each miniature on first visit and keep its own clock and cat hunt.
    function visit() {
      if (place) Object.assign(place, { hour, weather, clock });
      tokyo = location.hash === '#sumida';
      if (!places.has(tokyo)) {
        const world = Mercer.createWorld(tokyo);
        Object.assign(Mercer, world);
        const smoke = tokyo ? null : Mercer.block();
        const train = tokyo ? Mercer.sumida() : Mercer.rail();
        const fixedCount = Mercer.street.children.length;
        const life = Mercer.life(train);
        Mercer.street.children.slice(fixedCount).forEach((g) => (g.userData.moving = true));
        places.set(tokyo, { world, smoke, train, life, clock: 0, weather: tokyo ? 2 : 0, hour: tokyo ? 3 : 0 });
      }
      place = places.get(tokyo);
      Object.assign(Mercer, place.world);
      cats = place.world.cats;
      for (const lamp of Mercer.uniforms.headlights.value) lamp.set(99, 99, 1, 0);
      ({ clock, hour, weather } = place);
      lighting();
      update();
      score();
      previousTap = null;
      points.clear();
      view(0);
      Object.assign(current, goal);
    }
    $('location').onchange = (e) => {
      location.hash = e.target.value;
      canvas.focus({ preventScroll: true });
    };
    addEventListener('hashchange', () => {
      if (tokyo !== (location.hash === '#sumida')) visit();
    });
    resize();
    visit();
    new ResizeObserver(resize).observe(canvas);
    let last = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = clamp((now - last) * 0.001, 0, 0.095);
      last = now;
      const play = !paused && !guide.open;
      if (!play && !dirty) return;
      if (play) clock += dt;
      place.smoke?.(clock);
      place.train.move(clock);
      place.life(clock, weather);
      dirty = false;
      for (const key in goal) {
        const d = goal[key] - current[key];
        if (Math.abs(d) < 0.0002) current[key] = goal[key];
        else {
          const rate = points.size ? 34 : 11;
          current[key] += d * (1 - Math.exp(-dt * rate));
          dirty = true;
        }
      }
      const { x, y, z, a, e, size } = current;
      focus.set(x, y, z);
      Mercer.setView(focus, a, e, size, width / height, current.lens);
      gpu.draw();
    }
    canvas.addEventListener('webglcontextrestored', () => {
      dirty = true;
    });
    frame(last);
    $('loading').hidden = true;
  }
  start().catch((err) => {
    console.error(err);
    $('loading').dataset.error = 'true';
    $('loading').textContent = t('error');
  });
})();
