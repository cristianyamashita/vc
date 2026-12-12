const Interface = (() => {
  const paths = {
    infinity: 'M12 12C9 8 8 7 6 7a5 5 0 0 0 0 10c2 0 3-1 6-5s4-5 6-5a5 5 0 0 1 0 10c-2 0-3-1-6-5Z',
    ski: 'M5 3Q3 5 5 8l12 13M19 3q2 2 0 5L7 21M6 6l11 12M18 6 7 18M4 14l4 4M20 14l-4 4',
    board: 'M4 15 15 4a3.54 3.54 0 0 1 5 5L9 20a3.54 3.54 0 1 1-5-5Zm3-3 5 5m0-10 5 5',
    map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15',
    chevron: 'm6 9 6 6 6-6',
    jacket: 'M8 4 4 6 2 13l3 1 1-2v9h12v-9l1 2 3-1-2-7-4-2-4 4ZM8 4V2h8v2M12 8v13M8 15l-2 2m10-2 2 2',
    sound: 'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q7 7 0 14',
    mute: 'M3 9h4l5-5v16l-5-5H3ZM16 10l5 5m-5 0 5-5',
    full: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
    sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
    moon: 'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
    clear: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2m10-10 2-2',
    flake:
      'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-1-1-4M17 18l-1-4 4-1M4 13l4 1-1 4M17 6l-1 4 4 1',
    storm: 'M5 14a4 4 0 0 1 1-8 6 6 0 0 1 11 1 4 4 0 0 1 2 7M8 13l-2 3m6-3-2 3m6-3-2 3m3 3-1 2m-4-2-1 2m-4-2-1 2',
    morning: 'M2 17h20M5 21h14M7 14a5 5 0 0 1 10 0M12 6V1m-3 3 3-3 3 3M3 7l2 2m14 0 2-2',
    afternoon: 'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0M12 6v6l4 2',
    evening: 'M2 17h20M5 21h14M7 14a5 5 0 0 1 10 0M12 1v5M9 3l3 3 3-3M3 7l2 2m14 0 2-2',
    timer: 'M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0M10 2h4M12 6V3m6 5 2-2m-8 8 3-4',
    flag: 'M5 22V4m0 0c5-4 9 4 15 0v10c-6 4-10-4-15 0M5 9c5-4 9 4 15 0M10 4v10m5-8v9',
    star: 'm12 2 3 6.3 7 1-5 5 .9 7-5.9-3.4-6.1 3.4 1-7-5-5 7-1Z',
    recenter: 'M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    cam: 'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    pause: 'M5 4h4v16H5Zm10 0h4v16h-4Z',
    mountain: 'M2 20 10 5l6 10 3-5 4 10ZM7 11l3 2 2-3',
    gate: 'M4 21V3h6v9H4m16 9V3h-6v9h6',
    front: 'M18 7a8 8 0 1 0 2 6M18 2v5h-5',
    back: 'M6 7a8 8 0 1 1-2 6M6 2v5h5',
    play: 'M6 4v16l14-8Z',
    close: 'M5 5l14 14M5 19 19 5',
    left: 'M20 12H4l6-6m-6 6 6 6',
    right: 'M4 12h16l-6-6m6 6-6 6',
    brake: 'm4 6 8 7 8-7m-16 6 8 7 8-7',
    boost: 'm4 12 8-7 8 7m-16 6 8-7 8 7',
    jump: 'M12 17V3L6 9m6-6 6 6M4 21h16',
    spin: 'M6 7A9 6 0 1 1 3 13M6 2v5h6',
    check: 'm4 12 5 5L20 6',
  };
  const words = {
    ski: ['Skis', 'Esqui', 'スキー'],
    board: ['Snowboard', 'Snowboard', 'スノーボード'],
    courses: ['Select course', 'Escolher pista', 'コース選択'],
    map: ['Course map', 'Mapa da pista', 'コースマップ'],
    difficulty: [
      ['Easy', 'Intermediate', 'Expert'],
      ['Fácil', 'Intermediária', 'Avançada'],
      ['初級', '中級', '上級'],
    ],
    climate: ['Weather', 'Clima', '天気'],
    timeOfDay: ['Time of day', 'Hora do dia', '時間帯'],
    defaults: ['Use course defaults', 'Usar padrão da pista', 'コースの設定に戻す'],
    weather: [
      ['Sun', 'Snow', 'Heavy snow'],
      ['Sol', 'Neve', 'Neve forte'],
      ['晴れ', '雪', '大雪'],
    ],
    hours: [
      ['Morning', 'Day', 'Sunset', 'Night'],
      ['Manhã', 'Dia', 'Pôr do sol', 'Noite'],
      ['朝', '昼', '夕暮れ', '夜'],
    ],
    orbit: [
      'Drag to orbit the rider. Scroll to zoom. Double-click to reset the view. Change weather and time of day from the top bar.',
      'Arraste para girar a câmera ao redor do atleta. Use a roda do mouse para aproximar ou afastar e clique duas vezes para voltar. Mude o clima e a hora do dia na barra superior.',
      'ドラッグで選手の周りを回転。スクロールでズーム、ダブルクリックで視点をリセットします。上部で天気と時間帯を変えられます。',
    ],
    outfit: ['Jacket', 'Jaqueta', 'ジャケット'],
    colors: [
      ['Tangerine', 'Ice blue', 'Cherry', 'Lime', 'Violet'],
      ['Laranja', 'Azul', 'Cereja', 'Limão', 'Violeta'],
      ['オレンジ', '水色', '赤', '黄緑', '紫'],
    ],
    sound: ['Enable audio', 'Ativar som', '音をオン'],
    mute: ['Mute', 'Silenciar', '消音'],
    full: ['Fullscreen', 'Tela cheia', '全画面'],
    help: ['How to play', 'Como jogar', '遊び方'],
    language: ['Language', 'Idioma', '言語'],
    theme: ['Switch theme', 'Alternar tema', 'テーマ切替'],
    recenter: ['Reset camera', 'Restaurar câmera', 'カメラをリセット'],
    cam: ['Camera', 'Câmera', 'カメラ'],
    views: [
      ['Chase', 'Wide', 'First person'],
      ['Acompanhamento', 'Panorâmica', 'Primeira pessoa'],
      ['追従', 'ワイド', '一人称'],
    ],
    start: ['Start run', 'Iniciar descida', 'スタート'],
    race: ['Race', 'Corrida', 'レース'],
    relax: ['Relax', 'Relax', 'リラックス'],
    endless: ['Endless run', 'Descida infinita', 'エンドレス滑走'],
    bump: ['Off balance', 'Desequilíbrio', 'バランスを崩した'],
    balance: [
      'When two riders collide, both slow down and briefly lose their balance.',
      'Quando dois atletas se chocam, ambos perdem velocidade e se desequilibram por um instante.',
      '選手同士がぶつかると、両方とも減速し、一時的にバランスを崩します。',
    ],
    relaxGuide: [
      'Choose Relax before starting for an endless descent with no gates, ramps, fences or scoring. The distance shows how far you have travelled. Press R or use the pause menu to return to the start.',
      'Escolha Relax antes de largar para descer sem fim, sem portais, rampas, cercas ou pontuação. O painel mostra a distância percorrida. Para voltar à largada, pressione R ou use o menu de pausa.',
      'スタート前にリラックスを選ぶと、旗門やジャンプ台、柵のないコースをどこまでも滑れます。得点の代わりに滑走距離を表示します。R キーまたは一時停止メニューでスタートに戻れます。',
    ],
    pts: ['pts', 'pts', '点'],
    loading: ['Preparing the piste…', 'Preparando a pista…', 'コースを準備中…'],
    error: [
      'The 3D scene could not load. Check WebGL and your connection.',
      'Não foi possível carregar a cena 3D. Confira o WebGL e sua conexão.',
      '3Dを読み込めません。WebGL と接続を確認してください。',
    ],
    close: ['Close', 'Fechar', '閉じる'],
    pause: ['Pause', 'Pausar', '一時停止'],
    resume: ['Resume', 'Continuar', '再開'],
    restart: ['Restart', 'Reiniciar', 'やり直す'],
    paused: ['Run paused', 'Descida pausada', '一時停止中'],
    finish: ['Finish', 'Chegada', 'ゴール'],
    again: ['Ride again', 'Descer de novo', 'もう一度'],
    left: ['Left', 'Esquerda', '左'],
    right: ['Right', 'Direita', '右'],
    brake: ['Brake', 'Frear', 'ブレーキ'],
    push: ['Tuck', 'Acelerar', '加速'],
    steer: ['Steer', 'Fazer curvas', 'ターン'],
    jump: ['Jump', 'Saltar', 'ジャンプ'],
    space: ['Space', 'Espaço', 'スペース'],
    spin: ['Spin 360°', 'Giro 360°', '360°スピン'],
    back: ['Backflip', 'Mortal para trás', 'バックフリップ'],
    front: ['Frontflip', 'Mortal para frente', 'フロントフリップ'],
    crash: ['Wipeout', 'Queda', '転倒'],
    gate: ['Gate', 'Portal', '旗門'],
    gates: ['Gates', 'Portais', '通過旗門'],
    miss: ['Missed gate', 'Perdeu o portal', '旗門通過失敗'],
    time: ['Time', 'Tempo', 'タイム'],
    speed: ['Top speed', 'Velocidade máxima', '最高速度'],
    tricks: ['Tricks landed', 'Manobras concluídas', '成功したトリック'],
    best: ['Best time', 'Melhor tempo', 'ベストタイム'],
    high: ['Best score', 'Maior pontuação', 'ハイスコア'],
    record: ['New record', 'Novo recorde', '新記録'],
    score: ['Score', 'Pontos', 'スコア'],
    distance: ['Distance', 'Distância', '距離'],
    drop: ['Vertical drop', 'Desnível', '標高差'],
    reset: ['Return to start', 'Voltar à largada', 'スタートに戻る'],
    cancel: ['Cancel', 'Cancelar', 'キャンセル'],
    change: [
      'Changing course or equipment ends this run.',
      'Mudar de pista ou equipamento encerra esta descida.',
      'コースまたは用具を変えると今の滑走は終了します。',
    ],
    guide: [
      'Start with Enter or ↑. You glide automatically. Steer between matching flags and avoid rocks, trees and fences. Gates give a speed boost. Each one scores 100 points, plus 25 per consecutive gate up to 200.',
      'Use Enter ou ↑ para largar. A descida é automática. Passe entre as bandeiras da mesma cor e desvie de pedras, árvores e cercas. Cada portal dá impulso e vale 100 pontos, com mais 25 por acerto seguido até 200.',
      'Enter または ↑ でスタート。自動で滑ります。同じ色の旗の間を通り、岩、木、柵を避けましょう。旗門を通ると加速します。得点は100点から、連続通過で25点ずつ最大200点まで増えます。',
    ],
    airtime: [
      'Hold jump and release to launch, or ride over a ramp. In the air, start a trick early enough to land upright. Spins earn 250 points and flips earn 350.',
      'Segure o salto e solte para ganhar altura ou use uma rampa. Comece a manobra logo após decolar para aterrissar em pé. Giros valem 250 pontos e mortais, 350.',
      '長押しして離すか、ジャンプ台で飛びます。空中技は早めに始めて着地に備えましょう。スピンは250点、フリップは350点です。',
    ],
    touch: [
      'On touchscreens steer on the left. In the air the right controls become backflip, frontflip and spin.',
      'No celular, vire com os botões à esquerda. No ar, os da direita viram mortal para trás, mortal para frente e giro.',
      'タッチ操作では左のボタンでターン。空中では右のボタンでバックフリップ、フロントフリップ、スピンができます。',
    ],
    splits: [
      'After your first finish the timer shows how far ahead (−) or behind (+) you are at each gate compared with your fastest run on the same equipment.',
      'Depois da primeira descida, cada portal mostra a diferença para seu melhor tempo com o mesmo equipamento. Um valor negativo indica vantagem.',
      '初回ゴール後は、旗門ごとに同じ用具での自己ベストとのタイム差が出ます。マイナスは先行、プラスは遅れです。',
    ],
    inspiration: [
      'This page was strongly inspired by a YouTube video by {author}.',
      'Esta página foi fortemente inspirada em um vídeo de {author} no YouTube.',
      'このページは、{author} さんの YouTube 動画に強く影響を受けて制作しました。',
    ],
    controls: ['Controls', 'Controles', '操作'],
    ok: ['Got it', 'Entendi', '閉じる'],
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[name] + '"/></svg>';
  }
  const $ = (id) => document.getElementById(id);
  let index = 0;
  const t = (key) => words[key][index];
  function label(el, key) {
    el.title = t(key);
    el.setAttribute('aria-label', t(key));
  }
  function translate(lang, theme, sound) {
    index = ['en', 'pt', 'ja'].indexOf(lang);
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = theme;
    $('lang-switcher').value = lang;
    document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));
    document.querySelectorAll('[data-tip]').forEach((el) => label(el, el.dataset.tip));
    $('sound').innerHTML = '<i>' + icon(sound ? 'sound' : 'mute') + '</i>';
    label($('sound'), sound ? 'mute' : 'sound');
    $('theme-switcher').innerHTML = '<i>' + icon(theme === 'dark' ? 'sun' : 'moon') + '</i>';
  }
  function clock(seconds) {
    const pad = (n) => String(Math.floor(n)).padStart(2, '0');
    return pad(seconds / 60) + ':' + pad(seconds % 60) + '.' + pad((seconds * 100) % 100);
  }
  document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  for (let i = 0; i <= 36; i++) {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', 'M78 17v' + (i % 3 === 0 ? '7' : '3'));
    line.setAttribute('transform', 'rotate(' + (-140 + (280 * i) / 36) + ' 78 78)');
    $('ticks').append(line);
  }
  // Orthographic overview. The finish is at the top, matching the direction of travel.
  function map(canvas, c, r) {
    const ctx = canvas.getContext('2d'),
      scale = canvas.width / 138;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, 138, 152);
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#a5d2ff1c';
    for (let i = -10; i < 12; i++) {
      ctx.beginPath();
      for (let j = 0; j <= 155; j += 2)
        ctx.lineTo(i * 10 + 17 * Math.cos(j * 0.034 + i * 0.31) + 9 * Math.sin(j * 0.073 + i * 0.24) + 45, j);
      ctx.stroke();
    }
    const start = c.relax ? (r?.s || 0) - 85 : 0;
    const length = c.relax ? 360 : c.length;
    const y = (s) => 129 - (105 * (s - start)) / length,
      x = (a) => 69 + Math.min(2.42, (c.relax ? 20 : 31) / c.bend) * a;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let s = start; s <= start + length; s += 4) ctx.lineTo(x(c.center(s)), y(s));
    ctx.strokeStyle = '#6ac3ff46';
    ctx.lineWidth = 16;
    ctx.stroke();
    ctx.strokeStyle = '#b9e2ff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    c.gates.forEach((g, i) => {
      ctx.fillStyle = r && i < r.next ? '#6a94ac' : '#fff';
      ctx.beginPath();
      ctx.arc(x(c.center(g.s)), y(g.s), 2.1, 0, 7);
      ctx.fill();
    });
    if (!c.relax) {
      const top = x(c.center(c.length));
      ctx.fillStyle = 'white';
      ctx.fillRect(top, 6, 1.75, 16);
      for (let i = 0; i < 15; i++) if (!(i % 2)) ctx.fillRect(top + (i % 5) * 3, 6 + Math.floor(i / 5) * 3, 3, 3);
    }
    if (!r) return;
    ctx.translate(x(r.x), y(r.s));
    ctx.rotate(r.turn * 0.48);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 5);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.strokeStyle = '#0a2036';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#d2fc43';
    ctx.fill();
  }
  function distance(r) {
    const meters = r.course.origin + r.s;
    if (meters < 1000) return Math.floor(meters) + ' m';
    const km = (meters / 1000).toFixed(2);
    return (index === 1 ? km.replace('.', ',') : km) + ' km';
  }
  function hud(r) {
    const course = r.course;
    if (course.relax) {
      $('distance').textContent = distance(r);
    } else {
      $('clock').textContent = clock(r.elapsed);
      $('distance').textContent = Math.ceil(course.length - r.s) + ' m';
      $('alt').textContent = Math.round(course.altitude + course.surface(r.x, r.s) + r.height) + ' m';
      $('progress').style.width = (r.s / course.length) * 100 + '%';
      $('passed').textContent = r.passed + ' / ' + course.gates.length;
      $('score').textContent = r.score;
    }
    $('speed').textContent = Math.round(r.v * 3.6);
    $('needle').style.strokeDasharray = 1 + r.v * 2.8 + ' 100';
    $('power').hidden = !r.charge;
    $('power').firstElementChild.style.width = 100 * r.charge + '%';
    $('game').classList.toggle('air', r.height > 0);
    map($('radar'), course, r);
  }
  return { $, icon, translate, t, clock, map, hud, distance };
})();
