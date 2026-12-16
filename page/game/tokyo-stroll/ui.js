const UI = (() => {
  const $ = (id) => document.getElementById(id);
  const words = {
    en: {
      sound: 'Sound',
      volume: 'Volume',
      vehicles: 'Vehicles',
      ambience: 'Ambience',
      voices: 'Voices',
      mute: 'Mute',
      unmute: 'Unmute',
      toggleSound: 'Mute or unmute',
      horn: 'Honk',
      audioError: 'Audio unavailable. The game will continue without sound.',
      officer: 'Officer',
      policeStation: 'Honjo Police Station',
      runAway: 'Run or take another car',
      reverse: 'Brake / hold for reverse',
      driveTaxi: 'Drive taxi',
      express: 'Expressways',
      mappedRamp: 'Mapped access',
      extraRamp: 'Extra ramp',
      enterRamp: 'Enter',
      exitRamp: 'Exit',
      stayRamp: 'Skip',
      trafficHelp: 'Stop at the red triangles. In the map, Expressways takes your current vehicle or a sports car to a ramp. Drive up a ramp to enter automatically. Press X at the green entrance to align your vehicle or on the expressway to select the next exit. At the map edge you exit automatically. On a Tesla or Cybertruck, Hacked Bad Boy uses fast mode, runs red lights and ignores stop signs. Autopilot can go the wrong way down one-way streets, use oncoming lanes or clear sidewalks, and drift through turns. It brakes if blocked. Select gear 1 to return to normal mode.',
      slow: 'Slow',
      fast: 'Fast',
      driveMode: 'Slow / fast',
      drift: 'Drift left / right',
      choosePilot: 'Set destination',
      disablePilot: 'Take over',
      traceAuto: 'Drive automatically',
      autoJob: 'Drive to handoff',
      manual: 'Manual control',
      takeOver: 'Route blocked. Take the wheel.',
      driveHelp: 'In a car, press 1 to limit speed to 80 km/h or 2 for the car’s top speed (180–250 km/h). Drift with Q or E, or brake with S + A/D at 36 km/h or faster. On a bike, a hard start lifts the front wheel and hard braking lifts the rear. Wet or snowy roads reduce grip. Choose Tesla or Cybertruck on the map, enter with F, then pick a point on the map or choose the handoff. Steer, accelerate or brake to take over.',
      rank: 'Taxi stand',
      taxi: 'Taxi',
      courier: 'Peko Eats',
      garage: 'Garage',
      models: 'Motorcycles',
      stock: 'Scooter',
      included: 'Included',
      balance: 'Balance',
      owned: 'Owned',
      equipped: 'In use',
      equip: 'Switch bike',
      buyBike: 'Buy and ride',
      financeBike: 'Borrow and buy',
      maxSpeed: 'Top speed',
      strength: 'Durability',
      afterBuy: 'After purchase',
      spin: 'Drag or use arrow keys to rotate',
      garageHelp: 'On any Peko Eats scooter, open Garage (G) to buy or switch bikes. Purchases are permanent. Your order and vehicle condition carry over. Earnings repay loans automatically.',
      bicycle: 'Bicycle',
      rideBicycle: 'Ride bicycle',
      parkBicycle: 'Get off bicycle',
      pedal: 'W pedal · Shift sprint',
      cycleHelp: 'Choose Bicycle on the map or find a bike on the minimap. Press F to mount or dismount. Pedal with W, hold Shift to sprint, steer with A/D, brake with S or Space and ring the bell with H.',
      rideScooter: 'Ride scooter',
      dismount: 'Get off scooter',
      collect: 'Pick up order',
      serve: 'Deliver order',
      waiter: 'Wait for the server',
      mealTaken: 'Order collected · Head to the customer',
      mealPaid: 'Order delivered · +{amount}',
      noOrder: 'Looking for orders…',
      scooterCondition: 'Scooter condition',
      bikeCondition: 'Bike condition',
      scooterRepair: 'Repair scooter',
      bikeRepair: 'Repair bike',
      scooterFixed: 'Scooter repaired · −{amount}',
      bikeFixed: 'Bike repaired · −{amount}',
      scooterReady: 'Your scooter is in perfect condition.',
      bikeReady: 'Your bike is in perfect condition.',
      courierHelp:
        'Choose Peko Eats on the map or walk up to a delivery scooter and press F. Stop in the yellow ring by the restaurant and wait for the server to bring your order. Stop in the green ring by the customer to get paid. The next order appears automatically. Press F to get off and return to the same scooter to resume.',
      fugitive: 'Pursuit',
      patrol: 'Patrol car',
      condition: 'Car condition',
      workshop: 'Car repairs',
      repairCost: 'Full repair',
      available: 'Available cash',
      debt: 'Current debt',
      borrow: 'New loan',
      afterCash: 'Cash after repair',
      afterDebt: 'Debt after repair',
      repayment: 'The loan is interest-free. Taxi fares and deliveries automatically pay down your debt.',
      cancel: 'Cancel',
      repair: 'Repair car',
      repairOnCredit: 'Borrow and repair',
      repaired: 'Car repaired · −{amount}',
      undamaged: 'Your car is in perfect condition.',
      repairHelp:
        'Click your vehicle or its condition bar to see the repair cost. Each missing percentage point costs ¥50. Taxi fares and deliveries repay any loan without interest.',
      deliver: 'Deliver car',
      parkCar: 'Stop in the green ring',
      reward: 'Reward',
      delivered: 'Car delivered · +{amount}',
      deliveryHelp:
        'In a stolen car, follow the green route to the car icon. Stop in the ring to hand over the car and collect the reward shown. The amount is based on the original route. A chase continues on foot after delivery.',
      pickup: 'Pick up rider',
      dropoff: 'Drop off rider',
      boarding: 'Boarding…',
      alighting: 'Getting out…',
      pullOver: 'Stop by the marker',
      fare: 'Fare',
      yellow: 'Follow the yellow pin',
      paid: '+{amount} · Trip paid',
      paidClean: '+{amount} · Includes ¥150 bonus',
      noFare: 'No nearby rider',
      engine: 'Engine trouble',
      pedestrianHit: 'Pedestrian hit · Police alerted',
      chased: 'Lose the police',
      watch: 'No pursuit',
      arrest: 'Arrest in',
      detained: 'Under arrest',
      escape: 'Escape in',
      caught: 'Arrested · Released {amount} h later',
      escaped: 'Police lost',
      fareHelp:
        'From the map, choose Taxi stand and enter the taxi with F. Stop at the yellow marker to pick up your rider, then stop at the green flag. A trip without crashes earns an extra ¥150. Your earnings stay in this browser.',
      chaseHelp:
        'Press F to take any car except a taxi. Hitting a pedestrian in any vehicle starts a police chase. The pedestrian lies down for 2 seconds, sits for 8 seconds, then gets up and keeps walking. Taxi trips and Peko Eats orders pause until you escape. Use F to get out, run with Shift or take another car. You are arrested if police stay within 10 metres for 4 consecutive seconds, even while driving. Stay clear for 8 seconds to escape. If caught, you leave the police station hours later at night.',
      damageHelp:
        'Crashes dent both cars. Heavy damage reduces power and causes misfires. Leaving a taxi cancels the fare. Fast travel and R do not clear a pursuit.',
      brastel: 'Brastel',
      olinas: 'Olinas Kinshichō',
      kinshi: 'Kinshi Park',
      museum: 'Edo-Tokyo Museum',
      sensoji: 'Sensō-ji, Asakusa',
      castalia: 'Castalia Honjo-Azumabashi',
      basudev: 'BasuDev',
      custom: 'Map point',
      jumpHint: 'Tap anywhere to travel',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      help: 'Help',
      map: 'Map',
      camera: 'Change camera',
      drone: 'Drone',
      launchDrone: 'Launch drone',
      homeDrone: 'Return to backpack',
      returning: 'Returning',
      altitude: 'Altitude',
      range: 'Distance',
      ascend: 'Ascend',
      descend: 'Descend',
      nadir: 'Look straight down / level',
      droneFoot: 'Get out of the vehicle to fly.',
      stored: 'Drone in backpack',
      droneHelp: 'On foot, press B to launch. Fly with WASD, hold Shift for speed and aim with the mouse or arrow keys. Press C to change view. Home flies back to you. Flight time and range are unlimited within the map.',
      copyLink: 'Copy link',
      mapsName: 'Google Maps',
      googleMaps: 'Open current position in Google Maps in a new tab',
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
      saveHere: 'Save current location',
      placeName: 'Location name',
      save: 'Save',
      savedPlaces: 'Saved locations',
      removePlace: 'Remove location',
      removePrompt: 'Remove “{name}” from the map?',
      usedName: 'This name is already in use.',
      placeError: 'Could not update saved locations in this browser.',
      savedHelp: 'On foot, open the map, name your location and save it. Select the name or its gold marker to return with the same camera view. Enable directions to follow a route instead. Locations are saved in this browser.',
      go: 'Forward',
      back: 'Reverse',
      left: 'Left',
      right: 'Right',
      move: 'Forward / back',
      steer: 'Step sideways / steer',
      look: 'Look around',
      drag: 'Drag · ← →',
      run: 'Run',
      ride: 'Get on or off a nearby vehicle',
      brake: 'Emergency brake',
      space: 'Space',
      reset: 'Return to starting point',
      intro:
        'Walk the streets between Ryōgoku and Tokyo Skytree. Approach a car and press F to drive, or use the button on screen. Keep to the left.',
      trace: 'Route from here',
      navigate: 'Route',
      arrived: 'Arrived',
      noRoute: 'No route',
      wrongWay: 'Wrong way',
      tips: 'The small arrows on the map show one-way streets. Driving directions follow them and update if you miss a turn. On foot you can go either way. The first destination is the street beside the Skytree.',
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
        'Roads and businesses come from OpenStreetMap. Buildings and some sidewalks use data adapted from PLATEAU. Some stores follow their published hours. Listings and hours may change. Façades, sidewalks, traffic and landmarks are approximate.',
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
      loadFiles: 'Loading game files…',
      loadScene: 'Preparing the 3D scene…',
      loading: 'Building the streets…',
      loadTraffic: 'Preparing traffic and pedestrians…',
      loadMap: 'Preparing the map…',
      loadArea: 'Loading surroundings…',
      loadFrame: 'Rendering the first frame…',
    },
    pt: {
      sound: 'Som',
      volume: 'Volume',
      vehicles: 'Veículos',
      ambience: 'Ambiente',
      voices: 'Vozes',
      mute: 'Silenciar',
      unmute: 'Ativar som',
      toggleSound: 'Silenciar ou ativar o som',
      horn: 'Buzinar',
      audioError: 'Áudio indisponível. O jogo continuará sem som.',
      officer: 'Policial',
      policeStation: 'Delegacia de Honjo',
      runAway: 'Corra ou pegue outro carro',
      reverse: 'Frear / segurar para dar ré',
      driveTaxi: 'Dirigir táxi',
      express: 'Expressas',
      mappedRamp: 'Acesso mapeado',
      extraRamp: 'Rampa extra',
      enterRamp: 'Entrar',
      exitRamp: 'Saída',
      stayRamp: 'Pular saída',
      trafficHelp: 'Pare nos triângulos vermelhos. No mapa, Expressas leva seu veículo ou um esportivo até uma rampa. Suba a rampa para entrar automaticamente. Use X na entrada verde para alinhar o veículo ou na expressa para escolher a próxima saída. No limite do mapa, a saída é automática. No Tesla e no Cybertruck, Hacked Bad Boy ativa o modo rápido, fura sinais e ignora placas de parada. O piloto pode entrar na contramão até em ruas de mão única, ultrapassar pela calçada livre e dar cavalo de pau. Ele freia se o caminho estiver bloqueado. Selecione a marcha 1 para voltar ao modo normal.',
      slow: 'Lento',
      fast: 'Rápido',
      driveMode: 'Lento / rápido',
      drift: 'Drift à esquerda / direita',
      choosePilot: 'Marcar destino',
      disablePilot: 'Assumir direção',
      traceAuto: 'Piloto automático',
      autoJob: 'Ir até a entrega',
      manual: 'Direção manual',
      takeOver: 'Caminho bloqueado. Assuma a direção.',
      driveHelp: 'Nos carros, pressione 1 para limitar a velocidade a 80 km/h ou 2 para usar a máxima do modelo (180 a 250 km/h). Faça drift com Q ou E, ou freie com S + A/D a partir de 36 km/h. Nas motos, uma arrancada forte levanta a roda dianteira e uma freada brusca levanta a traseira. Chuva e neve reduzem a aderência. Escolha Tesla ou Cybertruck no mapa, entre com F e marque um ponto no mapa ou escolha a entrega. Vire, acelere ou freie para assumir a direção.',
      rank: 'Ponto de táxi',
      taxi: 'Taxista',
      courier: 'Peko Eats',
      garage: 'Garagem',
      models: 'Motos',
      stock: 'Lambreta',
      included: 'Incluída',
      balance: 'Saldo',
      owned: 'Comprada',
      equipped: 'Em uso',
      equip: 'Trocar de moto',
      buyBike: 'Comprar e usar',
      financeBike: 'Pegar empréstimo e comprar',
      maxSpeed: 'Velocidade máxima',
      strength: 'Resistência',
      afterBuy: 'Após a compra',
      spin: 'Arraste ou use as setas para girar',
      garageHelp: 'Em qualquer lambreta do Peko Eats, abra a Garagem (G) para comprar ou trocar de moto. A compra é permanente. A troca mantém o pedido e os danos. Os ganhos abatem a dívida automaticamente.',
      bicycle: 'Bicicleta',
      rideBicycle: 'Pegar bicicleta',
      parkBicycle: 'Descer da bicicleta',
      pedal: 'W pedalar · Shift acelerar',
      cycleHelp: 'Escolha Bicicleta no mapa ou procure uma no minimapa. Use F para montar ou descer, W para pedalar, Shift para acelerar, A/D para virar, S ou espaço para frear e H para tocar a campainha.',
      rideScooter: 'Pilotar lambreta',
      dismount: 'Descer da moto',
      collect: 'Retirar pedido',
      serve: 'Entregar pedido',
      waiter: 'Aguarde o garçom',
      mealTaken: 'Pedido retirado · Siga até o cliente',
      mealPaid: 'Pedido entregue · +{amount}',
      noOrder: 'Buscando pedidos…',
      scooterCondition: 'Estado da lambreta',
      bikeCondition: 'Estado da moto',
      scooterRepair: 'Consertar lambreta',
      bikeRepair: 'Consertar moto',
      scooterFixed: 'Lambreta consertada · −{amount}',
      bikeFixed: 'Moto consertada · −{amount}',
      scooterReady: 'Sua lambreta está em perfeito estado.',
      bikeReady: 'Sua moto está em perfeito estado.',
      courierHelp:
        'Escolha Peko Eats no mapa ou aproxime-se de uma lambreta de entrega e pressione F. Pare no círculo amarelo do restaurante e aguarde o garçom trazer o pedido. Pare no círculo verde junto ao cliente para receber. O próximo pedido aparece automaticamente. Use F para descer e volte à mesma lambreta para retomar o pedido.',
      fugitive: 'Fuga',
      patrol: 'Viatura',
      condition: 'Estado do carro',
      workshop: 'Oficina',
      repairCost: 'Conserto completo',
      available: 'Saldo disponível',
      debt: 'Dívida atual',
      borrow: 'Novo empréstimo',
      afterCash: 'Saldo após o conserto',
      afterDebt: 'Dívida após o conserto',
      repayment: 'O empréstimo é sem juros. As corridas de táxi e as entregas abatem a dívida automaticamente.',
      cancel: 'Cancelar',
      repair: 'Consertar carro',
      repairOnCredit: 'Consertar com empréstimo',
      repaired: 'Carro consertado · −{amount}',
      undamaged: 'Seu carro está em perfeito estado.',
      repairHelp:
        'Clique no veículo ou na barra de estado para ver o orçamento. Cada ponto percentual de dano custa ¥50. Se faltar dinheiro, você pode pegar a diferença emprestada e pagar sem juros com corridas de táxi ou entregas.',
      deliver: 'Entregar carro',
      parkCar: 'Pare no círculo verde',
      reward: 'Recompensa',
      delivered: 'Carro entregue · +{amount}',
      deliveryHelp:
        'Ao roubar um carro, siga a rota verde até o ícone de carro. Pare no círculo para entregar o veículo e receber a recompensa indicada no painel. O valor depende da rota inicial. Se a polícia estiver atrás de você, a perseguição continua a pé.',
      pickup: 'Buscar cliente',
      dropoff: 'Levar ao destino',
      boarding: 'Embarcando…',
      alighting: 'Desembarcando…',
      pullOver: 'Pare junto à marca',
      fare: 'Tarifa',
      yellow: 'Siga a marca amarela',
      paid: '+{amount} · Corrida concluída',
      paidClean: '+{amount} · Inclui bônus de ¥150',
      noFare: 'Sem clientes por perto',
      engine: 'Falha no motor',
      pedestrianHit: 'Pedestre atropelado · Polícia a caminho',
      chased: 'Fuja da polícia',
      watch: 'Sem perseguição',
      arrest: 'Captura em',
      detained: 'Preso',
      escape: 'Fuga em',
      caught: 'Solto após {amount} h de detenção',
      escaped: 'Você despistou a polícia',
      fareHelp:
        'No mapa, escolha Ponto de táxi e entre com F. Pare na marca amarela para o cliente embarcar e depois na bandeira verde para desembarcar. Uma corrida sem batidas rende ¥150 extras. O saldo fica salvo neste navegador.',
      chaseHelp:
        'Use F para roubar qualquer carro que não seja um táxi. Atropelar um pedestre com qualquer veículo inicia uma perseguição policial. O pedestre fica 2 segundos deitado e 8 segundos sentado, depois se levanta e volta a andar. Corridas de táxi e entregas do Peko Eats ficam em pausa até você escapar. Saia com F, corra com Shift ou pegue outro carro. Se a polícia ficar a menos de 10 metros por 4 segundos seguidos, você será preso, mesmo em movimento. Mantenha distância da polícia por 8 segundos para escapar. Se for preso, você sai da delegacia horas depois, à noite.',
      damageHelp:
        'Batidas amassam os dois carros. Com muitos danos, o motor perde potência e falha. Sair do táxi cancela a corrida. A perseguição continua mesmo após um salto no mapa ou o uso de R.',
      brastel: 'Brastel',
      olinas: 'Olinas Kinshichō',
      kinshi: 'Parque Kinshi',
      museum: 'Museu Edo-Tóquio',
      sensoji: 'Sensō-ji, Asakusa',
      castalia: 'Castalia Honjo-Azumabashi',
      basudev: 'BasuDev',
      custom: 'Ponto no mapa',
      jumpHint: 'Toque no mapa para saltar',
      zoomIn: 'Ampliar',
      zoomOut: 'Reduzir',
      help: 'Ajuda',
      map: 'Mapa',
      camera: 'Trocar câmera',
      drone: 'Drone',
      launchDrone: 'Lançar drone',
      homeDrone: 'Voltar à mochila',
      returning: 'Voltando',
      altitude: 'Altitude',
      range: 'Distância',
      ascend: 'Subir',
      descend: 'Descer',
      nadir: 'Alternar vista vertical e horizontal',
      droneFoot: 'Saia do veículo para pilotar o drone.',
      stored: 'Drone guardado na mochila',
      droneHelp: 'A pé, pressione B para lançar o drone. Use WASD para voar, Shift para acelerar e o mouse ou as setas para olhar. C troca a câmera. Home traz o drone de volta. Voe por todo o mapa sem limite de bateria ou de distância.',
      copyLink: 'Copiar link',
      mapsName: 'Google Maps',
      googleMaps: 'Abrir a posição atual no Google Maps em uma nova aba',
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
      saveHere: 'Salvar local atual',
      placeName: 'Nome do local',
      save: 'Salvar',
      savedPlaces: 'Locais salvos',
      removePlace: 'Remover local',
      removePrompt: 'Remover “{name}” do mapa?',
      usedName: 'Já existe um local com esse nome.',
      placeError: 'Não foi possível atualizar os locais salvos neste navegador.',
      savedHelp: 'A pé, abra o mapa, dê um nome ao local atual e salve. Selecione o nome ou o marcador dourado para voltar com a mesma vista. Para seguir o caminho, ative a opção de traçar rota. Os locais ficam salvos neste navegador.',
      go: 'Avançar',
      back: 'Recuar',
      left: 'Esquerda',
      right: 'Direita',
      move: 'Avançar / recuar',
      steer: 'Andar de lado / virar o carro',
      look: 'Olhar ao redor',
      drag: 'Arrastar · ← →',
      run: 'Correr',
      ride: 'Entrar ou sair de um veículo próximo',
      brake: 'Freio de emergência',
      space: 'Espaço',
      reset: 'Voltar ao ponto de partida',
      intro:
        'Caminhe entre Ryōgoku e a Tokyo Skytree. Aproxime-se de um carro e pressione F para dirigir ou use o botão na tela. Mantenha-se à esquerda.',
      trace: 'Traçar rota daqui',
      navigate: 'Traçar rota',
      arrived: 'Chegou',
      noRoute: 'Sem rota',
      wrongWay: 'Contramão',
      tips: 'As setas pequenas no mapa indicam as ruas de mão única. De carro, o GPS respeita esse sentido e recalcula a rota se você errar uma entrada. A pé, você pode seguir nos dois sentidos. O primeiro destino é a rua ao lado da Skytree.',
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
        'Ruas e comércios vêm do OpenStreetMap. Os prédios e parte das calçadas usam dados adaptados do PLATEAU. Algumas vitrines seguem os horários publicados pelas lojas. Lojas e horários podem mudar. Fachadas, calçadas, trânsito e monumentos são aproximações.',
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
      loadFiles: 'Carregando arquivos do jogo…',
      loadScene: 'Preparando a cena 3D…',
      loading: 'Montando as ruas…',
      loadTraffic: 'Preparando o trânsito e os pedestres…',
      loadMap: 'Preparando o mapa…',
      loadArea: 'Carregando os arredores…',
      loadFrame: 'Renderizando a primeira imagem…',
    },
    ja: {
      sound: 'サウンド',
      volume: '全体音量',
      vehicles: '車両',
      ambience: '環境音',
      voices: '話し声',
      mute: 'ミュート',
      unmute: 'ミュート解除',
      toggleSound: 'ミュート切り替え',
      horn: 'クラクション',
      audioError: '音声を再生できないため、無音で続行します。',
      officer: '警察官',
      policeStation: '本所警察署',
      runAway: '走るか別の車に乗ろう',
      reverse: 'ブレーキ・長押しで後退',
      driveTaxi: 'タクシーを運転',
      express: '高速道路',
      mappedRamp: '既設出入口',
      extraRamp: '追加ランプ',
      enterRamp: '入口',
      exitRamp: '出口',
      stayRamp: '通過',
      trafficHelp: '赤い三角の標識で一時停止します。地図の「高速道路」で今の車かスポーツカーでランプへ移動します。ランプを上ると自動で高速道路に入ります。緑の入口でXを押すと車の向きが揃い、高速道路ではXで次の出口を選べます。マップの端では自動で降ります。TeslaとCybertruckのHacked Bad Boyでは高速モードになり、信号と一時停止を無視します。自動運転中は一方通行の逆走や対向車線・空いた歩道での追い越し、ドリフトも行います。道がふさがっているときはブレーキをかけます。ギアを1にすると通常モードに戻ります。',
      slow: '低速',
      fast: '高速',
      driveMode: '低速 / 高速',
      drift: '左 / 右ドリフト',
      choosePilot: '目的地を設定',
      disablePilot: '手動運転に戻す',
      traceAuto: '自動運転',
      autoJob: '引き渡し先へ',
      manual: '手動運転',
      takeOver: '通行できません。運転を引き継いでください。',
      driveHelp: '車は1で上限80km/h、2で車種ごとの最高速度（180〜250km/h）に切り替えます。走行中にQかE、または時速36km以上でSとAかDを同時に押すとドリフトします。バイクは急発進で前輪が、急ブレーキで後輪が浮きます。雨や雪では滑りやすくなります。地図でTeslaかCybertruckを選び、Fで乗車してから地図上の目的地または引き渡し先を選択してください。ハンドル、アクセル、ブレーキの操作で手動運転に戻ります。',
      rank: 'タクシー乗り場',
      taxi: 'タクシー',
      courier: 'Peko Eats',
      garage: 'ガレージ',
      models: 'バイク一覧',
      stock: 'スクーター',
      included: '標準',
      balance: '残高',
      owned: '購入済み',
      equipped: '使用中',
      equip: '乗り換える',
      buyBike: '購入して乗る',
      financeBike: '借りて購入',
      maxSpeed: '最高速度',
      strength: '耐久性',
      afterBuy: '購入後の残高',
      spin: 'ドラッグまたは矢印キーで回転',
      garageHelp: 'Peko Eatsのスクーターに乗ってガレージ（G）を開くと、バイクを購入したり乗り換えたりできます。購入したバイクは何度でも使えます。注文とダメージは引き継がれ、報酬は自動的に返済に充てられます。',
      bicycle: '自転車',
      rideBicycle: '自転車に乗る',
      parkBicycle: '自転車を降りる',
      pedal: 'W こぐ · Shift 加速',
      cycleHelp: '地図の「自転車」を選ぶか、ミニマップで自転車を探します。F で乗り降り、W でこぐ、Shift で加速、A/D で方向転換、S またはスペースでブレーキ、H でベルを鳴らせます。',
      rideScooter: 'スクーターに乗る',
      dismount: 'スクーターを降りる',
      collect: '注文を受け取る',
      serve: '注文を届ける',
      waiter: '店員をお待ちください',
      mealTaken: '商品を受け取りました。お届け先へ向かってください',
      mealPaid: '配達完了 · +{amount}',
      noOrder: '注文を探しています…',
      scooterCondition: 'スクーターの状態',
      bikeCondition: 'バイクの状態',
      scooterRepair: 'スクーターを修理',
      bikeRepair: 'バイクを修理',
      scooterFixed: 'スクーターの修理完了 · −{amount}',
      bikeFixed: 'バイクの修理完了 · −{amount}',
      scooterReady: 'スクーターに損傷はありません。',
      bikeReady: 'バイクに損傷はありません。',
      courierHelp:
        '地図の Peko Eats を選ぶか、配達用スクーターに近づき F で乗車します。店の前の黄色い円で停車し、店員が商品を運んでくるまでお待ちください。お客様のそばの緑の円で停車すると報酬を受け取れます。次の注文は自動で届きます。F で降りて同じスクーターに戻ると配達を再開できます。',
      fugitive: '逃走',
      patrol: 'パトカー',
      condition: '車の状態',
      workshop: '修理工場',
      repairCost: '全修理費用',
      available: '所持金',
      debt: '借入残高',
      borrow: '今回の借入額',
      afterCash: '修理後の所持金',
      afterDebt: '修理後の借入残高',
      repayment: '借入は無利息です。タクシーの売上や車の引き渡し・配達の報酬から自動で返済します。',
      cancel: 'キャンセル',
      repair: '修理する',
      repairOnCredit: '借りて修理する',
      repaired: '修理完了 · −{amount}',
      undamaged: '車に損傷はありません。',
      repairHelp:
        '運転中に車か状態メーターを押すと、修理の見積もりを確認できます。修理費は損傷1％につき50円です。不足分は無利息で借りられ、タクシーの売上や車の引き渡し・配達の報酬から自動で返済されます。',
      deliver: '車を引き渡す',
      parkCar: '緑の円の中で停車',
      reward: '報酬',
      delivered: '車を引き渡しました · +{amount}',
      deliveryHelp:
        '車を奪ったら、緑のルートに沿って車のマークへ向かいます。円の中で停車すると車を引き渡し、表示された報酬を受け取れます。金額は最初のルートで決まります。警察に追われている場合は、引き渡し後も徒歩で逃げ続けます。',
      pickup: '乗客を迎えに行く',
      dropoff: '目的地へ送る',
      boarding: '乗車中…',
      alighting: '降車中…',
      pullOver: '目印の横で停車',
      fare: '運賃',
      yellow: '黄色の目印へ',
      paid: '+{amount} · 乗車完了',
      paidClean: '+{amount} · 無事故ボーナス150円込み',
      noFare: '近くに乗客がいません',
      engine: 'エンジン不調',
      pedestrianHit: '歩行者をはねました。警察が出動します',
      chased: '警察を振り切ろう',
      watch: '追跡なし',
      arrest: '逮捕まで',
      detained: '逮捕',
      escape: '逃走成功まで',
      caught: '逮捕から{amount}時間後に釈放',
      escaped: '追跡を振り切りました',
      fareHelp:
        '地図で「タクシー乗り場」を選び、F で乗車します。黄色の目印で停車して乗客を乗せ、緑の旗で降ろします。無事故なら150円のボーナスが付きます。売上はこのブラウザに保存されます。',
      chaseHelp:
        'タクシー以外の車は F で奪います。どの車両でも歩行者をはねると警察に追われます。歩行者は2秒間倒れた後、8秒間座り、立ち上がって歩き出します。逃げ切るまでタクシーの乗務と Peko Eats の配達は一時停止します。F で降りて Shift で走るか、別の車に乗り換えましょう。運転中でも警察との距離が10メートル未満の状態が4秒間続くと逮捕されます。8秒間距離を取れば逃走成功です。逮捕されると数時間後の夜に警察署の前から再開します。',
      damageHelp:
        '衝突すると両方の車がへこみます。損傷が大きくなるとエンジンの出力が落ち、時々止まります。タクシーを降りると乗務を中止します。地図で移動したり R を押したりしても追跡は続きます。',
      brastel: 'ブラステル',
      olinas: 'オリナス錦糸町',
      kinshi: '錦糸公園',
      museum: '江戸東京博物館',
      sensoji: '浅草・浅草寺',
      castalia: 'カスタリア本所吾妻橋',
      basudev: 'バスデブ',
      custom: '指定地点',
      jumpHint: '地図をタップして移動',
      zoomIn: '拡大',
      zoomOut: '縮小',
      help: 'ヘルプ',
      map: '地図',
      camera: '視点を切り替える',
      drone: 'ドローン',
      launchDrone: 'ドローンを飛ばす',
      homeDrone: 'リュックに戻す',
      returning: '帰還中',
      altitude: '高度',
      range: '距離',
      ascend: '上昇',
      descend: '下降',
      nadir: '真下と水平の視点を切り替える',
      droneFoot: '乗り物から降りてドローンを飛ばしてください。',
      stored: 'ドローンをリュックに収納しました',
      droneHelp: '徒歩で B を押して離陸。WASD で飛行し、Shift で加速、マウスか矢印キーで向きを変えます。C で視点を切り替え、Home で呼び戻せます。マップ内では飛行時間と距離に制限はありません。',
      copyLink: 'リンクをコピー',
      mapsName: 'Google マップ',
      googleMaps: '現在地を新しいタブの Google マップで開く',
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
      saveHere: '現在地を保存',
      placeName: '場所の名前',
      save: '保存',
      savedPlaces: '保存した場所',
      removePlace: '場所を削除',
      removePrompt: '「{name}」を地図から削除しますか？',
      usedName: 'この名前はすでに使われています。',
      placeError: 'このブラウザで保存した場所を更新できませんでした。',
      savedHelp: '徒歩のときに地図を開き、現在地に名前を付けて保存できます。名前か金色のマーカーを選ぶと、同じカメラの向きでその場所に戻れます。ルート案内も利用できます。場所はこのブラウザに保存されます。',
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
      brake: '急ブレーキ',
      space: 'スペース',
      reset: 'スタート地点に戻る',
      intro:
        '両国から東京スカイツリーまでの街を散策できます。車に近づき、F キーか画面のボタンで乗車します。車は左側通行です。',
      trace: '現在地からのルート',
      navigate: 'ルート',
      arrived: '到着',
      noRoute: 'ルートなし',
      wrongWay: '逆走注意',
      tips: '地図の小さな矢印は一方通行の向きです。車のナビは一方通行に従い、道を間違えるとルートを再検索します。徒歩ではどちらの方向にも進めます。最初の目的地はスカイツリー前の通りです。',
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
        '道路と店舗の情報は OpenStreetMap を使用し、建物と歩道の一部は PLATEAU のデータをもとに作成しています。一部の店舗は公表された営業時間に合わせて消灯します。店舗情報や営業時間は実際と異なる場合があります。外観、歩道、交通、名所は実際と異なる場合があります。',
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
      loadFiles: 'ゲームファイルを読み込み中…',
      loadScene: '3Dシーンを準備中…',
      loading: '街並みを構築中…',
      loadTraffic: '車両と歩行者を準備中…',
      loadMap: '地図を準備中…',
      loadArea: '周辺エリアを読み込み中…',
      loadFrame: '最初の画面を描画中…',
    },
  };
  const icons = {
    external: 'M14 3h7v7M21 3 10 14M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
    bookmark: 'M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5z',
    trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    drone: 'M8 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 5l14 14M5 19L19 5M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    home: 'M2 11l10-9 10 9M5 9v12h14V9M10 21v-7h4v7',
    nadir: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 11v2',
    up: 'M5 12l7-7 7 7M12 5v15',
    down: 'M5 12l7 7 7-7M12 4v15',
    horn: 'M2 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M8 11h2l6-5v12l-6-5H8M19 8l2-2m-2 6h3m-3 4 2 2',
    sound: 'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
    mute: 'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
    bicycle: 'M9 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M23 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5 16l4-8 3 8H5m7 0 5-8H9L8 5M6 5h4m9 11L16 4h3',
    courier:
      'M7 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M23 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M4 17l4-6h2l2 6h3l3-6m2 6-4-13h-3M2 4h8v6H2z',
    collect: 'M5 7h14l1 14H4zM9 10V6a3 3 0 1 1 6 0v4M9 15h6',
    serve: 'M3 11l9-8 9 8v10h-6v-7H9v7H3z',
    taxi: 'M3 11l2-5h14l2 5v8H3zM9 6V3h6v3M3 11h18M6 15h2m8 0h2M5 19v2m14-2v2',
    fugitive: 'M5 17V11a7 7 0 0 1 14 0v6M3 17h18v4H3zM8 11a4 4 0 0 1 4-4M2 5l1 1m18 0 1-1',
    tools: 'M14 5a6 6 0 0 0-1 7L4 19l2 2 8-8a6 6 0 0 0 7-7l-4 4-3-3 4-4a6 6 0 0 0-4 2',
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
    cybertruck: 'M2 9l10-3 10 5v5h-2M4 16H2V9l19 2M8 16h8M8 16a2 2 0 1 1-4 0 2 2 0 0 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
    car: 'M3 11l2-6h14l2 6v7H3zM3 11h18M6 14h2m8 0h2M5 18v2m14-2v2',
  };
  const icon = (key) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    icons[key] +
    '"/></svg>';
  // Both maps and the 3D marker use the same pictograms.
  function marker(symbol, colour) {
    const deliveryBadge = document.createElement('canvas');
    deliveryBadge.width = deliveryBadge.height = 128;
    const badge = deliveryBadge.getContext('2d');
    badge.scale(4, 4);
    badge.fillStyle = colour;
    badge.beginPath();
    badge.arc(16, 16, 16, 0, 2 * Math.PI);
    badge.fill();
    badge.translate(4, 3.5);
    badge.strokeStyle = '#102439';
    badge.lineWidth = 2.5;
    badge.lineJoin = badge.lineCap = 'round';
    badge.stroke(new Path2D(icons[symbol]));
    return deliveryBadge;
  }
  const badges = {
    deliver: marker('car', '#50f3c4'),
    collect: marker('collect', '#ffcd54'),
    serve: marker('serve', '#50f3c4'),
    courier: marker('courier', '#50f3c4'),
    bicycle: marker('bicycle', '#80d9ff'),
  };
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
      if (e.target !== d) return; // Keyboard activation has no pointer coordinates.
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    };
  }
  sync();
  function progress(value, stage) {
    const bar = $('load-progress'),
      percent = $('load-percent'),
      label = $('load-label');
    if (stage) {
      label.dataset.t = stage;
      label.textContent = t(stage);
    }
    bar.hidden = percent.hidden = value == null;
    if (value != null) {
      bar.value = value;
      percent.textContent = value + '%';
    }
  }
  // UI runs first. Count deferred scripts up to the start of app.js.
  const files = document.querySelectorAll('script[defer]:not([src="app.js"])');
  let loaded = 0;
  for (const file of files)
    file.addEventListener('load', () => progress(Math.round((++loaded / files.length) * 25)), { once: true });
  let timeout;
  function toast(k, extra = '') {
    clearTimeout(timeout);
    $('status').textContent = t(k).replace('{amount}', extra);
    $('status').hidden = false;
    timeout = setTimeout(() => ($('status').hidden = true), 2100);
  }
  function vehicleText(car, key, fallback) {
    if (car.type !== 'scooter') return fallback;
    return (car.spec.id === 'stock' ? 'scooter' : 'bike') + key;
  }
  function workshop({ player, fares }, onRepair) {
    const dialog = $('repair'),
      total = $('repair-total');
    const { yen, damage } = Tokyo;
    function quote() {
      const car = player.car;
      for (const [id, key] of [
        ['.repair-state span', vehicleText(car, 'Condition', 'condition')],
        ['#repair-ready', vehicleText(car, 'Ready', 'undamaged')],
      ]) {
        dialog.querySelector(id).textContent = t(key);
      }
      const cost = damage.repairCost(car);
      const health = damage.health(car);
      const balance = fares.balance;
      const loan = Math.max(0, cost - Math.max(0, balance));
      const after = balance - cost;
      $('repair-health').textContent = cost ? health + '% → 100%' : '100%';
      $('repair-meter').value = health;
      $('repair-ready').hidden = !!cost;
      $('repair-price').hidden = !cost;
      $('repair-price').querySelector('dd').textContent = yen(cost);
      $('repair-cash').textContent = fares.amount;
      $('repair-debt').hidden = balance >= 0;
      $('repair-debt').querySelector('dd').textContent = yen(Math.max(0, -balance));
      $('repair-loan').hidden = !loan;
      $('repair-loan').querySelector('dd').textContent = yen(loan);
      total.hidden = !cost;
      total.classList.toggle('owing', after < 0);
      total.querySelector('dt').textContent = t(after < 0 ? 'afterDebt' : 'afterCash');
      total.querySelector('dd').textContent = yen(Math.abs(after));
      $('repair-terms').hidden = after >= 0;
      $('repair-cancel').textContent = t(cost ? 'cancel' : 'close');
      $('repair-confirm').hidden = !cost;
      $('repair-confirm').textContent = t(loan ? 'repairOnCredit' : vehicleText(car, 'Repair', 'repair'));
    }
    function open() {
      if (!player.car || dialog.open) return;
      quote();
      dialog.showModal();
    }
    $('condition').onclick = open;
    $('repair-cancel').onclick = () => dialog.close();
    $('repair-confirm').onclick = () => {
      if (!dialog.open) return;
      const cost = fares.repair();
      dialog.close();
      if (!cost) return;
      onRepair();
      toast(vehicleText(player.car, 'Fixed', 'repaired'), yen(cost));
    };
    addEventListener('translate', () => {
      if (dialog.open) quote();
    });
    return open;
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
  function mixer(change) {
    const key = 'vc.tokyoStroll.sound.v1';
    const levels = { volume: 75, vehicles: 85, ambience: 80, voices: 90 };
    let muted = false;
    try {
      const stored = JSON.parse(localStorage.getItem(key));
      muted = stored?.muted === true;
      for (const k of Object.keys(levels)) {
        if (Number.isInteger(stored?.[k]) && stored[k] >= 0 && stored[k] <= 100) levels[k] = stored[k];
      }
    } catch {}
    const panel = $('mixer');
    function update() {
      const off = muted || !levels.volume;
      $('sound').innerHTML = icon(off ? 'mute' : 'sound');
      $('mute').querySelector('i').innerHTML = icon(off ? 'sound' : 'mute');
      $('mute').querySelector('span').textContent = t(off ? 'unmute' : 'mute');
      for (const k of Object.keys(levels)) {
        $(k).value = levels[k];
        $(k).nextElementSibling.value = levels[k] + '%';
      }
      change(levels, off);
    }
    function commit() {
      try {
        localStorage.setItem(key, JSON.stringify({ ...levels, muted }));
      } catch {}
      update();
    }
    function toggle() {
      muted = !muted && levels.volume > 0;
      if (!levels.volume) levels.volume = 75;
      commit();
    }
    for (const k of Object.keys(levels)) {
      $(k).oninput = () => {
        levels[k] = Number($(k).value);
        if (k === 'volume') muted = false;
        commit();
      };
    }
    function show(open) {
      panel.hidden = !open;
      $('sound').setAttribute('aria-expanded', String(open));
    }
    $('sound').onclick = () => show(panel.hidden);
    $('mute').onclick = toggle;
    const outside = (e) => {
      if (!panel.hidden && !$('audio-controls').contains(e.target)) show(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !panel.hidden) {
        show(false);
        $('sound').focus();
      }
    });
    addEventListener('translate', update);
    update();
    return toggle;
  }
  return { $, t, icon, badges, progress, toast, copyLink, mixer, workshop, vehicleText };
})();
