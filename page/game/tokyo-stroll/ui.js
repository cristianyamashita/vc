const UI = (() => {
  const $ = (id) => document.getElementById(id);
  const words = {
    en: {
      brastel: 'Brastel',
      olinas: 'Olinas Kinshichō',
      kinshi: 'Kinshi Park',
      museum: 'Edo-Tokyo Museum',
      castalia: 'Castalia Honjo-Azumabashi',
      basudev: 'BasuDev',
      custom: 'Map point',
      jumpHint: 'Tap anywhere to travel',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      help: 'Help',
      map: 'Map',
      camera: 'Change camera',
      copyLink: 'Copy link',
      shareView: 'Copy link to current position',
      copied: 'Link copied',
      manualCopy: 'Automatic copying is unavailable. Copy the link below.',
      shareHelp:
        'Use the link button next to the camera to share your position and viewing angle. If you’re driving, the link opens in the same car, stopped.',
      first: 'First person',
      third: 'Third person',
      time: 'Time of day',
      weather: 'Weather',
      clear: 'Clear',
      rain: 'Rain',
      heavy: 'Heavy rain',
      snowing: 'Snow',
      full: 'Full screen',
      language: 'Language',
      theme: 'Theme',
      scene: 'Explore Tokyo',
      enter: 'Enter car',
      exit: 'Exit car',
      close: 'Close',
      mapTitle: 'Sumida · Tokyo',
      travel: 'Fast travel',
      go: 'Forward',
      back: 'Reverse',
      left: 'Left',
      right: 'Right',
      move: 'Forward / back',
      steer: 'Step sideways / steer',
      look: 'Look around',
      drag: 'Drag · ← →',
      run: 'Run',
      ride: 'Enter or exit a nearby car',
      brake: 'Brake',
      space: 'Space',
      reset: 'Return to starting point',
      intro:
        'Walk the streets between Ryōgoku and Tokyo Skytree. Approach a car and press E to drive, or use the button on screen. Keep to the left.',
      trace: 'Route from here',
      navigate: 'Route',
      arrived: 'Arrived',
      tips: 'The arrow points along the green route. The distance follows streets to the destination, initially the street beside the Skytree. Routes are for the game and allow both directions.',
      directory: 'Shops',
      search: 'Shop or area',
      all: 'All categories',
      dining: 'Restaurants',
      drinks: 'Pubs & bars',
      coffee: 'Cafés & bakeries',
      grocery: 'Groceries',
      health: 'Pharmacies & optics',
      stay: 'Hotels',
      service: 'Services',
      shop: 'Retail',
      visit: 'Go to this street',
      pinOnly: 'Map only',
      source:
        'Roads and businesses come from OpenStreetMap. Buildings and some sidewalks use data adapted from PLATEAU. Some stores follow their published hours. Listings and hours may change. Façades, sidewalks, traffic and landmarks are approximate. Route 315 crosses over the riverside street at Brastel. The expressway is scenery.',
      lookup:
        'Tap a storefront to see it on the map. Zoom or drag the map and tap anywhere to jump to the nearest free spot. Choose Route to walk or drive there. Search by name or area. Some shops appear only on the map. Interiors are illustrative and cannot be entered.',
      towerView: 'Tower View-dōri',
      ryogoku: 'Ryōgoku',
      kokugikan: 'Kokugikan',
      yokoami: 'Yokoamichō Park',
      honjo: 'Honjo',
      azuma: 'Azumabashi',
      skytree: 'Tokyo Skytree',
      narihira: 'Narihira',
      oshiage: 'Oshiage',
      asakusa: 'Asakusa',
      kuramae: 'Kuramae',
      sumida: 'Sumida',
      error: 'Could not start 3D. Check your connection and WebGL, then reload.',
      edge: 'Edge of the map',
      noExit: 'Move to a wider spot to get out.',
      loading: 'Building the streets of Sumida…',
    },
    pt: {
      brastel: 'Brastel',
      olinas: 'Olinas Kinshichō',
      kinshi: 'Parque Kinshi',
      museum: 'Museu Edo-Tóquio',
      castalia: 'Castalia Honjo-Azumabashi',
      basudev: 'BasuDev',
      custom: 'Ponto no mapa',
      jumpHint: 'Toque no mapa para saltar',
      zoomIn: 'Ampliar',
      zoomOut: 'Reduzir',
      help: 'Ajuda',
      map: 'Mapa',
      camera: 'Trocar câmera',
      copyLink: 'Copiar link',
      shareView: 'Copiar link da posição atual',
      copied: 'Link copiado',
      manualCopy: 'Não foi possível copiar automaticamente. Copie o link abaixo.',
      shareHelp:
        'Use o botão de link ao lado da câmera para compartilhar sua posição e o ângulo da câmera. Se estiver dirigindo, quem abrir o link estará no mesmo carro, parado.',
      first: '1ª pessoa',
      third: '3ª pessoa',
      time: 'Horário',
      weather: 'Clima',
      clear: 'Tempo bom',
      rain: 'Chuva',
      heavy: 'Chuva forte',
      snowing: 'Neve',
      full: 'Tela cheia',
      language: 'Idioma',
      theme: 'Tema',
      scene: 'Explorar Tóquio',
      enter: 'Entrar no carro',
      exit: 'Sair do carro',
      close: 'Fechar',
      mapTitle: 'Sumida · Tóquio',
      travel: 'Viagem rápida',
      go: 'Avançar',
      back: 'Recuar',
      left: 'Esquerda',
      right: 'Direita',
      move: 'Avançar / recuar',
      steer: 'Andar de lado / virar o carro',
      look: 'Olhar ao redor',
      drag: 'Arrastar · ← →',
      run: 'Correr',
      ride: 'Entrar ou sair de um carro próximo',
      brake: 'Frear',
      space: 'Espaço',
      reset: 'Voltar ao ponto de partida',
      intro:
        'Caminhe entre Ryōgoku e a Tokyo Skytree. Aproxime-se de um carro e pressione E para dirigir ou use o botão na tela. Mantenha-se à esquerda.',
      trace: 'Traçar rota daqui',
      navigate: 'Traçar rota',
      arrived: 'Chegou',
      tips: 'A seta indica a direção da linha verde. A distância segue as ruas até o destino, inicialmente a rua ao lado da Skytree. As rotas são do jogo e permitem os dois sentidos.',
      directory: 'Comércios',
      search: 'Loja ou bairro',
      all: 'Todas as categorias',
      dining: 'Restaurantes',
      drinks: 'Bares',
      coffee: 'Cafés e padarias',
      grocery: 'Mercados e conveniências',
      health: 'Farmácias e óticas',
      stay: 'Hotéis',
      service: 'Serviços',
      shop: 'Lojas',
      visit: 'Ir até a rua',
      pinOnly: 'Só no mapa',
      source:
        'Ruas e comércios vêm do OpenStreetMap. Os prédios e parte das calçadas usam dados adaptados do PLATEAU. Algumas vitrines seguem os horários publicados pelas lojas. Lojas e horários podem mudar. Fachadas, calçadas, trânsito e monumentos são aproximações. A 315 passa sobre a rua da Brastel. A via expressa faz parte da paisagem.',
      lookup:
        'Toque em uma vitrine para ver a loja no mapa. Amplie ou arraste o mapa e toque em qualquer lugar para saltar ao ponto livre mais próximo. Use Traçar rota para ir a pé ou de carro. Busque por nome ou bairro. Algumas lojas aparecem só no mapa. Os interiores são ilustrativos e não permitem entrada.',
      towerView: 'Tower View-dōri',
      ryogoku: 'Ryōgoku',
      kokugikan: 'Kokugikan',
      yokoami: 'Parque Yokoamichō',
      honjo: 'Honjo',
      azuma: 'Azumabashi',
      skytree: 'Tokyo Skytree',
      narihira: 'Narihira',
      oshiage: 'Oshiage',
      asakusa: 'Asakusa',
      kuramae: 'Kuramae',
      sumida: 'Sumida',
      error: 'Não foi possível iniciar o 3D. Confira a conexão e o WebGL e recarregue a página.',
      edge: 'Limite do mapa',
      noExit: 'Vá até um espaço mais amplo para sair.',
      loading: 'Montando as ruas de Sumida…',
    },
    ja: {
      brastel: 'ブラステル',
      olinas: 'オリナス錦糸町',
      kinshi: '錦糸公園',
      museum: '江戸東京博物館',
      castalia: 'カスタリア本所吾妻橋',
      basudev: 'バスデブ',
      custom: '指定地点',
      jumpHint: '地図をタップして移動',
      zoomIn: '拡大',
      zoomOut: '縮小',
      help: 'ヘルプ',
      map: '地図',
      camera: '視点を切り替える',
      copyLink: 'リンクをコピー',
      shareView: '現在地のリンクをコピー',
      copied: 'リンクをコピーしました',
      manualCopy: '自動でコピーできませんでした。下のリンクをコピーしてください。',
      shareHelp:
        'カメラの横のリンクボタンで、現在地と視点を共有できます。運転中にコピーしたリンクを開くと、同じ車に乗った状態で停車しています。',
      first: '一人称',
      third: '三人称',
      time: '時刻',
      weather: '天気',
      clear: '晴れ',
      rain: '雨',
      heavy: '大雨',
      snowing: '雪',
      full: '全画面',
      language: '言語',
      theme: 'テーマ',
      scene: '東京を散策',
      enter: '車に乗る',
      exit: '車を降りる',
      close: '閉じる',
      mapTitle: '東京都墨田区',
      travel: '場所を移動',
      go: '前進',
      back: '後退',
      left: '左',
      right: '右',
      move: '前進・後退',
      steer: '左右に移動・ハンドル操作',
      look: '周囲を見渡す',
      drag: 'ドラッグ・← →',
      run: '走る',
      ride: '近くの車に乗る・降りる',
      brake: 'ブレーキ',
      space: 'スペース',
      reset: 'スタート地点に戻る',
      intro:
        '両国から東京スカイツリーまでの街を散策できます。車に近づき、E キーか画面のボタンで乗車します。車は左側通行です。',
      trace: '現在地からのルート',
      navigate: 'ルート',
      arrived: '到着',
      tips: '矢印は緑色のルートの進行方向を示します。距離は目的地までの道のりです。最初の目的地はスカイツリー前の通りです。ゲームのルートは双方向に通行できます。',
      directory: 'お店',
      search: '店名・町名で検索',
      all: 'すべてのジャンル',
      dining: 'レストラン・食堂',
      drinks: '居酒屋・バー',
      coffee: 'カフェ・パン・菓子',
      grocery: 'スーパー・コンビニ',
      health: '薬局・眼鏡',
      stay: '宿泊施設',
      service: 'サービス',
      shop: '小売店',
      visit: '近くの通りへ移動',
      pinOnly: '地図のみ',
      source:
        '道路と店舗の情報は OpenStreetMap を使用し、建物と歩道の一部は PLATEAU のデータをもとに作成しています。一部の店舗は公表された営業時間に合わせて消灯します。店舗情報や営業時間は実際と異なる場合があります。外観、歩道、交通、名所は実際と異なる場合があります。ブラステル前では都道315号が上を通ります。首都高速は背景です。',
      lookup:
        '店先をタップすると地図でお店を確認できます。地図を拡大・ドラッグして、好きな地点をタップすると、近くの歩ける場所へ移動します。徒歩や車で向かう場合は「ルート」を使います。店名や町名で検索できます。一部の店舗は地図のみに表示されます。店内はイメージで、入店はできません。',
      towerView: 'タワービュー通り',
      ryogoku: '両国',
      kokugikan: '両国国技館',
      yokoami: '横網町公園',
      honjo: '本所',
      azuma: '吾妻橋',
      skytree: '東京スカイツリー',
      narihira: '業平',
      oshiage: '押上',
      asakusa: '浅草',
      kuramae: '蔵前',
      sumida: '墨田区',
      error: '3Dを起動できません。接続と WebGL を確認して再読み込みしてください。',
      edge: 'マップの端です',
      noExit: '広い場所で降りてください。',
      loading: '墨田区の街並みを読み込み中…',
    },
  };
  const icons = {
    map: 'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3z M9 2v17M15 5v17',
    camera: 'M3 6h5l2-3h4l2 3h5v14H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    link: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.08-7.08L11.75 5.2M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.08 7.08l1.71-1.74',
    time: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
    clear: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
    moon: 'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
    rain: 'M6 14a5 5 0 0 1 0-10 7 7 0 0 1 12 3 4 4 0 1 1 0 8M9 14l-2 5m7-5-3 7',
    heavy: 'M6 13a5 5 0 0 1 0-10 7 7 0 0 1 12 3 4 4 0 1 1 0 8M6 16l-2 5m6-7-3 8m7-8-3 8m7-6-2 5',
    snowing: 'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-2-1-4M21 13l-4 2 1 4',
    full: 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
    arrow: 'M12 2 21 21 12 17 3 21Z',
    pin: 'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    car: 'M3 11l2-6h14l2 6v7H3zM3 11h18M6 14h2m8 0h2M5 18v2m14-2v2',
  };
  const icon = (key) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    icons[key] +
    '"/></svg>';
  let lang, theme;
  const t = (key) => words[lang][key];
  function refresh() {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = lang;
    $('lang-switcher').value = lang;
    $('theme-switcher').innerHTML = icon(theme === 'dark' ? 'clear' : 'moon');
    document.querySelectorAll('[data-t]').forEach((o) => (o.textContent = t(o.dataset.t)));
    document.querySelectorAll('[data-tip]').forEach((o) => {
      o.title = t(o.dataset.tip);
      o.setAttribute('aria-label', o.title);
    });
    dispatchEvent(new Event('translate'));
  }
  function sync() {
    try {
      lang = localStorage.getItem('app_lang');
      theme = localStorage.getItem('app_theme');
    } catch {}
    lang = lang || navigator.language.slice(0, 2);
    if (!Object.hasOwn(words, lang)) lang = 'en';
    theme = theme === 'light' ? 'light' : 'dark';
    refresh();
  }
  function save(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {}
    refresh();
  }
  $('lang-switcher').onchange = (e) => save('app_lang', (lang = e.target.value));
  $('theme-switcher').onclick = () => save('app_theme', (theme = theme === 'light' ? 'dark' : 'light'));
  addEventListener('storage', (e) => {
    if (['app_lang', 'app_theme'].includes(e.key)) sync();
  });
  addEventListener('message', (e) => {
    if (e.origin === location.origin && e.data?.type === 'os-host-sync') sync();
  });
  document.querySelectorAll('[data-icon]').forEach((o) => (o.innerHTML = icon(o.dataset.icon)));
  $('help').onclick = () => $('guide').showModal();
  $('full').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  if (!document.fullscreenEnabled) $('full').hidden = true;
  for (const d of document.querySelectorAll('dialog')) {
    d.onclick = (e) => {
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    };
  }
  sync();
  let timeout;
  function toast(k) {
    clearTimeout(timeout);
    $('status').textContent = t(k);
    $('status').hidden = false;
    timeout = setTimeout(() => ($('status').hidden = true), 2100);
  }
  async function copyLink(url) {
    try {
      await navigator.clipboard.writeText(url);
      toast('copied');
      $('world').focus({ preventScroll: true });
    } catch {
      // Embedded browsers and local files may not have clipboard access.
      const field = $('share-url');
      field.value = url;
      $('share-dialog').showModal();
      field.select();
    }
  }
  return { $, t, icon, toast, copyLink };
})();
