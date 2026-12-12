window.RailUI = (() => {
  const $ = (id) => document.getElementById(id);
  const paths = {
    doors: 'M3 21V3h18v18H3ZM12 3v18M6 7h3v6H6zM15 7h3v6h-3z',
    pilot: 'M3 13a9 9 0 1 1 18 0v4h-4v-4M3 13v4h4v-4M7 20h10M9 12l3-5 3 5',
    flag: 'M5 21V3m0 1c5-5 9 5 15 0v10c-6 5-10-5-15 0',
    goLeft: 'M17 21v-6a8 8 0 0 0-8-8H4m5-5L4 7l5 5',
    goRight: 'M7 21v-6a8 8 0 0 1 8-8h5m-5-5 5 5-5 5',
    barrier: 'M3 9h18v5H3zM6 9l-3 5m9-5-3 5m9-5-3 5M5 14v7m14-7v7M5 6V4m14 2V4',
    clock: 'M12 2a10 10 0 1 0 .01 0M12 6v6l5 3',
    clear: 'M3 17h18M6 14a6 6 0 1 1 12 0M12 2v2M3 6l2 2m14 0 2-2M7 21h10',
    dawn: 'M2 18h20M6 15a6 6 0 1 1 12 0M3 8l2 2m14 0 2-2M12 2v5M8 5l4-4 4 4',
    cloudy: 'M6 19a5 5 0 0 1-.5-10 7 7 0 0 1 13.5 2 4 4 0 0 1-1 8Z',
    heavy: 'M5 13a4 4 0 0 1 0-7 6.7 6.7 0 0 1 13 1 3.5 3.5 0 0 1 1 7M8 13l-3 7M12 13l-3 8M16 13l-3 8M19 16l-2 5',
    snowing:
      'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-1-1-4M17 18l-1-4 4-1M4 13l4 1-1 4M17 6l-1 4 4 1',
    fog: 'M3 6h12m3 0h3M5 10h16M3 14h6m3 0h7M4 18h16',

    fold: 'M3 4h18v16H3ZM9 4v16m7-12-4 4 4 4',
    copy: 'M9 8h11v13H9ZM5 16H3V3h12v2',
    scenery: 'M7 21v-5M7 4 2 15h10ZM16 20v-6m-3-5a4 4 0 1 1 3 5',
    terrain: 'M3 19 10 5l5 10 3-5 4 9ZM8 10l3 1 1-2',
    water: 'M12 2Q5 11 5 15a7 7 0 1 0 14 0Q19 11 12 2Z',
    flatten: 'M2 16h20M4 10h16',

    mountain: 'M2 20 10 5l5 9 3-5 5 11ZM7 11l3 2 2-3M18 3a2 2 0 1 1-.01 0',
    train: 'M5 14V6Q5 3 8 3h8q3 0 3 3v8q0 3-3 3H8q-3 0-3-3ZM5 10h14M12 3v7M8 14h1m6 0h1M8 17l-3 4m11-4 3 4M7 20h10',
    tools: 'M4 19 15 8a5 5 0 0 1 6-6l-3.5 3.5 1 2L22 5a5 5 0 0 1-6 6L6 21ZM3 3l3 1 4 5M14 15l6 6 2-2-6-6',
    down: 'm6 9 6 6 6-6',
    up: 'm6 15 6-6 6 6',
    right: 'm9 6 6 6-6 6',
    sun: 'M12 7a5 5 0 1 0 .01 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
    rain: 'M6 15a4 4 0 0 1-1-7.8 6.5 6.5 0 0 1 12.7 1.1A3.5 3.5 0 0 1 18 15M9 14l-2 6m7-6-2 6m6-3-1 3',
    night: 'M20 16A9 9 0 0 1 8 4a9.5 9.5 0 1 0 12 12Z',
    contrast: 'M12 3a9 9 0 1 0 .01 0M12 3v18m3-17v16m3-14v12',
    mute: 'M3 9h4l5-5v16l-5-5H3ZM17 10l5 5m-5 0 5-5',
    sound: 'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q6 7 0 14',
    full: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
    camera: 'M3 7h4l2-3h6l2 3h4v13H3ZM12 9a4 4 0 1 0 .01 0',
    map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15',
    center: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5M12 9a3 3 0 1 0 .01 0',
    fork: 'M7 21V4M4 7l3-3 3 3m-3 11Q19 16 19 5m-3 2 3-3 3 3',
    reset: 'M4 11a8 8 0 1 1 2 7M4 5v6h6',
    play: 'M6 4v16l14-8Z',
    pause: 'M6 5h4v14H6Zm8 0h4v14h-4Z',
    forward: 'M3 12h18m-7-7 7 7-7 7',
    reverse: 'M21 12H3m7-7-7 7 7 7',
    horn: 'M3 9h6l11-5v15L9 14H3Zm6 0v5M5 14l2 6h4l-2-6',
    bell: 'M4 17q2-2 2-6V9a6 6 0 1 1 12 0v2q0 4 2 6ZM10 20q2 3 4 0',
    bulb: 'M9 17c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9ZM10 21h4',
    stop: 'M8 2h8l6 6v8l-6 6H8l-6-6V8ZM9 9l6 6m0-6-6 6',
    eye: 'M2 12Q12-3 22 12 12 27 2 12ZM12 9a3 3 0 1 0 .01 0',
    undo: 'M9 4 3 10l6 6m-6-6h11q7 0 7 9',
    redo: 'M15 4l6 6-6 6m6-6H10q-7 0-7 9',
    select: 'M5 3l14 10-7 1-3 7Z',
    streets: 'M8 3 3 21m13-18 5 18M12 3v3m0 4v4m0 4v3',
    track: 'M9 3 4 21M15 3l5 18M6 6h12M5 12h14M3 18h18',
    addPoint: 'M12 3a9 9 0 1 0 .01 0M8 12h8m-4-4v8',
    pine: 'M12 2 5 11h3l-5 7h18l-5-7h3ZM12 18v4',
    tower: 'M6 21h12V9L12 2 6 9ZM6 9h12m-6 3v3',
    house: 'M2 11 12 3l10 8m-17-2v12h14V9m-9 12v-7h4v7',
    delete: 'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',
    download: 'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5',
    upload: 'M12 16V3M7 8l5-5 5 5M4 16v5h16v-5',
  };
  function icon(el, key) {
    el.dataset.icon = key;
    el.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="' +
      (['play', 'pause'].includes(key) ? 'currentColor' : 'none') +
      '" d="' +
      paths[key] +
      '"/></svg>';
  }
  document.querySelectorAll('[data-icon]').forEach((el) => icon(el, el.dataset.icon));
  for (let i = 0; i <= 50; i++) {
    $('ticks').innerHTML +=
      '<path transform="rotate(' + (-120 + i * 4.8) + ' 50 50)" d="M50 2v' + (i % 5 ? 3 : 6) + '"/>';
  }
  const words = {
    assignment: ['Mission', 'Missão', '乗務'],
    local: ['Local · 3 stops', 'Local · 3 paradas', '各駅停車 · 3駅'],
    express: ['Express · 2 stops', 'Expresso · 2 paradas', '急行 · 2駅'],
    precision: ['Precision · 3 stops', 'Precisão · 3 paradas', '定位置停車 · 3駅'],
    expressHint: [
      'Skip the intermediate stop. Open and close the doors at the two scheduled stops. Keep within 6 m of S and observe the time and speed limit.',
      'Pule a parada intermediária. Abra e feche as portas nas duas paradas programadas. Pare a até 6 m da placa S e respeite o horário e a velocidade.',
      '中間駅は通過します。指定の2駅で S 標識から6 m以内に止まり、ドアを開閉します。時刻と制限速度を守りましょう。',
    ],
    precisionHint: [
      'Stop within 2 m of S and operate the doors at all three stops. Aim for the scheduled time and stay below 70 km/h.',
      'Pare a até 2 m da placa S e opere as portas nas três paradas. Cumpra os horários e fique abaixo de 70 km/h.',
      '3駅とも S 標識から2 m以内に止まり、ドアを開閉します。時刻を守り70 km/h以下で運転してください。',
    ],
    alignPrecise: ['Stop within 2 m of S.', 'Pare a até 2 m da placa S.', 'S 標識から2 m以内に停止してください。'],
    startDuty: ['Start mission', 'Iniciar missão', '乗務開始'],
    closeShort: ['Close', 'Fechar', '閉じる'],
    fuji: ['Mount Fuji', 'Monte Fuji', '富士山'],
    driver: ['Driver', 'Maquinista', '運転士'],
    pilot: ['Autopilot', 'Piloto automático', '自動運転'],
    automatic: ['Auto', 'Auto', '自動'],
    manual: ['Manual', 'Manual', '手動'],
    takeover: ['Take control', 'Assumir o controle', '手動に切替'],
    autoOthers: ['Automate others', 'Automatizar os demais', '他の列車を自動化'],
    fleetControl: ['Train control', 'Controle dos trens', '運転設定'],
    doors: ['Doors', 'Portas', 'ドア'],
    closeDoors: ['Close doors', 'Fechar portas', 'ドアを閉める'],
    boarding: ['Boarding', 'Embarque', '乗降中'],
    alignStop: [
      'Stop within 6 m of the S board at the platform.',
      'Pare a até 6 m da placa S na plataforma.',
      'ホームの S 標識から6 m以内に停車してください。',
    ],
    locked: [
      'Finish your current action first.',
      'Conclua a manobra ou a missão primeiro.',
      '先に操作や乗務を完了してください。',
    ],
    grade: ['Grade', 'Inclinação', '勾配'],
    mass: ['Mass', 'Peso', '重量'],
    grip: ['Adhesion', 'Aderência', '粘着力'],
    slipping: ['Wheel slip', 'Patinando', '空転中'],
    onboard: ['On board', 'A bordo', '乗客数'],
    riders: ['riders', 'passageiros', '人'],
    freeRide: ['Free drive', 'Viagem livre', '自由運転'],
    platforms: ['Platforms', 'Plataformas', 'ホーム'],
    addStation: ['Place stop', 'Criar parada', '駅を配置'],
    connections: ['Line connections', 'Conexões entre linhas', '路線の接続'],
    destination: ['Destination line', 'Linha de destino', '接続先'],
    addLink: ['Connect', 'Conectar', '接続'],
    connection: ['Crossover', 'Conexão', '渡り線'],
    transfer: ['Change to', 'Trocar para', '転線先'],
    stay: ['Cancel transfer', 'Cancelar troca', '転線を取り消す'],
    tooClose: [
      'Too close. Try on the next lap.',
      'Muito perto. Tente na próxima volta.',
      '近すぎます。次の周回でお試しください。',
    ],
    redSignal: ['Occupied track', 'Trecho ocupado', '閉そく中'],
    clearLine: ['Clear', 'Via livre', '進行'],
    caution: ['Caution', 'Atenção', '注意'],
    stationError: [
      'Choose 62 m of clear, level rail away from roads and switches.',
      'Escolha 62 m de via plana e livre, longe de ruas e desvios.',
      '道路や分岐を避け、平坦で空いた62 mの区間を選びます。',
    ],
    linkError: [
      'Choose two nearby, parallel stretches away from crossings and switches.',
      'Escolha vias próximas e paralelas, longe de cruzamentos e desvios.',
      '踏切や分岐を避け、近くの平行な線路を選びます。',
    ],
    timetable: ['Timetable', 'Horários', '時刻表'],
    quitRun: ['End mission', 'Encerrar missão', '乗務を終了'],
    retryRun: ['New mission', 'Nova missão', '次の乗務'],
    finished: ['Mission complete', 'Missão concluída', '乗務完了'],
    missed: ['Missed stop', 'Parada perdida', '通過'],
    served: ['Departure cleared', 'Partida liberada', '出発進行'],
    bestScore: ['Best', 'Recorde', '最高'],
    freightOnly: [
      'Choose a passenger train for a mission.',
      'Escolha um trem de passageiros para a missão.',
      '乗務には旅客列車を選んでください。',
    ],
    addStops: [
      'Add a stop in Build → Track.',
      'Adicione uma parada em Construir → Trilhos.',
      '建設 → 線路で駅を追加してください。',
    ],
    missionHint: [
      'Stop within 6 m of S, open the doors (D) and close them after boarding. Release the brake to depart. Up to 1,000 points per stop for timing, accuracy and speed.',
      'Pare a até 6 m da placa S, abra as portas (D) e feche após o embarque. Solte o freio para partir. Cada parada vale até 1.000 pontos por pontualidade, precisão e velocidade.',
      'S 標識の6 m以内に停車し、Dでドアを開閉します。乗降後はブレーキを解除して発車します。時刻、停止位置、速度で各駅最大1,000点です。',
    ],
    serviceHelp: [
      'Open Driver (M) to choose a mission or manage the fleet. Stop the locomotive within 6 m of S (2 m in Precision). Use D twice, before and after boarding. Release the brake and apply power to depart. A toggles autopilot for the selected train. Manual controls take over. Grades, passenger loads and weather affect acceleration and stopping distance.',
      'Abra Maquinista (M) para escolher uma missão ou controlar a frota. Pare o centro da locomotiva a até 6 m da placa S (2 m em Precisão). Use D para abrir as portas e de novo para fechá-las após o embarque. Solte o freio e acelere para partir. A alterna o piloto automático do trem selecionado. Mover o acelerador ou o freio devolve o controle manual. Rampas, passageiros e clima alteram a aceleração e a distância de frenagem.',
      '運転士（M）で乗務を選び、各列車を管理します。先頭車の中心を S 標識の6 m以内（定位置停車は2 m以内）に止め、Dでドアを開き、乗降後に閉じます。ブレーキを解除して発車します。Aで自動運転を切り替え、加速や制動で手動に戻ります。勾配、乗客数、天候で加速や制動距離が変わります。',
    ],
    linksHelp: [
      'In Build → Track, place a named platform on a level stretch. To connect lines, select a destination and click the departure rail. Linked loops share a running direction. In free drive, use the fork with the line number to take the next connection. A red signal protects an occupied block until the last car clears it.',
      'Em Construir → Trilhos, dê um nome à parada e marque o centro da plataforma. Para conectar duas linhas, escolha o destino e clique na via de origem. Os circuitos ligados circulam no mesmo sentido. Na viagem livre, use a bifurcação com o número da linha para fazer a próxima troca. Com sinal vermelho, o trem aguarda o último vagão liberar o trecho.',
      '建設 → 線路で駅名を入れ、ホームの中心を選びます。接続先を選び、出発側の線路をクリックすると渡り線ができます。接続路線は同じ向きに走ります。自由運転で路線番号の分岐ボタンを押すと次の渡り線を通ります。赤信号では最後尾が抜けるまで待ちます。',
    ],
    lap: ['Lap', 'Volta', '周回'],
    lastLap: ['Last', 'Última', '前回'],
    bestLap: ['Best', 'Melhor', 'ベスト'],
    nextFork: ['Next switch', 'Próximo desvio', '次の分岐'],
    queued: ['Saved for the next pass.', 'Escolha salva para a próxima passagem.', '次の通過時に切り替わります。'],
    physics: ['Physics', 'Física', '物理'],
    easy: ['Easy', 'Fácil', 'かんたん'],
    normal: ['Normal', 'Normal', 'ふつう'],
    hard: ['Hard', 'Difícil', 'むずかしい'],
    physicsTip: [
      'Choose difficulty · Suggested speed ahead',
      'Escolher dificuldade · Velocidade recomendada adiante',
      '難易度の選択と前方の推奨速度',
    ],
    off: ['Off', 'Desligada', 'オフ'],
    derailed: ['Derailed', 'Descarrilou', '脱線'],
    tooFast: ['Too fast for the curve', 'Excesso de velocidade na curva', 'カーブで速度超過'],
    hardBrake: ['Hard braking in a curve', 'Freada brusca na curva', 'カーブで急ブレーキ'],
    rerail: ['Rerail', 'Recolocar nos trilhos', '線路に戻す'],
    gradeCrossing: ['Level crossings', 'Passagens de nível', '踏切'],
    addRoad: ['Place road with barriers', 'Colocar rua com cancelas', '遮断機付きの道路を配置'],
    road: ['Road', 'Rua', '道路'],
    streets: ['Roads', 'Ruas', '道路'],
    newStreet: ['New road', 'Nova rua', '道路を描く'],
    extendStreet: ['Extend', 'Prolongar', '延長'],
    dropStreet: ['Remove road', 'Excluir rua', '道路を削除'],
    saveStreet: ['Finish road', 'Concluir rua', '道路を確定'],
    entrances: ['House connections', 'Acessos às casas', '住宅への接続'],
    streetShort: [
      'Extend the road beyond the tracks to make room for both barriers.',
      'Prolongue a rua além dos trilhos para acomodar as duas cancelas.',
      '両側に遮断機を配置できるよう線路の先まで道路を延ばしてください。',
    ],
    streetGrade: [
      'Move the crossing away from tunnels and ramps.',
      'Afaste a passagem de túneis e rampas.',
      'トンネルや勾配を避けて線路と交差させてください。',
    ],
    streetAngle: [
      'Cross the rails at a wider angle.',
      'Aumente o ângulo entre a rua e os trilhos.',
      '道路と線路が交わる角度を大きくしてください。',
    ],
    streetSpacing: [
      'Leave at least 2 m between points.',
      'Deixe ao menos 2 m entre os pontos.',
      '点は2 m以上離してください。',
    ],
    streetHelp: [
      'Choose New road and click at least two points. Add bends with more points, then press Enter or Finish road. Drag points to reshape a road, click its line to insert a point, or select an end and choose Extend. Houses and cottages within 24 m of the centerline connect automatically when the way is clear.',
      'Clique em Nova rua e marque pelo menos dois pontos. Adicione pontos para fazer curvas e pressione Enter ou Concluir rua. Arraste os pontos para ajustar o traçado, clique na linha para inserir um ponto ou selecione uma ponta e use Prolongar. Casas e chalés a até 24 m do centro da rua ganham acessos automáticos quando o caminho está livre.',
      '「道路を描く」で2点以上をクリックし、点を増やしてカーブを作ります。Enterまたは「道路を確定」で完成します。点をドラッグして編集し、線上をクリックして点を追加します。端点を選んで「延長」もできます。道路の中心から24 m以内の家やコテージには、障害物がなければ自動で通路ができます。',
    ],
    roadBlocked: [
      'Choose a clear, flat stretch away from switches, water and tunnels.',
      'Escolha um trecho plano e livre, longe de desvios, água e túneis.',
      '分岐、水辺、トンネルから離れた平坦な区間を選んでください。',
    ],
    physicsHelp: [
      'Click the difficulty above the recommended speed. Easy is the default and forgives most speeding and hard braking in bends. Normal and Hard progressively reduce that margin. Off disables derailments. Use Rerail to resume after a derailment.',
      'Clique no nível acima da velocidade recomendada. Fácil é o padrão e tolera a maioria dos excessos de velocidade e das freadas bruscas nas curvas. Normal e Difícil reduzem essa margem gradualmente. A opção Desligada desativa os descarrilamentos. Se o trem sair da via, use Recolocar nos trilhos.',
      '推奨速度の上にある難易度を選びます。初期設定の「かんたん」では、カーブでの速度超過や急ブレーキでも脱線しにくくなります。「ふつう」「むずかしい」の順に判定が厳しくなります。「オフ」では脱線しません。脱線したら「線路に戻す」で復帰できます。',
    ],
    lapHelp: [
      'The checkered post marks each line’s start. Complete a full circuit to record the last and best simulation times. Pauses do not count. Changes to the course reset its records.',
      'O poste quadriculado marca a largada de cada linha. Complete o circuito para registrar o tempo da última volta e o melhor tempo da linha. A pausa congela o cronômetro. Alterar o traçado zera os tempos daquela linha.',
      '市松模様の標識が各路線のスタートです。1周すると直前のタイムとベストタイムを記録します。一時停止中は計測しません。経路の変更でその路線の記録がリセットされます。',
    ],
    forkHelp: [
      'Choose left or right for the next switch with the buttons or arrow keys. The choice is saved separately for each switch. Changes while a train is passing take effect once the last car clears it.',
      'Escolha esquerda ou direita pelos botões ou pelas setas do teclado. Cada desvio guarda a escolha. Se o trem já estiver passando, a mudança entra em vigor depois que o último vagão sair.',
      'ボタンまたは左右の矢印キーで次の分岐を選びます。選択は分岐ごとに保存されます。列車が通過中の場合、最後尾が抜けた後に切り替わります。',
    ],
    roadHelp: [
      'Roads crossing tracks at ground level receive automatic barriers. You can also place a short crossing from Build → Track. Press Play to start traffic in both directions. Cars stop when the lights flash and wait until the last train clears the crossing and both barriers are fully open.',
      'Ruas que cruzam trilhos no nível do solo recebem cancelas automaticamente. Em Construir → Trilhos, você também pode colocar uma passagem curta. Clique em Iniciar para os carros circularem nos dois sentidos. Eles param quando as luzes piscam e esperam o último trem passar e as duas cancelas abrirem por completo.',
      '道路が線路と平面交差すると自動で遮断機が付きます。建設 → 線路から短い踏切も配置できます。再生すると車が両方向に走ります。警報灯が点滅すると車は停止し、すべての列車が通過して両側の遮断機が上がりきるまで待ちます。',
    ],
    dawn: ['Dawn', 'Amanhecer', '夜明け'],
    weather: ['Weather', 'Clima', '天気'],
    clear: ['Clear', 'Céu aberto', '晴れ'],
    cloudy: ['Cloudy', 'Nublado', '曇り'],
    heavy: ['Heavy rain', 'Chuva forte', '大雨'],
    snowing: ['Snow', 'Neve', '雪'],
    fog: ['Fog', 'Neblina', '霧'],
    bridges: ['Viaduct Valley', 'Vale dos Viadutos', '高架橋の谷'],
    extent: ['Map size', 'Tamanho do mapa', 'マップの大きさ'],
    tooSmall: [
      'Move objects and rails inside the smaller area first.',
      'Há trilhos, objetos ou pinceladas fora da área menor.',
      '狭い範囲の外に線路、地形編集、または物があります。',
    ],
    depot: ['Depot', 'Depósito', '車庫'],
    highSpeed: ['High speed · 5 units', 'Alta velocidade · 5 carros', '新幹線・5両'],
    diesel: ['Diesel · 4 wagons', 'Diesel · 4 vagões', 'ディーゼル・貨車4両'],
    metro: ['Metro · 4 units', 'Metrô · 4 carros', '地下鉄・4両'],
    works: ['Tracks and terrain', 'Trilhos e relevo', '線路と地形'],
    relief: ['Terrain profile', 'Perfil do terreno', '地形断面'],
    noHills: ['No hills along the track', 'Sem morros no trajeto', '線路上に丘はありません'],
    hill: ['Hill', 'Morro', '丘'],
    cut: ['Cut', 'Escavar', '切り通し'],
    climb: ['Climb', 'Subir', '登坂'],
    hillConflict: [
      'Leave room for the slopes and keep tunnels clear of switches and bridges.',
      'Deixe espaço para as rampas e afaste o túnel de desvios e pontes.',
      '勾配区間の長さを確保し、分岐と橋を避けてください。',
    ],
    bridge: ['Bridge', 'Ponte', '橋'],
    tunnel: ['Tunnel', 'Túnel', 'トンネル'],
    spanLength: ['Span', 'Extensão', '区間の長さ'],
    addSpan: ['Place bridge', 'Posicionar ponte', '橋を配置'],
    autoBridges: ['Bridge crossings automatically', 'Pontes automáticas nos cruzamentos', '交差部に自動で橋を架ける'],
    inspired: [
      'This page was strongly inspired by a video from',
      'Esta página foi fortemente inspirada em um vídeo de',
      'このページは',
    ],
    onYoutube: [' on YouTube.', ' no YouTube.', ' 氏の YouTube 動画に強く影響を受けて制作しました。'],
    fleetHelp: [
      'Click the train name to select a running train or replace it with a model from the depot. In Build → Track, assign a depot model to an empty line to run up to five trains. Each train starts on its own line.',
      'Clique no nome do trem para selecionar um em circulação ou trocá-lo por um modelo do depósito. Em Construir → Trilhos, atribua um modelo do depósito a uma linha livre para circular com até cinco trens. Cada trem parte de uma linha própria.',
      '列車名から運転中の列車を選ぶか、車庫の車両と交換します。建設 → 線路で空き路線に列車を割り当てると、路線ごとに1編成ずつ配置して最大5列車を運転できます。',
    ],
    structureHelp: [
      'Raise a hill across a line in Build → Terrain. In Terrain or Track, select the hill in Terrain profile. Cut keeps the track level. Climb builds sloping approaches. Tunnel appears for hills about 9 m high with enough cover for a bore. Its entrances follow the hillside. Leave room for switches and crossings. For bridges, choose a span and place the midpoint on the track. Try Viaduct Valley.',
      'Em Construir → Terreno, eleve o solo sobre a linha. Em Terreno ou Trilhos, escolha um morro no Perfil do terreno. Escavar mantém a via plana. Subir cria rampas para passar por cima. Túnel aparece em morros com cerca de 9 m ou mais e cobertura suficiente. As entradas acompanham as encostas. Deixe espaço para desvios e passagens de nível. Para pontes, defina a extensão e marque o centro no trilho. Experimente o Vale dos Viadutos.',
      '建設 → 地形で線路にかかる丘を作ります。地形または線路の地形断面で丘を選びます。切り通しは線路を水平に保ち、登坂は坂を作って丘を越えます。高さ約9 m以上で十分な厚みがある丘にはトンネルも選べます。出入口は斜面に合わせて決まります。分岐や踏切との間隔を確保してください。橋は長さを選び、線路上に中心を指定します。「高架橋の谷」で試せます。',
    ],
    extentHelp: [
      'In Build → Terrain, change Map size to add space around the existing layout. Shift-drag or use the right button to pan. Time and weather can be combined independently.',
      'Em Construir → Terreno, altere o tamanho do mapa para ganhar espaço ao redor da maquete. Arraste com Shift ou com o botão direito para mover a vista. Combine horário e clima pelos dois menus no topo.',
      '建設 → 地形でマップの大きさを変更し、周囲を拡張できます。Shift キーを押しながらドラッグ、または右ドラッグで移動します。上部で時刻と天気を別々に選べます。',
    ],

    lake: ['Cedar Lake', 'Lago dos Cedros', '杉の湖'],
    snow: ['Snow Pass', 'Serra Nevada', '雪の峠'],
    mesa: ['Copper Hills', 'Colinas de Cobre', '銅の丘'],
    lighthouseCoast: ['Lighthouse Coast', 'Costa dos Faróis', '灯台海岸'],
    glacier: ['Glacier Express', 'Expresso Glacial', '氷河急行'],
    canyon: ['Red Canyon', 'Cânion Rubro', '赤岩峡谷'],
    metropolis: ['Central Metropolis', 'Metrópole Central', '中央都市'],
    delta: ['Windmill Delta', 'Delta dos Moinhos', '風車の三角州'],
    scenes: ['Landscape', 'Cenário', '風景'],
    drive: ['Drive', 'Conduzir', '運転'],
    build: ['Build', 'Construir', '建設'],
    time: ['Time of day', 'Horário', '時間帯'],
    day: ['Daylight', 'Dia', '昼'],
    dusk: ['Sunset', 'Pôr do sol', '夕方'],
    night: ['Night', 'Noite', '夜'],
    rain: ['Rain', 'Chuva', '雨'],
    sound: ['Sound', 'Som', '音声'],
    full: ['Full screen', 'Tela cheia', '全画面'],
    help: ['Help', 'Ajuda', 'ヘルプ'],
    language: ['Language', 'Idioma', '言語'],
    theme: ['Theme', 'Tema', 'テーマ'],
    close: ['Close', 'Fechar', '閉じる'],
    view: ['Railway', 'Ferrovia', '鉄道'],
    orbit: ['Orbit', 'Órbita', '周回'],
    cab: ['Cab', 'Cabine', '運転席'],
    chase: ['Chase', 'Seguir', '追跡'],
    side: ['Trackside', 'À beira da via', '沿線'],
    aerial: ['Aerial', 'Aérea', '空撮'],
    overview: ['Overview', 'Visão geral', '全体'],
    hide: ['Hide controls', 'Ocultar controles', '操作を隠す'],
    show: ['Show controls', 'Mostrar controles', '操作を表示'],
    camera: ['Camera', 'Câmera', 'カメラ'],
    map: ['Route map', 'Mapa das linhas', '路線図'],
    center: ['Recenter', 'Centralizar', '中央に戻す'],
    switch: ['Switches', 'Desvios', '分岐器'],
    main: ['Main line', 'Principal', '本線'],
    loop: ['Bypass', 'Desvio', '迂回線'],
    reset: ['Restart trains', 'Reiniciar trens', '列車をリセット'],
    play: ['Play', 'Iniciar', '再生'],
    pause: ['Pause', 'Pausar', '一時停止'],
    rate: ['Simulation speed', 'Velocidade da simulação', '再生速度'],
    train: ['Select train', 'Selecionar trem', '列車を選択'],
    electric: ['Electric · 4 cars', 'Elétrico · 4 vagões', '電気機関車・客車4両'],
    steam: ['Steam · 3 cars', 'Vapor · 3 vagões', '蒸気機関車・客車3両'],
    speed: ['Speed', 'Velocidade', '速度'],
    power: ['Throttle', 'Potência', '出力'],
    brake: ['Brake', 'Freio', 'ブレーキ'],
    forward: ['Forward', 'Avançar', '前進'],
    reverse: ['Reverse', 'Recuar', '後退'],
    horn: ['Horn', 'Buzina', '汽笛'],
    bell: ['Bell', 'Sino', 'ベル'],
    lights: ['Lights', 'Faróis', '前照灯'],
    stop: ['Stop', 'Parar', '停止'],
    halt: ['Stop before reversing.', 'Pare antes de inverter a marcha.', '停車してから方向を切り替えてください。'],
    undo: ['Undo', 'Desfazer', '元に戻す'],
    redo: ['Redo', 'Refazer', 'やり直す'],
    select: ['Select', 'Selecionar', '選択'],
    track: ['Track', 'Trilhos', '線路'],
    pine: ['Pine', 'Pinheiro', '松'],
    house: ['Chalet', 'Chalé', '山小屋'],
    station: ['Station', 'Estação', '駅'],
    tower: ['Tower', 'Torre', '塔'],
    raise: ['Raise', 'Elevar', '高くする'],
    lower: ['Lower', 'Rebaixar', '低くする'],
    rotate: ['Rotate', 'Girar', '回転'],
    smaller: ['Shrink', 'Diminuir', '縮小'],
    bigger: ['Enlarge', 'Aumentar', '拡大'],
    delete: ['Remove', 'Remover', '削除'],
    density: ['Forest density', 'Densidade da mata', '森林密度'],
    export: ['Export JSON', 'Exportar JSON', 'JSONを書き出す'],
    import: ['Import JSON', 'Importar JSON', 'JSONを読み込む'],
    restore: ['Restore original layout', 'Restaurar cenário original', '初期の配置に戻す'],
    confirm: ['Replace this layout?', 'Substituir este cenário?', '現在の配置を置き換えますか？'],
    invalid: [
      'Allow more space between bends.',
      'Deixe mais espaço entre as curvas.',
      'カーブの間隔を広げてください。',
    ],
    blocked: [
      'Choose open ground away from the rails.',
      'Escolha um espaço livre longe da via.',
      '線路から離れた平地を選んでください。',
    ],
    bad: ['Invalid layout file.', 'Arquivo de cenário inválido.', '配置ファイルが無効です。'],
    limit: ['Layout limit reached.', 'Limite do cenário atingido.', '配置の上限です。'],
    storage: [
      'Storage unavailable. Export a copy.',
      'Sem acesso ao armazenamento. Exporte uma cópia.',
      '保存できません。コピーを書き出してください。',
    ],
    error: [
      'Could not start 3D. Check WebGL and the Three.js CDN connection.',
      'Não foi possível iniciar o 3D. Verifique o WebGL e a conexão com a CDN do Three.js.',
      '3Dを起動できません。WebGLとThree.jsのCDN接続を確認してください。',
    ],
    editor: ['Layout editor', 'Editor de maquete', 'レイアウト編集'],
    fold: ['Collapse tools', 'Recolher ferramentas', 'ツールを閉じる'],
    scenery: ['Scenery', 'Objetos', '情景'],
    terrain: ['Terrain', 'Terreno', '地形'],
    buildings: ['Buildings', 'Edifícios', '建物'],
    nature: ['Nature', 'Natureza', '自然'],
    railway: ['Railway', 'Ferrovia', '鉄道'],
    details: ['Details', 'Detalhes', '小物'],
    cottage: ['Cottage', 'Casa de campo', '民家'],
    church: ['Church', 'Igreja', '教会'],
    highrise: ['High-rise', 'Prédio', '高層ビル'],
    crane: ['Crane', 'Guindaste', 'クレーン'],
    mine: ['Mine', 'Mina', '採掘塔'],
    lift: ['Cable car', 'Teleférico', 'ロープウェイ'],
    field: ['Field', 'Lavoura', '畑'],
    barn: ['Barn', 'Celeiro', '納屋'],
    mill: ['Windmill', 'Moinho', '風車'],
    beacon: ['Lighthouse', 'Farol', '灯台'],
    oak: ['Oak', 'Carvalho', 'ナラ'],
    birch: ['Birch', 'Bétula', '白樺'],
    hedge: ['Hedge', 'Cerca viva', '生け垣'],
    flowers: ['Flowers', 'Flores', '花畑'],
    rock: ['Boulder', 'Rocha', '岩'],
    cactus: ['Cactus', 'Cacto', 'サボテン'],
    signal: ['Signal', 'Sinal', '信号機'],
    tank: ['Water tower', 'Caixa d’água', '給水塔'],
    lamp: ['Platform lamp', 'Poste de luz', '街灯'],
    bench: ['Bench', 'Banco', 'ベンチ'],
    fence: ['Fence', 'Cerca', '柵'],
    car: ['Car', 'Carro', '車'],
    people: ['Passengers', 'Passageiros', '乗客'],
    timber: ['Logs', 'Troncos', '丸太'],
    rotation: ['Rotation', 'Rotação', '回転'],
    leftTurn: ['Rotate left (Q)', 'Girar à esquerda (Q)', '左回転 (Q)'],
    scale: ['Scale', 'Escala', '倍率'],
    redraw: ['Redraw', 'Redesenhar', '描き直す'],
    newTrack: ['New track', 'Nova linha', '線路追加'],
    dropTrack: ['Remove line', 'Excluir linha', '線路を削除'],
    sidingStart: ['Start position', 'Posição inicial', '分岐位置'],
    sidingSpan: ['Span on main line', 'Distância na linha', '本線上の距離'],
    addPoint: ['Add point', 'Adicionar ponto', '点を追加'],
    dropPoint: ['Remove selected point', 'Remover ponto selecionado', '選択した点を削除'],
    resetSiding: ['Restore parallel path', 'Restaurar traçado paralelo', '平行な経路に戻す'],
    sidingPathError: [
      'Leave space between tracks and make the bends wider.',
      'Deixe espaço entre os trilhos e faça curvas mais abertas.',
      '線路の間隔を空け、カーブを緩やかにしてください。',
    ],
    editSiding: ['Edit siding', 'Editar desvio', '側線の編集'],
    done: ['Done', 'Concluir', '完了'],
    addSiding: ['Add another', 'Adicionar outro', 'もう1本追加'],
    sidings: ['Switches & sidings', 'Desvios e ramais', '分岐器と側線'],
    passing: ['Passing loop', 'Via de desvio', '待避線'],
    spur: ['Spur', 'Ramal', '引き込み線'],
    whichSide: ['Side', 'Lado', '方向'],
    rightSide: ['Right', 'Direita', '右'],
    leftSide: ['Left', 'Esquerda', '左'],
    length: ['Length', 'Comprimento', '長さ'],
    place: ['Place on track', 'Colocar na linha', '線路に設置'],
    pickTrack: ['Click the highlighted track', 'Clique na linha destacada', '強調された線路を選択'],
    wires: ['Overhead wires', 'Rede elétrica aérea', '架線'],
    signals: ['Track signals', 'Sinais da via', '信号機'],
    assign: ['Train assignments', 'Linhas dos trens', '列車の割り当て'],
    points: ['points', 'pontos', '点'],
    point: ['point', 'ponto', '点'],
    cancel: ['Cancel', 'Cancelar', 'キャンセル'],
    finish: ['Close loop', 'Fechar circuito', '環状線を確定'],
    flatten: ['Flatten', 'Nivelar', '平らにする'],
    water: ['Water', 'Água', '水'],
    radius: ['Brush radius', 'Raio do pincel', 'ブラシ半径'],
    biome: ['Landscape', 'Paisagem', '風景'],
    meadow: ['Meadow', 'Prado', '草原'],
    desert: ['Desert', 'Deserto', '砂漠'],
    coast: ['Coast', 'Litoral', '海岸'],
    newScene: ['New', 'Novo', '新規'],
    newSceneTitle: ['New landscape', 'Novo cenário', '新しい風景'],
    create: ['Create', 'Criar', '作成'],
    copy: ['Save a copy', 'Salvar cópia', 'コピーを保存'],
    saved: ['Autosaved in this browser', 'Salvo automaticamente neste navegador', 'このブラウザーに自動保存'],
    dropCopy: ['Delete saved landscape', 'Excluir cenário salvo', '保存した風景を削除'],
    confirmCopy: ['Delete this saved landscape?', 'Excluir este cenário salvo?', '保存した風景を削除しますか？'],
    layoutName: ['Layout name', 'Nome da maquete', 'レイアウト名'],
    save: ['Save', 'Salvar', '保存'],
    line: ['Line', 'Linha', '路線'],
    crossing: [
      'Leave more room between lines or sidings.',
      'Deixe mais espaço entre as linhas ou os desvios.',
      '線路や側線の間隔を広げてください。',
    ],
    unfinished: [
      'Finish or cancel the drawing first.',
      'Conclua ou cancele o desenho primeiro.',
      '先に作図を確定するか取り消してください。',
    ],
    buffer: [
      'End of spur. Reverse to leave.',
      'Fim do ramal. Engate a ré para sair.',
      '行き止まりです。後退してください。',
    ],
    cabHelp: [
      'In the cab, drag to look through either side window. Double-click or press R to face forward.',
      'Na cabine, arraste para olhar pelas janelas laterais. Clique duas vezes ou pressione R para olhar à frente.',
      '運転席ではドラッグで左右の窓を見渡せます。ダブルクリックまたは R で正面に戻ります。',
    ],
    editingHelp: [
      'Drag empty ground to pan with Select. Drag a model to move it. In Scenery, click to place one item or drag a row. Q and E rotate. Drag a terrain brush to sculpt the ground. Undo with Ctrl/Cmd+Z, redo with Shift+Ctrl/Cmd+Z.',
      'Na seleção, arraste o chão para mover a vista ou arraste um objeto para reposicioná-lo. Em Objetos, clique para colocar uma peça ou arraste para formar uma fileira. Q e E giram a peça. Arraste um pincel para moldar o terreno. Ctrl/Cmd+Z desfaz e Shift+Ctrl/Cmd+Z refaz.',
      '選択ツールで地面や物をドラッグして移動します。情景ツールでクリックして配置、ドラッグして連続配置、Q と E で回転します。地形はブラシをドラッグして編集します。Ctrl/Cmd+Z で元に戻し、Shift+Ctrl/Cmd+Z でやり直します。',
    ],
    journeys: ['Suggested trips', 'Rotas sugeridas', 'おすすめの旅'],
    journeyHelp: [
      'Cross the harbour on Lighthouse Coast or take the Glacier Express through two tunnels. Try the mine spur in Red Canyon, switch lines in Central Metropolis or explore all three circuits in Windmill Delta. Each of these layouts remembers its own time and weather.',
      'Atravesse o porto na Costa dos Faróis ou passe pelos dois túneis do Expresso Glacial. Explore o ramal da mina no Cânion Rubro, troque de linha na Metrópole Central ou percorra os três circuitos do Delta dos Moinhos. Cada um desses cenários guarda seu próprio horário e clima.',
      '灯台海岸では港を渡り、氷河急行では二つのトンネルを抜けます。赤岩峡谷では鉱山の支線、中央都市では路線の切り替え、風車の三角州では三つの環状線を楽しめます。この五つの風景では時刻と天気が個別に保存されます。',
    ],
    sceneHelp: [
      'Choose New at the end of the landscape list, then set the name, map size and landscape. The new layout starts with two editable loops. Save a copy duplicates the current layout instead.',
      'Escolha Novo no fim da lista de cenários e defina o nome, o tamanho do mapa e a paisagem. O novo cenário começa com dois circuitos editáveis. Para duplicar o cenário atual, use Salvar cópia.',
      '風景一覧の最後で「新規」を選び、名前、マップの大きさ、風景を指定します。編集できる環状線が2本ある状態で始まります。現在の配置を複製するには「コピーを保存」を選びます。',
    ],
    sidingHelp: [
      'In Track, select S and drag the green points to shape an alternate route. Click the highlighted rail to insert a point, or choose Add point and click anywhere on the map. Delete removes the selected point. Drag S to move the siding and the hollow end to move the exit or spur buffer. The distance beside the point count follows the actual path. The slider measures the span along the main line.',
      'Em Trilhos, selecione S e arraste os pontos verdes para desenhar um caminho alternativo. Clique no trilho destacado para inserir um ponto ou escolha Adicionar ponto e clique no mapa. Delete remove o ponto selecionado. Arraste S para mover o desvio e a ponta vazada para mover a saída ou o fim do ramal. A distância ao lado da contagem de pontos indica o percurso real. A barra ajusta a distância na linha principal.',
      '線路で S を選び、緑の点をドラッグして別の経路を作ります。側線をクリックするか、「点を追加」を選んで地図上をクリックすると点を挿入できます。Delete で選択した点を削除します。S をドラッグすると側線全体が移動し、白抜きの丸で合流点や引き込み線の終点を移動できます。点数の横は実際の走行距離、スライダーは本線上の距離です。',
    ],
    railsHelp: [
      'Pick a line, drag points or click a rail to insert one. Draw a loop with at least four points. Click the first point to close. Place a siding by clicking a rail. Assign a train to a new line below the signal settings. Track edits restart the trains.',
      'Escolha a linha e arraste os pontos ou clique no trilho para adicionar um. Desenhe um circuito de pelo menos quatro pontos e clique no primeiro para fechar. Para criar um desvio, clique no trilho. Abaixo dos sinais, escolha a linha de cada trem. Editar a via reinicia os trens.',
      '路線を選び、点をドラッグするか線路をクリックして点を加えます。4 点以上配置し最初の点を押して環状線を閉じます。線路をクリックして側線を設置し、信号設定の下で列車を割り当てます。線路を編集すると列車は初期位置に戻ります。',
    ],
    drivingHelp: [
      'Play starts all assigned trains. Select one to drive. Stop before reversing. Use the switch control to route the train. Reverse to leave a dead end. The map shows the active route.',
      'Iniciar movimenta todos os trens nas linhas. Selecione um para conduzir. Pare antes de inverter a marcha. Use o controle de desvios para mudar a rota. Dê ré para sair de um ramal sem saída. O mapa mostra a rota ativa.',
      '再生で配置した全列車が動きます。運転する列車を選び、停車してから進行方向を変えます。分岐器で経路を切り替え、行き止まりでは後退します。路線図で経路を確認できます。',
    ],
    views: [
      'Drag to orbit and scroll or pinch to zoom. Keys 1–6 select a camera. Space pauses or resumes, H hides the panel, and ? opens help. Horn and bell enable audio.',
      'Arraste para girar e use a roda ou a pinça para ampliar. As teclas 1 a 6 trocam a câmera. Espaço pausa ou inicia, H oculta o painel e ? abre a ajuda. Buzina e sino ativam o áudio.',
      'ドラッグで回転、ホイールやピンチで拡大します。1〜6でカメラを切り替え、スペースで再生・一時停止、Hでパネルの表示切替、?でヘルプを開きます。汽笛やベルで音声が有効になります。',
    ],
  };
  const languages = ['en', 'pt', 'ja'];
  let lang = 'en',
    theme = 'dark';
  try {
    lang = localStorage.getItem('app_lang') || navigator.language.slice(0, 2);
    theme = localStorage.getItem('app_theme') === 'light' ? 'light' : 'dark';
  } catch {}
  if (!languages.includes(lang)) lang = 'en';
  const t = (k) => (Object.hasOwn(words, k) ? words[k][languages.indexOf(lang)] : k);
  const tip = (el, text) => {
    el.title = text;
    el.setAttribute('aria-label', text);
  };
  function translate() {
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = theme;
    $('lang-switcher').value = lang;
    document.querySelectorAll('[data-t]').forEach((e) => (e.textContent = t(e.dataset.t)));
    document.querySelectorAll('[data-tip]').forEach((e) => tip(e, t(e.dataset.tip)));
    $('world').removeAttribute('title');
    $('instructions').innerHTML = [
      'drivingHelp',
      'serviceHelp',
      'linksHelp',
      'physicsHelp',
      'lapHelp',
      'forkHelp',
      'streetHelp',
      'roadHelp',
      'views',
      'cabHelp',
      'editingHelp',
      'sceneHelp',
      'journeyHelp',
      'railsHelp',
      'sidingHelp',
      'fleetHelp',
      'structureHelp',
      'extentHelp',
    ]
      .map(
        (k, i) =>
          '<p><strong>' +
          t(
            [
              'drive',
              'driver',
              'connections',
              'physics',
              'lap',
              'nextFork',
              'streets',
              'gradeCrossing',
              'camera',
              'cab',
              'build',
              'scenes',
              'journeys',
              'track',
              'sidings',
              'train',
              'works',
              'extent',
            ][i]
          ) +
          '</strong> · ' +
          t(k) +
          '</p>'
      )
      .join('');
  }
  translate();
  $('lang-switcher').onchange = (e) => {
    lang = e.target.value;
    translate();
    window.dispatchEvent(new Event('translate'));
    try {
      localStorage.setItem('app_lang', lang);
    } catch {}
  };
  $('theme-switcher').onclick = () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('app_theme', theme);
    } catch {}
  };
  $('help').onclick = () => $('guide').showModal();
  $('full').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  if (!document.fullscreenEnabled) $('full').hidden = true;
  let timer, anchor;
  function toast(k) {
    clearTimeout(timer);
    $('toast').textContent = t(k);
    $('toast').hidden = false;
    timer = setTimeout(() => ($('toast').hidden = true), 2700);
  }
  function close() {
    anchor?.removeAttribute('aria-expanded');
    anchor = null;
    $('menu').hidden = true;
  }
  function menu(id, choices, current, fn) {
    const el = $(id);
    if (anchor === el) return close();
    close();
    anchor = el;
    el.setAttribute('aria-expanded', 'true');
    const m = $('menu');
    m.replaceChildren();
    choices.forEach((key, i) => {
      const btn = document.createElement('button');
      btn.textContent = typeof key === 'object' ? key.label : t(key);
      btn.classList.toggle('picked', current === i);
      if (key.action) btn.classList.add('menuAction');
      btn.onclick = () => {
        close();
        fn(i);
      };
      m.append(btn);
    });
    m.hidden = false;
    const rect = el.getBoundingClientRect();
    m.style.left = Math.max(5, Math.min(innerWidth - m.offsetWidth - 5, rect.left)) + 'px';
    m.style.top = (rect.y > innerHeight / 2 ? rect.top - m.offsetHeight - 6 : rect.bottom + 6) + 'px';
  }
  document.addEventListener('pointerdown', (e) => {
    if (!anchor?.contains(e.target) && !$('menu').contains(e.target)) close();
  });
  window.addEventListener('resize', close);
  return { $, t, tip, icon, toast, menu, close };
})();
