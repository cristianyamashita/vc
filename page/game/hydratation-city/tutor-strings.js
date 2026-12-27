// What the tutor says. {map}, {use}… become the key on a keyboard and the name
// of the button on a touch screen. {=word} repeats the name of a menu entry.
export const lessons = `tutor|Guide|Guia|ガイド
tour_what|What do you want to do?|O que você quer fazer?|何をしたい？
tour_menu|Activities|Atividades|アクティビティ
tour_title|Would you like a guide?|Quer ajuda para conhecer a cidade?|ガイドと一緒に回りますか？
tour_hello|Hi! My name is {name}. Shall I come along and show you what there is to do?|Oi! Meu nome é {name}. Quer que eu vá junto e mostre o que dá para fazer?|こんにちは、{name}です。一緒に行って、できることを案内しましょうか？
tour_yes|Yes, come along|Sim, vem comigo|はい、ぜひ
tour_no|No, thanks|Não precisa|いいえ、大丈夫です
tour_laterNote|You can ask for help any time in {menu} › {=tour_request}.|Dá para pedir ajuda quando quiser em {menu} › {=tour_request}.|あとからでも{menu}›{=tour_request}で頼めます。
tour_gone|If you need help: Actions › Ask for help|Se precisar de ajuda: Ações › Pedir ajuda|ガイドが必要なときは「行動」›「ガイドを呼ぶ」
tour_request|Ask for help|Pedir ajuda|ガイドを呼ぶ
tour_next|Next|Próxima|次へ
tour_direct|Go there now|Ir direto|今すぐ移動
tour_earn|Earn money first|Ganhar dinheiro|先に稼ぐ
tour_stop|Leave it|Deixar de lado|やめる
tour_done|Done!|Feito!|できた！
tour_all|You have done it all! Any activity can be repeated from the list.|Você fez tudo! Dá para repetir qualquer atividade pela lista.|全部達成！リストからいつでもやり直せます。
tour_ask|Pick something from the list and I'll go with you.|Escolha algo na lista e eu vou com você.|リストから選んでね。一緒に行くよ。
tour_suggest|My suggestion|Minha sugestão|おすすめ
tour_hide|Send home|Dispensar|帰ってもらう
tour_call|Call|Chamar|呼ぶ
tour_swap|Go with|Trocar para|交代：
tour_reset|Clear the checklist|Zerar a lista|リストを消去
tour_resetAsk|Clear every tick? The game itself does not change.|Apagar todas as marcações? O jogo em si não muda.|チェックをすべて消しますか？ゲームの進行は変わりません。
tour_small|Shrink|Recolher|小さくする
tour_open|Open the guide|Abrir o guia|ガイドを開く
tour_go|Follow the GPS: {place} · {n} m.|Siga o GPS: {place} · {n} m.|GPSに従って：{place} · {n} m
tour_far|It is a long walk. Take a car or a bus.|É longe para ir a pé. Vá de carro ou de ônibus.|歩くには遠いので、車かバスで行こう。
tour_money|From \${cost} and you have \${cash}. A delivery from the café pays $600.|Custa a partir de \${cost} e você tem \${cash}. Uma entrega do café paga $600.|\${cost}から。所持金は\${cash}。カフェの配達なら$600もらえます。
tour_start|First steps|Primeiros passos|はじめの一歩
tour_street|On the street|Na rua|街を移動
tour_car|Cars|Carros|車
tour_work|Jobs|Trabalhos|仕事
tour_city|Shops and home|Lojas e casa|店と家
tour_sea|Sea|Mar|海
tour_snow|Snow|Neve|雪山
tour_air|Air|Ar|空
tour_bold|Risky|Perigo|危険
tour_friends|With friends|Com amigos|みんなで
tourStick|the stick|o direcional|スティック
tourStickFar|the stick all the way|o direcional até o fim|スティックの全倒し
tourUse|the yellow button|o botão amarelo|黄色いボタン
tourSeat|the green button|o botão verde|緑のボタン
tourBench|bench|banco|ベンチ
tourFreeCar|empty car|carro vazio|空いている車
tourTesla|empty Tesla|Tesla vazio|空いているテスラ
tourShop|shop|loja|お店
tourTower|building with an elevator|prédio com elevador|エレベーターのある建物
tourIsland|island|ilha|島
tourTreasure|chest|baú|宝箱
tourOtherField|next airfield|próximo aeródromo|次の飛行場
tourCafe|Maré café|café Maré|カフェ・マレー
do_walk|Walk around|Andar pela rua|歩いてみる
how_walk|{move} walks and {run} runs. Drag the screen to look around.|{move} anda e {run} corre. Arraste a tela para olhar em volta.|{move}で歩き、{run}で走ります。画面をドラッグして見回そう。
do_jump|Jump|Pular|ジャンプする
how_jump|Press {jump}. A running jump climbs onto a wall or a car.|Aperte {jump}. Correndo, dá para subir em muros e carros.|{jump}を押す。走りながらなら塀や車にも登れます。
do_map|Mark a place on the map|Marcar um lugar no mapa|地図に目的地を付ける
how_map|Open {map}, pick a place and choose {=mark}. The GPS shows the way.|Abra {map}, escolha um lugar e use {=mark}. O GPS mostra o caminho.|{map}を開き、場所を選んで{=mark}。GPSが道を示します。
do_character|Create your character|Criar seu personagem|キャラクターを作る
how_character|Open {menu} and choose {=character}: body, skin, face and hair.|Abra {menu} e escolha {=character}: corpo, pele, rosto e cabelo.|{menu}を開いて{=character}を選択。体、肌、顔、髪を決めよう。
do_gesture|Wave or dance|Acenar ou dançar|手を振る・踊る
how_gesture|Open {menu} and choose {=wave}, {=dance} or {=cheer}. If you dance, so do I!|Abra {menu} e escolha {=wave}, {=dance} ou {=cheer}. Se você dançar, eu danço junto!|{menu}を開いて{=wave}、{=dance}、{=cheer}を選択。踊るなら一緒に踊るよ！
do_bench|Sit on a bench|Sentar em um banco|ベンチに座る
how_bench|Press {use} beside the bench. Walk to get up.|Aperte {use} ao lado do banco. Ande para levantar.|ベンチの横で{use}を押す。歩くと立ち上がります。
do_photo|Take a photo|Tirar uma foto|写真を撮る
how_photo|Open {photo}, choose the angle and use {=photoSave}. I'm in it too!|Abra {photo}, escolha o ângulo e use {=photoSave}. Eu saio junto!|{photo}を開き、角度を決めて{=photoSave}。私も写るよ！
do_replay|Watch a replay|Ver um replay|リプレイを見る
how_replay|Open {replay} to see what has just happened from any angle.|Abra {replay} para rever o que acabou de acontecer, de qualquer ângulo.|{replay}を開くと、直前の場面を好きな角度で見られます。
do_sky|Change the time and weather|Mudar a hora e o clima|時刻と天気を変える
how_sky|Press the clock at the top right and choose night, rain or snow.|Aperte o relógio, no alto à direita, e escolha a hora e o clima.|右上の時計を押して、時刻と天気を選びます。
do_roller|Put on inline skates|Andar de patins|インラインスケートで滑る
how_roller|Open {bag} and choose {=roller}. They are always with you.|Abra {bag} e escolha {=roller}. Eles estão sempre com você.|{bag}を開いて{=roller}を選択。いつも持っています。
do_skate|Ride a skateboard|Andar de skate|スケートボードに乗る
how_skate|Press {use} to pick up the board.|Aperte {use} para pegar o skate.|{use}でボードを拾います。
how_skate1|The board is in your backpack. Open {bag}, choose {=skate} and push off.|O skate está na mochila. Abra {bag}, escolha {=skate} e dê impulso.|ボードはリュックの中。{bag}を開いて{=skate}を選び、こぎ出そう。
do_bus|Take the bus|Andar de ônibus|バスに乗る
how_bus|Wait for the bus. When it stops, press {use} and choose {=busRide}.|Espere o ônibus. Quando ele parar, aperte {use} e escolha {=busRide}.|バスが止まったら{use}を押して{=busRide}を選択。
do_drive|Drive a car|Dirigir um carro|車を運転する
how_drive|Press {use} beside the car. Taking someone's car brings the police. A rented one does not.|Aperte {use} ao lado do carro. Pegar o carro dos outros chama a polícia; um alugado, não.|車の横で{use}を押す。他人の車だと警察が来ます。レンタカーなら大丈夫。
do_speed|Reach 100 km/h|Passar de 100 km/h|時速100kmを出す
how_speed|Get into a car with {use}.|Entre em um carro com {use}.|{use}で車に乗ります。
how_speed1|Open {menu}, choose the high gear and hold {move} on a free avenue. We drive on the left.|Abra {menu}, use a marcha rápida e segure {move} em uma avenida livre. Aqui a mão é a esquerda.|{menu}で高速ギアにして、空いた大通りで{move}を押し続けます。左側通行です。
do_parking|Park with the top view|Estacionar com a vista de cima|真上から見て駐車する
how_parking|Get into a car with {use}.|Entre em um carro com {use}.|{use}で車に乗ります。
how_parking1|Slow down and press {parking}. The lines show where the car will go.|Diminua e aperte {parking}. As linhas mostram por onde o carro vai passar.|減速して{parking}を押す。線が車の通り道を示します。
do_radio|Change the radio station|Trocar a estação de rádio|ラジオ局を変える
how_radio|Get into a car with {use}.|Entre em um carro com {use}.|{use}で車に乗ります。
how_radio1|Open {radio} at the top and choose a station.|Abra {radio}, lá em cima, e escolha uma estação.|上の{radio}を開き、局を選びます。
do_pilot|Use the autopilot|Usar o piloto automático|自動運転を使う
how_pilot|Teslas drive themselves. Get in with {use}.|Os Tesla dirigem sozinhos. Entre com {use}.|テスラは自動で走ります。{use}で乗ります。
how_pilot1|Press {pilot}, choose a destination and enjoy the ride.|Aperte {pilot}, escolha o destino e aproveite o passeio.|{pilot}を押して目的地を選べば、あとはおまかせ。
do_moto|Ride a motorcycle|Andar de moto|バイクに乗る
how_moto|Press {use} beside the motorcycle. I'll sit behind you.|Aperte {use} ao lado da moto. Eu vou na garupa.|バイクの横で{use}を押す。私は後ろに乗るね。
do_rental|Rent a car|Alugar um carro|車を借りる
how_rental|Press {use} at the desk and choose {=rentCar}. No police this time.|Aperte {use} no balcão e escolha {=rentCar}. Desta vez, sem polícia.|受付で{use}を押して{=rentCar}を選択。これなら警察は来ません。
do_repair|Repair a car|Consertar um carro|車を修理する
how_repair|Get into a dented car with {use}.|Entre em um carro amassado com {use}.|へこんだ車に{use}で乗ります。
how_repair1|After a crash, stop, open {menu} and choose {=repair}.|Depois de bater, pare, abra {menu} e escolha {=repair}.|ぶつけたら止まって{menu}を開き、{=repair}を選択。
do_tuning|Customize a car|Personalizar um carro|車をカスタムする
how_tuning|Bring a car here. Paint is free. Turbo, nitro and neon are paid.|Traga um carro até aqui. A pintura é grátis. Turbo, nitro e neon são pagos.|車で来てね。塗装は無料、ターボやニトロ、ネオンは有料です。
how_tuning1|Stop in the workshop, press {use} and choose the paint or a part.|Pare na oficina, aperte {use} e escolha a pintura ou uma peça.|工房で止まって{use}を押し、塗装か部品を選びます。
do_garage|Store a car in your garage|Guardar um carro na garagem|車をガレージに入れる
how_garage|Bring a car to the garage beside your house.|Traga um carro até a garagem ao lado da sua casa.|家の横のガレージまで車で来てね。
how_garage1|Stop inside and press {use}. The car waits for you there.|Pare dentro e aperte {use}. O carro fica esperando ali.|中で止まって{use}を押す。車はそこで待っています。
do_dealer|Buy a car|Comprar um carro|車を買う
how_dealer|On foot, press {use} and choose the model and the color.|A pé, aperte {use} e escolha o modelo e a cor.|徒歩で{use}を押し、車種と色を選びます。
how_dealer1|The dealership is open from 8:00 to 20:00. Come back later.|A concessionária abre das 8h às 20h. Volte mais tarde.|営業時間は8時から20時まで。また来よう。
do_used|Buy a used car|Comprar um carro usado|中古車を買う
how_used|Stop next to a car with a price, on foot, and press {use}.|A pé, pare ao lado de um carro com preço e aperte {use}.|価格の付いた車のそばに徒歩で立ち、{use}を押します。
how_used1|The shop is open from 8:00 to 20:00. Come back later.|A loja abre das 8h às 20h. Volte mais tarde.|営業時間は8時から20時まで。また来よう。
do_sell|Sell a car|Vender um carro|車を売る
how_sell|Get into the car you want to sell with {use}.|Entre com {use} no carro que quer vender.|売りたい車に{use}で乗ります。
how_sell1|Stop, open {menu}, choose {=sell} and accept the offer.|Pare, abra {menu}, escolha {=sell} e aceite a oferta.|止まって{menu}を開き、{=sell}を選んで承諾します。
how_sell2|Drive into the scrapyard, stop and press {use}.|Entre no ferro-velho, pare e aperte {use}.|解体場に入って止まり、{use}を押します。
do_carrier|Load a car onto a carrier|Subir um carro na plataforma|車を運搬車に載せる
how_carrier|Stop a car right behind the empty platform, facing the same way, and press {seat}.|Pare um carro logo atrás da plataforma vazia, no mesmo sentido, e aperte {seat}.|空の荷台のすぐ後ろに同じ向きで車を止め、{seat}を押します。
do_trackRent|Rent a sports car|Alugar um esportivo|スポーツカーを借りる
how_trackRent|Press {use} at the speedway office and choose the car.|Aperte {use} no escritório do autódromo e escolha o carro.|サーキットの受付で{use}を押し、車を選びます。
do_lap|Complete a lap|Dar uma volta no autódromo|サーキットを1周する
how_lap|Drive onto the track in your own car or in one rented here.|Entre na pista com o seu carro ou com um alugado aqui.|自分の車か、ここで借りた車でコースへ。
how_lap1|Cross the checkered line and go all the way around without leaving the asphalt.|Cruze a faixa quadriculada e dê a volta inteira sem sair do asfalto.|チェッカーの線を越え、舗装から出ずに1周します。
do_delivery|Deliver food|Fazer uma entrega|料理を配達する
how_delivery|Go inside, press {use} at the counter and choose a vehicle. They lend it to you.|Entre, aperte {use} no balcão e escolha o veículo. Ele é emprestado.|店のカウンターで{use}を押し、乗り物を選びます。貸してくれます。
do_taxi|Drive a taxi|Trabalhar de taxista|タクシーで働く
how_taxi|Get into a taxi with {use}.|Entre em um táxi com {use}.|タクシーに{use}で乗ります。
how_taxi1|Stop, open {menu} and choose {=taxi}.|Pare, abra {menu} e escolha {=taxi}.|止まって{menu}を開き、{=taxi}を選択。
do_busDriver|Drive a bus|Dirigir um ônibus|バスを運転する
how_busDriver|When the bus stops, press {use} and choose to drive it. This brings the police.|Quando o ônibus parar, aperte {use} e escolha dirigir. Isso chama a polícia.|バスが止まったら{use}を押して運転を選択。警察が来ます。
how_busDriverJob|Stop at each point on the GPS and press {use} to get paid.|Pare em cada ponto do GPS e aperte {use} para receber.|GPSの停留所ごとに止まり、{use}で報酬を受け取ります。
do_freight|Deliver a load by truck|Entregar carga de caminhão|トラックで荷物を運ぶ
how_freight|On foot, press {use} and choose {=freight}.|A pé, aperte {use} e escolha {=freight}.|徒歩で{use}を押して{=freight}を選択。
do_recovery|Rescue a broken-down car|Resgatar um carro quebrado|故障車を回収する
how_recovery|On foot, press {use} and choose {=recovery}.|A pé, aperte {use} e escolha {=recovery}.|徒歩で{use}を押して{=recovery}を選択。
how_recoveryJob|Stop ahead of the broken car, press {use} to winch it and take it to the workshop.|Pare perto do carro quebrado, aperte {use} para guinchar e leve até a oficina.|故障車の近くで止まり、{use}で載せて工場へ運びます。
do_mission|Complete a mission|Concluir uma missão|ミッションを達成する
how_mission|Open {jobs}, look at the route and the pay, and accept one.|Abra {jobs}, veja o trajeto e o pagamento e aceite uma.|{jobs}を開き、行程と報酬を見て引き受けます。
do_medic|Work as a paramedic|Trabalhar de paramédico|救急隊で働く
how_medic|On foot, open {city}, then {=shift}, and choose {=medic}.|A pé, abra {city}, depois {=shift}, e escolha {=medic}.|徒歩で{city}から{=shift}を開き、{=medic}を選択。
how_medicJob|Drive to the call, examine the patient with {use} and choose the right treatment.|Vá até o chamado, examine o paciente com {use} e escolha o tratamento certo.|現場へ行き、{use}で診察して正しい処置を選びます。
do_fireman|Work as a firefighter|Trabalhar de bombeiro|消防隊で働く
how_fireman|On foot, open {city}, then {=shift}, and choose {=fireman}.|A pé, abra {city}, depois {=shift}, e escolha {=fireman}.|徒歩で{city}から{=shift}を開き、{=fireman}を選択。
how_firemanJob|Stop at the fire, press {use} and drive back to the station.|Pare no incêndio, aperte {use} e volte para a base.|火災現場で止まり、{use}を押して署へ戻ります。
do_constable|Work as a police officer|Trabalhar de policial|警察で働く
how_constable|On foot, open {city}, then {=shift}, and choose {=constable}.|A pé, abra {city}, depois {=shift}, e escolha {=constable}.|徒歩で{city}から{=shift}を開き、{=constable}を選択。
how_constableJob|Stop at the call, press {use} and drive back to the station.|Pare no chamado, aperte {use} e volte para a delegacia.|現場で止まり、{use}を押して署へ戻ります。
do_race|Win the regional race|Vencer o circuito regional|郊外レースを走る
how_race|Get into a fast car with {use}.|Entre em um carro rápido com {use}.|速い車に{use}で乗ります。
how_race1|Stop, open {menu} and choose {=race}. It pays $4,200.|Pare, abra {menu} e escolha {=race}. Paga $4.200.|止まって{menu}を開き、{=race}を選択。報酬は$4,200。
do_nightRace|Win a street race|Vencer um racha|夜のレースで勝つ
how_nightRace|Stop your car here, open {city}, then {=nightRace}, and choose the race.|Pare o carro aqui, abra {city}, depois {=nightRace}, e escolha a corrida.|車をここに止め、{city}から{=nightRace}を開いてレースを選びます。
how_nightRace1|They only race from 22:00 to 4:00. Come back at night.|Os rachas só acontecem das 22h às 4h. Volte à noite.|レースは22時から4時まで。夜にまた来よう。
how_nightRaceJob|Pass every gate before the other cars.|Passe por todos os portais antes dos outros carros.|ほかの車より先にすべてのゲートを通過します。
do_heist|Run an illegal errand|Fazer um transporte clandestino|裏の運び屋をする
how_heist|Get into a fast car with {use}.|Entre em um carro rápido com {use}.|速い車に{use}で乗ります。
how_heist1|Open {menu}, choose {=heist} and reach the scrapyard. The police will be after you.|Abra {menu}, escolha {=heist} e chegue ao ferro-velho. A polícia vai atrás.|{menu}で{=heist}を選び、解体場へ。警察が追ってきます。
do_building|Go into a shop|Entrar em uma loja|お店に入る
how_building|Press {use} at the door. Each shop is different inside.|Aperte {use} na porta. Cada loja é diferente por dentro.|ドアの前で{use}を押す。店内はそれぞれ違います。
do_elevator|Ride an elevator|Andar de elevador|エレベーターに乗る
how_elevator|Go into the building with {use}.|Entre no prédio com {use}.|{use}で建物に入ります。
how_elevator1|Walk into the elevator beside the stairs and choose the floor.|Entre no elevador, ao lado da escada, e escolha o andar.|階段の横のエレベーターに乗り、階を選びます。
do_bar|Raise a glass at the bar|Fazer um brinde no bar|バーで乾杯する
how_bar|Go in with {use}, press {use} again and choose {=drink}. It is free.|Entre com {use}, aperte {use} de novo e escolha {=drink}. É grátis.|{use}で入り、もう一度{use}を押して{=drink}を選択。無料です。
do_barber|Get a new haircut|Cortar o cabelo|髪型を変える
how_barber|Go in, press {use} and choose the cut and the color.|Entre, aperte {use} e escolha o corte e a cor.|中で{use}を押し、髪型と色を選びます。
do_clothes|Change clothes|Trocar de roupa|服を着替える
how_clothes|Go in, press {use} and put together your outfit.|Entre, aperte {use} e monte a sua roupa.|中で{use}を押し、コーディネートを決めます。
do_home|Go into your house|Entrar na sua casa|自宅に入る
how_home|Press {use} to open the door and walk in.|Aperte {use} para abrir a porta e entre.|{use}でドアを開けて入ります。
do_sleep|Lie down on your bed|Deitar na sua cama|ベッドで横になる
how_sleep|Press {use} to open the door and walk in.|Aperte {use} para abrir a porta e entre.|{use}でドアを開けて入ります。
how_sleep1|Go up the stairs behind the kitchen and press {use} beside the bed.|Suba a escada atrás da cozinha e aperte {use} ao lado da cama.|キッチンの奥の階段を上がり、ベッドの横で{use}を押します。
do_eat|Eat something at home|Comer algo em casa|家で食べる
how_eat|Press {use} to open the door and walk in.|Aperte {use} para abrir a porta e entre.|{use}でドアを開けて入ります。
how_eat1|Go to the kitchen and press {use}. It also heals you.|Vá até a cozinha e aperte {use}. Também recupera a saúde.|キッチンで{use}を押します。体力も回復します。
do_decorate|Redecorate your home|Redecorar a casa|家を模様替えする
how_decorate|Press {use} to open the door and walk in.|Aperte {use} para abrir a porta e entre.|{use}でドアを開けて入ります。
how_decorate1|Open {city}, then {=onlineStore}, and choose a piece of furniture.|Abra {city}, depois {=onlineStore}, e escolha um móvel.|{city}から{=onlineStore}を開き、家具を選びます。
do_property|Buy a property|Comprar um imóvel|物件を買う
how_property|Press {use} to open the door and walk in.|Aperte {use} para abrir a porta e entre.|{use}でドアを開けて入ります。
how_property1|Open {city}, then {=onlineStore}. The apartment is the cheapest.|Abra {city}, depois {=onlineStore}. O apartamento é o mais barato.|{city}から{=onlineStore}へ。アパートが一番安いです。
do_beach|Go to the beach|Ir à praia|ビーチへ行く
how_beach|Walk on the sand.|Pise na areia.|砂浜を歩こう。
do_jet|Ride a jet ski|Andar de jet ski|水上バイクに乗る
how_jet|Press {use} on the pier and rent the {=jet}.|Aperte {use} no píer e alugue o {=jet}.|桟橋で{use}を押し、{=jet}を借ります。
how_jet1|Hold {move} and go! Slow down at the pier to get off.|Segure {move} e acelere! Para descer, pare junto ao píer.|{move}で発進！降りるときは桟橋で止まります。
do_speedboat|Drive a speedboat|Pilotar uma lancha|ボートを操縦する
how_speedboat|Press {use} on the pier and rent the speedboat.|Aperte {use} no píer e alugue a lancha.|桟橋で{use}を押し、ボートを借ります。
how_speedboat1|Hold {move} and go! Slow down at the pier to get off.|Segure {move} e acelere! Para descer, pare junto ao píer.|{move}で発進！降りるときは桟橋で止まります。
do_island|Discover an island|Descobrir uma ilha|島を発見する
how_island|Press {use} on the pier and rent a boat.|Aperte {use} no píer e alugue um barco.|桟橋で{use}を押し、船を借ります。
how_island1|Sail south to the island, stop at the pier and press {use} to land.|Navegue para o sul até a ilha, pare no píer e aperte {use} para descer.|南へ進んで島の桟橋で止まり、{use}で上陸します。
do_treasure|Find a treasure chest|Achar um baú do tesouro|宝箱を見つける
how_treasure|There are chests on the islands. Press {use} on the pier and rent a boat.|Os baús ficam nas ilhas. Aperte {use} no píer e alugue um barco.|宝箱は島にあります。桟橋で{use}を押し、船を借ります。
how_treasure1|Stop at the island's pier and press {use} to land.|Pare no píer da ilha e aperte {use} para descer.|島の桟橋で止まり、{use}で上陸します。
how_treasure2|Walk to the chest and press {use}.|Ande até o baú e aperte {use}.|宝箱まで歩いて{use}を押します。
do_cup|Finish the River Cup|Completar a Copa do Rio|リバーカップを完走する
how_cup|Press {use} on the pier and rent a boat.|Aperte {use} no píer e alugue um barco.|桟橋で{use}を押し、船を借ります。
how_cup1|Near the pier, open {city} and choose {=cup}. Pass the eight buoys.|Perto do píer, abra {city} e escolha {=cup}. Passe pelas oito boias.|桟橋の近くで{city}を開き、{=cup}を選択。8つのブイを回ります。
do_station|Go to the ski station|Ir à estação de esqui|スキー場へ行く
how_station|Here we are! What a view.|Chegamos! Que vista.|着いた！いい景色。
do_lift|Take the lift to the top|Subir de teleférico|リフトで山頂へ
how_lift|Press {use} at the station and choose {=takeLift}.|Aperte {use} na estação e escolha {=takeLift}.|駅で{use}を押して{=takeLift}を選択。
do_ski|Ski or snowboard down|Descer de esqui ou snowboard|スキーかスノボで滑る
how_ski|Press {use} at the station and take the {=skis} or the {=snowboard}. Go up by lift.|Aperte {use} na estação e pegue {=skis} ou {=snowboard}. Suba de teleférico.|駅で{use}を押して{=skis}か{=snowboard}を選び、リフトで上がります。
how_ski1|At the top, press {use} to face a trail. {move} pushes off and turns.|No topo, aperte {use} para escolher a pista. {move} dá impulso e vira.|山頂で{use}を押してコースを選択。{move}で滑り出し、曲がります。
do_drone|Fly the drone|Pilotar o drone|ドローンを飛ばす
how_drone|Press {drone}. {up} climbs and {down} descends. {use} calls it back.|Aperte {drone}. {up} sobe e {down} desce. {use} chama de volta.|{drone}を押す。{up}で上昇、{down}で下降。{use}で戻します。
do_ticket|Travel by plane|Viajar de avião|飛行機で旅する
how_ticket|Press {use}, choose {=buyTicket} and where to go. The pilot takes us.|Aperte {use}, escolha {=buyTicket} e o destino. O piloto leva a gente.|{use}を押して{=buyTicket}と行き先を選択。パイロットにおまかせ。
do_fly|Take off as the pilot|Decolar como piloto|自分で離陸する
how_fly|Press {use}, rent a plane or a trike, and press {use} beside it to board.|Aperte {use}, alugue um avião ou trike e aperte {use} ao lado dele para embarcar.|{use}で飛行機かトライクを借り、横で{use}を押して乗ります。
how_fly1|Line up with the runway. Hold {move} for power and then {up} to climb.|Alinhe com a pista. Segure {move} para acelerar e depois {up} para subir.|滑走路に合わせ、{move}で加速してから{up}で上昇します。
do_land|Land at another airfield|Pousar em outro aeródromo|別の飛行場に着陸する
how_land|Press {use}, rent a plane or a trike, and board it.|Aperte {use}, alugue um avião ou trike e embarque.|{use}で飛行機かトライクを借りて乗ります。
how_land1|Line up with the runway, ease off, go down with {down} and brake with {jump}.|Alinhe com a pista, reduza, desça com {down} e freie com {jump}.|滑走路に合わせて減速し、{down}で降下、{jump}でブレーキ。
do_range|Practise shooting at a club|Treinar tiro ao alvo|射撃クラブで練習する
how_range|Go in and up to a lane. Press {use}, choose a weapon and fire all the shots of the series.|Entre e vá até uma raia. Aperte {use}, escolha a arma e dê todos os tiros da série.|中に入ってレーンへ。{use}を押して銃を選び、シリーズの弾を撃ち切ります。
do_gun|Get a weapon|Comprar uma arma|武器を買う
how_gun|Press {use} at the counter. It goes into your backpack.|Aperte {use} no balcão. Ela vai para a mochila.|カウンターで{use}を押します。リュックに入ります。
do_escape|Shake off the police|Despistar a polícia|警察から逃げ切る
how_escape|Take a car with {use} and keep away from the patrol cars until they give up.|Pegue um carro com {use} e fique longe das viaturas até elas desistirem.|{use}で車を奪い、パトカーがあきらめるまで離れます。
do_room|Join a room|Entrar em uma sala|ルームに入る
how_room|Open {rooms} and join your friends.|Abra {rooms} e entre com seus amigos.|{rooms}を開いて友だちと合流しよう。
do_chat|Send a message|Mandar uma mensagem|メッセージを送る
how_chat|Open {chat} and write something.|Abra {chat} e escreva alguma coisa.|{chat}を開いて何か書こう。
do_vault|Rob the central bank|Assaltar o Banco Central|中央銀行を襲う
how_vault|With another player and a car for each, open {city}, then {=vault}.|Com outro jogador e um carro para cada um, abra {city}, depois {=vault}.|仲間と車を1台ずつ用意し、{city}から{=vault}を開きます。
how_job|Follow the GPS and press {use} at each stop.|Siga o GPS e aperte {use} em cada parada.|GPSに従い、止まるたびに{use}を押します。
tutorHelp|A guide can go along with you, on foot, in the car, on the water and on the snow. If you said no, open Actions and choose Ask for help. The / key or the guide's card opens the activities: choose one and it is explained step by step. What you have done gets a tick and can be repeated. In the same list you can change your guide or send them home. In a room, only you see yours.|O guia pode ir junto com você, a pé, de carro, na água e na neve. Se você disse que não precisava, abra Ações e escolha Pedir ajuda. A tecla / ou o cartão do guia abre as atividades: escolha uma e veja a explicação passo a passo. O que você já fez ganha um ✓ e pode ser repetido. Na mesma lista dá para trocar de guia ou dispensar. Em uma sala, só você vê o seu.|ガイドは徒歩でも車でも海でも雪山でも一緒に来ます。断ったあとでも「行動」の「ガイドを呼ぶ」で頼めます。「/」キーかガイドのカードでアクティビティを開き、選ぶと順を追って説明します。達成したものには✓が付き、何度でもできます。同じリストでガイドの交代や解散もできます。ルームでは自分のガイドは自分にだけ見えます。`;
