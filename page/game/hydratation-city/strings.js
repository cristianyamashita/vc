import { translations } from './expansion-strings.js';
import { lessons } from './tutor-strings.js';
import { market } from './invest-strings.js';
import { leisure } from './leisure-strings.js';
import { fuel } from './fuel-strings.js';
const messages =
  lessons +
  '\n' +
  market.trimEnd() +
  leisure +
  '\n' +
  fuel +
  '\n' +
  translations +
  '\n' +
  `legend|Map key|Legenda do mapa|地図の凡例
satellite|Satellite|Satélite|衛星写真
mark|Mark|Marcar|決定
teleport|TelePort|TelePort|テレポート
teleportLast|Last TelePort|Último TelePort|前の地点へ戻る
teleported|Teleported|Teleporte concluído|テレポートしました
environment|Time and weather|Hora e clima|時刻と天気
gameTime|Time of day|Hora do jogo|ゲーム内時刻
pauseClock|Pause clock|Pausar relógio|時計を止める
weather|Weather|Clima|天気
weather-auto|Automatic|Automático|自動
weather-clear|Clear|Céu limpo|晴れ
weather-cloud|Cloudy|Nublado|曇り
weather-rain|Rain / snow|Chuva / neve|雨・雪
weather-fog|Fog|Neblina|霧
cityRepairs|City repairs|Consertos da cidade|街の補修
repairs-normal|After 10 to 30 min|Depois de 10 a 30 min|10～30分後
repairs-quick|After 1 to 3 min|Depois de 1 a 3 min|1～3分後
carAtWorkshop|Towed to the workshop|Rebocado para a oficina|整備工場へレッカー移動
cityRepairsGuide|Whatever you knock down is repaired 10 to 30 minutes later by a crew with a crane truck. Stay close and you will see it; far away it just gets done. A car left with 10% condition or less is towed after 10 to 15 minutes, and one that you own waits for you at the workshop. Click the clock to make both ten times faster.|O que você derruba é consertado de 10 a 30 minutos depois por uma equipe com caminhão-guindaste. Fique por perto para ver; longe dali, o conserto só acontece. Um carro largado com 10% de condição ou menos é rebocado depois de 10 a 15 minutos, e o que é seu fica esperando na oficina. Clique no relógio para deixar os dois dez vezes mais rápidos.|倒した物は10～30分後にクレーン車の作業員が直します。近くにいれば作業を見られ、離れていれば自然に直ります。状態が10%以下のまま放置した車は10～15分後にレッカー移動され、自分の車は整備工場で待っています。時計を押すと、どちらも10倍速くできます。
environmentSet|Time and weather updated|Hora e clima atualizados|時刻と天気を変更しました
soloOnly|Only available when playing alone|Disponível só quando você joga sozinho|一人でプレイ中のみ利用できます
soloControlsGuide|When playing alone, select a point on the map and use TelePort (Z) to travel with your vehicle to a nearby clear spot. Last TelePort (V) takes you back to where you were. Click the clock to set the time, pause it or change the weather. When someone joins, the clock runs and room weather resumes.|Quando estiver sozinho, escolha um ponto no mapa e use TelePort (Z) para ir com seu veículo até um local livre próximo. Último TelePort (V) leva você de volta para onde estava. Clique no relógio para ajustar a hora, pausá-la ou mudar o clima. Quando alguém entrar, o relógio volta a andar e o clima segue a configuração da sala.|一人のときは地図で地点を選び、テレポート（Z）で乗り物ごと近くの空き場所に移動できます。「前の地点へ戻る」（V）で元の場所に戻れます。時計を押すと時刻の変更や停止、天気の設定ができます。他の人が参加すると時計が動き、ルームの天気に戻ります。
markedPoint|Destination|Destino|目的地
previewRoute|Route preview|Prévia da rota|ルートのプレビュー
mapGuide|Click the map to preview a dotted route. Mark confirms the destination. Closing discards the preview. Satellite changes both the map and GPS. No expressways keeps the GPS, the autopilot and {mate} on the streets, except for places that only an expressway reaches. The names at the edges are the streets of the city, the same as on the street signs: V runs north to south and H runs east to west.|Clique no mapa para ver a rota pontilhada. Marcar confirma o destino. Fechar descarta a prévia. Satélite muda a visualização do mapa e do GPS. Sem expressas mantém o GPS, o piloto automático e {mate} nas ruas, menos para lugares aonde só uma expressa chega. Os nomes nas bordas são as ruas da cidade, iguais aos das placas: V vai de norte a sul e H vai de leste a oeste.|地図を押すと点線でルートを表示します。「決定」で目的地を設定し、閉じると選択を取り消します。「衛星写真」で地図とGPSの表示が切り替わります。「高速なし」にすると、GPS、自動運転、{mate}は一般道を走ります。高速道路でしか行けない場所は例外です。端の表示は街の通りの名前で、標識と同じです。Vは南北、Hは東西に走ります。
coordinates|Position|Posição|現在地
axes|Origin 0 / 0 at the world centre. East / south in metres, rounded to 3 m.|O centro do mundo é 0 / 0. Leste / sul em metros, arredondados de 3 em 3 m.|世界の中心は 0 / 0。東 / 南の順で、3 m 刻みで表示します。
you|Your position and heading|Posição e direção|現在地と向き
otherPlayers|Other players|Outros jogadores|他のプレイヤー
guidance|Route and destination|Rota e destino|ルートと目的地
carsOnMap|Vehicles|Veículos|車両
planeOnMap|Plane|Avião|小型機
freeTesla|Available Tesla|Tesla disponível|空きテスラ
shopsMap|Shops|Lojas|店舗
NW|Northwest|Noroeste|北西
NE|Northeast|Nordeste|北東
SW|Southwest|Sudoeste|南西
SE|Southeast|Sudeste|南東
backToII|Expressway II|Via Expressa II|高速道路 II
regionalRoad|Regional circuit|Circuito regional|広域環状道路
regionalLinks|Regional expressways|Expressas regionais|広域連絡道路
saveHere|Save current location|Registrar local atual|現在地を登録
savedPlaces|Saved locations|Locais salvos|登録した場所
placeName|Location name|Nome do local|場所の名前
savePlace|Save|Salvar|保存
placeSaved|Location saved|Local salvo|登録しました
placeError|Could not save location|Não foi possível salvar o local|登録できませんでした
placeExists|Choose another name|Escolha outro nome|別の名前を入力してください
map|Map|Mapa|地図
balance|Balance|Saldo|残高
rentalExtras|Rental extras|Extras do aluguel|レンタルオプション
extrasHelp|Optional upgrades cost 80% less than at Laguna Tuning and last until you return the car.|Os extras custam 80% menos que na Oficina Laguna e valem até a devolução. Escolha quantos quiser ou alugue sem extras.|オプションはラグーナ改造工房の80%引きで、返却まで有効です。追加なしでも借りられます。
rentalBack|Back|Voltar|戻る
speedway|West Speedway|Autódromo Oeste|西サーキット
repeatTuning|Same as last car|Igual ao último carro|前の車と同じ設定
noTuning|Customize another car first|Personalize outro carro primeiro|先に別の車をカスタマイズしてください
notCompatible|Unavailable for this model|Indisponível neste modelo|この車種では利用不可
confirmTuning|Confirm|Confirmar|確定
tuningApplied|Changes applied|Ajustes aplicados|変更を適用しました
tuning|Laguna Tuning|Oficina Laguna|ラグーナ改造工房
ownCar|Use my car · Free|Usar meu carro · Grátis|マイカーで走行 · 無料
trackOffer|Rent a car or take your own straight onto the track for free.|Alugue um carro ou entre de graça na pista com o seu.|レンタル車を選ぶか、マイカーで無料走行できます。
trackHelp|West Speedway · Cross the chequered line in either direction and stay on the asphalt to time your lap. Rent on foot with F at the office and return with F in the paddock.|Autódromo Oeste · Cruze a faixa quadriculada em qualquer sentido e fique no asfalto para cronometrar a volta. A pé, use F no escritório para alugar. Devolva com F no pátio.|西サーキットの市松模様の線をどちら向きでも通過すると計測開始。コースを外れると無効です。徒歩で事務所に行きFでレンタル、パドックでFで返却します。
trackRented|Rental ready · Return with F at the office|Carro alugado · Devolva com F no pátio do escritório|レンタル開始 · 事務所前でFで返却
lap|Lap|Volta|ラップ
lastLap|Last|Última|前回
bestLap|Best|Melhor|ベスト
tuningHelp|Map → Laguna Tuning. Stop there and press F for permanent parts, paint and stripes. Press R in another car to review and repeat the last job. Turbo II requires Turbo. Choose rental extras at the rental desk. Press H for nitro, then wait 15 s.|No mapa, escolha Oficina Laguna. Pare em frente e aperte F para instalar peças permanentes ou testar pinturas e faixas. Em outro carro, use R para revisar e repetir os ajustes do último carro. O Turbo II exige o Turbo básico. Escolha extras de aluguel no balcão. Use H para o nitro e aguarde 15 s.|マップでラグーナ改造工房を選択。店の前に停車しFでパーツの装着や塗装とストライプの試着ができます。別の車でRを押すと、前の車の作業内容を確認して適用できます。ターボIIにはターボが必要です。レンタカーのオプションは窓口で選択。Hでニトロ発動、再充填は15秒です。
turbo2|Turbo II|Turbo II|ターボII
turbo2Effect|+45% drive force, +32% D2 speed vs. stock|+45% de força e +32% de máxima em D2 sobre o original|標準比で駆動力 +45%、D2最高速 +32%
turboElectric|Electric drive · +20% force and speed|Motor elétrico · +20% de força e velocidade|モーターの駆動力と最高速 +20%
turbo2Electric|Inverter · +45% force, +32% D2 speed vs. stock|Inversor · +45% de força e +32% de máxima em D2 sobre o original|インバーター · 標準比で駆動力 +45%、D2最高速 +32%
needsTurbo|Requires Turbo|Requer Turbo|ターボが必要
tires|Sport tires|Pneus esportivos|スポーツタイヤ
tiresEffect|+15% cornering grip|+15% de aderência nas curvas|コーナリンググリップ +15%
brakes|Sport brakes|Freios esportivos|スポーツブレーキ
brakesEffect|+25% foot brake force|+25% de força no freio de pedal|フットブレーキの制動力 +25%
topGear|D2 limit|Máxima em D2|D2最高速
pullStat|Drive force|Força|駆動力
gripStat|Grip|Aderência|グリップ
brakeStat|Braking|Frenagem|制動力
wrap|Paint & stripes|Pintura e faixas|塗装とストライプ
bodyTone|Body color|Cor do carro|ボディカラー
vinyl|Vinyl design|Adesivo|デカール
vinylTone|Vinyl color|Cor do adesivo|デカールの色
noVinyl|No stripes|Sem faixas|なし
twinStripes|Twin stripes|Faixa dupla|ダブル
offsetStripe|Asymmetric|Assimétrica|オフセット
raceBand|Wide stripe|Faixa larga|ワイド
signature|My signature|Minha assinatura|マイサイン
signEdit|Draw the signature|Desenhar a assinatura|サインを描く
signHelp|Click or drag to mark where the car is painted. Click a painted spot to erase it. Glass stays clear.|Clique ou arraste para marcar onde pintar. Comece num ponto pintado para apagar. Os vidros ficam sem tinta.|クリックやドラッグで塗る場所を指定します。塗った場所から始めると消せます。ガラスは塗られません。
signKeys|Arrows move and Space paints|As setas movem e Espaço pinta|矢印キーで移動、スペースで塗る
signFront|Front|Frente|前
signBack|Rear|Traseira|後ろ
signDot|Dot|Ponto|点
signLine|Across|Linha|横線
signColumn|Lengthwise|Coluna|縦線
signMirror|Mirror|Espelhar|左右対称
signUndo|Undo|Desfazer|元に戻す
signInvert|Invert|Inverter|反転
signRandom|Surprise me|Sortear|ランダム
signClear|Clear|Limpar|全消去
signDone|Done|Pronto|完了
paintStyles|Saved styles|Estilos salvos|保存したスタイル
lastPaint|Last paint|Última pintura|前回の塗装
noStyles|Save a style to use it on other cars.|Salve um estilo para usar em outros carros.|スタイルを保存すると他の車にも使えます。
saveStyle|Save this style|Salvar este estilo|このスタイルを保存
deleteStyle|Delete|Excluir|削除
styleName|Name of the style|Nome do estilo|スタイル名
styleWord|Style|Estilo|スタイル
stylesFull|Delete a style to save another|Exclua um estilo para salvar outro|保存するには他のスタイルを削除してください
applyWrap|Apply|Aplicar|適用
installed|Installed|Instalado|装着済み
turbo|Turbo|Turbo|ターボ
turboEffect|+20% drive force and speed|+20% de força e velocidade|駆動力と最高速度 +20%
nitro|Nitro|Nitro|ニトロ
boost|Activate nitro|Ativar nitro|ニトロ発動
nitroEffect|H · +50% acceleration, +15% speed for 5 s|H · +50% de força e +15% de velocidade por 5 s|Hで5秒間、加速 +50%、速度 +15%
armor|Armor|Blindagem|装甲
armorEffect|+50% resistance to impacts and gunfire|+50% de resistência a impactos e tiros|衝撃と銃撃への耐性 +50%
wing|Rear wing|Aerofólio|リアウイング
wingEffect|+25% cornering grip|+25% de aderência nas curvas|コーナリンググリップ +25%
autopilot|Autopilot|Piloto automático|自動運転
autopilotEffect|P · Follow a map destination|P · Seguir o destino no mapa|Pで地図上の目的地へ
neon|Underglow|Neon inferior|アンダーネオン
neonEffect|Underbody light · Pick a color|Luz sob o carro · Escolha a cor|車体下のライトの色を選択
neonHelp|Install underglow at Laguna Tuning. Light runs under the doors and bumpers. When stopped, open Actions → Underglow to change the color or turn it off for free. Rental kits last until you return the car.|Instale o neon na Oficina Laguna. A luz fica embaixo das portas e dos para-choques. Com o carro parado, abra Ações → Neon inferior para trocar a cor ou desligar a luz de graça. Nos carros alugados, o kit vale até a devolução.|ラグーナ改造工房でアンダーネオンを装着するとドアとバンパーの下が光ります。停車中に「行動 → アンダーネオン」で色や点灯を無料で変更できます。レンタカーでは返却まで有効です。
parkedNeon|Underglow stays on when I leave the car|Neon inferior aceso quando eu sair do carro|降車後もアンダーネオンを点灯
parkedHeadlights|Headlights stay on when I leave the car|Faróis acesos quando eu sair do carro|降車後もヘッドライトを点灯
parkedHelp|In Settings (K), choose whether the underglow (N) and the headlights (B) of your cars stay on when nobody is at the wheel. Both start on. Headlights only shine at night, in the rain or in the hills. While {mate} drives, nothing changes.|Em Configurações (K), escolha se o neon inferior (N) e os faróis (B) dos seus carros ficam acesos quando não há ninguém ao volante. Os dois vêm ligados. Os faróis só acendem à noite, na chuva ou nas montanhas. Enquanto {mate} dirige, nada muda.|「設定」（K）で、運転席に誰もいないときに自分の車のアンダーネオン（N）とヘッドライト（B）を点灯したままにするか選べます。初期設定はどちらもオンです。ヘッドライトが光るのは夜、雨の日、山の中だけです。{mate}の運転中は変わりません。
neonEdit|Configure|Configurar|設定
neonInstall|Install|Instalar|装着
neonSaved|Underglow updated|Neon atualizado|ネオン設定を保存しました
neonPlacement|Sills and bumpers|Soleiras e para-choques|ドアとバンパーの下
neonColor|Color|Cor|色
neonCustom|Custom color|Cor personalizada|色を選択
neonOn|On|Ligado|オン
neonOff|Off|Desligado|オフ
neonCyan|Cyan|Ciano|シアン
neonBlue|Electric blue|Azul elétrico|エレクトリックブルー
neonViolet|Violet|Violeta|バイオレット
neonPink|Pink|Rosa|ピンク
neonLime|Lime green|Verde-limão|ライムグリーン
dealer|Car dealership|Concessionária|カーディーラー
rescue|Towing to the riverbank…|Rebocando até a margem…|岸までけん引中…
nightDealer|Closed, no staff on duty · Approach a display car to steal it.|Fechado, sem atendente · Aproxime-se de um carro em exposição para roubá-lo.|閉店中で店員は不在です。展示車に近づくと盗めます。
dealerClosed|Closed · Sales from 08:00 to 20:00|Fechado · Vendas das 8h às 20h|閉店中 · 営業時間 8:00～20:00
dealerExit|Drive out through the center entrance.|Saia pela porta central.|中央の出入口から出てください。
showroom|Choose a model. Pick up your car outside the showroom.|Escolha o modelo. Retire o carro em frente à loja.|車種を選んでください。車は店の前で受け取れます。
purchased|Your car is parked outside.|Seu carro está estacionado em frente à loja.|購入した車は店の前にあります。
sedan|Sedan|Sedã|セダン
suv|SUV|SUV|SUV
carInfo|Car details|Detalhes do carro|車の詳細
carName|Name|Nome|車名
carPlate|Plate|Placa|ナンバー
carOwned|Is it yours?|É seu?|あなたの車？
carYes|Yes|Sim|はい
carNo|No|Não|いいえ
carYours|It belongs to you|Pertence a você|あなたの所有車です
carOfPlayer|Belongs to another player|Pertence a outro jogador|ほかのプレイヤーの車です
carHired|Rental car|Carro alugado|レンタカーです
carLent|On loan for a job|Emprestado para um serviço|仕事用に借りている車です
carStolen|Stolen car|Carro roubado|盗難車です
carNotYours|It does not belong to you|Não pertence a você|あなたの車ではありません
carBrand|Same brand|Mesma marca|同じメーカー
brandOwned|You own: |Você tem: |所有車：
brandMissing|You own no {brand}|Você não tem nenhum carro da {brand}|{brand}の車は持っていません
brandNone|This model has no brand|Este modelo não tem marca|このモデルにはメーカー名がありません
brand_honda|Honda|Honda|ホンダ
brand_mitsubishi|Mitsubishi|Mitsubishi|三菱
brand_toyota|Toyota|Toyota|トヨタ
brand_nissan|Nissan|Nissan|日産
brand_mazda|Mazda|Mazda|マツダ
brand_lamborghini|Lamborghini|Lamborghini|ランボルギーニ
brand_ferrari|Ferrari|Ferrari|フェラーリ
brand_ford|Ford|Ford|フォード
brand_porsche|Porsche|Porsche|ポルシェ
brand_bentley|Bentley|Bentley|ベントレー
brand_bugatti|Bugatti|Bugatti|ブガッティ
brand_bmw|BMW|BMW|BMW
brand_aston|Aston Martin|Aston Martin|アストンマーティン
brand_rolls|Rolls-Royce|Rolls-Royce|ロールス・ロイス
brand_jaguar|Jaguar|Jaguar|ジャガー
brand_chevrolet|Chevrolet|Chevrolet|シボレー
brand_jeep|Jeep|Jeep|ジープ
brand_volkswagen|Volkswagen|Volkswagen|フォルクスワーゲン
brand_tesla|Tesla|Tesla|テスラ
carUpgrades|Upgrades|Upgrades|アップグレード
carStock|No upgrades. Fit them at Laguna Tuning.|Nenhum upgrade. Instale na Laguna Tuning.|アップグレードはありません。Laguna Tuningで取り付けられます。
carFactory|From the factory|De fábrica|純正
carInfoHelp|In a car, press / or click its name in the top left corner to see its full name, plate, upgrades and whether it is yours. If it is not, you also see whether you own a car of the same brand.|No carro, aperte / ou clique no nome dele, no canto superior esquerdo, para ver o nome completo, a placa, os upgrades e se ele é seu. Se não for, aparece também se você tem um carro da mesma marca.|車内で / を押すか左上の車名をクリックすると、正式な車名、ナンバー、アップグレード、所有者を確認できます。自分の車でなければ、同じメーカーの車を持っているかも表示されます。
placeInfo|Place details|Detalhes do lugar|場所の詳細
placeKind|Place|Lugar|場所
placeDistrict|Neighborhood|Bairro|地区
placeStreet|Street|Rua|通り
placeCorner|Crossing|Cruzamento|交差点
placeStreetName|# Street|Rua #|#通り
placeRing|Regional road C|Estrada regional C|環状道路C
placeBetween|between {a} and {b}|entre {a} e {b}|{a}と{b}の間
placeBlock|in the block from {a} to {b}|na quadra de {a} a {b}|{a}から{b}の区画
placeOutskirts|Outside the city|Fora da cidade|市外
placeOwned|Is it yours?|É seu?|あなたの物件？
placeNotYours|It does not belong to you|Não pertence a você|あなたの物件ではありません
placeOther|Belongs to another player|Pertence a outro jogador|ほかのプレイヤーの物件です
placeInfoHelp|In a house or a building, press / or click its name in the top left corner to see the address, the neighborhood and the street or crossing where it stands.|Dentro de uma casa ou de um prédio, aperte / ou clique no nome do lugar, no canto superior esquerdo, para ver o endereço, o bairro e a rua ou o cruzamento onde fica.|家や建物の中で / を押すか左上の場所名をクリックすると、住所、地区、面している通りや交差点を確認できます。
vezel|Honda Vezel 2026|Honda Vezel 2026|ホンダ ヴェゼル 2026
sport|Sports car|Esportivo|スポーツカー
lancer|Mitsubishi Lancer Evo IX|Mitsubishi Lancer Evo IX|三菱 ランサーエボリューション IX
supra|Toyota Supra Mk4|Toyota Supra Mk4|トヨタ スープラ A80
gtr|Nissan GT-R R35|Nissan GT-R R35|日産 GT-R R35
rx7|Mazda RX-7 FD|Mazda RX-7 FD|マツダ RX-7 FD
yellow|Yellow|Amarelo|イエロー
lamborghini|Lamborghini Huracán EVO|Lamborghini Huracán EVO|ランボルギーニ ウラカン EVO
ferrari|Ferrari F40|Ferrari F40|フェラーリ F40
hilux|Toyota Hilux|Toyota Hilux|トヨタ ハイラックス
fordGT|Ford GT|Ford GT|フォード GT
mustang|Mustang GT 2026|Mustang GT 2026|マスタング GT 2026
pajero|Mitsubishi Pajero Wide Exceed|Mitsubishi Pajero Wide Exceed|三菱 パジェロ ワイド エクシード
cayenne|Porsche Cayenne GTS Coupé|Porsche Cayenne GTS Coupé|ポルシェ カイエン GTS クーペ
bentayga|Bentley Bentayga S Black Edition|Bentley Bentayga S Black Edition|ベントレー ベンテイガ S ブラックエディション
boss429|Ford Mustang Boss 429 1969|Ford Mustang Boss 429 1969|フォード マスタング ボス429 1969
singer|Porsche 911 Singer Classic|Porsche 911 Singer Classic|ポルシェ 911 シンガー クラシック
atlantic|Bugatti 57SC Atlantic 1938|Bugatti 57SC Atlantic 1938|ブガッティ 57SC アトランティック 1938
bmw507|BMW 507 1956|BMW 507 1956|BMW 507 1956
zagato|Aston Martin DB4 GT Zagato|Aston Martin DB4 GT Zagato|アストンマーティン DB4 GT ザガート
dawn|Rolls-Royce Silver Dawn Drophead 1949|Rolls-Royce Silver Dawn Drophead 1949|ロールス・ロイス シルヴァードーン ドロップヘッド 1949
eType|Jaguar E-Type Series 1|Jaguar E-Type Série 1|ジャガー Eタイプ シリーズ1
deluxe|Chevrolet Special DeLuxe 1940|Chevrolet Special DeLuxe 1940|シボレー スペシャル デラックス 1940
willys|Jeep CJ-5|Jeep CJ-5|ジープ CJ-5
opala|Chevrolet Opala SS 1978|Chevrolet Opala SS 1978|シボレー オパラ SS 1978
maverick|Ford Maverick GT V8 1975|Ford Maverick GT V8 1975|フォード マーベリック GT V8 1975
beetleBlack|Volkswagen Beetle 1975 · Black|Volkswagen Fusca 1975 · Preto|フォルクスワーゲン ビートル 1975・黒
beetleGreen|Volkswagen Beetle 1975 · Green|Volkswagen Fusca 1975 · Verde|フォルクスワーゲン ビートル 1975・緑
cab|Taxi|Táxi|タクシー
taxiOnly|Use a taxi for this job.|Este serviço exige um táxi.|タクシー専用の仕事です。
armory|Gun shop|Loja de armas|ガンショップ
clubCity|Central Shooting Club|Clube de Tiro Central|セントラル射撃クラブ
clubSnow|Snowline Shooting Club|Clube de Tiro da Neve|スノーライン射撃クラブ
visitGranted|Visitor cleared. Come in!|Visita autorizada. Pode entrar!|面会を許可します。どうぞ！
prisonKitchen|Kitchen|Cozinha|厨房
towerDown|Descend watchtower|Descer da torre|監視塔を降りる
towerUp|Climb watchtower|Subir na torre|監視塔に登る
cellOpen|Open cell|Abrir cela|独房を開ける
cellClose|Close cell|Fechar cela|独房を閉める
prison|Desert Prison|Presídio do Deserto|砂漠刑務所
messHall|Dining hall|Refeitório|食堂
administration|Administration|Administração|管理室
infirmary|Infirmary|Enfermaria|医務室
clubDesert|Desert Shooting Club|Clube de Tiro do Deserto|デザート射撃クラブ
shootingClubs|Shooting clubs|Clubes de tiro|射撃クラブ
usedCars|Used cars|Carros usados|中古車
usedCentral|Second Gear · used cars|Segunda Marcha · usados|セカンドギア中古車
usedNova|Good Miles · used cars|Boa Quilometragem · usados|グッドマイル中古車
usedStock|for sale|à venda|台販売中
usedOffer|Every car here had another owner: new paint, new plate. The nearest ones come first.|Todo carro daqui já teve dono: a pintura e a placa são novas. Os mais próximos vêm primeiro.|どの車も中古で、塗装とナンバーは新しくなっています。近い順に表示します。
usedWorn|worn|com marcas de uso|使用感あり
usedEmpty|No cars at the moment. New ones arrive every few minutes.|Nenhum carro no momento. Chegam outros em alguns minutos.|現在、在庫がありません。数分ごとに入荷します。
usedBought|The car is yours. It is waiting right here.|O carro é seu. Ele está esperando aqui mesmo.|車はあなたのものです。この場に止まっています。
usedClosed|Closed · Used cars from 08:00 to 20:00. At night nobody watches them.|Fechado · Carros usados das 8h às 20h. À noite ninguém vigia.|閉店中 · 中古車の営業は8:00～20:00。夜は無人です。
usedAdvice|Two shops sell used cars, from 08:00 to 20:00. The price is beside each car, and you drive it straight out.|Duas lojas vendem carros usados, das 8h às 20h. O preço fica ao lado de cada carro, e você já sai dirigindo.|中古車店は2軒あり、営業は8:00～20:00です。価格は車の横にあり、買ったらそのまま運転できます。
usedHelp|Every rich house has a garage with a car in it, and its door opens when you come close. One in three middle-class houses has a car in front, and so does one in five poor houses or trailers, at the kerb. Most large buildings have a garage below, with a ramp from the street, and the elevator goes down to it. The small apartment blocks have covered places in front. The cars that disappear from the streets are replaced too, while you are not looking.|Toda casa de rico tem uma garagem com um carro dentro, e o portão abre quando você chega perto. Uma em cada três casas de classe média tem um carro na frente, e uma em cada cinco casas pobres ou trailers tem um na rua. A maioria dos prédios grandes tem garagem no subsolo, com uma rampa que desce da rua, e o elevador também leva até lá. Os prédios pequenos têm vagas cobertas na frente. Os carros que somem das ruas também são repostos, quando você não está olhando.|高級住宅にはどれも車の入ったガレージがあり、近づくと扉が開きます。中流の家は3軒に1軒、貧しい家やトレーラーは5軒に1軒の割合で、家の前に車が止まっています。大きな建物の多くには、通りからスロープで下りる地下駐車場があり、エレベーターでも行けます。小さなアパートには、前に屋根付きの駐車スペースがあります。通りから消えた車も、見ていない間に補充されます。
usedCycle|A car sold at a scrapyard comes here in another color and with another plate. One that burnt out is towed to a scrapyard, rebuilt and sold here. Residents buy another car when theirs is stolen: after 30 minutes in the rich districts, 60 in the middle-class ones and 120 in the poor ones.|O carro vendido no ferro-velho vem para cá com outra cor e outra placa. O que pegou fogo vai de guincho para o ferro-velho, é reconstruído e vendido aqui. Os moradores compram outro carro quando o deles é roubado: em 30 minutos nos bairros ricos, 60 nos de classe média e 120 nos pobres.|解体場で売られた車は、色とナンバーを変えてここに並びます。燃えた車は解体場へ運ばれ、修復されてここで売られます。住民は車を盗まれると買い替えます。高級住宅街では30分、中流の地区では60分、貧しい地区では120分後です。
extraServices|Extra services|Serviços extras|追加サービス
extraOffer|Under the counter: no invoice and no questions. For the car you came in.|Por baixo do pano: sem nota e sem perguntas. Vale para o carro com que você chegou.|店の裏サービスです。領収書も質問もなし。対象は乗ってきた車です。
legalizeCar|Make a stolen car legal|Legalizar carro roubado|盗難車を合法化
legalizeEffect|New plate, chassis number and documents. The car becomes yours.|Placa nova, numeração do chassi e documentos. O carro passa a ser seu.|新しいナンバー、車台番号、書類。車はあなたのものになります。
legalCost|10% of resale|10% da revenda|売却額の10%
legalPlate|New number plate|Placa nova|新しいナンバープレート
legalChassis|Chassis number redone|Numeração do chassi refeita|車台番号の打ち直し
legalPapers|Documents in your name|Documentos no seu nome|あなた名義の書類
doLegalize|Make it legal|Legalizar|合法化する
legalDone|Legal|Legalizado|合法
addGps|Add a GPS to the car|Adicionar GPS no carro|車にGPSを取り付ける
addGpsEffect|The map shows where the car is, even if you left it far away or somebody took it.|O mapa mostra onde o carro está, mesmo que você o deixe longe ou que alguém o leve.|遠くに置いてきても、誰かに乗って行かれても、車の場所が地図に出ます。
installGps|Install the GPS|Instalar o GPS|GPSを取り付ける
paintCar|Paint the car with stripes|Pintar o carro com faixas|車の塗装とストライプ
paintCarEffect|Choose the body color, the stripes and their color, as at Laguna Tuning.|Escolha a cor do carro, as faixas e a cor delas, como na Oficina Laguna.|ボディカラー、ストライプの柄と色を選べます。ラグーナ改造工房と同じです。
paintRefused|They do not paint this model.|Eles não pintam este modelo.|この車種は塗装できません。
fullService|Do everything|Fazer tudo|全部まとめて
fullEffect|Legal papers, GPS and paint in one go: you only choose the colors. What the car already has is not charged.|Legaliza, instala o GPS e pinta de uma vez: você só escolhe as cores. O que o carro já tem não é cobrado.|合法化、GPS、塗装を一度に済ませます。選ぶのは色だけです。済んでいるものに料金はかかりません。
fullPapers|Plate, chassis and documents|Placa, chassi e documentos|ナンバー・車台番号・書類
fullGps|GPS|GPS|GPS
fullShort|Done|Feito|完了
fullDone|This car is already legal and has a GPS. For other colors, use option 3.|Este carro já está legalizado e com GPS. Para trocar as cores, use a opção 3.|この車はすでに合法で、GPSも付いています。色を変えるには3を選んでください。
fullReady|All done. The car is yours. Find it under My cars on the map.|Tudo pronto. O carro é seu. Procure em Meus carros no mapa.|すべて完了しました。車はあなたのもので、地図の「マイカー」に表示されます。
serviceNoCar|Drive the car into this yard first, then come to the counter.|Primeiro entre neste pátio dirigindo o carro, depois venha ao balcão.|先に車でこの敷地に入り、それからカウンターへ来てください。
serviceOwned|This car is already yours. There is nothing to make legal.|Este carro já é seu. Não há nada para legalizar.|この車はすでにあなたのものです。合法化は必要ありません。
serviceRefused|Not this one. They refuse lorries, rented or borrowed cars and those of the police or of somebody else.|Este não. Eles recusam caminhões, carros alugados ou emprestados e os da polícia ou de outra pessoa.|この車は扱えません。トラック、レンタカーや借りた車、警察や他人の車は断られます。
serviceJob|This car is part of a job or a sale. Finish that first.|Este carro faz parte de um trabalho ou de uma venda. Termine isso primeiro.|この車は仕事か売却の途中です。先にそちらを済ませてください。
serviceHint|Extra services at the counter|Serviços extras no balcão|追加サービスはカウンターで
legalized|The car is legal and yours. New plate|Carro legalizado: agora ele é seu. Placa nova|車は合法になり、あなたのものです。新しいナンバー
gpsInstalled|GPS installed. Select the car under My cars to get directions.|GPS instalado. Escolha o veículo em Meus carros para traçar a rota.|GPSを取り付けました。地図の「マイカー」に表示されます。
gpsFitted|This car already has a GPS.|Este carro já tem GPS.|この車にはもうGPSが付いています。
navGo|Continue for #|Siga por #|あと#
navAfter|Then in #|Depois de #|その先#
navNow|Now|Agora|まもなく
navRight|Turn right|Vire à direita|右折
navLeft|Turn left|Vire à esquerda|左折
navBack|Make a U-turn|Faça o retorno|Uターン
navEnd|Destination|Destino|目的地
gpsTaken|somebody is driving it|alguém está dirigindo|誰かが運転中
myCars|My cars|Meus carros|マイカー
allAddresses|Search all addresses|Buscar todos os endereços|すべての住所を検索
searchAddress|Name, district or code|Nome, bairro ou código|名前・地区・コード
noAddresses|No addresses found.|Nenhum endereço encontrado.|住所が見つかりません。
myCarsNone|No car with a GPS yet. The shops for used cars install one, under Extra services.|Nenhum carro com GPS ainda. As lojas de carros usados instalam, em Serviços extras.|GPS付きの車はまだありません。中古車店の「追加サービス」で取り付けられます。
extraHelp|The shops for used cars have extra services. Drive the car into the yard and talk to the seller at the counter. For 10% of its resale value a stolen car gets a new plate, chassis number and documents, and is yours. A GPS costs $300. Select the car under My cars on the map to get directions. Paint and stripes are free, as at Laguna Tuning. Do everything (4) takes care of all three at once.|As lojas de carros usados têm serviços extras. Entre no pátio com o carro e fale com o vendedor no balcão. Por 10% do valor de revenda, um carro roubado ganha placa nova, numeração do chassi e documentos, e passa a ser seu. O GPS custa $300. No mapa, escolha o veículo em Meus carros para traçar a rota. A pintura com faixas é grátis, como na Oficina Laguna. Fazer tudo (4) resolve os três de uma vez.|中古車店には追加サービスがあります。車で敷地に入り、カウンターの店員に話しかけてください。盗難車は売却額の10%で、新しいナンバー、車台番号、書類がそろい、あなたのものになります。GPSは$300で、地図の「マイカー」で車を選ぶと経路が表示されます。塗装とストライプはラグーナ改造工房と同じく無料です。「全部まとめて」(4)なら3つを一度に済ませられます。
seafront|Seafront Avenue|Avenida Beira-Mar|海岸通り
resorts|Resorts|Resorts|リゾートホテル
costaDourada|Costa Dourada Resort|Costa Dourada Resort|コスタ・ドウラーダ
rioSereno|Rio Sereno Resort|Rio Sereno Resort|リオ・セレーノ
lake|Emerald Lake|Lago Esmeralda|エメラルド湖
lakeAdvice|Five mansions, each with its own beach, pier, parking for six cars and something that no other has. Come by the expressway exit, by the two roads from the south, or by boat from the river. At each pier you can rent a speedboat or a jet ski. All five are sold and rented at the real estate office.|Cinco mansões, cada uma com praia, píer, estacionamento para seis carros e algo que as outras não têm. Venha pela saída da via expressa, pelas duas ruas ao sul ou de barco pelo rio. Em cada píer dá para alugar uma lancha ou um jet ski. As cinco são vendidas e alugadas na imobiliária.|5軒の邸宅にはそれぞれ専用のビーチ、桟橋、6台分の駐車場、そしてほかにはない設備がある。高速道路の出口、南からの2本の道、または川から船で行ける。どの桟橋でもスピードボートと水上バイクを借りられる。5軒とも不動産屋で購入・賃貸できる。
lakeDrive|Lake Drive|Estrada do Lago|レイクドライブ
lakeExtras|Beach and pier · 6 covered spaces|Praia e píer · 6 vagas cobertas|ビーチと桟橋 · 屋根付き駐車場6台
lake_cinema|Outdoor cinema|Cinema ao ar livre|屋外シアター
lake_golf|Short golf course|Minicampo de golfe|ミニゴルフコース
lake_helipad|Helipad|Heliponto|ヘリポート
lake_padel|Padel court|Quadra de padel|パデルコート
lake_zen|Zen garden|Jardim zen|禅の庭
lakeHomes|Lake mansions|Mansões do lago|湖畔の邸宅
lake_aurora|Aurora Mansion|Mansão Aurora|アウロラ邸
lake_brisa|Brisa Mansion|Mansão Brisa|ブリーザ邸
lake_coral|Coral Mansion|Mansão Coral|コーラル邸
lake_duna|Duna Mansion|Mansão Duna|ドゥーナ邸
lake_estrela|Estrela Mansion|Mansão Estrela|エストレーラ邸
pier_aurora|Aurora Pier|Píer Aurora|アウロラ桟橋
pier_brisa|Brisa Pier|Píer Brisa|ブリーザ桟橋
pier_coral|Coral Pier|Píer Coral|コーラル桟橋
pier_duna|Duna Pier|Píer Duna|ドゥーナ桟橋
pier_estrela|Estrela Pier|Píer Estrela|エストレーラ桟橋
serenoPier|Rio Sereno Marina|Marina Rio Sereno|リオ・セレーノ・マリーナ
resortSpa|Spa and fitness|Spa e academia|スパ＆ジム
resortDining|Restaurant|Restaurante|レストラン
resortReception|Reception|Recepção|フロント
resortSuites|Suites|Suítes|客室
resortAdvice|Park under the canopy and go in by the door behind it, or walk around to the terrace. The elevator goes up to the suites. The marina of Rio Sereno rents speedboats and jet skis.|Pare embaixo da marquise e entre pela porta que fica atrás dela, ou dê a volta até o terraço. O elevador sobe até as suítes. A Marina Rio Sereno aluga lanchas e jet skis.|車寄せに停めて奥のドアから入るか、テラス側へ回ってください。エレベーターで客室階へ上がれます。リオ・セレーノ・マリーナではスピードボートと水上バイクを借りられます。
pierPark|Pier and amusement park|Píer e parque de diversões|桟橋と遊園地
mareAlta|Maré Alta Pier|Píer Maré Alta|マレ・アルタ桟橋
starfishPark|Starfish Park|Parque Estrela do Mar|ひとでパーク
pierMarina|Maré Alta moorings|Ancoradouro Maré Alta|マレ・アルタ係留所
ride_wheel|Ferris wheel|Roda-gigante|観覧車
ride_coaster|Roller coaster|Montanha-russa|ジェットコースター
ride_tower|Drop tower|Torre de queda|フリーフォール
ride_ship|Swinging ship|Barco viking|バイキング船
ride_carousel|Carousel|Carrossel|メリーゴーランド
stall_hotdog|Hot dogs|Cachorro-quente|ホットドッグ
stall_candy|Candy floss|Algodão-doce|わたあめ
stall_soda|Drinks|Bebidas|ドリンク
stall_toss|Ring toss|Argolas|輪投げ
stall_darts|Balloon darts|Dardos|風船ダーツ
funRide|Ride|Andar no brinquedo|アトラクションに乗る
leaveRide|Get off|Descer|降りる
leaveQueue|Leave the queue|Sair da fila|列を離れる
snack|Buy a snack|Comprar um lanche|軽食を買う
ateSnack|Tasty! Health restored.|Que delícia! Você recuperou a vida.|おいしい！体力が回復しました。
rideStarts|starts in|começa em|開始まで
mooringHelp|A boat you leave here stays moored until you come back for it.|O barco que você deixar aqui fica ancorado até você voltar.|ここに停めたボートは、戻るまで係留されたままです。
pierAdvice|Park on the avenue and walk in under the arch. Press F at the gate of a ride: you get on when it stops, and C changes the view. Halfway along the pier, the ramp on the right leads down to the boats.|Pare na avenida e entre a pé pelo arco. Aperte F na entrada do brinquedo: você embarca quando ele parar, e C muda a visão. No meio do píer, a rampa à direita desce até os barcos.|海岸通りに停めて、アーチをくぐって歩いて入ります。アトラクションの入口でFを押すと、止まったときに乗れます。Cで視点を切り替えられます。桟橋の途中、右側のスロープを下りるとボート乗り場です。
deckHelp|You can get out of the car on the expressways too. Traffic stops for somebody in its lane: press F to steal that vehicle or G to ride along. The rail keeps you on the road unless you jump over it, and from up there it is a long fall. Lorries drive around road C at all times.|Também dá para sair do carro nas vias expressas. O trânsito para quando há alguém na faixa: use F para roubar o veículo ou G para pegar carona. A grade segura você na pista, a não ser que pule por cima, e lá do alto a queda é grande. Na estrada C há sempre caminhões rodando.|高速道路でも車から降りられます。車線に人がいると車は止まるので、Fで奪うか、Gで同乗できます。柵があるので道路からは落ちませんが、飛び越えると高い所から落下します。環状道路Cでは常にトラックが走っています。
pierHelp|Maré Alta Pier runs out to sea east of the Costa Dourada resort. Starfish Park has a Ferris wheel, a roller coaster, a drop tower, a swinging ship and a carousel. Press F at the gate and wait for the ride to stop; the price is only charged when you get on. The stalls sell snacks that restore health. At the moorings you can rent a speedboat or a jet ski, or leave your boat moored and board it again later. Open City life (, key) and choose Pier and amusement park to locate it.|O Píer Maré Alta avança para o mar a leste do resort Costa Dourada. O Parque Estrela do Mar tem roda-gigante, montanha-russa, torre de queda, barco viking e carrossel. Aperte F na entrada e espere o brinquedo parar; o preço só é cobrado quando você embarca. As barracas vendem lanches que recuperam a vida. No ancoradouro dá para alugar lancha ou jet ski, ou deixar seu barco ancorado e embarcar de novo depois. Abra Vida na cidade (tecla ,) e escolha Píer e parque de diversões para localizar.|マレ・アルタ桟橋は「コスタ・ドウラーダ」の東側から海へ伸びています。「ひとでパーク」には観覧車、ジェットコースター、フリーフォール、バイキング船、メリーゴーランドがあります。入口でFを押し、止まるまで待ちましょう。料金は乗ったときにだけかかります。屋台の軽食で体力が回復します。係留所ではスピードボートや水上バイクを借りられ、自分のボートを停めておいて後でまた乗ることもできます。「街の暮らし」（「,」キー）の「桟橋と遊園地」から地図で場所を確認できます。
clubUpdate|This room still runs the old rules. Practise solo until its server is restarted.|Esta sala ainda usa as regras antigas. Treine no modo solo até o servidor dela ser reiniciado.|このルームはまだ古いルールで動いています。サーバーの再起動まではソロで練習してください。
rangeMenu|Practise shooting|Treinar tiro ao alvo|射撃練習をする
rangeStop|End the series|Encerrar a série|シリーズを終える
rangeDesk|Talk to the reception|Falar com a recepção|受付で話す
rangeStarted|Series started|Série iniciada|シリーズ開始
laneTaken|Somebody is shooting on this lane. Choose another one.|Alguém está atirando nesta raia. Escolha outra.|このレーンは使用中です。別のレーンを選んでください。
rangePick|Choose the weapon for this lane. The club lends it for free.|Escolha a arma para esta raia. O clube empresta de graça.|このレーンで使う銃を選んでください。クラブが無料で貸し出します。
rangeLent|Lent by the club|Emprestada pelo clube|クラブの貸し出し
rangeOwn|Yours|Sua|自分の銃
rangeRounds|shots|tiros|発
rangeLane|Lane|Raia|レーン
rangePaper|Paper target|Alvo de papel|紙の的
rangePlates|Steel plates|Placas de metal|金属プレート
rangeMover|Moving target|Alvo móvel|動く的
rangeBest|Your best|Seu recorde|自己ベスト
rangeNone|Not yet|Ainda não|まだなし
rangeRecord|New record!|Novo recorde!|自己新記録！
rangeResult|Result|Resultado|結果
rangeAgain|New series|Nova série|もう一度
rangePoints|points|pontos|点
rangeRoute|Route|Rota|ルート
rangeMiss|Miss|Errou|はずれ
rangeGold|Gold|Ouro|金メダル
rangeSilver|Silver|Prata|銀メダル
rangeBronze|Bronze|Bronze|銅メダル
rangeAdvice|Walk to a lane, press F and choose a weapon. A series has 10 shots, or 30 with the machine gun, and is worth up to 100 points. Hold the right mouse button or tap the sight to aim closer. Leaving the lane ends the series and returns the weapon.|Vá até uma raia, aperte F e escolha a arma. A série tem 10 tiros, ou 30 com a metralhadora, e vale até 100 pontos. Segure o botão direito do mouse ou toque na mira para ver o alvo mais de perto. Sair da raia encerra a série e devolve a arma.|レーンに立ってFを押し、銃を選びます。1シリーズは10発（機関銃は30発）で、満点は100点です。マウスの右ボタンを押すか照準をタップすると拡大できます。レーンを離れるとシリーズが終わり、銃は返却されます。
rangeMedals|Gold from 90, silver from 75, bronze from 55.|Ouro a partir de 90, prata a partir de 75, bronze a partir de 55.|90点以上で金、75点以上で銀、55点以上で銅。
barber|Barbershop|Barbearia|理髪店
clothingStore|Clothing store|Loja de roupas|洋服店
clothesTab|Clothes|Roupas|服
backpacksTab|Backpacks|Mochilas|リュック
shoesTab|Shoes|Calçados|靴
swimTab|Beach|Praia|水着
swimwear|Swimwear|Roupa de banho|水着
footwear|Footwear|Calçado|靴
canvasBrown|Brown|Marrom|ブラウン
charcoal|Charcoal|Grafite|チャコール
clothesTop|Tops|Parte de cima|トップス
clothesBottom|Bottoms|Parte de baixo|ボトムス
clothesReset|Current outfit|Roupa atual|今の服に戻す
clothesWear|Wear|Vestir|着替える
clothingDone|Outfit changed|Roupa trocada|着替えました
onBack|On the back|Nas costas|背中
showPack|Backpack|Mochila|リュック
showBoard|Skateboard|Skate|スケートボード
backShown|Shown|Aparece|表示
backHidden|Hidden|Não aparece|非表示
wardrobe|My clothes|Minhas peças|持っている服
outfits|Clothes|Roupas|服
outfitsMore|Buy more at the clothing store.|Compre mais na loja de roupas.|洋服店で新しい服を買えます。
dressed|Outfit changed|Roupa trocada|着替えました
wearer|Who is it for?|Para quem?|だれの？
wearerYou|You|Você|自分
garment-tee|T-shirt|Camiseta|Tシャツ
garment-tank|Tank top|Regata|タンク
garment-polo|Polo|Polo|ポロシャツ
garment-shirt|Dress shirt|Camisa|ワイシャツ
garment-hoodie|Hoodie|Moletom|パーカー
garment-jacket|Jacket|Jaqueta|ジャケット
garment-blazer|Blazer|Blazer|ブレザー
garment-blouse|Blouse|Blusa|ブラウス
garment-knit|Turtleneck|Gola alta|ニット
garment-dress|Dress|Vestido|ワンピース
underDress|Only leggings show|Só a legging aparece|見えるのはレギンスのみ
underSwim|Swimwear is on|Com roupa de banho|水着を着用中
garment-jeans|Jeans|Jeans|ジーンズ
garment-cargo|Cargo|Cargo|カーゴ
garment-slacks|Slacks|Social|スラックス
garment-joggers|Joggers|Jogger|ジョガー
garment-bermuda|Bermudas|Bermuda|ハーフパンツ
garment-shorts|Shorts|Short|短パン
garment-legging|Leggings|Legging|レギンス
garment-skirt|Skirt|Saia|スカート
garment-pleats|Pleated|Plissada|プリーツ
garment-classic|Classic|Clássica|クラシック
garment-sport|Sport|Esportiva|スポーツ
garment-urban|Roll-top|Urbana|ロールトップ
garment-sling|Sling|Transversal|ボディバッグ
garment-trek|Hiking|Trilha|登山
garment-tactical|Tactical|Tática|タクティカル
garment-casual|Sneakers|Tênis casual|スニーカー
garment-runner|Running|Corrida|ランニング
garment-high|High-tops|Cano alto|ハイカット
garment-boots|Boots|Bota|ブーツ
garment-oxford|Dress shoes|Sapato social|革靴
garment-loafer|Loafers|Mocassim|ローファー
garment-flats|Flats|Sapatilha|パンプス
garment-mary|Mary Janes|Boneca|ストラップ靴
garment-bare|Barefoot|Descalço|はだし
garment-none|None|Nenhuma|なし
garment-trunks|Swim trunks|Bermuda de banho|サーフパンツ
garment-bikini|Bikini|Biquíni|ビキニ
garment-onepiece|One-piece|Maiô|ワンピース水着
linen|Linen|Linho|リネン
denim|Denim blue|Azul jeans|デニムブルー
clothingHelp|Mark Clothing store on the map. Walk in next to the barbershop and press F. Choose clothes, swimwear, a backpack and shoes in separate tabs. Each item has its own color. Swimwear takes the place of the other clothes, and choosing a top or a bottom puts them back on. In Shoes, Barefoot is free. Confirm the whole outfit together. Drag the preview to turn. Pay once per style and color. Pick items from My clothes to wear them again for free. You and {mate} at the top choose who the clothes are for, and each one has a wardrobe. Anywhere on foot, Clothes in the Backpack (I) changes what you wear, and the partner settings (;) let you dress {mate}.|Marque a Loja de roupas no mapa. Entre a pé ao lado da barbearia e pressione F. Escolha roupas, roupa de banho, mochila e calçados nas abas. Defina a cor de cada peça e confirme o conjunto de uma vez. A roupa de banho fica no lugar das outras, e escolher uma parte de cima ou de baixo traz a roupa de volta. Em Calçados, ficar descalço é de graça. Arraste a prévia para girar. Você paga uma vez por modelo e cor. Em Minhas peças, vista de novo o que já comprou sem pagar. Em cima, escolha se é para você ou para {mate}: cada um tem as próprias roupas. A pé, em qualquer lugar, troque a sua roupa em Mochila (I) > Roupas, e a de {mate} em Configs {mateOf} (;).|地図で洋服店を選び、理髪店の隣の店に歩いて入ってFを押します。服、水着、リュック、靴のタブで種類と色を選択し、まとめて確定します。水着はほかの服の代わりに着るもので、トップスかボトムスを選ぶと元の服に戻ります。靴のタブの「はだし」は無料です。プレビューをドラッグして回転します。料金は種類と色の組み合わせごとに一度だけです。「持っている服」から無料で着替えられます。上のボタンで自分用か{mate}用かを選べます。服は別々に管理されます。歩いているときは、どこでもリュック（I）の「服」で自分が、相棒は（;）から{mate}の設定を開いて着替えられます。
character|Your character|Seu personagem|キャラクター
welcome|Welcome|Boas-vindas|ようこそ
welcomeCharacter|Who do you want to play as?|Com qual personagem você quer jogar?|どちらのキャラクターで遊びますか？
welcomeNext|Continue|Continuar|次へ
welcomeCustom|Hair, skin and face|Cabelo, pele e rosto|髪・肌・顔を選ぶ
welcomeBack|Language|Idioma|言語
welcomeLater|You can change everything later in Actions › Your character.|Dá para mudar tudo depois em Ações › Seu personagem.|あとで「行動」›「キャラクター」から変更できます。
newspaper|Newspaper|Jornal|新聞
newsName|The Hydratation Gazette|Gazeta de Hydratation|ハイドラテーション新報
newsMotto|All the news of the city, including yours|Todas as notícias da cidade, inclusive as suas|街の出来事をすべて。あなたの出来事も
newsNumber|No. {n}|Nº {n}|第{n}号
newsPrice|Free copy|Exemplar grátis|無料
newsEdition|Edition|Edição|発行日
newsOlder|Older|Anterior|前の号
newsNewer|Newer|Seguinte|次の号
newsFirst|This is the oldest edition on file.|Esta é a edição mais antiga guardada.|保存されている最も古い号です。
newsHelp|The newspaper button, or the − key, opens the Hydratation Gazette. It tells what is new in the game and the crimes, crashes, traffic jams and other feats of the day. A dot on the button means unread news. ← and → turn to the other editions, and the last 20 are kept. A day without news has no edition.|O botão do jornal, ou a tecla −, abre a Gazeta de Hydratation. Ela conta o que entrou no jogo e os crimes, batidas, engarrafamentos e outras façanhas do dia. Um ponto no botão avisa que há notícia não lida. ← e → passam para as outras edições, e as últimas 20 ficam guardadas. Dia sem notícia não tem edição.|新聞ボタンまたは − キーで「ハイドラテーション新報」を開きます。ゲームの新要素と、その日の犯罪、事故、渋滞などの出来事を伝えます。ボタンの点は未読のニュースがあることを示します。← と → で別の号に移り、直近20号まで保存されます。ニュースのない日は発行されません。
createCharacter|Create character|Criar personagem|キャラクター作成
characterTab|Character|Personagem|キャラクター
hairTab|Hair|Cabelo|髪
physiqueTab|Build|Físico|体格
build-bust|Bust|Busto|バスト
bustLevel-0|Small|Pequeno|小さめ
bustLevel-1|Standard|Padrão|標準
bustLevel-2|Large|Grande|大きめ
bustLevel-3|Max|Máximo|最大
build-hips|Hips|Quadril|腰幅
build-torso|Torso|Tronco|胴体
build-arms|Arms|Braços|腕
build-legs|Legs|Pernas|脚
build-glutes|Glutes|Glúteos|お尻
buildLevel-0|Slim|Leve|細め
buildLevel-1|Standard|Padrão|標準
buildLevel-2|Strong|Forte|太め
buildLevel-3|Max|Máximo|最大
lookBody|Body|Corpo|体型
body-m|Masculine|Masculino|男性
body-f|Feminine|Feminino|女性
lookSkin|Skin|Pele|肌の色
lookFace|Face|Rosto|顔
face-oval|Oval|Oval|標準
face-slim|Slim|Fino|細め
face-round|Round|Redondo|丸顔
face-square|Square|Quadrado|四角
lookEyes|Eyes|Olhos|目の色
eye-brown|Brown|Castanhos|茶色
eye-hazel|Hazel|Mel|ヘーゼル
eye-green|Green|Verdes|緑
eye-blue|Blue|Azuis|青
lookExtras|Details|Detalhes|その他
lookBeard|Beard|Barba|ひげ
lookGlasses|Sunglasses|Óculos escuros|サングラス
lookUse|Use this look|Usar este visual|この見た目にする
lookDone|Character saved|Personagem salvo|キャラクターを保存しました
lookLater|Change it any time in Actions.|Mude quando quiser em Ações.|「行動」からいつでも変更できます。
lookBarber|For a new haircut, visit the barbershop.|Para mudar o cabelo, vá à barbearia.|髪型は理髪店で変更できます。
characterHelp|Choose your body, build, skin, face, eyes and details for free in Actions > Your character. The first hairstyle is free too. After that, change it at the barbershop. In a new room you start with your solo character.|Escolha de graça corpo, físico, pele, rosto, olhos e detalhes em Ações > Seu personagem. O primeiro penteado também é grátis. Depois, mude o cabelo na barbearia. Ao entrar em uma sala nova, você começa com o personagem do jogo solo.|体型、体格、肌、顔、目などは「行動」の「キャラクター」で無料で選べます。最初の髪型も無料です。その後は理髪店で変更します。新しいルームには、ソロのキャラクターで参加します。
hairStyle|Hairstyle|Penteado|髪型
hairColor|Hair color|Cor do cabelo|髪色
hairCustom|Custom color|Cor personalizada|好きな色
hairPreview|Preview|Prévia|プレビュー
hairLeft|Rotate left|Girar à esquerda|左に回す
hairRight|Rotate right|Girar à direita|右に回す
hairReset|Current look|Visual atual|今の髪型に戻す
hairPay|Pay|Pagar|支払う
hairDone|New look saved|Novo visual salvo|髪型を変更しました
hair-crop|Short|Curto|ショート
hair-buzz|Buzz cut|Raspado|坊主
hair-crew|Crew cut|Militar|クルーカット
hair-fade|Fade|Degradê|フェード
hair-part|Side part|Social|七三分け
hair-quiff|Quiff|Topete|ポンパドール
hair-fringe|Fringe|Franja curta|前髪短め
hair-slick|Slick back|Para trás|オールバック
hair-waves|Wavy|Ondulado|ウェーブ
hair-curls|Curly|Cacheado|カーリー
hair-afro|Short afro|Afro curto|ショートアフロ
hair-long|Surfer|Surfista|サーファー
hair-loose|Long|Longo|ロング
hair-buns|Buns|Coques|ツインお団子
hair-pony|Ponytail|Rabo alto|ポニテ
hair-bob|Bob|Chanel|ボブ
hair-wavy|Waves|Ondas|ウェーブ
hair-bangs|Bangs|Franja|ぱっつん
hair-bun|Top bun|Coque|お団子
hair-braids|Braids|Tranças|三つ編み
hair-pixie|Pixie|Pixie|ピクシー
espresso|Dark brown|Castanho escuro|ダークブラウン
chestnut|Chestnut|Castanho|栗色
copper|Copper|Ruivo acobreado|カッパー
honey|Honey blonde|Loiro mel|ハニーブロンド
platinum|Platinum blonde|Loiro platinado|プラチナブロンド
ash|Ash gray|Cinza|アッシュグレー
pink|Pink|Rosa|ピンク
violet|Violet|Violeta|バイオレット
teal|Teal|Verde-petróleo|青緑
mint|Mint|Verde-menta|ミント
barberHelp|Select Barbershop on the map, walk inside and press F. Each character has its own list of cuts. Try them with different colors. Drag the preview to turn. You only pay for changes when you confirm. You and {mate} at the top choose whose hair it is.|Marque a Barbearia no mapa, entre a pé e pressione F. Cada personagem tem a sua lista de cortes. Experimente e escolha a cor. Arraste a prévia para girar. Você só paga pelas mudanças que confirmar. Em cima, escolha se o corte é para você ou para {mate}.|地図で理髪店を選び、歩いて中に入ってFを押します。髪型はキャラクターごとに異なり、髪色と一緒に自由に試せます。プレビューをドラッグすると回転します。確定した変更にだけ料金がかかります。上のボタンで自分か{mate}かを選べます。
blackMarket|Delta black market|Loja clandestina · Delta|Delta 闇市場
lightArms|Light weapons|Armas leves|小型武器
illegalArms|Unauthorized weapons|Armas não autorizadas|非合法武器
pistol|Pistol|Pistola|ピストル
revolver|Revolver|Revólver|リボルバー
machineGun|Machine gun|Metralhadora|機関銃
sniper|Sniper rifle|Rifle de precisão|狙撃銃
launcher|Rocket launcher|Lança-foguetes|ロケットランチャー
power|Power|Potência|威力
inBag|In backpack|Na mochila|所持済み
holster|Holster|Guardar|しまう
fire|Fire|Atirar|発射
aimGun|Aim|Mirar|狙う
reload|Reload|Recarregar|リロード
reloadingGun|Reloading|Recarregando|リロード中
noRounds|No ammunition left. The weapon shops sell more.|Acabou a munição. As lojas de armas vendem mais.|弾切れです。武器店で買えます。
ammo|Ammo|Munição|弾薬
spareRounds|in the bag|na mochila|予備
fullBag|Full|Cheia|満タン
mouseBack|Click to aim · Esc frees the mouse|Clique para mirar · Esc solta o mouse|クリックで照準・Escで解除
mouseAim|Free mouse to aim (Esc releases)|Mouse livre para mirar (Esc solta)|マウスで直接照準（Escで解除）
invertAim|Invert the vertical axis of the aim|Inverter o eixo vertical da mira|照準の上下を反転
aimSpeed|Aim speed|Velocidade da mira|照準の速さ
shake|Camera shake when shooting|Tremor da câmera ao atirar|発砲時のカメラの揺れ
longGun|Put away the board or the skates to shoot with this weapon.|Guarde o skate ou os patins para atirar com esta arma.|この武器を撃つには、スケートボードかインラインスケートをしまってください。
armed|Equipped|Equipada|装備中
rob|Rob pedestrian|Assaltar pedestre|金品を奪う
robbed|Robbery|Assalto|強盗
health|Health|Vida|体力
gunHelp|Buy light weapons in Central or unauthorized weapons in Delta. Equip on foot from the backpack (I), in the street, in buildings, on roofs or at home. The weapon is carried low: you run, jump, skate and go through doors as usual, and it is back in your hand when you get out of a car or off a ladder. The mouse turns the view by itself: click in the game to give it the mouse and press Esc to get it back. The left button shoots, held down it keeps firing, and the right one aims closer (Z does too, and then Space also shoots). R reloads, also before the magazine is empty, and an empty one clicks and is changed by itself. The wheel changes weapons, C switches between first and third person, N levels the view and H holsters. The panel shows the rounds in the weapon and in the bag, and the shops sell more. Speed of the aim, inverted axis, shake and dragging instead of the free mouse are in Settings (K). On a board or skates, only the pistol and the revolver shoot. Whoever falls from a shot does not get up again, and those who stay on their feet limp away. One shot at the driver of a car is enough: the car does not explode, it rolls to a stop, and you can take it. A vehicle that explodes burns out and stays there until it is towed. Everybody who hears a shot runs or ducks. Aim at a civilian within 4 m and press F to rob them. Shots and robberies bring police, and officers fire back if you do not put the weapon away. Bullets leave holes in walls, doors, furniture, windows and vehicles, which disappear after about three minutes. Rockets also damage nearby targets, including you.|Compre armas leves no Central ou armas não autorizadas em Delta. A pé, equipe pela mochila (I), na rua, dentro dos prédios, nos telhados ou em casa. A arma fica abaixada na mão: você corre, pula, anda de skate e passa por portas normalmente, e ela volta para a mão ao sair do carro ou da escada. O mouse gira a visão sozinho: clique no jogo para entregar o mouse e aperte Esc para tê-lo de volta. O botão esquerdo atira, e segurado continua atirando, e o direito aproxima a mira (Z também, e aí Espaço atira). R recarrega, mesmo antes de esvaziar, e o carregador vazio faz um clique e é trocado sozinho. A roda do mouse troca de arma, C alterna entre primeira e terceira pessoa, N nivela a visão e H guarda. O painel mostra as balas da arma e da mochila, e as lojas vendem mais. Velocidade da mira, eixo invertido, tremor e arrastar em vez do mouse livre ficam nas Configurações (K). De skate ou patins, só a pistola e o revólver atiram. Quem cai com um tiro não levanta mais, e quem continua em pé foge mancando. Um tiro no motorista já basta: o carro não explode, só rola até parar, e você pode pegá-lo. Um veículo que explode vira sucata queimada e fica no lugar até ser rebocado. Todos que ouvem o tiro correm ou se abaixam. Mire em um civil a até 4 m e aperte F para assaltá-lo. Disparos e assaltos atraem a polícia, e os policiais atiram de volta se você não guardar a arma. As balas deixam furos em paredes, portas, móveis, vidros e veículos, que somem depois de uns três minutos. Foguetes também atingem quem estiver perto, inclusive você.|Central で小型武器、Delta で非合法武器を購入できます。徒歩時にバッグ（I）で装備（路上、建物の中、屋根の上、自宅）。武器は下げて持つので、走る、跳ぶ、スケートに乗る、ドアを通る動作はいつもどおりです。車やはしごから降りると手に戻ります。マウスを動かすだけで視点が動きます。ゲームをクリックするとマウスを渡し、Esc で戻ります。左ボタンで発射、長押しで連射、右ボタンで狙いを拡大（Z でも可、その間はスペースでも発射）。R でいつでもリロードでき、空になるとカチッと鳴って自動で交換します。ホイールで武器を切り替え、C で一人称と三人称、N で水平に戻し、H で収納。パネルに弾倉と予備の弾数が出ます。弾は店で買えます。照準の速さ、上下反転、揺れ、ドラッグ操作への切り替えは設定（K）にあります。スケートボードやインラインスケートでは、ピストルとリボルバーだけ撃てます。撃たれて倒れた人はもう起き上がりません。立っていられた人は足を引きずって逃げます。運転手には1発で十分です。車は爆発せず、惰性で進んで止まり、そのまま奪えます。爆発した車は焼け焦げた残骸になり、レッカー車が来るまでその場に残ります。銃声を聞いた人は走って逃げるか、その場に伏せます。4 m 以内の市民に狙いを合わせて F で金品を奪えます。発砲や強盗で警察が出動し、武器をしまわないと警官が撃ち返します。壁、ドア、家具、窓、車には弾の穴が残り、約3分で消えます。ロケットの爆風は自分にも当たります。
bars|Bar street|Rua dos bares|バー通り
bar|Enter bar|Entrar no bar|バーに入る
barUpdate|The server needs a restart to open the bars in this room.|É preciso reiniciar o servidor para abrir os bares nesta sala.|このルームでバーに入るにはサーバーの再起動が必要です。
barMenu|Bar menu|Menu do bar|バーメニュー
beer|Beer|Cerveja|ビール
fries|French fries|Batatas fritas|フライドポテト
friedChicken|Fried chicken|Frango frito|フライドチキン
yakitori|Yakitori|Yakitori|焼き鳥
ramen|Ramen|Lámen|ラーメン
gyoza|Gyoza|Guioza|餃子
sushi|Sushi|Sushi|寿司
burger|Burger|Hambúrguer|ハンバーガー
pizza|Pizza|Pizza|ピザ
skatepark|Skate park|Pista de skate|スケートパーク
leaveBar|Leave bar|Sair do bar|バーを出る
drink|Raise a glass|Fazer um brinde|乾杯する
cheers|Cheers!|Saúde!|乾杯！
courier|Take delivery job · $600|Aceitar entrega · $600|配達を受ける · $600
courierBike|Delivery bike|Moto de entrega|配達バイク
collectFood|Pick up at Maré|Retire o pedido na Maré|マレーで料理を受け取る
loadFood|Collect food|Retirar pedido|料理を受け取る
yard|Scrapyard|Ferro-velho|解体場
districtHelp|Find the dealership, bars and shops on the map. At Aura Auto, buy a car from 08:00 to 20:00 or steal a display car at night. Stop a delivery bike with an orange box and select a delivery in Actions. Collect the order outside Maré. Taxi jobs require a taxi. After accepting an offer, park that vehicle in the yellow rectangle at any scrapyard and press F to complete the sale.|Encontre a concessionária, os bares e as lojas no mapa. Na Aura Auto, compre um carro das 8h às 20h ou roube um carro em exposição à noite. Pare uma moto com baú laranja e aceite uma entrega em Ações. Retire o pedido em frente à Maré. Só táxis fazem corridas de táxi. Após aceitar uma oferta, pare o mesmo veículo no retângulo amarelo de qualquer ferro-velho e pressione F para concluir a venda.|地図からディーラーやバー通り、店舗を探せます。Aura Autoでは8時から20時まで車を購入でき、夜間は展示車を盗めます。オレンジ色の箱付きバイクを停め、アクションから配達を受け、マレー前で料理を受け取ります。タクシー業務にはタクシーが必要です。買取を承諾したら、対象の車をいずれかの解体場の黄色い枠内に停めてFで売却を完了します。
tesla|Tesla Model 3 Performance|Tesla Model 3 Performance|テスラ モデル3 パフォーマンス
model3|Tesla Model 3|Tesla Model 3|テスラ モデル3
modely|Tesla Model Y|Tesla Model Y|テスラ モデルY
silver|Quicksilver|Prata|クイックシルバー
blue|Deep Blue|Azul profundo|ディープブルー
mistBlue|Mist blue|Azul-neblina|ミストブルー
wine|Burgundy|Vinho|バーガンディ
choosePaint|Choose a color|Escolha a cor|カラーを選択
repaint|Change paint|Trocar pintura|ボディカラー変更
repainted|Paint updated|Pintura alterada|ボディカラーを変更しました
noCharge|Free|Grátis|無料
graphite|Graphite|Grafite|グラファイト
green|Forest green|Verde-floresta|フォレストグリーン
sand|Sand|Areia|サンド
orange|Orange|Laranja|オレンジ
white|White|Branco|ホワイト
red|Red|Vermelho|レッド
black|Black|Preto|ブラック
cybertruck|Cybertruck|Cybertruck|サイバートラック
boxTruck|Box truck|Caminhão-baú|箱型トラック
flatbed|Car carrier|Caminhão-plataforma|車両運搬車
loadCar|Drive onto carrier|Subir na plataforma|荷台に載せる
unloadCar|Unload car|Descer o carro|車を降ろす
loadingCar|Loading car…|Subindo na plataforma…|積み込み中…
unloadingCar|Unloading car…|Descendo da plataforma…|積み降ろし中…
loadedCar|Car carrier · 1/1|Caminhão-plataforma · 1/1|車両運搬車 · 1/1
rampBlocked|Stop on level ground and leave the ramp clear.|Pare em terreno plano e deixe a rampa livre.|平らな場所で停車し、荷台の後ろに空きスペースを確保してください。
truckCompany|Trucking company|Transportadora|運送会社
workshop|Auto repair shop|Oficina|整備工場
truckOffer|Choose a company truck. Stop at the GPS marker and press F. Freight pays at each stop. For recovery, collect the broken car and deliver it to Mira Auto to get paid.|Escolha um caminhão da empresa. Pare no ponto do GPS e use F. O baú paga por entrega em cada bairro. Com a plataforma, guinche o carro quebrado e leve-o à oficina em Mira para receber.|会社のトラックを選び、GPSの目印で停車してFを押します。配送は各地区への配達ごとに、回収は故障車をMiraの整備工場に届けるごとに報酬が支払われます。
freight|Box truck · Freight|Caminhão-baú · Entregas|箱型トラック・配送
recovery|Car carrier · Recovery|Plataforma · Resgates|車両運搬車・故障車回収
deliverLoad|Deliver freight|Entregar carga|荷物を届ける
towPickup|Broken car|Carro quebrado|故障車
winch|Winch onto platform|Guinchar carro|故障車を載せる
deliverCar|Hand over car|Entregar carro à oficina|故障車を引き渡す
truckingHelp|Use M then E to find the trucking company in Nova. On foot, press F at the entrance. Choose 1 for freight or 2 for recovery. Stop at each GPS marker and press F to deliver freight or winch a broken car, then again at the repair shop in Mira to hand over the car. Each completed delivery pays and starts the next assignment. Stop and choose 8 in Actions to end the shift.|Use M e depois E para localizar a transportadora em Nova. A pé, use F na entrada. Escolha 1 para entregas ou 2 para resgates. Pare no ponto do GPS e use F para entregar a carga ou guinchar o carro quebrado. No resgate, use F de novo na oficina em Mira. A cada entrega, você recebe o pagamento e o próximo serviço. Para encerrar, pare e escolha 8 em Ações.|M、Eの順でNovaの運送会社を探し、徒歩で入口に近づいてFを押します。1で配送、2で故障車回収を選びます。GPSの目印で停車し、Fで荷物を届けるか故障車を載せます。故障車はMiraの整備工場でもう一度Fを押して引き渡します。納品のたびに報酬と次の依頼を受け取ります。終了するには停車してアクションの8を選びます。
truckHelp|Find a box truck or car carrier on the map. Face the same way as an empty parked carrier and stop just behind it. Press G to drive up and take the wheel of the truck. Stop with clear space behind you and press G to unload and drive the car again. F exits the vehicle.|Encontre um caminhão-baú ou um caminhão-plataforma em Mapa → Localizar carro. Pare o carro logo atrás da plataforma vazia e parada, no mesmo sentido, e use G para subir. Você assume o caminhão. Pare com espaço livre atrás e use G para descer e voltar a dirigir o carro. F sai do veículo.|地図の車両検索で箱型トラックや車両運搬車を探せます。停車中の空の運搬車のすぐ後ろに同じ向きで車を止め、Gで荷台に載せると運搬車の運転に切り替わります。後ろに十分な空きがある場所で停車し、Gで降ろすと元の車に戻ります。Fで降車します。
pilot|Autopilot|Piloto automático|自動運転
manual|Manual driving|Direção manual|手動運転
takeWheel|Take over|Assumir direção|手動に戻す
pilotTarget|Destination|Destino|目的地
autoJob|Drive to objective|Ir ao objetivo|目的地まで自動運転
arrived|Arrived at the nearest road|Chegada na via mais próxima|目的地付近に到着
inGarden|Home. Another car is in the way, so this one is in the garden.|Em casa. Outro carro ocupa a vaga, este ficou no jardim.|到着しました。車庫に別の車があるため、庭に駐車しました。
takeOver|Route blocked. Take over.|Caminho bloqueado. Assuma a direção.|通行できません。手動運転に切り替えてください。
noRoute|No route from here|Sem rota a partir daqui|ここからの経路がありません
wrongWay|Wrong way|Contramão|逆走中
pilotHelp|Cars with autopilot · Press P or open the map and pick a destination. Select an expressway entrance to drive up the ramp. On the expressway, normal mode shifts into high gear and aims for top speed on clear straights. Press P again, steer, accelerate or brake to take over. In Actions or on the map, Hacked Bad Boy runs red lights, reaches top speed on clear straights and drifts through tight turns. It uses oncoming lanes to pass congestion and the sidewalk only as a last resort. Press 1 to downshift and return to normal mode.|Carros com piloto automático · Pressione P ou abra o mapa e escolha um destino. Selecione um acesso à Via Expressa para subir a rampa. Na expressa, o piloto normal engata a segunda marcha e busca a velocidade máxima nas retas livres. Para assumir a direção, pressione P novamente, vire, acelere ou freie. Em Ações ou no mapa, Hacked Bad Boy avança o sinal vermelho, atinge a velocidade máxima nas retas livres e faz drift em curvas fechadas. Usa a contramão para ultrapassar em congestionamentos e a calçada só em último caso. Pressione 1 para reduzir a marcha e voltar ao modo normal.|自動運転対応車では P キーまたは地図で目的地を指定。高速道路の入口を選ぶとランプを上ります。本線では通常モードでも自動で2速に入り、空いた直線では最高速を目指します。P キー、ハンドル、加速、ブレーキで手動に戻ります。アクションまたは地図で Hacked Bad Boy を選ぶと、赤信号を無視し、空いた直線では最高速で走り、急カーブではドリフトします。渋滞時の追い越しには対向車線を使い、ほかに通り道がない場合のみ歩道に乗り上げます。1キーで低速ギアに切り替わり、通常モードに戻ります。
lowRoads|No expressways|Sem expressas|高速なし
byStreets|Avoid expressways|Ignorar vias expressas|高速道路を使わない
express|Expressway|Via Expressa|高速道路
west|West|Oeste|西
east|East|Leste|東
north|North|Norte|北方面
south|South|Sul|南方面
offRamp|Exit|Saída|出口
centralAve|Central Ave|Av. Central|中央通り
access|Entrance|Acesso|入口
zoom|Map zoom|Zoom do mapa|地図のズーム
zoomIn|Zoom in|Aproximar|拡大
zoomOut|Zoom out|Afastar|縮小
findCar|Find a car|Localizar carro|車を探す
searchCars|Search cars|Buscar carros|車名で検索
sortCars|Sort cars|Ordenar carros|車の並び順
catalogOrder|Catalog order|Ordem da loja|標準順
nameAsc|Name A–Z|Nome A–Z|車名の昇順
nameDesc|Name Z–A|Nome Z–A|車名の降順
priceAsc|Lowest value|Menor valor|価格の安い順
priceDesc|Highest value|Maior valor|価格の高い順
carModel|Model|Modelo|車種
carDistance|Distance|Distância|距離
resale|Resale|Revenda|売却額
noCarsFound|No matching cars|Nenhum carro encontrado|該当する車がありません
westI|West · Maré|Oeste · Maré|西・マレ
eastI|East · Alto|Leste · Alto|東・アルト
westII|West · Valley|Oeste · Vale|西・渓谷
eastII|East · Hills|Leste · Colinas|東・丘陵
orchards|Orchards|Pomares|果樹園
belvedere|Lookout|Mirante|展望台
summit|North Ridge|Serra Norte|北山
dunes|Dunes|Dunas|砂丘
harbor|Harbor|Porto|港
gardens|Gardens|Jardins|庭園
ramps|Expressway entrances & exits|Entradas e saídas da expressa|高速道路の出入口
nearestRamp|Nearest|Mais próximo|最寄り
markedSpot|Marked point|Ponto marcado|マーカーの地点
clearPin|Clear marker|Remover marcação|マーカーを消す
rampTip|Drag the map to pan. Adjust zoom with the slider or mouse wheel. Choose an expressway entrance or exit by name or shield. The previous objective returns on the ramp.|Arraste o mapa para explorar. Ajuste o zoom pela barra ou roda do mouse. Escolha a entrada ou saída pelo nome ou pelo símbolo. O objetivo anterior volta na rampa.|地図をドラッグして移動し、スライダーかマウスホイールで拡大・縮小します。名前か標識から出入口を選べます。ランプに入ると元の目的地に戻ります。
camera|Camera|Câmera|カメラ
parking|Top view|Vista de cima|真上から
parkingHelp|Press B or tap Top view while stopped, reversing or driving forward at up to 20 km/h. Press B or C to restore the previous view. It returns automatically above 20 km/h going forward.|Para estacionar, pressione B ou toque em Vista de cima. Use com o carro parado, de ré ou avançando até 20 km/h. Volte à câmera anterior com B ou C. Ao passar de 20 km/h para a frente, ela volta sozinha.|停車中、バック中、または20 km/h以下で前進中に、Bキーか「真上から」で車の周りを見渡せます。BキーかCキーを押すか、前進で20 km/hを超えると元の視点に戻ります。
reverseHelp|In reverse, the lines in Top view follow the path of the rear bumper as you steer. Red marks the nearest stretch, then yellow, then green. The colors indicate distance only.|Na ré, as linhas da Vista de cima mostram por onde vão passar os cantos do para-choque traseiro conforme você vira o volante. O vermelho fica mais perto do carro, seguido do amarelo e do verde. As cores indicam apenas distância.|バック中は「真上から」のガイド線がハンドルに合わせて曲がり、後ろのバンパーの両端が通る位置を示します。色は距離だけを表し、車に近い方から赤、黄、緑の順です。
skate-modes|Skating speed|Velocidade do skate ou dos patins|滑走速度
skate-normal|Normal speed (1)|Velocidade normal (1)|通常速度（1）
skate-fast|Double speed (2)|Velocidade dobrada (2)|2倍速（2）
backpack|Backpack|Mochila|リュック
roller|Inline skates|Patins|インラインスケート
skate|Skateboard|Skate|スケートボード
equip|Use|Usar|使う
putAway|Put away|Guardar|しまう
missingBoard|Not found|Não encontrado|未入手
takeBoard|Pick up skateboard|Pegar skate|ボードを拾う
stealBoard|Steal skateboard|Roubar skate|ボードを奪う
dropBoard|Leave skateboard here|Deixar skate aqui|ボードをここに置く
returnBoard|Give skateboard back|Devolver skate|ボードを返す
boardPacked|Skateboard packed. Press 2 outdoors to ride.|Skate na mochila. Use 2 ao sair de casa.|ボードを収納しました。外で2を押すと乗れます。
findBoard|Look in your entrance hall or choose Skateboard on the map.|Procure no hall de casa ou escolha Skate no mapa.|自宅の玄関を探すか、地図で「スケートボード」を選んでください。
outsideOnly|Go outside to skate.|Saia para usar os patins ou o skate.|外に出ると使えます。
boardEscape|Get away|Fuja de skate|ボードで逃走
finishEscape|Ride 100 m away from the theft to keep the board.|Afaste-se 100 m do local do roubo para ficar com o skate.|奪った場所からボードで100 m離れると自分のものになります。
boardLost|The owner got the board back.|O dono recuperou o skate.|持ち主がボードを取り戻しました。
boardWon|You escaped! The skateboard is yours.|Você escapou! O skate é seu.|逃げ切りました！ボードを手に入れました。
skiStop|Brake before changing gear|Freie antes de trocar de equipamento|装備の変更前に停止してください
skiStation|YUKI ski station|Estação de esqui YUKI|YUKI スキー場
takeLift|Lift to the summit|Teleférico até o topo|山頂行きリフト
skis|Skis|Esquis|スキー
snowboard|Snowboard|Snowboard|スノーボード
chooseRun|Face a trail|Virar para uma pista|コースの方向を選ぶ
run1|01 · West ridge|01 · Crista oeste|01 · 西尾根
run2|02 · Valley|02 · Vale|02 · 谷
run3|03 · Back to YUKI airfield|03 · Volta ao aeródromo YUKI|03 · YUKI 飛行場へ
skiRuns|Ski runs|Pistas de esqui|ゲレンデ
rangeHelp|There is a shooting club in Central, one at the snow in the north beside YUKI and one in the desert in the south-east. Open City life (, key) and choose Shooting clubs to locate them on the map. Go in, stand on a lane and press F: the club lends the weapon for free. A series has 10 shots, or 30 with the machine gun, and is worth up to 100 points. The card on the right shows every hit, and the best result of each club is kept. Look down the sights with Z or the right mouse button: the aim gets finer with the distance. On the lanes nobody calls the police.|Há um clube de tiro no Central, um na neve ao norte, ao lado do YUKI, e um no deserto a sudeste. Abra Vida na cidade (tecla ,) e escolha Clubes de tiro para localizar cada um no mapa. Entre, pare em uma raia e aperte F: o clube empresta a arma de graça. A série tem 10 tiros, ou 30 com a metralhadora, e vale até 100 pontos. O cartão à direita mostra cada acerto, e o melhor resultado de cada clube fica guardado. Use a mira com Z ou o botão direito do mouse: quanto mais longe o alvo, mais fino é o ajuste. Nas raias, ninguém chama a polícia.|射撃クラブはセントラル、北の雪原（YUKIの隣）、南東の砂漠にあります。「街の暮らし」（「,」キー）の「射撃クラブ」から地図で場所を確認できます。中に入ってレーンに立ち、Fを押すと、クラブが銃を無料で貸してくれます。1シリーズは10発（機関銃は30発）で、満点は100点です。右のカードに命中位置が表示され、クラブごとの最高点が保存されます。Zかマウスの右ボタンで照準をのぞくと、的が遠いほど細かく狙えます。レーンでの発砲は通報されません。
hotelDesk|Reception|Recepção|フロント
greet|Talk|Conversar|話しかける
throwOut|Throw the guests out|Expulsar os hóspedes|宿泊客を追い出す
thrownOut|The guests are leaving|Os hóspedes estão saindo|宿泊客が出ていきます
stay_room|Standard room|Quarto padrão|スタンダードルーム
stay_suite|Suite|Suíte|スイート
stay_penthouse|Penthouse|Cobertura|ペントハウス
stay_room_sea|Garden side, no balcony|Lado do jardim, sem varanda|庭側・バルコニーなし
stay_suite_sea|Balcony over the sea|Varanda para o mar|海の見えるバルコニー
stay_penthouse_sea|Top floor, living room and sea view|Último andar, sala de estar e vista para o mar|最上階・リビング付き・海の眺め
stay_room_river|Garden side, no balcony|Lado do jardim, sem varanda|庭側・バルコニーなし
stay_suite_river|Balcony over the river|Varanda para o rio|川の見えるバルコニー
stay_penthouse_river|Top floor, living room and river view|Último andar, sala de estar e vista para o rio|最上階・リビング付き・川の眺め
stayNight|night|diária|泊
stayNights|nights|diárias|泊
stayPerNight|per night|por diária|／1泊
stayFree|free|livres|室空き
stayFree1|free|livre|室空き
stayFewer|Fewer nights|Menos diárias|泊数を減らす
stayMore|More nights|Mais diárias|泊数を増やす
stayRoom|Room|Quarto|客室
aptNumber|Apt #|Apto #|#号室
stayFloor|floor #|andar #|#階
stayYours|Your room:|Seu quarto:|お部屋：
stayUntil|Each night ends at 12:00.|Cada diária termina ao meio-dia.|1泊は正午に終わります。
stayRules|Each night ends at 12:00. The light at the door is blue for your room, green for a free one and red for an occupied one.|Cada diária termina ao meio-dia. A luz da porta é azul no seu quarto, verde no quarto livre e vermelha no ocupado.|1泊は正午に終わります。ドアのランプは、自分の部屋が青、空室が緑、使用中が赤です。
stayLeave|Check out|Encerrar a estadia|チェックアウト
stayRefund|Unused nights are refunded|As diárias não usadas são devolvidas|未使用の宿泊分は返金されます
stayAlready|You already have a room at|Você já tem um quarto no|すでに予約があります：
stayElsewhere|You already have a room|Você já tem um quarto|すでに部屋があります
stayLimit|Up to 14 nights at a time|No máximo 14 diárias por vez|一度に14泊までです
stayWanted|The reception does not serve anyone wanted by the police|A recepção não atende quem está sendo procurado|手配中の人は受付できません
checkedIn|Check-in complete|Hospedagem confirmada|チェックイン完了
checkedOut|Stay ended, unused nights refunded|Estadia encerrada, diárias não usadas devolvidas|チェックアウト完了、未使用分は返金済み
stayLonger|Stay extended|Estadia prolongada|宿泊を延長しました
stayEnded|Your stay at the resort is over|Sua estadia no resort terminou|リゾートの宿泊が終了しました
hotelFull|Fully booked|Lotado|満室
suite_yours|your room|seu quarto|自分の部屋
suite_busy|occupied|ocupado|使用中
suite_free|free|livre|空室
policeCalled|The guests called the police|Os hóspedes chamaram a polícia|宿泊客が警察に通報しました
bill_trespass|Bail: entering an occupied room|Fiança: invasão de quarto|保釈金：客室への侵入
desk1|Welcome! Would you like a room?|Boas-vindas! Gostaria de um quarto?|いらっしゃいませ！お部屋をお探しですか？
desk2|We have rooms, suites and penthouses.|Temos quartos, suítes e coberturas.|客室、スイート、ペントハウスがございます。
bar1|What can I get you?|O que vai querer?|何になさいますか？
bar2|The coconut water is ice cold.|A água de coco está bem gelada.|ココナッツウォーター、よく冷えてますよ。
spa1|The jacuzzis are warm. Make yourself at home.|As banheiras estão quentinhas. Fique à vontade.|ジャグジーは温まっています。ごゆっくりどうぞ。
spa2|A massage would do you good.|Uma massagem faria bem a você.|マッサージはいかがですか？
dining1|Today we have grilled fish.|Hoje temos peixe grelhado.|本日は焼き魚がございます。
dining2|Sit wherever you like.|Pode sentar onde quiser.|お好きな席へどうぞ。
guest1|What a view this place has!|Que vista tem este lugar!|ここの眺めは最高ですね！
guest2|I don’t want to go back to work.|Não quero voltar para o trabalho.|仕事に戻りたくないなあ。
guest3|Have you been to the pier? The roller coaster is great.|Já foi ao píer? A montanha-russa é ótima.|桟橋にはもう行きましたか？ジェットコースターが最高ですよ。
guest4|Breakfast here is wonderful.|O café da manhã daqui é maravilhoso.|ここの朝食は素晴らしいですよ。
guest5|We are staying until Sunday.|Vamos ficar até domingo.|日曜日まで泊まるんです。
guest6|The jacuzzi downstairs is worth it.|A banheira lá embaixo vale a pena.|下のジャグジー、おすすめですよ。
guest7|Did you see the penthouse? One day I’ll stay there.|Viu a cobertura? Um dia eu fico lá.|ペントハウス見ました？いつか泊まりたいなあ。
guest8|I heard sirens last night. Did you too?|Ouvi sirenes ontem à noite. Você também?|昨夜サイレンが聞こえました。あなたも？
guest9|Good day! Nice weather, isn’t it?|Olá! Que tempo bom, não é?|こんにちは！いい天気ですね。
guest10|Excuse me, do you know where the elevator is?|Com licença, sabe onde fica o elevador?|すみません、エレベーターはどこですか？
hey1|Hey! This is our room!|Ei! Este quarto é nosso!|ちょっと！ここは私たちの部屋です！
hey2|Who are you? Get out of here!|Quem é você? Saia daqui!|誰ですか？出ていってください！
hey3|You’ve got the wrong door. Leave, please!|Você errou de porta. Saia, por favor!|部屋を間違えていますよ。出てください！
guestCalls|I’m calling the police!|Vou chamar a polícia!|警察を呼びます！
guestPhew|And lock that door!|E tranque essa porta!|ドアの鍵を閉めて！
flee1|All right, we’re leaving!|Calma, já estamos saindo!|わかった、出ていくから！
flee2|Help! Somebody call the police!|Socorro! Chamem a polícia!|助けて！誰か警察を！
hotelHelp|At the reception of a resort, F opens the rooms: standard, suite or penthouse, from 1 to 14 nights, paid in advance. A blue light marks the door of your room, green is free and red is occupied. Press F next to the guests and the staff to talk. If you go into an occupied room, the guests complain and call the police after a few seconds, and that adds $400 to your bill. You can throw them out with F or with a weapon in hand, and stay there until the police arrive.|Na recepção de um resort, o F abre os quartos: padrão, suíte ou cobertura, de 1 a 14 diárias, pagas na hora. A luz azul marca a porta do seu quarto, a verde é de quarto livre e a vermelha é de ocupado. Aperte F perto dos hóspedes e dos funcionários para conversar. Se você entrar num quarto ocupado, os hóspedes reclamam e chamam a polícia depois de alguns segundos, e isso soma $400 à sua conta. Dá para expulsá-los com F ou com uma arma na mão, e ficar lá dentro até a polícia chegar.|リゾートのフロントでFを押すと、スタンダード、スイート、ペントハウスを1〜14泊、前払いで予約できます。ドアのランプは自分の部屋が青、空室が緑、使用中が赤です。宿泊客やスタッフのそばでFを押すと話せます。使用中の部屋に入ると、宿泊客が抗議し、数秒後に警察を呼び、請求に$400が加わります。Fまたは武器を持つことで追い出し、警察が来るまで部屋にいられます。
sandBoard|The wheels are stuck in the sand · 0 puts the skateboard away|As rodinhas travaram na areia · 0 guarda o skate|車輪が砂にはまりました · 0でスケートボードをしまう
sandSkates|The wheels are stuck in the sand · 0 puts the skates away|As rodinhas travaram na areia · 0 guarda os patins|車輪が砂にはまりました · 0でスケートをしまう
sandCar|Soft sand · the car loses speed|Areia fofa · o carro perde velocidade|柔らかい砂 · スピードが落ちます
seaHelp|You can walk into the sea from any beach. The water gets deeper little by little, it slows you down and from the chest on you float with your head out of it. Skateboards and inline skates get stuck in the sand: put them away and walk. Cars lose a lot of speed on it, sports cars most of all. Only the Pajero, the Jeep and the Hilux keep good traction. You can also jump off the pier. The pools behind the villas of Sora and Laguna are for a swim as well: walk over the edge to get in and out. The beach houses are open: F opens their doors, and they have a living room, kitchen, bathroom, bedroom and a terrace with a view of the sea, where you can sit and lie down.|Dá para entrar no mar em qualquer praia. A água vai ficando funda aos poucos, segura o passo, e do peito para cima você boia com a cabeça de fora. Skate e patins travam na areia: guarde e siga a pé. Os carros perdem bastante velocidade nela, e os esportivos mais ainda. Só o Pajero, o Jeep e a Hilux mantêm boa tração. Do píer também dá para pular na água. Nas piscinas das casas de Sora e Laguna também dá para entrar: é só andar por cima da borda, para entrar e para sair. As casas de praia podem ser visitadas: o F abre as portas, e lá há sala, cozinha, banheiro, quarto e uma varanda com vista para o mar, onde dá para sentar e deitar.|どのビーチからでも海に入れます。少しずつ深くなり、歩みが遅くなって、胸の深さからは頭を出して浮きます。スケートボードとインラインスケートは砂にはまるので、しまって歩きましょう。車は砂の上で大きく減速し、スポーツカーは特に遅くなります。パジェロ、ジープ、ハイラックスだけはしっかり走れます。桟橋から海へ飛び込むこともできます。ソラとラグーナの邸宅のプールにも、縁を歩いて越えるだけで出入りできます。ビーチハウスにも入れます。Fでドアを開けると、リビング、キッチン、バスルーム、寝室、海の見えるテラスがあり、座ったり横になったりできます。
manorHelp|The villas of Sora and Laguna are open too. F opens the front door, the glass doors to the veranda and the balcony, the doors inside and the windows. There is an entrance hall with stairs, a living room with a fireplace and a pool table, a kitchen, a dining room, an office, a gym, bathrooms and, on the upper floor, three bedrooms, a closet and a lounge. You can sit and lie down on the furniture, also outside, and jump off the balcony. If you buy one, the fridge and the colours are yours.|As casas de luxo de Sora e Laguna também estão abertas. F abre a porta da frente, as portas de vidro da varanda de baixo e da de cima, as portas de dentro e as janelas. Há uma entrada com escada, sala de estar com lareira e mesa de bilhar, cozinha, sala de jantar, escritório, academia, banheiros e, no andar de cima, três quartos, closet e sala íntima. Dá para sentar e deitar nos móveis, também do lado de fora, e pular da varanda. Se você comprar uma, a geladeira e as cores são suas.|ソラとラグーナの邸宅にも入れます。Fで玄関、テラスとバルコニーのガラス戸、室内のドア、窓を開けられます。階段のある玄関ホール、暖炉とビリヤード台のあるリビング、キッチン、ダイニング、書斎、ジム、バスルーム、2階には寝室3部屋とクローゼット、ラウンジがあります。屋外も含めて家具に座ったり寝転んだりでき、バルコニーから飛び降りることもできます。購入すると、冷蔵庫と内装の色はあなたのものです。
trailerHelp|The trailers of Porto, Nori, Delta and Nova stand on a concrete base with wheels, blocks and a tow bar. Go up the steps and press F at the door. Inside there is a bedroom, a bathroom, a kitchen, a table with benches and a living room, and the windows show the street outside. F also opens the doors inside, and you can sit and lie down on the furniture.|Os trailers de Porto, Nori, Delta e Nova ficam sobre uma base de concreto, com rodas, calços e engate. Suba a escadinha e aperte F na porta. Dentro há quarto, banheiro, cozinha, mesa com bancos e sala, e as janelas mostram a rua lá fora. F também abre as portas de dentro, e dá para sentar e deitar nos móveis.|ポルト、ノリ、デルタ、ノヴァのトレーラーハウスは、車輪と支え、けん引部の付いた状態でコンクリートの土台に載っています。階段を上がり、ドアの前でFを押すと入れます。寝室、バスルーム、キッチン、ベンチ付きのテーブル、リビングがあり、窓からは外の通りが見えます。Fで室内のドアも開けられ、家具に座ったり寝転んだりできます。
resortHelp|Seafront Avenue runs along the whole beach, with a promenade beside the sand. Two roads lead to it from the regional ring. There are two luxury resorts: Costa Dourada at the beach and Rio Sereno at the river. Open City life (, key) and choose Resorts to locate them. Go in, take the elevator and walk into any suite, out to its balcony. Each block has its own elevator, and on floors 2 to 4 the corridors lead from one block to the next. The pools can be entered on foot. At the Rio Sereno marina you can rent a speedboat or a jet ski, and the roofs can be climbed by the ladders at the back.|A Avenida Beira-Mar percorre a praia inteira, com um calçadão ao lado da areia. Duas ruas levam até ela a partir da estrada circular. São dois resorts de luxo: o Costa Dourada, na praia, e o Rio Sereno, no rio. Abra Vida na cidade (tecla ,) e escolha Resorts para localizar cada um. Entre, chame o elevador e ande por qualquer suíte, até a varanda. Cada bloco tem o seu elevador, e nos andares 2 a 4 os corredores passam de um bloco para o outro. Dá para entrar nas piscinas a pé. Na Marina Rio Sereno você aluga lancha ou jet ski, e as escadas dos fundos levam ao telhado.|海岸通りは砂浜の端から端まで続き、砂浜側には遊歩道があります。環状道路から2本の道が通じています。高級リゾートは2つ、海辺の「コスタ・ドウラーダ」と川辺の「リオ・セレーノ」です。「街の暮らし」（「,」キー）の「リゾートホテル」から地図で場所を確認できます。中に入ってエレベーターに乗り、好きな客室からバルコニーまで歩けます。棟ごとにエレベーターがあり、2階から4階までは廊下で隣の棟へ歩いて行けます。プールには歩いて入れます。リオ・セレーノのマリーナではスピードボートや水上バイクを借りられ、建物裏のはしごで屋上にも登れます。
skiHelp|At YUKI, follow the red lifts on the map. Stop at either end and press F to borrow skis or a snowboard. Board at the bottom. At the summit, choose a direction and push off with W. Steer with A/D and brake with S or Space. The green trails lead to the valley lift and the blue one returns to the airfield. Stop and press 0 to take off your gear.|No YUKI, siga os teleféricos em vermelho no mapa. Pare em uma das extremidades e use F para pegar esquis ou snowboard. Embarque na base. No topo, escolha a direção e dê impulso com W. Vire com A/D e freie com S ou Espaço. As pistas verdes levam ao teleférico do vale e a azul volta ao aeródromo. Pare e use 0 para tirar o equipamento.|YUKI の赤い線はリフトです。山麓と山頂の乗り場で止まり、F でスキーかスノーボードを借ります。山麓からリフトに乗り、山頂でコースの方向を選んで W で滑り出します。A/D で曲がり、S またはスペースでブレーキ。緑の2コースは谷のリフトへ、青のコースは飛行場に戻ります。停止して 0 で装備を外します。
skatingHelp|Your inline skates are always in your backpack. On foot, use 1 for skates or 2 for a skateboard. While skating, use 1 for normal speed, 2 for double speed and 0 to put your gear away. Push with W, turn with A/D, hold Shift for speed, brake with S and jump with Space. Use F to pick up a board in your entrance hall or at a purple dot on the map. If you steal one from a skater, ride beyond the 100 m circle before the owner catches you.|Os patins ficam sempre na mochila. A pé, use 1 para patins ou 2 para skate. Com o equipamento em uso, 1 seleciona a velocidade normal, 2 dobra a velocidade e 0 guarda o equipamento. W dá impulso, A/D viram, Shift aumenta a velocidade, S freia e Espaço pula. Use F para pegar um skate no hall de casa ou nos pontos roxos do mapa. Se roubar de um skatista, saia do círculo de 100 m antes que ele alcance você.|インラインスケートはいつもリュックに入っています。徒歩のときは1でインラインスケート、2でスケートボードを装備します。装備中は1で通常速度、2で2倍速に切り替え、0でしまいます。Wで加速、A/Dで旋回、Shiftでスピードアップ、Sでブレーキ、スペースでジャンプ。自宅の玄関や地図の紫の点でFを押すとボードを拾えます。スケーターから奪った場合は、追いつかれる前に半径100 mの円の外へ逃げましょう。
drone|Drone|Drone|ドローン
carRental|Car rental|Locadora|レンタカー
rentCar|Rent a car|Alugar carro|車を借りる
rentalCar|Rental car|Carro alugado|レンタカー
carRented|Pick up the blue car|Retire o carro azul|青い車に乗ってください
returnCar|Return car|Devolver carro|車を返却
carReturned|Car returned|Carro devolvido|車を返却しました
rentalExchange|Renting another car automatically returns your previous rental.|Ao alugar outro carro, o anterior é devolvido automaticamente.|新たに車を借りると、前のレンタカーは自動で返却されます。
rentalOccupied|Wait for everyone to leave the previous rental.|Aguarde todos saírem do carro alugado anterior.|前のレンタカーから全員が降りるまでお待ちください。
alreadyRented|You already have a rental car|Você já tem um carro alugado|すでに車を借りています
stopover|Stopover|Fazer escala|途中降機
visited|Aircraft parked in V1|Aeronave estacionada em V1|V1に駐機しました
rentalHelp|Use M → R to find a rental desk at any airfield or either Central branch. Pay at the desk and walk to the blue car. Press F to get in. To return it, stop in a blue bay at any branch and press F after passengers exit.|Use M → R para achar um balcão em qualquer aeródromo ou nas duas locadoras de Central. Pague no balcão, vá até o carro azul e entre com F. Para devolver, pare em uma vaga azul de qualquer unidade, espere os passageiros saírem e use F.|M → Rで各飛行場またはセントラルの2店舗を検索できます。窓口で支払い、青い車まで歩いてFで乗ります。返却はどの店舗でも可能です。青い枠に停車し、同乗者が降りてからFを押します。
airfield|Airfield|Aeródromo|飛行場
airRent|Rent and fly|Alugar para pilotar|機体を借りて操縦
airPassenger|Passenger flight|Voo com piloto|パイロット付きフライト
airWaiting|Waiting for takeoff|Aguardando decolagem|離陸待ち
airTaxi|Taxiing to the terminal|Indo ao terminal|ターミナルへ移動中
buyTicket|Buy a plane ticket|Comprar passagem aérea|航空券を購入
ticketHelp|Choose a destination to pay and board. The pilot drops you off at the terminal and flies back to the departure airfield.|Escolha o destino para pagar e embarcar. O piloto deixa você no terminal e volta ao aeródromo de origem.|行き先を選ぶと支払いと搭乗が完了します。到着後はターミナルで降り、飛行機は出発地に戻ります。
ticketBought|Ticket purchased|Passagem comprada|航空券を購入しました
airArrived|Arrived at the terminal|Chegada ao terminal|ターミナルに到着しました
plane|Plane · 2 passengers|Avião · 2 passageiros|小型機・同乗者2名
trike|Tandem trike|Trike duplo|二人乗りトライク
airOffer|At another airfield, stop in V1 and press F for a stopover. Press F again by the aircraft to resume. Walk to the marked aircraft and press F to board. Stop in the same yellow bay and press F to return it.|Em outro aeródromo, pare em V1 e use F para fazer escala. Volte à aeronave e use F para continuar. Vá até a aeronave marcada e use F para embarcar. Para devolver, pare na mesma vaga amarela e use F.|別の飛行場ではV1に停止し、Fで途中降機できます。機体に戻りFで再搭乗します。印のある機体まで歩き、Fで搭乗します。元の黄色い駐機枠に停止し、Fで返却します。
airHelp|Map → Search all addresses → Airfield. Pay at the office with F. Other players can board with G while the pilot is parked. W/S control power, A/D steer or bank. Hold W and E to take off. Release E to level off. Use Q to descend. Approach towards the apron at the indicated speed, wings level. Ease off Q before touchdown. Brake with Space or S. Crashes send everyone aboard to hospital.|Mapa → Buscar todos os endereços → Aeródromo. Pague com F no escritório. Outros jogadores embarcam com G com o piloto parado na vaga. W/S ajustam a potência e A/D viram ou inclinam as asas. Segure W e E para decolar. Solte E para nivelar. Desça com Q. Aproxime-se em direção ao pátio na velocidade indicada, com as asas niveladas. Solte Q pouco antes de tocar a pista. Freie com Espaço ou S. Em caso de acidente, todos a bordo vão para o hospital.|地図→すべての住所を検索→飛行場。事務所でFを押して支払います。操縦者が駐機中は他のプレイヤーもGで搭乗できます。W/Sで出力、A/Dで旋回。WとEを押し続けて離陸し、Eを離すと水平飛行になります。Qで降下します。駐機場に向かって表示速度で翼を水平にして進入し、接地直前にQを離します。スペースかSでブレーキ。事故が起きると全員が病院に運ばれます。
boardAircraft|Board aircraft|Embarcar|搭乗する
flightSeat|Fly as passenger|Voar de carona|同乗する
returnAircraft|Return aircraft|Devolver aeronave|機体を返却
returned|Aircraft returned|Aeronave devolvida|返却しました
stand|Return bay|Vaga de devolução|返却場所
takeoff|Takeoff|Decolagem|離陸
approachSpeed|Landing speed|Vel. de pouso|着陸速度
stall|Stall · add power|Estol · acelere|失速・出力を上げてください
airCrash|Aircraft accident|Acidente aéreo|航空事故
airBrake|Brake|Frear|ブレーキ
airPilot|Autopilot|Piloto automático|自動操縦
airArmed|AP ready|AP pronto|AP待機
airCeiling|Altitude limit|Teto de voo|上限高度
airHold|Autopilot on|Piloto automático ligado|自動操縦オン
airHome|Return home|Retornar para casa|出発地に戻る
airReturning|Returning home|Voltando para casa|帰投中
airLanding|Automatic landing|Pouso automático|自動着陸中
airBraking|Braking|Freando|制動中
airHomeControl|Returning to the original airfield. Steer or press Space to take over. Apply switches to altitude and speed hold.|Voltando ao aeródromo de origem. Vire ou use Espaço para assumir o controle. Aplicar muda para o controle de altura e velocidade.|出発した飛行場に戻ります。旋回操作またはスペースで手動に戻ります。「適用」で高度・速度の維持に切り替わります。
airManual|Manual flight|Voo manual|手動操縦
airOff|AP off|Desligar AP|AP解除
airUpdate|Apply|Aplicar|適用
airEnable|Enable|Ativar|有効にする
airStart|Take off with W + E. The autopilot takes over after liftoff. Steer with A/D.|Decole com W + E. O piloto automático assume após sair do chão. Vire com A/D.|WとEで離陸すると自動操縦が始まります。旋回はA/Dです。
airSteer|Steer with A/D. Space, W/S or E/Q returns control to you.|Vire com A/D. Use Espaço, W/S ou E/Q para voltar ao voo manual.|A/Dで旋回。スペース、W/S、E/Qのいずれかで手動に戻ります。
airPilotHelp|Plane and trike · Press P to set height above ground and speed. Take off with W + E and steer with A/D. In flight, press P and select Return home to fly back, land and brake at the original airfield. Steer or press Space to cancel the return. The autopilot follows terrain within climb limits and a 550 m altitude ceiling. Watch for obstacles and steep terrain.|Avião e trike · Use P para definir altura sobre o solo e velocidade. Decole com W + E e vire com A/D. Em voo, use P e escolha Retornar para casa para voltar, pousar e frear no aeródromo de origem. Vire ou use Espaço para cancelar o retorno. O piloto automático acompanha o relevo dentro dos limites de subida e do teto de 550 m de altitude. Fique atento a obstáculos e encostas íngremes.|飛行機とトライクではPで対地高度と速度を設定します。WとEで離陸し、A/Dで旋回します。飛行中にPで「出発地に戻る」を選ぶと、元の飛行場まで飛行し、自動で着陸・停止します。旋回操作またはスペースで帰投を解除できます。上昇性能と高度550 mの上限の範囲で地形に追従します。障害物や急斜面に注意してください。
airControls|Aircraft controls|Controles da aeronave|航空機の操作
flightBlocked|Move to an open area to launch.|Vá para um local aberto para decolar.|開けた場所で離陸してください。
flight|Flight controls|Controles do drone|ドローンの操作
ascend|Ascend (E)|Subir (E)|上昇（E）
descend|Descend (Q)|Descer (Q)|下降（Q）
level|Reset camera (N)|Recentralizar câmera (N)|視点を戻す（N）
precision|1 · Precision flight · 36 km/h|1 · Voo de precisão · 36 km/h|1 · 低速飛行 · 36 km/h
cruise|2 · Fast flight · 115 km/h|2 · Voo rápido · 115 km/h|2 · 高速飛行 · 115 km/h
altitude|Height above ground|Altura sobre o solo|地上からの高さ
airspeed|Horizontal speed|Velocidade horizontal|水平速度
flightHelp|Drone · B to launch, E to climb, Q to descend. Choose 1 for precision or 2 for speed. Drag to turn and tilt the camera. C switches between chase and onboard views. N resets the angle. H recalls the drone.|Drone · B para decolar, E para subir e Q para descer. Use 1 para manobras precisas e 2 para voar rápido. Arraste para virar e inclinar a câmera. C alterna entre a vista externa e a câmera a bordo. N recentraliza a visão. H recolhe o drone.|ドローン · Bで離陸、Eで上昇、Qで下降。1で低速、2で高速に切り替えます。ドラッグで旋回と視点の上下、Cで追従視点と機体カメラの切り替え、Nで視点を戻し、Hで回収します。
missions|Missions|Missões|ミッション
missionHelp|Open Missions with the . key. Select a job to review the route and pay, then accept. Follow the GPS and press F at each stop. You can cancel from Missions. Only completed missions start the real-time wait, even when the game is closed.|Use a tecla . para abrir Missões. Escolha uma missão para ver o trajeto e o pagamento antes de aceitar. Siga o GPS e use F em cada parada. Para cancelar, volte a Missões. A espera só começa quando você conclui a missão e continua com o jogo fechado.|「.」キーでミッションを開き、経路と報酬を確認してから受注します。GPSに従い、各地点でFを押してください。中止はミッション画面から行えます。待ち時間はクリアした時点から始まり、ゲームを閉じている間も進みます。
missionHaul|Freight run|Frete de caminhão|トラック輸送
missionTarget|Target at the villa|Alvo na mansão|邸宅の標的
missionTheft|Steal a Tesla Model 3|Roubo de Tesla Model 3|テスラ モデル3の窃盗
missionTransfer|Authorized SUV delivery|Entrega autorizada de SUV|SUVの正規回送
missionAirlift|Air mail|Correio aéreo|航空郵便
collectTruck|Pick up the truck|Retire o caminhão|トラックに乗る
loadGoods|Load supplies|Carregar mercadorias|商品を積む
leaveTruck|Hand over the loaded truck|Entregar o caminhão com a carga|荷物ごとトラックを引き渡す
shootTarget|Shoot the target in red|Elimine o alvo de vermelho a tiros|赤い服の標的を銃で倒す
stealModel|Steal the marked Tesla Model 3|Roube o Tesla Model 3 marcado|指定のテスラ モデル3を盗む
leaveCar|Hand over the car|Entregar o carro|車を引き渡す
collectSUV|Pick up the customer's SUV|Retire o SUV do cliente|依頼主のSUVに乗る
collectPlane|Board the mail plane|Embarcar no avião postal|郵便機に乗る
loadMail|Load mail|Carregar malotes|郵便物を積む
unloadMail|Deliver mail|Entregar malotes|郵便物を届ける
resumeFlight|Prepare for takeoff|Preparar decolagem|離陸準備
mailLoaded|Mail on board|Malotes a bordo|郵便物の積み込み完了
mailDelivered|Mail delivered. Return the plane.|Malotes entregues. Devolva o avião.|配達完了。機体を返却してください。
goodsLoaded|Truck loaded|Caminhão carregado|積み込み完了
missionStarted|Mission accepted|Missão aceita|受注しました
missionDone|Mission complete|Missão concluída|ミッション完了
missionFailed|Mission failed|Missão falhou|ミッション失敗
missionBusy|Finish or cancel your current job or offer first.|Conclua ou cancele o trabalho ou a oferta atual.|進行中の仕事や取引を完了または中止してください。
missionWait|Available in|Disponível em|再受注まで
missionDelay|Wait after completion|Intervalo após a conclusão|クリア後の待ち時間
missionAccept|Accept mission|Aceitar missão|受注する
missionCancel|Cancel mission|Cancelar missão|ミッションを中止
missionList|All missions|Todas as missões|一覧に戻る
missionResume|Resume mission GPS|Retomar GPS da missão|ミッションのGPSに戻す
needFirearm|Requires a firearm · Central from $400|Exige arma de fogo · Central a partir de $400|銃が必要です · Centralで$400から
planeBusy|Plane unavailable in Mira|Avião indisponível em Mira|Miraの飛行機は使用中です
actions|Actions|Ações|行動
language|Language|Idioma|言語
theme|Change theme|Trocar tema|テーマを切り替える
chat|Chat|Chat|チャット
closeMenu|Close menu|Fechar menu|メニューを閉じる
onFootOnly|Get back on foot to use your gear.|Volte a andar a pé para usar o equipamento.|徒歩に戻ると装備を使えます。
menuHelp|Press I for Backpack or O for Actions. Each panel stays open as you play. Press the same key or button again to close it. In Backpack, P opens your clothes, 3 toggles skates, 4 toggles the skateboard and 5 leaves or returns it. Use the keys shown next to the options. While a dialog is open, only its shortcuts are active. Esc closes it.|Use I para a Mochila e O para Ações. Cada painel fica aberto enquanto você joga. Para fechar, pressione a mesma tecla ou toque no botão de novo. Na Mochila, P abre as suas roupas, 3 equipa ou guarda os patins, 4 faz o mesmo com o skate e 5 deixa ou devolve o skate. Use as teclas indicadas junto às opções. Com uma janela aberta, só os atalhos dela funcionam. Esc fecha a janela.|Iでリュック、Oで行動パネルを開きます。プレイ中も開いたままになり、同じキーかボタンをもう一度押すと閉じます。リュックではPで服を選び、3でインラインスケート、4でスケートボードを装備または収納し、5でボードを置くか返します。各項目に表示されたキーで選択できます。ダイアログが開いている間はその中のキーだけが有効です。Escで閉じます。
rooms|Rooms|Salas|ルーム
help|Help|Ajuda|ヘルプ
config|Settings|Configurações|設定
laneAssist|Lane assist|Assistente de faixa|車線維持アシスト
laneShort|Lane|Faixa|車線
laneOn|on|ligado|オン
laneOff|off|desligado|オフ
laneHelp|Every car, van, bus and truck has lane assist. Press 3, or the Lane button, to turn it on or off; the button stays green while it is on, and the choice is remembered. The pedals are always yours: the car holds its lane and takes the bends at whatever speed you go, even flat out, and never slows down by itself. Steer into a bend and it follows the bend without leaving the lane. At a crossing, or where a side street begins, press the side you want when you get there: the car turns and straightens up in the next street. On the rings, hold the key towards a ramp to take it. Steer firmly on a straight to change lane; a short touch only corrects. Above 120 km/h it also steers around slower vehicles and comes back to your lane. On a straight street below that speed, holding the key gives you the wheel. It lets go below 8 km/h, in reverse, in a slide and off the road. It doesn't see traffic lights or people on foot, and where a street ends in another the choice is yours.|Todo carro, van, ônibus e caminhão tem assistente de faixa. Pressione 3, ou o botão Faixa, para ligar ou desligar; o botão fica verde enquanto está ligado, e a escolha fica guardada. Os pedais são sempre seus: o carro segura a faixa e faz as curvas na velocidade em que você estiver, mesmo no máximo, e nunca reduz sozinho. Se você virar junto com a curva, ele acompanha a curva sem sair da faixa. No cruzamento, ou na entrada de uma rua lateral, aperte o lado que você quer ao chegar: o carro vira e se alinha na rua seguinte. Nos anéis, segure a tecla para o lado da rampa para sair por ela. Numa reta, vire com firmeza para trocar de faixa; um toque curto só corrige. Acima de 120 km/h ele também desvia dos veículos mais lentos e volta para a sua faixa. Numa rua reta, abaixo dessa velocidade, segurar a tecla deixa o volante com você. Ele solta o volante abaixo de 8 km/h, de ré, derrapando e fora da pista. Ele não vê semáforos nem pedestres, e onde a rua termina em outra a escolha é sua.|すべての乗用車、バン、バス、トラックに車線維持アシストがあります。3キーか「車線」ボタンで切り替えます。オンの間はボタンが緑になり、設定は保存されます。アクセルとブレーキは常にあなたの操作です。車は最高速度でも、そのままの速度で車線を保ってカーブを曲がり、自動で減速することはありません。カーブの方向にハンドルを切っても、車線を外れずにカーブに沿って走ります。交差点や脇道の入口では、着いたところで曲がりたい側を押すと、曲がって次の道でまっすぐに戻ります。環状線では、出口ランプの側を押し続けるとランプに入ります。直線でしっかり切ると車線を変え、短く押すと位置を直すだけです。時速120kmを超えると、遅い車をよけて元の車線に戻ります。それより遅いとき、まっすぐな道で押し続けると、ハンドルはあなたに戻ります。時速8km未満、後退中、横滑り中、道路の外では働きません。信号や歩行者は見えません。道が突き当たるところでは、あなたが曲がる方向を決めます。
radioSound|Turn the sound on|Ligar o som|サウンドをオンにする
radioDriver|The driver chooses the station.|Quem dirige escolhe a estação.|放送局は運転者が選びます。
radioLevel|Radio volume|Volume do rádio|ラジオの音量
radioHelp|In any car, press 4 or the Radio button at the top. The stations open below it while you keep driving: 1, 2 and 3 choose one and 0 turns the radio off. The volume there is only for the radio, and it is yours alone.|Em qualquer carro, pressione 4 ou o botão Rádio, lá em cima. As estações aparecem logo abaixo, sem parar o carro: 1, 2 e 3 escolhem uma, e 0 desliga o rádio. O volume que aparece ali é só do rádio e vale só para você.|どの車でも、4キーか上の「ラジオ」ボタンを押すと、走りながらその下に放送局が開きます。1、2、3で局を選び、0でラジオを切ります。そこにある音量はラジオだけのもので、自分にだけ効きます。
waiting_room|Loading the interior…|Carregando o interior…|室内を読み込み中…
waiting_cabin|Loading the cabin…|Carregando a cabine…|車内を読み込み中…
waiting_house|Loading the house…|Carregando a casa…|家を読み込み中…
waiting_street|Loading the street…|Carregando a rua…|街を読み込み中…
keyboardSteering|Keyboard steering|Direção no teclado|キーボード操舵
steerArcade|Arcade|Arcade|アーケード
steerSoft|Soft|Suave|穏やか
steerQuick|Quick|Ágil|クイック
steerSharp|Very quick|Muito ágil|超クイック
advancedGraphics|Advanced graphics|Gráficos avançados|詳細な画質設定
followPreset|Preset default|Padrão do perfil|プリセットに従う
renderScale|Resolution × preset|Resolução do perfil|解像度の倍率
shadowPixels|Shadow map|Mapa de sombras|シャドウマップ
reflectionPixels|Reflection map|Mapa de reflexos|反射マップ
contactSamples|Ambient occlusion · samples|Oclusão ambiente · amostras|環境遮蔽のサンプル数
bloomPower|Bloom intensity|Intensidade do brilho|ブルームの強さ
surfaceDetail|Surface relief|Relevo das superfícies|表面の凹凸
effectOff|Off|Desligado|オフ
effectOn|On|Ligado|オン
restoreGraphics|Reset advanced settings|Restaurar ajustes avançados|詳細設定をリセット
partnerName|{mate}|{mate}|{mate}
duoTitle|Ride with {mate}|Dupla com {mate}|{mate}とコンビ
duoAway|Lose the police|Fuja da polícia|警察から逃げて
duoLosing|losing the police|fugindo da polícia|警察から逃走中
duoParking|pulling over in|vai encostar em|停車まで
duoParked|All clear. The wheel is yours.|Tudo calmo. O volante é seu.|もう大丈夫。運転、代わるね。
duoCover|Cover me|Me dê cobertura|援護して
duoDrive|Drive to…|Dirija até…|運転をお願い
duoPin|Drive to my pin|Vá até minha marcação|ピンまで運転
duoDestination|{mate} drives to…|{mate} dirige até…|{mate}の行き先
duoFollow|Follow me|Me acompanhe|ついてきて
duoWait|Wait here|Espere aqui|ここで待って
duoBuild|Face and build|Rosto e físico|顔と体格
duoConvoy|Follow me by car|Me siga com o carro|車でついてきて
duoStay|Stay in the car|Fique no carro|車で待って
duoRear|Watch my back|Proteja a retaguarda|背後を守って
duoHunt|Let’s steal cars|Vamos roubar carros|車を盗もう
duoMore|More|Mais|その他
duoFetch|Bring all my cars here|Traga todos os meus carros|私の車を全部ここへ
duoFetchStop|Stop bringing the cars|Pare de trazer os carros|車の回収をやめて
valetGo|On it! I'll bring your cars here, one at a time.|Deixa comigo! Vou trazer seus carros para cá, um de cada vez.|任せて！車を1台ずつここまで運んでくるね。
valetTook|I've got the {car}. On my way! ({n}/{total})|Peguei o {car}. Estou indo! ({n}/{total})|{car}に乗ったよ。今から向かうね！（{n}/{total}）
valetParked|The {car} is parked near you. ({n}/{total})|O {car} está estacionado aí perto. ({n}/{total})|{car}を近くに停めたよ。（{n}/{total}）
valetLost|I couldn't bring this one: {car}. ({n}/{total})|Este não consegui trazer: {car}. ({n}/{total})|{car}は運べなかった。（{n}/{total}）
valetDone|All done! I brought every car: {n}.|Pronto! Trouxe todos os carros: {n}.|完了！全部で{n}台運んだよ。
valetSome|I brought {n} of {total} cars.|Trouxe {n} de {total} carros.|{total}台のうち{n}台を運んだよ。
valetNone|Sorry, I couldn't bring any of the cars.|Desculpa, não consegui trazer nenhum carro.|ごめん、1台も運べなかった。
valetNowhere|There is no car to bring here now.|Não há nenhum carro para trazer agora.|今ここへ運べる車はありません。
duoSettings|{mate}’s settings|Configs {mateOf}|{mate}の設定
duoGuide|Game guide|Guia do jogo|ゲームガイド
duoFight|Practice fighting|Treinar luta|格闘練習
duoTraining|Driving and cover|Treinar direção e cobertura|運転と援護の練習
drillGo-fight|Q punches, E kicks, X guards. No damage. Press ; then X to leave.|Q dá soco, E chuta e X defende. Sem dano. Para sair, use ; e depois X.|Qでパンチ、Eでキック、Xでガード。ダメージなし。終了は ; の後にX。
duoOrders|Green buttons are available now. Stop with {mate} aboard and choose Follow me by car to get out. {mate} follows even if you switch cars. You can also ask {mate} to wait in the car or guard your back on foot. For thefts, follow the GPS to the car, the buyer and the next target. Under More, {mate} can also bring the cars that are more than 200 m away to where you are, one at a time, while you do something else. The map shows where {mate} is. Stolen cars stay stolen, so the police may recognize them on the street. Choose Follow me to end an order.|Os botões verdes estão disponíveis. Pare com {mate} a bordo e escolha Me siga com o carro para sair. {mate} segue você mesmo se entrar em outro veículo. Você também pode pedir que {mate} espere no carro ou proteja sua retaguarda a pé. Nos roubos, o GPS indica o carro, o comprador e o próximo alvo. Em Mais, {mate} também traz os carros que estão a mais de 200 m até onde você está, um de cada vez, enquanto você faz outra coisa. O mapa mostra por onde {mate} anda. Carro roubado continua roubado, e a polícia pode reconhecê-lo na rua. Use Me acompanhe para encerrar a ordem.|緑のボタンは今使えます。{mate}と停車中に降りると、別の車に乗っても車で追ってきます。車で待たせることもできます。徒歩では背後から追う警官を警戒します。車を盗むときは高級車、売却先、次の車の順に案内します。「その他」では、200m以上離れた自分の車を1台ずつ今いる場所へ運んでもらうこともでき、その間は自由に行動できます。{mate}の居場所は地図に表示されます。盗んだ車は盗難車のままなので、路上では警察に気づかれることがあります。「ついてきて」で指示を解除します。
duoClothes|{mate}'s clothes|Roupas {mateOf}|{mate}の服
duoWaiting|I'll wait here. Call me with the ; key.|Espero aqui. Me chama com a tecla ;|ここで待つね。「;」キーで呼んで。
duoTogether|{mate} is with you.|{mate} está com você.|{mate}が同行中。
duoBack|Take the wheel|Retomar o volante|自分で運転
duoPeace|Hold fire|Pare de atirar|射撃をやめて
duoRisk|{mate} carries a pistol on foot. Shots attract police and may lead to fines.|A pé, {mate} usa a própria pistola. Disparos atraem a polícia e podem gerar multas.|徒歩では{mate}が自分のピストルを使います。発砲すると警察に追われ、罰金の対象になります。
duoNoCar|Get in a car first, at the wheel or as a passenger (G).|Entre em um carro primeiro, ao volante ou de carona (G).|先に車に乗ろう。運転席でも助手席（G）でも大丈夫。
duoNoModel|{mate} only drives cars, not buses, trucks, motorcycles or patrol cars.|{mate} só dirige carros. Ônibus, caminhões, motos e viaturas ficam de fora.|{mate}が運転できるのは乗用車だけ。バス、トラック、バイク、パトカーは対象外です。
duoNoSeat|The front seat has to be free.|O banco da frente precisa estar livre.|助手席が空いている必要があります。
duoNoWheel|This car has a driver or is not yours. Use a car of yours, or get in at the wheel.|Este carro tem motorista ou não é seu. Use um carro seu ou entre pelo volante.|この車には運転手がいるか、自分の車ではありません。自分の車を使うか、運転席に乗ろう。
duoNoRace|Not during a street race.|Indisponível durante os rachas.|ストリートレース中は利用できません。
duoNoRoad|This car cannot drive now.|Este carro não pode rodar agora.|この車は今走れません。
duoNotNow|Not right now. Try again in a moment.|Agora não dá. Tente de novo daqui a pouco.|今はできません。少し待ってからもう一度。
duoHelp|You drive and {mate} covers you in a chase. Or {mate} drives to a destination with you on the passenger seat, and G takes you out of the window with a weapon and back. Press 2 to speed up or 1 to slow down. In a chase, {mate} can lose the police and pull over afterwards. At the window: mouse or arrows aim, click or Space shoots, the right button aims closer and R reloads. C changes the view. H or WASD takes the wheel. The exercises leave your saved game alone.|Você dirige e {mate} dá cobertura nas perseguições. Ou {mate} dirige até o destino, com você no banco do passageiro, e G leva você para fora da janela com uma arma e traz de volta. Use 2 para pedir mais velocidade e 1 para voltar ao ritmo normal. Em uma perseguição, {mate} também pode despistar a polícia e encostar depois. Na janela: mouse ou setas miram, clique ou Espaço atira, o botão direito aproxima e R recarrega. C troca a visão. H ou WASD retoma o volante. Os treinos não mexem no seu jogo salvo.|自分が運転すれば追跡中に{mate}が援護。{mate}に運転を任せれば自分は助手席に座り、Gで武器を持って窓から乗り出し、もう一度Gで戻ります。2で急いでもらい、1でゆっくりした運転に戻します。追跡中は、行き先を決めずに警察から逃げてもらうこともでき、振り切ると停車します。窓ではマウスか矢印で照準、クリックかスペースで発砲、右ボタンで拡大、Rでリロード。Cで視点を切り替え、HかWASDで運転を交代。訓練はセーブデータに影響しません。
duoRide|I'll drive. G if you want to go out of the window.|Eu dirijo. Se quiser sair pela janela, é G.|運転は任せて。窓から乗り出すならGキー。
duoHurry|Hold on, I'll step on it! I still stop at red lights.|Pode deixar, vou acelerar! Mas paro no sinal vermelho.|了解、飛ばすよ！赤信号ではちゃんと止まるからね。
duoEasy|Alright, nice and easy.|Tá bom, vou com calma.|わかった、のんびり行くね。
duoFlatOut|I'm already going flat out!|Já estou no máximo!|もう全力だよ！
duoLean|Lean out of the window|Sair pela janela|窓から乗り出す
duoSit|Back to the seat|Voltar para o banco|座席に戻る
duoFaster|Drive faster|Vá mais rápido|もっと急いで
duoCalm|Drive calmly|Vá com calma|ゆっくり運転して
duoFasterKey|Faster 2|Mais rápido 2|急ぐ 2
duoCalmKey|Calmer 1|Mais calma 1|ゆっくり 1
duoSeated|Window G · Drive H|Janela G · Dirigir H|窓 G · 運転 H
duoReady|I'll drive. You've got the window!|Eu dirijo. A janela é sua!|運転は任せて！
duoGuard|Watch the road. I'll cover you if we're chased.|Olho na rua! Se vierem atrás, eu te cubro.|運転に集中して。追われたら援護するよ。
duoArrived|Here we are! Nice teamwork.|Chegamos! A gente faz uma boa dupla.|着いたよ。いいコンビだね！
duoEscaped|We lost them!|Despistamos eles!|振り切ったよ！
duoFlee|Hold on tight! I'll lose them.|Segura firme! Vou despistar eles.|つかまってて！振り切るから。
duoReload|Reloading! Keep us moving.|Recarregando! Não para o carro.|リロード中！止まらないで。
duoBump|Easy! I liked that paint job.|Calma! Eu gostava dessa pintura.|気をつけて！この塗装好きだったのに。
duoCovering|{mate} on cover|{mate} na cobertura|{mate}が援護
duoDriving|{mate} driving|{mate} ao volante|{mate}が運転中
duoRushing|{mate} driving fast|{mate} ao volante, com pressa|{mate}が急いで運転中
duoShooting|Fire · click or Space · Seat G · Drive H|Atirar · clique ou Espaço · Banco G · Dirigir H|発砲 クリック／Space · 座席 G · 運転 H
duoWheel|Drive|Dirigir|運転
duoTrust|Trust|Confiança|信頼
duoTrips|rides|viagens|回のドライブ
duoEscapes|escapes|fugas|回の逃走
duoTask|Complete routes of 100 m or more with {mate} driving or escape a pursuit together. Trust improves cover.|Complete rotas de pelo menos 100 m com {mate} ao volante ou escape de perseguições em dupla. A confiança melhora a cobertura.|{mate}の運転で100m以上の旅を完了するか、一緒に追跡を振り切ろう。信頼が高まると援護が上達します。
drills|Training with {mate}|Treinos com {mate}|{mate}と訓練
drill-guard|Training 1 · You drive, {mate} covers|Treino 1 · Você dirige, {mate} cobre|訓練1 · 自分が運転、{mate}が援護
drill-escape|Training 2 · {mate} drives, you shoot|Treino 2 · {mate} dirige, você atira|訓練2 · {mate}が運転、自分が射撃
drillGo-guard|Two patrol cars behind you. Drive! {mate} covers you. Your saved game is untouched.|Duas viaturas atrás de você. Dirija! {mate} te cobre. Seu jogo salvo não muda.|後ろにパトカー2台。運転して！{mate}が援護。セーブデータは変わりません。
drillGo-escape|Two patrol cars behind you. {mate} drives: aim and shoot. Your saved game is untouched.|Duas viaturas atrás de vocês. {mate} dirige: mire e atire. Seu jogo salvo não muda.|後ろにパトカー2台。運転は{mate}。狙って撃とう。セーブデータは変わりません。
drillEscaped|You got away!|Vocês escaparam!|逃げ切った！
drillCaught|The police got you.|A polícia pegou vocês.|警察に捕まった。
drillWreck|The car did not make it.|O carro não aguentou.|車が大破した。
drillTime|Four minutes are over.|Os quatro minutos acabaram.|4分経過。
drillTime-taken|Time|Tempo|タイム
drillShots|Hits|Acertos|命中
drillDamage|Damage|Dano|損傷
drillAgain|Again|Repetir|もう一度
drillLeave|Back to my game|Voltar ao meu jogo|自分のゲームに戻る
duoLevel1|Acquaintances|Conhecidos|顔見知り
duoLevel2|Friends|Amigos|友達
duoLevel3|Partners|Parceiros|相棒
duoLevel4|Close friends|Amigos de confiança|親友
duoLevel5|Partners in crime|Cúmplices|最高の相棒
quality|Graphics|Qualidade gráfica|画質
testGraphics|Test graphics|Testar gráficos|画質をテスト
testingGraphics|Testing the graphics…|Testando os gráficos…|画質をテスト中…
testedLevel|Recommended for this computer: {level}.|Recomendado para este computador: {level}.|このパソコンへのおすすめ：{level}。
testedFps|FPS expected in the busy streets: {list}.|FPS esperados nas ruas movimentadas: {list}.|にぎやかな通りでの予想FPS：{list}。
testStopped|The test did not finish. Try again.|O teste não terminou. Tente de novo.|テストを完了できませんでした。もう一度お試しください。
graphicsHelp|With Graphics on Automatic, the game takes a short test the first time it opens and picks the level that suits this computer. It tests again by itself when the computer or the size of the window changes a lot. To test whenever you like, open Settings (K) and press T, or the Test graphics button: it shows the FPS to expect at each level and the recommended one. Close other heavy programs first. While you play, Automatic still lowers the resolution if the picture becomes slow.|Com a Qualidade gráfica em Automática, o jogo faz um teste curto na primeira vez que abre e escolhe o nível adequado a este computador. Ele testa de novo sozinho quando o computador ou o tamanho da janela muda muito. Para testar quando quiser, abra as Configurações (K) e pressione T, ou o botão Testar gráficos: ele mostra os FPS esperados em cada nível e qual é o recomendado. Antes, feche outros programas pesados. Durante o jogo, a opção Automática continua reduzindo a resolução se a imagem ficar lenta.|画質を「自動」にすると、初めて開いたときに短いテストを行い、このパソコンに合うレベルを選びます。パソコンやウィンドウの大きさが大きく変わると、自動でもう一度テストします。いつでもテストするには、設定（K）を開いてTキーか「画質をテスト」ボタンを押します。各レベルの予想FPSとおすすめのレベルが表示されます。先に重いほかのプログラムを閉じてください。プレイ中も、表示が遅くなると「自動」は解像度を下げます。
auto|Automatic|Automática|自動
low|Low|Baixa|低
balanced|Balanced|Equilibrada|標準
high|High|Alta|高
ultra|Ultra|Ultra|最高
shadows|Dynamic shadows|Sombras dinâmicas|動的な影
bloom|Light bloom|Brilho das luzes|光のにじみ
fps|FPS and server latency|FPS e latência do servidor|FPS とサーバー遅延
showKeys|Show pressed keys|Mostrar teclas pressionadas|押しているキーを表示
spaceKey|Space|Espaço|スペース
latency|Server round-trip time|Latência de ida e volta ao servidor|サーバーとの往復時間
wet|Wet asphalt|Asfalto molhado|濡れた路面
wind|Vegetation motion|Vegetação em movimento|木の揺れ
sky|Moving clouds|Nuvens em movimento|雲の動き
animation|Character detail|Detalhe de animação|人物の動き
reflections|Reflections|Reflexos|反射
sound|Sound|Som|音声
steal|Steal vehicle|Roubar veículo|車両を盗む
open|Open door|Abrir porta|ドアを開ける
order|Talk to staff|Falar com atendente|店員と話す
delivery|Food delivery|Entrega de comida|料理の配達
orderText|Take lunch to Alto 48. Choose a loan vehicle. Fee $600.|Leve o almoço ao Alto 48. Escolha um veículo emprestado. Pagamento de $600.|アルト48に昼食を届けてください。貸出車両を選択。報酬 $600。
pickup|Collect your vehicle|Retire seu veículo|車両を受け取る
car|Car|Carro|車
moto|Motorcycle|Moto|バイク
motoHelp|On a motorcycle, start in gear 1 to keep both wheels down. To lift the front wheel, start from rest in gear 2 and hold the throttle. Releasing it lowers the wheel. The rear wheel lifts only if you start braking at 120 km/h or faster and hold the brake for more than a second.|Na moto, arranque na marcha 1 para manter as duas rodas no chão. Para empinar, saia do repouso na marcha 2 e mantenha o acelerador pressionado. Solte para baixar a roda dianteira. A roda traseira só levanta se você começar a frear a 120 km/h ou mais e segurar o freio por mais de um segundo.|バイクは1速で発進すると前輪が浮きません。停車中に2速で発進し、アクセルを押し続けると前輪が上がります。アクセルを離すと前輪が下ります。後輪が浮くのは、時速120 km以上でブレーキをかけ始め、1秒を超えて押し続けたときだけです。
bike|Bicycle|Bicicleta|自転車
enter|Get in|Entrar no veículo|乗る
bus|Bus|Ônibus|バス
busLine|Line|Linha|系統
busStop|Bus stop|Parada de ônibus|バス停
busRide|Ride as a passenger|Entrar como passageiro|乗客として乗る
busDrive|Steal the bus and work as a driver|Roubar o ônibus e trabalhar como motorista|バスを奪って運転手になる
busDriver|Bus driver|Motorista de ônibus|バス運転手
busPassenger|Passenger|Passageiro|乗客
nextStop|Next stop|Próxima parada|次の停留所
nextBus|Next bus|Próximo ônibus|次のバス
busRequested|Stop requested|Parada solicitada|降車ボタンを押しました
busPay|Driver pay per stop|Pagamento por parada atendida|停留所ごとの報酬
serveStop|Serve this stop|Atender parada|乗降扱い
stopPaid|Stop served|Parada atendida|乗降完了
busHelp|Line 105 runs between Desert Prison and Maré from 08:00 to 19:00 for passengers only. Find a bus stop on the map or outside your home in Nova. Press F near a bus, then 1 to ride or 2 to steal it and work as a driver. As a passenger, press F to get off while stopped or request the next stop on an NPC bus. As a driver, follow the GPS, brake at each marked stop and press F to get paid. Stealing a bus alerts the police.|A linha 105 liga o Presídio do Deserto à Maré das 8h às 19h e só permite viajar como passageiro. Procure uma parada no mapa ou na calçada perto de casa em Nova. Perto do ônibus, pressione F e escolha 1 para viajar ou 2 para roubar o ônibus e trabalhar como motorista. Como passageiro, use F para descer com o ônibus parado ou pedir para descer na próxima parada se um NPC estiver dirigindo. Como motorista, siga o GPS, freie na parada indicada e pressione F para receber. O roubo alerta a polícia.|105番バスは8時から19時まで砂漠刑務所とMaréを往復します。乗客としてのみ利用できます。地図やNovaの自宅近くの歩道でバス停を探します。バスの近くでFを押し、1で乗車、2でバスを奪って運転手になります。乗客は停車中にFで降車できます。NPCが運転するバスでは走行中にFを押すと次の停留所で降ります。運転手はGPSに従い、指定のバス停で停車してFを押すと報酬を受け取れます。バスを奪うと警察に通報されます。
ride|Ride as passenger|Entrar de carona|助手席に乗る
riding|Passenger|Carona|助手席
waitingDriver|Waiting for a driver|Aguardando motorista|運転手待ち
requestStop|Request a stop|Pedir para parar|停車を頼む
cancelStop|Cancel stop request|Cancelar pedido de parada|停車依頼を取り消す
stopRequested|Passenger requested a stop|Carona pediu para parar|同乗者が停車を希望しています
rideHelp|Press G or tap Ride as passenger near a stopped car. You can wait for a driver in an empty car. Press F to request a stop, then F again to get out when stopped. NPC drivers brake automatically. Use C to switch views.|Perto de um carro parado, pressione G ou toque em Entrar de carona. Se o carro estiver vazio, você pode esperar pelo motorista. Use F para pedir uma parada e F de novo para sair quando o carro parar. Motoristas NPCs freiam automaticamente. Use C para trocar de câmera.|停車中の車の近くで G キーまたは「助手席に乗る」をタップ。空車なら運転手を待てます。F キーで停車を頼み、停車後にもう一度 F で降ります。NPC は自動で停車します。C キーで視点を変更できます。
exit|Get out|Sair do veículo|降りる
finish|Complete job|Concluir trabalho|完了
recall|Recall drone|Recolher drone|ドローン回収
busy|Unavailable|Indisponível|利用できません
unsafe|Find a safe spot|Procure um lugar seguro|安全な場所へ
ok|Done|Pronto|完了
stop|Stop the vehicle first|Pare o veículo primeiro|停車してください
paid|Payment received|Pagamento recebido|入金完了
reset|Return home · abandon job|Voltar para casa e abandonar missão|仕事を中止して帰宅
returnHome|Return home|Voltar para casa|自宅に戻る
cancel|Abandon job or offer|Cancelar trabalho ou oferta|仕事や契約を中止
slow|1 · Low gear|1 · Marcha lenta|1 · 低速ギア
fast|2 · High gear|2 · Marcha rápida|2 · 高速ギア
cinema|Cinematic view|Câmera cinematográfica|シネマカメラ
home|My house|Minha casa|自宅
residence|House|Casa|住宅
enterBuilding|Enter building|Entrar|建物に入る
leaveBuilding|Go outside|Sair do prédio|外に出る
elevator|Elevator|Elevador|エレベーター
elevatorFloor|You are on floor|Você está no andar|現在の階
groundFloor|Ground|Térreo|1階
elevatorTo|Go to floor|Ir para o andar|行き先の階
buildingGarage|Garage|Garagem|駐車場
elevatorFull|The elevator is full. Wait a moment.|O elevador está cheio. Espere um pouco.|エレベーターは満員です。少しお待ちください。
place_compact|House|Casa|住宅
place_town|Townhouse|Sobrado|一戸建て
place_villa|Villa|Mansão|邸宅
place_trailer|Trailer|Trailer|トレーラーハウス
place_flats|Apartments|Apartamentos|集合住宅
place_office|Offices|Escritórios|オフィス
place_lobby|Residents' entrance|Portaria|マンション入口
place_depot|Stockroom|Depósito|倉庫
place_resort|Resort|Resort|リゾート
place_clinic|Hospital|Hospital|病院
place_precinct|Police station|Delegacia|警察署
place_terminal|Air terminal|Terminal aéreo|空港ターミナル
place_rental|Car rental|Locadora|レンタカー
place_racing|Race office|Escritório do autódromo|サーキット受付
place_cargo|Freight depot|Depósito de cargas|貨物倉庫
place_mechanic|Workshop|Oficina|整備工場
place_contraband|Black market|Loja clandestina|闇市場
buildingGuide|Press F at the entrance. Buildings of three floors or more have an elevator beside the stairs: walk in, or press F at its doors, and pick the floor. You can also type its number and press Enter. The stairs at the back go up from left to right and down from right to left. Press F at the ground-floor door to leave.|Use F para entrar. Prédios com três andares ou mais têm elevador ao lado da escada: entre na cabine, ou use F na frente das portas, e escolha o andar. Também dá para digitar o número e apertar Enter. A escada dos fundos sobe da esquerda para a direita e desce no sentido inverso. Para sair, use F na porta do térreo.|入口でFを押します。3階以上の建物には階段の横にエレベーターがあります。中に入るか扉の前でFを押し、行き先の階を選びます。階数を入力してEnterでも選べます。奥の階段は左から右へ歩いて上り、右から左へ下ります。1階の玄関でFを押すと外に出ます。
openDoor|Open door|Abrir porta|ドアを開ける
closeDoor|Close door|Fechar porta|ドアを閉める
openWindow|Open window|Abrir janela|窓を開ける
closeWindow|Close window|Fechar janela|窓を閉める
doorBlocked|Doorway blocked|Há alguém na passagem|出入り口に人がいます
balcony|Balcony|Varanda|バルコニー
beachHouse|Beach house|Casa de praia|ビーチハウス
bedroom|Bedroom|Quarto|寝室
veranda|Deck by the sea|Deque de frente para o mar|海辺のデッキ
porch|Front porch|Entrada da frente|玄関ポーチ
hall|Entrance hall|Entrada|玄関
livingRoom|Living room|Sala de estar|リビング
kitchen|Kitchen|Cozinha|キッチン
bathroom|Bathroom|Banheiro|バスルーム
stairs|Stairs|Escada|階段
landing|Upstairs hall|Corredor do andar superior|2階ホール
bedroomOne|Bedroom 1|Quarto 1|寝室1
bedroomTwo|Bedroom 2|Quarto 2|寝室2
bedroomThree|Bedroom 3|Quarto 3|寝室3
mainBedroom|Main bedroom|Suíte principal|主寝室
closet|Closet|Closet|ウォークインクローゼット
lounge|Upstairs lounge|Sala íntima|2階ラウンジ
homeOffice|Home office|Escritório|書斎
homeGym|Home gym|Academia|ホームジム
diningRoom|Dining room|Sala de jantar|ダイニング
villaHouse|Villa|Casa de luxo|邸宅
removePack|Take off backpack|Tirar mochila|リュックを下ろす
wearPack|Put on backpack|Colocar mochila|リュックを背負う
sit|Sit down|Sentar|座る
bathIn|Get in the water|Entrar na água|お湯に入る
bathOut|Get out of the water|Sair da água|お湯から出る
standUp|Stand up|Levantar|立ち上がる
wave|Wave|Acenar|手を振る
dance|Dance|Dançar|踊る
cheer|Celebrate|Comemorar|喜ぶ
jump|Jump|Pular|ジャンプ
punch|Punch|Soco|パンチ
kick|Kick|Chute|キック
guardUp|Guard|Defesa|ガード
butt|Weapon butt|Coronhada|銃で殴る
fightYou|You|Você|自分
fightRival|Rival|Rival|相手
fightCop|Officer|Policial|警官
fightOut|Out cold|Desmaiou|気絶
fainted|You fainted|Você desmaiou|気を失いました
callingPolice|Somebody is calling the police|Alguém está ligando para a polícia|誰かが警察に電話しています
witnessCalled|A witness called the police|Uma testemunha chamou a polícia|目撃者が警察に通報しました
wheelTip|Hold Shift or the right button to put the weapon out of the window|Segure Shift ou o botão direito para pôr a arma para fora da janela|Shiftか右ボタンを押し続けると、窓から銃を構えます
wheelHelp|At the wheel of a car, a pistol, a revolver or a machine gun can go out of the window. Hold the right button or Shift: the mouse or the arrows aim, a click or Space shoots, and WASD goes on driving. To the other side the arm goes across the cabin, unless somebody sits there. The faster you drive, the wider the shots go, as the sight shows. The wheel of the mouse changes the weapon and R reloads. The autopilot (P) and the lane assist (3) keep the car on the road while you aim. In the pocket a weapon is nobody's business. Once it is out during a chase, or after a shot, the officers shoot back from their cars: they damage yours and may hit you.|Ao volante de um carro, a pistola, o revólver e a metralhadora podem sair pela janela. Segure o botão direito ou Shift: o mouse ou as setas miram, um clique ou Espaço atira, e WASD continua dirigindo. Para o outro lado, o braço passa por dentro do carro, a não ser que haja alguém ali. Quanto mais rápido você dirige, mais os tiros se espalham, como a mira mostra. A roda do mouse troca de arma e R recarrega. O piloto automático (P) e o assistente de faixa (3) mantêm o carro na pista enquanto você mira. No bolso, a arma não incomoda ninguém. Com ela para fora numa perseguição, ou depois de um tiro, os policiais atiram de volta das viaturas: danificam o seu carro e podem acertar você.|車を運転しながら、ピストル、リボルバー、マシンガンを窓から撃てます。右ボタンかShiftを押し続けると構え、マウスか矢印キーで狙い、クリックかSpaceで発砲し、WASDでそのまま運転します。反対側へは車内を横切って撃ちますが、隣に人がいるとできません。速く走るほど弾は散り、照準の大きさでわかります。マウスホイールで武器を替え、Rでリロードします。狙っている間は、自動運転（P）と車線アシスト（3）が車を道路に保ちます。しまってある武器は問題になりません。追跡中に構えるか発砲すると、警官もパトカーから撃ち返し、車が傷み、あなたに当たることもあります。
fightHelp|On foot, Q or a click punches, E kicks and holding X puts your guard up. With a weapon in your hand, Q hits with its butt and a click still shoots. A guard keeps out blows from the front until it is worn out, and a kick wears it out faster than a punch. Most people run away, some hit back, and somebody may call the police: go up to whoever is on the phone and the call ends. Nobody dies of a fight. Whoever has no strength left faints for a few seconds, and so do you. One or two officers fight with their hands as well, and from three on they draw. Strength comes back when you are left alone. Every person you hit is an assault on the bill of the police station.|A pé, Q ou um clique dá soco, E dá chute e segurar X levanta a guarda. Com uma arma na mão, Q dá uma coronhada e o clique continua atirando. A guarda segura golpes que vêm da frente até se gastar, e um chute gasta mais do que um soco. A maioria das pessoas foge, algumas revidam e alguém pode ligar para a polícia: chegue perto de quem está no telefone e a ligação acaba. Ninguém morre em uma briga. Quem fica sem força desmaia por alguns segundos, e você também. Um ou dois policiais também brigam com as mãos, e a partir de três eles sacam a arma. A força volta quando deixam você em paz. Cada pessoa em quem você bate é uma agressão na conta da delegacia.|徒歩のとき、Qまたはクリックでパンチ、Eでキック、Xを押している間はガードします。武器を持っているときはQで銃床で殴り、クリックでは今までどおり撃ちます。ガードは正面からの攻撃を防ぎますが、使うほど弱くなり、キックはパンチより早く崩します。ほとんどの人は逃げ、反撃する人もいて、誰かが警察に電話することもあります。電話している人に近づくと通報は止まります。けんかで人が死ぬことはありません。力が尽きた人は数秒間気絶し、自分も同じです。警官も1人か2人なら素手で来て、3人からは銃を抜きます。攻撃されなければ力は戻ります。殴った相手の人数だけ、警察署の請求に暴行が加わります。
jumpHelp|Press Space to jump on foot, on a skateboard or on inline skates. You land on low things: benches, planters, tables, counters, low walls, yard fences, railings and the bonnet and roof of cars. Walk towards them and jump; from up there you can jump again or simply step off. On wheels you keep your speed in the air. People, motorcycles, trucks and buses cannot be climbed. With a weapon in your hand it also jumps, and only fires while you aim. On skis and in vehicles, it brakes.|Use Espaço para pular a pé, de skate ou de patins. Dá para subir em coisas baixas: bancos, floreiras, mesas, balcões, muretas, cercas de quintal, guarda-corpos e no capô e no teto dos carros. Ande até elas e pule; lá de cima, pule de novo ou apenas desça andando. Sobre rodas, você mantém a velocidade no ar. Não dá para subir em pessoas, motos, caminhões e ônibus. Com uma arma na mão também pula, e só atira enquanto você mira. No esqui e nos veículos, freia.|スペースで、徒歩、スケートボード、インラインスケートのときにジャンプします。ベンチ、プランター、テーブル、カウンター、低い壁、庭の柵、手すり、車のボンネットや屋根など、低いものに乗れます。近づいてジャンプし、上からもう一度ジャンプするか、そのまま歩いて降ります。車輪で滑っているときは空中でも速度を保ちます。人、バイク、トラック、バスには乗れません。武器を持っていてもジャンプでき、狙っている間だけスペースで発射します。スキーや乗り物ではブレーキです。
gestureHelp|On foot, press 5 to wave, 6 to dance and 7 to celebrate, or pick them in Actions. You can walk while waving. A dance goes on until you move. Drag the view to look around. In a room, everybody sees your gestures.|A pé, use 5 para acenar, 6 para dançar e 7 para comemorar, ou escolha em Ações. Dá para andar acenando. A dança continua até você se mover. Arraste a tela para olhar em volta. Nas salas, todos veem seus gestos.|徒歩のとき、5で手を振り、6で踊り、7で喜びを表します。「行動」からも選べます。手を振りながら歩けます。ダンスは動くまで続きます。画面をドラッグすると周りを見回せます。ルームでは全員にジェスチャーが見えます。
photo|Photo mode|Modo foto|フォトモード
photoFrame|Frame|Enquadrar|中央に写す
photoSave|Save photo|Salvar foto|写真を保存
photoClose|Leave|Sair|終了
photoZoom|Zoom|Zoom|ズーム
photoHint|WASD · move, 1 to 4 · go around, drag · look|WASD · mover, 1 a 4 · girar em volta, arraste · olhar|WASD · 移動、1〜4 · 周りを回る、ドラッグ · 向き
photoOrbit|Around the player|Em volta do personagem|キャラクターの周り
photoFront|Front|Frente|正面
photoSide|Side|Lado|横
photoBack|Back|Costas|背中
photoLeft|Left side|Lado esquerdo|左側
photoRight|Right side|Lado direito|右側
photoSaved|Photo saved in Downloads|Foto salva nos Downloads|写真をダウンロードに保存しました
photoFailed|The photo could not be saved|Não foi possível salvar a foto|写真を保存できませんでした
photoHelp|Press the [ key for photo mode, or pick it in Actions. The scene stops and the camera flies freely within 25 m of you: WASD to move, Q/E for height, Shift to go faster, drag or use the arrows to look, and the wheel or + and - to zoom. The bar at the bottom turns the camera around you, always pointed at you: drag it, press the names under it, or use 1 for the front, 2 for the right side, 3 for the back and 4 for the left. R points the camera at you, Enter saves the photo and Esc leaves. On touch, use the stick, drag to look and pinch to zoom. Start a gesture first to appear in the pose. In a room, the city goes on for everybody and you stay where you are.|Use a tecla [ para o modo foto, ou escolha em Ações. A cena para e a câmera voa livre a até 25 m de você: WASD move, Q/E muda a altura, Shift acelera, arraste ou use as setas para olhar, e a roda do mouse ou + e - dão zoom. A barra embaixo gira a câmera em volta de você, sempre apontada para você: arraste, toque nos nomes embaixo dela ou use 1 para a frente, 2 para o lado direito, 3 para as costas e 4 para o esquerdo. R aponta a câmera para você, Enter salva a foto e Esc sai. No toque, use o direcional, arraste para olhar e faça a pinça para dar zoom. Comece um gesto antes para sair na pose. Nas salas, a cidade continua para todos e você fica parado no lugar.|「[」キーでフォトモードになります。「行動」からも選べます。場面が止まり、あなたから25 m以内でカメラを自由に動かせます。WASDで移動、Q/Eで高さ、Shiftで加速、ドラッグか矢印キーで向き、ホイールか+と-でズーム。下のバーは、あなたに向けたままカメラを周りで回します。ドラッグするか、下の名前を押すか、1で正面、2で右側、3で背中、4で左側です。Rであなたにカメラを向け、Enterで写真を保存、Escで終了します。タッチではスティックで移動、ドラッグで向き、ピンチでズーム。先にジェスチャーを始めると、そのポーズで写ります。ルームでは街は止まらず、あなたはその場にとどまります。
replay|Replay|Replay|リプレイ
replayTime|Position in the recording|Posição na gravação|録画の再生位置
replaySpeed|Speed|Velocidade|再生速度
replayPlay|Play (Space)|Reproduzir (Espaço)|再生（スペース）
replayPause|Pause (Space)|Pausar (Espaço)|一時停止（スペース）
replayBack|Back 5 seconds (←)|Voltar 5 segundos (←)|5秒戻る（←）
replayOn|Forward 5 seconds (→)|Avançar 5 segundos (→)|5秒進む（→）
replayBefore|Previous moment (B)|Momento anterior (B)|前の見どころ（B）
replayAfter|Next moment (N)|Próximo momento (N)|次の見どころ（N）
replayFrom|Start of the clip (I)|Início do trecho (I)|切り取り開始（I）
replayTo|End of the clip (O)|Fim do trecho (O)|切り取り終了（O）
replaySave|Save|Salvar|保存
replayList|Replays|Replays|リプレイ
replayName|Name of the replay|Nome do replay|リプレイの名前
replaySaveInfo|{n} will be saved in this browser. Mark the start (I) and the end (O) on the bar to save only a part.|Serão salvos {n} neste navegador. Marque o início (I) e o fim (O) na barra para salvar só um trecho.|{n}をこのブラウザーに保存します。バーで開始（I）と終了（O）を決めると、一部だけを保存できます。
replaySaved|Replay saved|Replay salvo|リプレイを保存しました
replayRecent|Watch the last minutes|Assistir aos últimos minutos|直近のプレイを見る
replayKeep|Record gameplay|Gravar a partida|プレイを録画
replayMinutes|Last {n} minutes|Últimos {n} minutos|直近{n}分
replayOff|Off|Desligado|オフ
replaySavedList|Saved replays|Replays salvos|保存したリプレイ
replayNone|No saved replays yet.|Nenhum replay salvo ainda.|保存したリプレイはまだありません。
replayEmpty|Nothing recorded yet. Play for a few seconds first.|Ainda não há gravação. Jogue alguns segundos primeiro.|まだ録画がありません。少し遊んでから開いてください。
replayStopped|Recording is off. Choose how many minutes to keep.|A gravação está desligada. Escolha quantos minutos guardar.|録画はオフです。残す長さを選んでください。
replayImport|Import a file (JSON)|Importar um arquivo (JSON)|ファイルを読み込む（JSON）
replayImported|Replay imported|Replay importado|リプレイを読み込みました
replayInvalid|This file is not a replay of the game, or it is damaged.|Este arquivo não é um replay do jogo ou está danificado.|このファイルはゲームのリプレイではないか、壊れています。
replayFull|The replay could not be saved. The browser may be out of space.|Não foi possível salvar o replay. O navegador pode estar sem espaço.|リプレイを保存できませんでした。ブラウザーの空き容量が足りない可能性があります。
replayBroken|This replay cannot be shown|Não foi possível mostrar este replay|このリプレイは再生できません
replayRename|Rename|Renomear|名前を変更
replayExport|Export|Exportar|書き出す
replayDelete|Delete|Excluir|削除
replayDeleteSure|Delete for good?|Excluir de vez?|完全に削除？
replayFree|WASD · fly, Q/E · height, Shift · faster, drag · look, R · follow the player|WASD · voar, Q/E · altura, Shift · mais rápido, arraste · olhar, R · seguir o jogador|WASD · 移動、Q/E · 高さ、Shift · 高速、ドラッグ · 向き、R · プレイヤーを追う
angle-behind|Behind|Atrás|後ろ
angle-inside|Eye view|1ª pessoa|一人称
angle-front|Front|Frente|正面
angle-side|Side|Lado|横
angle-above|Above|De cima|上空
angle-street|Street|Da rua|沿道
angle-around|Around|Ao redor|周回
angle-free|Free|Livre|自由
replayHelp|The last 30 minutes are always recorded, as positions instead of video, so they take only a few megabytes. Press the ] key or pick Replay in Actions to watch them. Space plays and pauses, ← and → move 5 seconds (30 with Shift), ↑ and ↓ change the speed, and B and N go to crashes, shots and arrests, marked on the bar. Press C or 1 to 8 to change the camera, drag to turn it and use the wheel to get closer. In the free camera, fly with WASD and Q/E and press R to keep the player in view. Mark the start with I and the end with O, then save with Enter. L opens the saved replays, where you can rename, delete, export and import a JSON file. The [ key takes a photo of that moment. In solo the city waits. In a room it goes on. Settings changes the length or turns the recording off.|Os últimos 30 minutos ficam sempre gravados, como posições e não como vídeo, então ocupam poucos megabytes. Pressione a tecla ] ou escolha Replay em Ações para assistir. Espaço reproduz e pausa, ← e → andam 5 segundos (30 com Shift), ↑ e ↓ mudam a velocidade, e B e N vão para batidas, tiros e prisões, marcados na barra. Use C ou de 1 a 8 para trocar a câmera, arraste para girar e use a roda para aproximar. Na câmera livre, voe com WASD e Q/E e pressione R para manter o jogador na imagem. Marque o início com I e o fim com O e salve com Enter. L abre os replays salvos, onde dá para renomear, excluir, exportar e importar um arquivo JSON. A tecla [ tira uma foto daquele momento. No solo a cidade espera. Em uma sala ela continua. As Configurações mudam a duração ou desligam a gravação.|直近30分のプレイは常に録画されます。動画ではなく位置の記録なので、容量は数MBです。「]」キーまたは「アクション」の「リプレイ」で見られます。スペースで再生と一時停止、←と→で5秒（Shiftを押すと30秒）移動、↑と↓で速度を変更し、BとNでバーに印の付いた衝突、発砲、逮捕の場面へ移動します。Cまたは1〜8でカメラを切り替え、ドラッグで回転、ホイールで近づきます。自由カメラはWASDとQ/Eで飛び、Rでプレイヤーを追います。Iで開始、Oで終了を決め、Enterで保存します。Lで保存したリプレイを開き、名前の変更、削除、JSONファイルの書き出しと読み込みができます。「[」キーでその場面の写真を撮れます。ソロでは街が止まり、ルームでは進み続けます。録画の長さやオフは「設定」で選べます。
sleep|Lie down|Deitar|横になる
coverUp|Get under the quilt|Cobrir com o edredom|布団をかける
uncover|Push the quilt off|Tirar o edredom|布団をはぐ
wakeUp|Get up|Levantar|起き上がる
eat|Eat|Comer|食べる
fridgeTitle|Fridge|Geladeira|冷蔵庫
fridge|Open the fridge|Abrir a geladeira|冷蔵庫を開ける
sandwich|Eat a sandwich|Comer um sanduíche|サンドイッチを食べる
ateSandwich|You ate a sandwich. Health restored.|Você comeu um sanduíche e recuperou a vida.|サンドイッチを食べて体力が回復しました。
drinkBeer|Drink the beer|Beber a cerveja|ビールを飲む
fridgeBeer|Drink a beer|Beber uma cerveja|ビールを一杯飲む
carryBeer|Take a beer with you|Levar uma cerveja na mão|ビールを持っていく
putBeer|Put the beer down|Largar a cerveja|ビールを置く
beerInHand|Beer in hand. F or Actions to drink it up.|Cerveja na mão. F ou Ações para beber tudo.|ビールを手に取りました。Fか行動メニューで飲み干せます。
jumpOff|Jump off the balcony|Pular da varanda|バルコニーから飛び降りる
climbUp|Climb to the roof|Subir ao telhado|屋根に登る
climbDown|Climb down|Descer do telhado|下に降りる
liftUp|Elevator to the lookout|Elevador até o mirante|エレベーターで展望台へ
liftDown|Elevator to the shops|Elevador até o shopping|エレベーターで商業施設へ
mastUp|Climb to the tip|Subir até a ponta|先端まで登る
mastDown|Climb down|Descer a escada|はしごを降りる
skyMall|Mirante shopping centre|Shopping Mirante|ショッピングセンター「MIRANTE」
skyTip|Tip of the tower|Ponta da torre|塔の先端
slideDown|Slide down|Escorregar até o chão|滑り降りる
roofs|Every house, shop and building has a downpipe or a ladder outside, on one of its sides. Stand in front of it and press F to climb. W goes up, S goes down, Shift is faster, F slides down and Space lets go. On the roof you can walk, jump and shoot, and F at the same place takes you back down. A fall from a house hurts, and a higher one ends in the hospital. Officers climb after you, one at a time. The lookout tower by the river in Central has an elevator in its shopping centre, a ladder to its roof and another one to the tip.|Toda casa, loja e prédio tem uma calha ou escada do lado de fora, em uma das laterais. Fique de frente para ela e aperte F para subir. W sobe, S desce, Shift acelera, F escorrega até o chão e Espaço solta. No telhado você pode andar, pular e atirar, e F no mesmo lugar desce de volta. Cair de uma casa machuca, e de mais alto acaba no hospital. Os policiais sobem atrás de você, um de cada vez. A torre do mirante, na beira do rio no Central, tem elevador dentro do shopping, uma escada para o teto e outra até a ponta.|どの家や店、建物にも、側面のどこかに雨どいかはしごがあります。その前に立って F で登ります。W で上、S で下、Shift で速く、F で滑り降り、スペースで手を離します。屋根の上では歩く、跳ぶ、撃つことができ、同じ場所で F を押すと降ります。家から落ちるとけがをし、もっと高いと病院行きです。警官も一人ずつ登って追ってきます。Centralの川沿いの展望塔には、ショッピングセンター内のエレベーター、屋上へのはしご、先端へのはしごがあります。
ate|You ate an apple. Health restored.|Você comeu uma maçã e recuperou a vida.|リンゴを食べて体力が回復しました。
furnitureHelp|Press F by any bed to lie down, and by any sofa, chair, stool, lounger or bench to sit, indoors or outdoors, also in other people's homes. Press F again to get up. Shoes come off in bed, and G pulls the quilt over you or pushes it off. The doors between the rooms of homes, apartments and hotel suites, and the glass doors of the balconies, open and close with F. A closed door stops whoever comes and also bullets.|Aperte F junto a qualquer cama para deitar e junto a qualquer sofá, cadeira, banqueta, espreguiçadeira ou banco para sentar, em lugares fechados ou na rua, também na casa dos outros. Aperte F de novo para levantar. Na cama, o personagem tira os sapatos, e G serve para se cobrir com o edredom ou tirá-lo. As portas entre os cômodos das casas, dos apartamentos e das suítes de hotel, e as portas de vidro das varandas, abrem e fecham com F. Uma porta fechada barra quem vem e também as balas.|ベッドのそばでFを押すと横になり、ソファ、椅子、スツール、寝椅子、ベンチのそばでは座ります。屋内でも屋外でも、他の人の家でも同じです。もう一度Fで起き上がります。ベッドでは靴を脱ぎ、Gで布団をかけたり、はいだりできます。家、アパート、ホテルの客室の部屋のドアと、バルコニーのガラス戸はFで開け閉めできます。閉まったドアは人も弾も通しません。
homeGuide|At home, use I to take off your backpack or press F by the entry table. You put it back on when you leave. Press F by the sofa to sit, in the kitchen to eat or by a bed to sleep. Press F again to stand up or wake up. The fridge, at the end of the kitchen, has sandwiches and beer, to drink there or to carry around. Your weapons stay within reach (I), with or without the backpack. The stairs start behind the kitchen island.|Em casa, tire a mochila pelo menu I ou com F junto ao aparador da entrada. Ao sair, você a coloca de volta. Use F perto do sofá para sentar, na cozinha para comer ou junto à cama para dormir. Aperte F de novo para levantar ou acordar. A geladeira, no fundo da cozinha, tem sanduíche e cerveja, para beber ali ou levar na mão pela casa. Suas armas continuam no menu I, com ou sem a mochila. A escada começa atrás da ilha da cozinha.|自宅ではIのメニューか玄関の台のそばでFを押してリュックを下ろせます。外に出ると自動で背負います。ソファのそばでFを押すと座り、キッチンでは食事、ベッドのそばでは就寝します。もう一度Fを押すと立ち上がるか目を覚まします。キッチンの奥の冷蔵庫にはサンドイッチとビールがあり、ビールはその場で飲むことも、手に持って歩くこともできます。武器はリュックを下ろしていてもIのメニューから使えます。階段はキッチンの作業台の奥にあります。
houseGuide|Press F near a door to open or close it. Walk through the opening. Both upstairs bedrooms have sliding glass doors to the shared balcony. You can shoot from there, and jump down to the garden with F at the rail or with Space.|Use F perto da porta para abrir ou fechar e atravesse a pé. Os dois quartos no andar de cima dão acesso à mesma varanda pelas portas de vidro. De lá você pode atirar e também pular para o jardim, com F junto ao guarda-corpo ou com Espaço.|ドアの近くでFを押すと開閉できます。開けたら歩いて通りましょう。2階の両方の寝室からガラスの引き戸を通って共用バルコニーに出られます。そこから射撃でき、手すりのそばでFかスペースを押すと庭へ飛び降ります。
houseUpdate|Restart the server to enter houses in this room.|Reinicie o servidor para entrar nas casas desta sala.|このルームで家に入るにはサーバーを再起動してください。
park|Store in garage|Guardar na garagem|車庫に保管
parkHome|Park at home|Guardar na vaga de casa|自宅の駐車場に保管
shop|Purchases|Compras|購入
agency|Real estate office|Imobiliária|不動産屋
agencyClosed|Closed · The real estate office opens from 08:00 to 20:00|Fechado · A imobiliária abre das 8h às 20h|閉店中 · 不動産屋の営業時間 8:00～20:00
smallHouse|Small house|Casa simples|小さな家
estateToday|Homes on offer today|Vitrine de hoje|本日の物件
estateMine|My homes|Meus imóveis|自分の物件
estateAll|All|Todos|すべて
estateNova|House in Nova|Casa em Nova|ノヴァの家
estatePerDay|/day|/dia|/日
estateBuy|Buy|Comprar|購入
estateRent|Rent|Alugar|借りる
estateSell|Sell|Vender|売却
estateQuit|End the rental|Encerrar o aluguel|賃貸契約を終了
estateLive|Make this my home|Esta é a minha casa|ここを自宅にする
estateGps|Mark it on the GPS|Marcar no GPS|GPSで案内
estateMap|See it on the map|Ver no mapa|地図で見る
estateOutside|Outside|Por fora|外観
estateInside|Inside|Por dentro|室内
estateShort|# short|Faltam #|#不足
estateOwned|Your property|Imóvel seu|所有物件
estateLeased|Rented by you|Alugado por você|賃貸中
estateAddress|Address|Endereço|所在地
estateHeight|Floor|Andar|階
estateFloors|Floors|Andares|階数
estateExtras|Includes|Inclui|設備
estatePad|Parking space|Vaga na frente|駐車スペース
estateKerb|Parking on the street|Vaga na rua|路上の駐車スペース
estateForSale|For sale|Vende-se|売物件
estateCars|Your stored cars go there|Seus carros guardados vão para lá|保管中の車もそこへ移ります
estatePool|Pool|Piscina|プール
estatePrice|Price|Preço|価格
estateRentPrice|Rent|Aluguel|家賃
estateDue|Next rent in|Próximo aluguel em|次の家賃まで
estateOwed|Rent overdue|Aluguel atrasado|家賃の滞納額
estatePaid|You paid|Você pagou|購入額
estateSince|Days owned|Dias com você|所有日数
estateWorth|Worth today|Vale hoje|現在の価値
estateGain|Profit if you sell|Lucro se vender|売却益
estateLoss|Loss if you sell|Prejuízo se vender|売却損
estateRules|The homes change every day, and a day is 60 minutes of play. The lake mansions stay until somebody takes them. A home you buy gains 1% of its price per day, up to 50%. To see one first, mark it on the GPS and go in.|A vitrine muda todo dia, e um dia são 60 minutos jogados. As mansões do lago ficam até alguém fechar negócio. O imóvel comprado valoriza 1% do preço por dia, até 50%. Para visitar antes, marque no GPS e entre.|物件は毎日入れ替わります。1日はプレイ時間60分です。湖畔の邸宅は契約されるまで掲載されます。購入した物件は1日ごとに価格の1%ずつ、最大50%まで値上がりします。先に見たいときは、GPSで案内して中に入れます。
estateRentInfo|If you rent, the first day is paid now and it becomes your home. The next days are charged while you play. After 2 days without paying, the contract ends.|No aluguel, você paga o primeiro dia agora e o imóvel vira a sua casa. Os outros dias são cobrados enquanto você joga. Com 2 dias sem pagar, o contrato acaba.|賃貸では最初の1日分を今払い、そこが自宅になります。以降はプレイ中に1日ごとに引き落とされます。2日分滞納すると契約は終了します。
estateMoveInfo|You can rent one home at a time. Renting this one ends your current contract.|Você pode alugar um imóvel por vez. Ao alugar este, o contrato atual acaba.|借りられる物件は一度に1件です。ここを借りると今の契約は終了します。
estateSellInfo|The office has already taken its #% from this price.|A comissão de #% da imobiliária já foi descontada deste valor.|この金額は不動産屋の手数料#%を差し引いたものです。
estateQuitInfo|You leave this home today and what you paid for the day is not returned.|Você sai deste imóvel hoje, e o que já pagou pelo dia não volta.|本日で退去となり、支払い済みの家賃は戻りません。
estateNone|You have not bought or rented a home yet. The house in Nova is always yours.|Você ainda não comprou nem alugou imóveis. A casa em Nova é sempre sua.|まだ物件を購入・賃貸していません。ノヴァの家はずっとあなたのものです。
estateBackHome|Go back to living in Nova|Voltar a morar em Nova|ノヴァの家に戻る
estateOfficeOnly|You buy, rent and sell at the real estate office. To live in a home of yours or rent it out, go there or inside the home.|Compra, aluguel e venda são feitos na imobiliária. Para morar em um imóvel seu ou alugar para alguém, vá até lá ou entre no imóvel.|購入・賃貸・売却は不動産屋で行います。自分の物件に住む、または人に貸すには、不動産屋か物件の中で選びます。
estateBought|Home bought|Imóvel comprado|物件を購入しました
estateRented|Home rented. This is where you live now|Imóvel alugado. Agora você mora aqui|物件を借りました。ここが自宅になりました
estateSold|Home sold|Imóvel vendido|物件を売却しました
estateMain|Your home|Sua casa|自宅
estateGone|This home is no longer available|Este imóvel não está mais disponível|この物件はもうありません
leaseEnded|Rental ended|Aluguel encerrado|賃貸契約を終了しました
leaseLost|Rental ended: 2 days without paying. Your home is in Nova again|Aluguel encerrado: 2 dias sem pagar. Sua casa voltou a ser a de Nova|2日分の家賃滞納で契約が終了し、自宅はノヴァに戻りました
rentLate|Not enough money for the rent|Faltou dinheiro para o aluguel|家賃の残高が不足しています
rentPaid|Rent paid|Aluguel pago|家賃を支払いました
estateLet|Rent it out|Alugar para alguém|人に貸す
estateFreeUp|Leave it empty|Deixar vazio|空き家にする
estateEnd|End the contract|Encerrar o contrato|契約を終了する
estateTotal|Total value|Valor total|総額
estateIncome|Rent coming in|Renda de aluguel|家賃収入
estateEarned|Rent received|Aluguéis recebidos|受け取った家賃
estateUse|Use|Situação|状態
estateEmpty|Empty|Vazio|空き家
estateSeeking|Looking for a tenant|Procurando inquilino|入居者を募集中
estateLetTo|Rented to #|Alugado para #|#さんに賃貸中
estateTenant|Tenant|Inquilino|入居者
estateDaysLeft|# days left|mais # dias|残り#日
estateLastDay|last day|último dia|最終日
estateNextPay|Next payment in|Próximo pagamento em|次の入金まで
estateArrives|Tenant arrives in|Inquilino chega em|入居まで
estateLetInfo|A tenant arrives within 60 minutes of play, stays 5 to 10 days and pays at the end of each day. After that, the office looks for another one.|O inquilino chega em até 60 minutos jogados, fica de 5 a 10 dias e paga no fim de cada dia. Depois, a imobiliária procura outro.|入居者はプレイ時間60分以内に見つかり、5～10日住んで、毎日の終わりに家賃を払います。退去後は不動産屋が次の人を探します。
estateLetHome|If you rent it out, your home is in Nova again.|Se você alugar para alguém, sua casa volta a ser a de Nova.|貸すと、自宅はノヴァの家に戻ります。
estateEndInfo|The tenant leaves now, and the day that has begun is not paid.|O inquilino sai agora, e o dia que já começou não é pago.|入居者は今すぐ退去し、始まっている日の家賃は支払われません。
estateSellLet|The tenant stays with the new owner, and the day that has begun is not paid.|O inquilino fica com o novo dono, e o dia que já começou não é pago.|入居者は新しい持ち主に引き継がれ、始まっている日の家賃は支払われません。
estateFree|Home empty|Imóvel vazio|空き家にしました
tenant1|Hi! Everything is fine here.|Oi! Está tudo certo por aqui.|こんにちは！こちらは問題ありませんよ。
tenant2|I love living here.|Adoro morar aqui.|ここの暮らし、とても気に入っています。
tenant3|The rent? I pay it every day.|O aluguel? Pago todo dia, sem falta.|家賃ですか？毎日きちんと払っていますよ。
tenant4|Come in, make yourself at home!|Pode entrar, fique à vontade!|どうぞ、くつろいでいってください！
tenantBye|I am off, then. Goodbye!|Então já vou indo. Tchau!|では、失礼します。さようなら！
tenantCame|# moved in|# chegou ao seu imóvel|#さんが入居しました
tenantPaid|Rent received|Aluguel recebido|家賃を受け取りました
tenantLeft|# moved out|# saiu do imóvel|#さんが退去しました
agencyHelp|The real estate office is on the central avenue, near the barber and the clothing store, and opens from 8:00 to 20:00. It sells and rents trailers, houses, apartments, townhouses, beach houses, mansions and penthouses. Each listing has photos of the place, outside and inside, and opens the map right on it. In a small apartment block, each floor has two apartments: yours is the one with the coloured door, and its number appears at the top of the screen. Inside a home of yours, open City life (,) and choose “Make this my home”: the map and the way home then lead there, and the cars you store wait in its garage or in the parking place marked with a house. The green signs in the streets show the homes for sale today. A home you buy gains 1% per day, up to 50%, and the office keeps 5% of a sale. You can also rent it out: a tenant pays 3% of what you paid for it per day. City life (,) → My homes shows the tenants and the rent, and you can visit them at home. A day is 60 minutes of play, and nothing is charged or paid while the game is closed.|A imobiliária fica na avenida central, perto da barbearia e da loja de roupas, e abre das 8h às 20h. Ela vende e aluga trailers, casas, apartamentos, sobrados, casas de praia, mansões e coberturas. Cada anúncio tem fotos do lugar, por fora e por dentro, e abre o mapa já no endereço. Nos prédios pequenos, cada andar tem dois apartamentos: o seu é o da porta colorida, e o número dele aparece no alto da tela. Dentro de um imóvel seu, abra Vida na cidade (,) e escolha “Esta é a minha casa”: o mapa e o caminho de casa passam a levar para lá, e os carros guardados ficam na garagem dela ou na vaga marcada com uma casinha. As placas verdes na rua mostram os imóveis à venda no dia. O imóvel comprado valoriza 1% por dia, até 50%, e a imobiliária fica com 5% da venda. Você também pode alugar para alguém: o inquilino paga por dia 3% do que o imóvel custou. Vida na cidade (,) → Meus imóveis mostra os inquilinos e os aluguéis, e você pode visitar cada um em casa. Um dia são 60 minutos jogados, e nada é cobrado nem pago com o jogo fechado.|不動産屋は中央大通りの理髪店と洋服店の近くにあり、8:00～20:00に営業しています。トレーラーハウス、小さな家、アパート、一戸建て、ビーチハウス、豪邸、最上階の部屋を購入・賃貸できます。各物件には外観と室内の写真があり、地図でその場所を開けます。小さなアパートは各階に2部屋あり、色の付いたドアが自分の部屋で、部屋番号は画面の上に表示されます。自分の物件の中で「街の暮らし」（,）を開いて「ここを自宅にする」を選ぶと、地図の自宅がそこに変わり、保管中の車もその車庫か、家のマークの駐車スペースに移ります。通りにある緑の看板は、その日に売り出し中の物件です。購入した物件は1日1%、最大50%まで値上がりし、売却時の手数料は5%です。人に貸すこともでき、入居者は1日ごとに購入額の3%を払います。入居者と家賃は「街の暮らし」（,）→「自分の物件」で確認でき、入居者の家を訪ねることもできます。1日はプレイ時間60分で、ゲームを閉じている間は請求も入金もありません。
outfit|Red jacket|Jaqueta vermelha|赤いジャケット
poor|Insufficient funds|Saldo insuficiente|残高不足
repair|Repair · $100|Consertar · $100|修理 · $100
handoff|Complete sale|Concluir venda|売却を完了
parkOffer|Stop the agreed vehicle inside the yellow rectangle.|Pare o veículo da oferta no retângulo amarelo.|買取対象の車を黄色い枠内に停めてください。
pierUpdate|Restart the server to use the pier and its park in this room.|Reinicie o servidor para usar o píer e o parque nesta sala.|このルームで桟橋と遊園地を使うにはサーバーの再起動が必要です。
yardUpdate|Restart the server to enable sales in this yard.|Reinicie o servidor para liberar as vendas neste pátio.|このヤードで売却するにはサーバーの再起動が必要です。
sell|Sell this vehicle|Vender este veículo|車両を売る
offer|Motors · Purchase offer|Motors · Oferta de compra|モーターズ・買取価格
yes|Accept|Aceitar|承諾
no|Decline|Recusar|断る
buyer|Enter the scrapyard|Entre no ferro-velho|解体場に入る
taxi|Taxi to Port|Táxi até o Porto|港までタクシー
race|Regional circuit|Circuito regional|郊外レース
heist|Illegal courier|Transporte clandestino|非合法の運び屋
wanted|Wanted|Procurado|指名手配
police|POLICE|POLÍCIA|警察
patrol|patrol car|viatura|台
calling|Calling a patrol car|Chamando uma viatura|パトカーを手配中
patrols|patrol cars|viaturas|台
arrival|Arriving in|Chegada em|到着まで
escape|Escape|Fuga|逃走
arrestIn|Arrest in|Prisão em|逮捕まで
policeStation|Police station|Delegacia|警察署
arrested|Arrested · Released at the police station|Você foi preso e liberado na delegacia|逮捕され、警察署で釈放されました
dropGun|Police! Put the weapon away (H)|Polícia! Guarde a arma (H)|警察だ！武器をしまえ（H）
orderStop|Police! Stop and put your hands up|Polícia! Pare e levante as mãos|警察だ！止まって手を上げろ
orderGrab|They want to grab you. Guard with X, hit or run|Eles vão agarrar você. Defenda com X, bata ou corra|捕まえに来る。Xでガード、殴る、または逃げろ
gripped|An officer has hold of you! Q or E to break free|Um policial agarrou você! Q ou E para se soltar|警官につかまれた！QかEで振りほどけ
orderTackle|Stop! They are coming to bring you down|Pare! Eles vão derrubar você|止まれ！取り押さえに来る
orderFire|Stop, or they shoot!|Pare, ou eles atiram!|止まらないと撃つぞ！
surrender|Hands up. Do not move|Mãos para cima. Não se mexa|手を上げろ。動くな
grounded|On the ground! Do not move|No chão! Não se mexa|伏せていろ！動くな
driverDown|Driver down|Motorista morto|運転手死亡
handsUp|Police! Hands up|Polícia! Mãos para cima|警察だ！両手を上げろ
cuffing|Putting on the handcuffs|Colocando as algemas|手錠をかけられています
toPatrol|To the patrol car|Indo para a viatura|パトカーへ連行中
toStation|On the way to the police station|A caminho da delegacia|警察署へ移送中
skipArrest|Skip|Pular|スキップ
escaped|You lost the police|Você despistou a polícia|警察を振り切った
trafficPolice|Traffic police|Polícia de trânsito|交通取り締まり
traffic_red|red light|sinal vermelho|信号無視
traffic_speeding|speeding|excesso de velocidade|速度超過
traffic_crash|collision|batida|衝突
trafficStop|Pull over and pay the fine, or get away|Encoste e pague a multa, ou fuja|車を止めて罰金を払うか、逃げ切ろう
trafficWait|Stay there. An officer is coming with the fine|Fique parado. Um policial vem cobrar a multa|そのまま待とう。警官が罰金を請求しに来る
copsLeft|Officers left|Policiais restantes|残りの警官
inquiryCalled|Shots reported|Tiros denunciados|発砲の通報あり
inquiryThere|The police are looking around|A polícia está procurando em volta|警察が周辺を捜索中
inquiryUnknown|nobody knows it was you|ninguém sabe que foi você|あなただとは知られていない
inquiryHide|Put the weapon away (H) and leave calmly|Guarde a arma (H) e saia com calma|武器をしまって（H）静かに立ち去ろう
inquiryOver|The police left without a suspect|A polícia foi embora sem nenhum suspeito|警察は容疑者を見つけられずに引き揚げた
inquirySpotted|The police found out it was you!|A polícia descobriu que foi você!|警察に正体がばれた！
swept|All 30 officers are down. Nobody is after you|Os 30 policiais caíram. Ninguém mais procura você|警官30人を全員倒した。もう追われていない
fatal|Fatality|Vítima fatal|死亡者発生
respawning|Waiting for help|Aguardando socorro|救助を待っています
pursuits|Steal an empty car and patrols can recognize it after one minute. A driver reports the theft immediately and police go to the scene. A patrol must see the car within 30 m to chase you. Escaping leaves the plate on file until you legalize the car. Police call a tow truck for stolen cars left in the street. The city has 30 officers: ten patrol cars go around with two in each, and ten more belong to the station. The nearest car drives to the scene, so how long it takes depends on where it is. More cars come after an attack, up to five at a time. Get 500 m from the nearest one to escape, or 1 km after a death. If you hide in a building or on a roof, they park in front, come in or climb up after you. If you shoot from a roof or a window and nobody around sees it, they do not know it was you: they go to where the bullet hit, look around and then check the place the shots came from. Put the weapon away and leave before that. They chase you if they see you armed, see another shot or find you there. Whoever is shot is not replaced at once: use the time to run. Once all 30 are down nobody comes any more, and the next shift starts about 5 minutes later without looking for you. Stay almost still near an officer for 2 seconds with no weapon in hand and you’ll be handcuffed and taken to the police station, where you pay for what you did. Press F to skip the trip. If you walk on, they order you to stop. With empty hands and only one or two officers around, they then try to grab you: keep them out with your guard (X), step aside, or hit (Q and E) until they let go. Held for about two seconds, you are under arrest. An officer can faint, but that calls for others. From three officers on they point a weapon instead: after about 2.5 seconds they throw you to the ground and handcuff you, and if you still get away they shoot at your legs. If you hold a weapon, the officers tell you to put it away and then shoot. Being shot down ends in the hospital. Patrols also fine drivers: running a red light ($200), more than 15 km/h over the limit ($150, or $300 from one and a half times the limit) or hitting another car ($250). The limit is 60 km/h on the main avenues and 40 km/h on other streets. It only counts within 60 m of a patrol car that can see you. Pull over and an officer comes to the window with the fine, or get 500 m away and there is nothing to pay.|Se você roubar um carro vazio, as viaturas só poderão reconhecê-lo após um minuto. Se houver motorista, ele avisa a polícia na hora e uma viatura vai ao local. A perseguição começa quando uma viatura vê o carro a até 30 m. Mesmo depois da fuga, a placa continua procurada até você legalizar o carro. Se o encontrar abandonado na rua, a polícia chama o guincho. A cidade tem 30 policiais: dez viaturas rodam pelas ruas com dois em cada uma e mais dez ficam na delegacia. A viatura mais próxima dirige até o local, então o tempo depende de onde ela está. Um ataque traz mais viaturas, até cinco de cada vez. Para fugir, fique a 500 m da mais próxima ou a 1 km se alguém morreu. Se você se esconder em um prédio ou em um telhado, eles estacionam na frente e entram ou sobem atrás de você. Se você atirar de um telhado ou de uma janela e ninguém por perto vir, eles não sabem que foi você: vão até onde a bala acertou, olham em volta e depois verificam o lugar de onde vieram os tiros. Guarde a arma e saia antes disso. Eles perseguem você se virem a arma, virem outro tiro ou encontrarem você lá. Quem é abatido não é substituído na hora: aproveite para fugir. Quando os 30 caem, ninguém mais vem, e o próximo turno começa uns 5 minutos depois sem procurar você. Se ficar quase parado perto de um policial por 2 segundos, sem arma na mão, você será algemado e levado à delegacia, onde paga pelo que fez. Aperte F para pular o trajeto. Se você continuar andando, eles mandam parar. Se você estiver de mãos vazias e só houver um ou dois policiais, eles tentam agarrar você: segure-os com a defesa (X), desvie ou bata (Q e E) até soltarem. Preso nas mãos deles por uns dois segundos, você é algemado. Um policial pode desmaiar, mas isso chama reforço. A partir de três policiais, eles apontam a arma: depois de uns 2,5 segundos, derrubam você no chão e algemam e, se mesmo assim você escapar, atiram nas pernas. Com uma arma na mão, os policiais mandam guardar e depois atiram. Quem é derrubado vai para o hospital. As viaturas também multam no trânsito: passar no sinal vermelho ($200), andar mais de 15 km/h acima do limite ($150, ou $300 acima de uma vez e meia o limite) e bater em outro carro ($250). O limite é 60 km/h nas avenidas principais e 40 km/h nas outras ruas. Só vale a até 60 m de uma viatura que esteja vendo você. Encoste, e um policial vem até a janela cobrar a multa, ou fique a 500 m e não pague nada.|無人の車を盗むと、1分後からパトカーに手配車両として認識されます。運転手がいるとすぐに通報され、パトカーが現場に向かいます。パトカーが30 m以内で車を見つけると追跡が始まります。逃げ切っても合法化するまで再び追われます。路上に放置した盗難車は警察が見つけるとレッカー移動されます。 街の警官は30人です。2人乗りのパトカー10台が巡回し、残りの10人は警察署にいます。一番近いパトカーが現場まで走って来るので、到着時間は場所によって変わります。攻撃すると応援が増え、同時に最大5台です。最も近いパトカーから500 m、死者が出た場合は1 km離れると逃げ切れます。建物や屋根に隠れると、警官は前に車を止め、中に入るか登って追ってきます。屋根や窓から撃ち、近くの誰にも見られなければ、あなただとは知られません。警官は弾が当たった場所へ行き、周辺を調べてから、撃った場所を確認します。その前に武器をしまって立ち去りましょう。武器を見られる、次の発砲を見られる、その場所で見つかる、のどれかで追跡が始まります。倒した警官はすぐには補充されないので、その間に逃げられます。30人全員を倒すともう誰も来ません。約5分後に次の勤務が始まりますが、あなたは追われません。武器を持たずに警官の近くで2秒ほど止まっていると、手錠をかけられて警察署に連行され、したことの支払いをします。F で移送をスキップできます。そのまま歩き続けると、警官は止まるよう命じます。素手のときに警官が1人か2人だけなら、つかまえに来ます。ガード（X）で防ぐか、よけるか、放すまで殴って（QとE）ください。約2秒つかまれると逮捕されます。警官を気絶させることもできますが、応援が呼ばれます。警官が3人以上になると銃を向け、約2.5秒後に地面に倒して手錠をかけ、それでも逃げると足を撃ちます。武器を手にしていると、警官は武器をしまうよう命じてから撃ちます。撃ち倒されると病院に運ばれます。交通違反にも罰金があります。信号無視は$200、制限速度を15 km/h超えると$150（1.5倍を超えると$300）、ほかの車への衝突は$250です。制限速度は主要な大通りが60 km/h、そのほかの通りが40 km/hです。60 m以内のパトカーに見られたときだけ対象になります。車を止めると警官が窓まで来て罰金を請求します。500 m離れて逃げ切れば支払いはありません。
nickname|Nickname|Apelido|ニックネーム
password|Room password|Senha da sala|ルームのパスワード
savedCopy|Saved copy|Cópia guardada|保存版
savedCopyNotice|The server did not answer. This is the copy saved in the browser and it may be old.|O servidor não respondeu. Esta é a cópia guardada no navegador e pode estar desatualizada.|サーバーの応答がありません。ブラウザに保存された版のため、古い可能性があります。
savedCopyText|The server did not answer, so the game opened the copy saved in this browser. You can play as usual and your progress stays, but the latest changes may be missing. When the server is running again, reload the page.|O servidor não respondeu, então o jogo abriu a cópia guardada neste navegador. Dá para jogar normalmente e seu progresso continua, mas podem faltar as últimas novidades. Quando o servidor voltar, recarregue a página.|サーバーの応答がないため、このブラウザに保存された版で起動しました。通常どおり遊べて進行状況も残りますが、最新の変更が反映されていない場合があります。サーバーが復旧したら、ページを再読み込みしてください。
serverBack|The server is back. Reload to open the current version.|O servidor voltou. Recarregue para abrir a versão atual.|サーバーが復旧しました。再読み込みすると最新版が開きます。
reloadGame|Reload|Recarregar|再読み込み
soloGuide|If the connection fails, your solo game resumes. Solo and room progress are saved separately. Use Rooms to rejoin.|Se a conexão falhar, você volta ao modo solo. O progresso local e o da sala são salvos separadamente. Use Salas para voltar ao multiplayer.|接続に失敗するとソロプレイに戻ります。ソロとルームの進行状況は別々に保存されます。「ルーム」から再入室できます。
standalone|Room disconnected. Playing solo with your local save.|Sem conexão com a sala. Modo solo com seu progresso local.|サーバーに接続できないため、端末のセーブデータでソロプレイを続けます。
fail|Could not connect or access denied|Falha de conexão ou acesso negado|接続または認証に失敗しました
leave|Return to solo|Voltar ao solo|ソロに戻る
alreadyOnline|This character is still connected. Close the other session or wait 15 seconds and try again.|Este personagem ainda está conectado. Feche a outra sessão ou aguarde 15 segundos e tente de novo.|このキャラクターは接続中です。別のセッションを閉じるか、15秒待ってから再試行してください。
wrongPassword|Incorrect room password.|Senha da sala incorreta.|ルームのパスワードが違います。
roomUnavailable|Room unavailable. Choose an open room with a free seat.|Sala indisponível. Escolha uma sala aberta com vaga.|このルームは利用できません。空きのあるルームを選択してください。
expiredRoom|Session expired. Join the room again.|A sessão expirou. Entre na sala novamente.|セッションが切れました。もう一度入室してください。
reconnect|Reconnecting…|Reconectando…|再接続中…
identity|Portable identity|Identidade portátil|ポータブルID
export|Export encrypted identity|Exportar identidade criptografada|暗号化したIDを書き出す
import|Import identity|Importar identidade|IDを読み込む
pass|Backup passphrase|Senha do arquivo|バックアップのパスフレーズ
keyInfo|Use a trusted device. Keep the encrypted file and its password safe. Losing the key can cost you access. Import replaces the current identity. Solo is separate.|Use um dispositivo confiável. Guarde o arquivo e a senha em segurança. Perder a chave pode impedir o acesso. A importação substitui a identidade atual. O solo é separado.|信頼できる端末でファイルとパスワードを保管してください。鍵を紛失するとアクセスできなくなります。読み込みは現在のIDを置換します。ソロは別です。
temporary|Guest · use trusted HTTPS to keep your identity|Visitante · use HTTPS confiável para manter sua identidade|ゲスト · IDの保存には信頼できるHTTPSを使用
send|Send|Enviar|送信
mute|Mute|Silenciar|ミュート
full|Full|Lotada|満員
elsewhere|Open in another window|Aberto em outra janela|別のウィンドウで開いています
elsewhereText|The game is open in another window or tab. This one stopped and no longer saves, so it cannot erase what you do in the other.|O jogo está aberto em outra janela ou aba. Esta parou e não salva mais, para não apagar o que você fizer na outra.|別のウィンドウかタブでゲームが開いています。あちらの進行を消さないように、この画面は停止し、保存も行いません。
elsewhereHint|To play here, continue below. This window loads the latest save and the other one stops.|Para jogar aqui, continue abaixo. Esta janela carrega o último jogo salvo, e a outra para.|ここで遊ぶには、下のボタンを押してください。最新のセーブデータを読み込み、もう一方が停止します。
elsewhereHere|Continue here|Continuar aqui|ここで続ける
lost|Save unavailable|Falha ao salvar|保存できません
loading|Loading the waterfront…|Carregando a orla…|水辺を読み込み中…
guide|18+ · Drive on the left. Start on foot outside your home in Nova and explore at your own pace. To steal a car, approach a parked or stopped vehicle and press F. You can drive immediately. For an optional delivery job, visit Maré Kitchen and talk to the staff.|18+ · Dirija pela esquerda. Você começa a pé em frente de casa, em Nova. Explore a cidade no seu ritmo. Para roubar um carro, aproxime-se de um veículo parado e pressione F. Você já assume a direção. Se quiser fazer entregas, fale com o atendente do Maré Kitchen.|18歳以上。左側通行です。Novaの自宅の前から自由に街を探索できます。停車中の車に近づいてFを押すと、車を盗んですぐに運転できます。配達の仕事をしたいときは、マレ・キッチンの店員に話しかけてください。
reverse|Reverse (X)|Ré (X)|バック（X）
hospital|Hospital|Hospital|病院
treatment|Emergency care|Atendimento de emergência|救急治療中
wreck|Vehicle destroyed|Veículo destruído|車が大破しました
billHospital|Hospital bill|Conta do hospital|病院の請求書
billStation|Police station bill|Conta da delegacia|警察署の請求書
billFine|Traffic fine|Multa de trânsito|交通違反の罰金
bill_hospital|Hospital care|Atendimento no hospital|病院の治療費
bill_station|Police station fee|Taxa da delegacia|警察署の手数料
bill_people|Bail: people killed|Fiança: pessoas mortas|保釈金：死亡させた人
bill_officers|Bail: officers killed|Fiança: policiais mortos|保釈金：死亡させた警官
bill_assault|Bail: assaults|Fiança: agressões|保釈金：暴行
bill_robbery|Bail: robberies|Fiança: assaltos|保釈金：強盗
bill_theft|Bail: stolen vehicles|Fiança: veículos roubados|保釈金：盗んだ車両
bill_policeCars|Bail: police cars destroyed|Fiança: viaturas destruídas|保釈金：パトカーの破壊
bill_cars|Vehicles destroyed|Veículos destruídos|大破させた車両
bill_dents|Vehicles damaged|Veículos batidos|傷つけた車両
bill_city|Broken posts, signs and trees|Postes, placas e árvores quebrados|壊した街灯・標識・木
bill_red|Fine: red light|Multa: sinal vermelho|罰金：信号無視
bill_speeding|Fine: speeding|Multa: excesso de velocidade|罰金：速度超過
bill_crash|Fine: hitting another car|Multa: batida em outro carro|罰金：車への衝突
billTotal|Total|Total|合計
billForgiven|Forgiven: debt stops at $10,000|Perdoado: a dívida para em $10.000|免除：借金の上限は$10,000
billBalance|Balance|Saldo|残高
billDebt|You don’t have enough, so the rest becomes a debt. What you earn next pays it off.|Seu dinheiro não cobre tudo e o resto vira dívida. O que você ganhar daqui em diante vai abatendo.|所持金が足りないため、残りは借金になります。これから稼いだ分で返済されます。
billPaid|Bill paid|Conta paga|支払いが完了しました
billOwed|Bill charged. You are in debt|Conta lançada. Você ficou devendo|請求されました。借金があります
billHelp|On the way out of the hospital or the police station you get a bill, and OK takes it from your balance. Hospital care costs $1,000, or nothing when somebody else caused it, and the station charges $150. Everything you did since the last bill is added, even if you escaped: bail of $1,500 per person killed, $3,000 per officer, $300 per robbery, $500 per stolen vehicle and $400 per occupied room you break into, $5,000 per police car destroyed, the value of other vehicles you destroy, the damage of the ones you hit and the repair of posts, signs and trees. Your own car is not on the bill. If the money is not enough, the rest becomes a debt of at most $10,000, and anything above that is forgiven.|Na saída do hospital ou da delegacia aparece uma conta, e o OK desconta tudo do seu saldo. O atendimento no hospital custa $1.000, ou nada quando a culpa foi de outra pessoa, e a delegacia cobra $150. Entra também tudo o que você fez desde a última conta, mesmo que tenha fugido: fiança de $1.500 por pessoa morta, $3.000 por policial, $300 por assalto, $500 por veículo roubado e $400 por quarto ocupado invadido, $5.000 por viatura destruída, o valor dos outros veículos que você destruir, o estrago dos que você bater e o conserto de postes, placas e árvores. Seu próprio carro não entra na conta. Se o dinheiro não der, o resto vira uma dívida de no máximo $10.000, e o que passar disso é perdoado.|病院や警察署を出るときに請求書が表示され、OKを押すと残高から引かれます。病院の治療費は$1,000（ほかの人が原因なら無料）、警察署の手数料は$150です。逃げ切った場合も含め、前回の請求以降にしたことがすべて加算されます。保釈金は死亡させた人1人につき$1,500、警官は$3,000、強盗は$300、車両の盗難は$500、使用中の客室への侵入は$400、大破させたパトカーは1台$5,000です。大破させたほかの車両の価値、ぶつけた車両の損傷、街灯・標識・木の修理費も含まれます。自分の車は請求されません。足りない分は借金になりますが、上限は$10,000で、それを超える分は免除されます。
missionArmored|Armoured truck robbery|Assalto ao carro-forte|現金輸送車の襲撃
stopArmored|Shoot the armoured truck until it stops|Atire no carro-forte até ele parar|現金輸送車を撃って止める
grabCash|Take the money|Pegar o dinheiro|現金を奪う
leaveCash|Lose the police and take the money to the hideout|Despiste a polícia e leve o dinheiro ao esconderijo|警察を振り切り、現金を隠れ家へ運ぶ
cashTaken|You have the money. Lose the police!|Você pegou o dinheiro. Despiste a polícia!|現金を手に入れた。警察を振り切れ！
haulHeld|Stolen money: lose the police to keep it|Dinheiro roubado: despiste a polícia para ficar com ele|奪った現金：警察を振り切れば自分のもの
heistDone|The money is yours|O dinheiro é seu|現金はあなたのものです
armoredNone|No armoured truck on the streets right now|Nenhum carro-forte na rua agora|今は現金輸送車が走っていません
armoredNight|Armoured trucks run from 08:00 to 20:00|Os carros-fortes rodam das 8h às 20h|現金輸送車の運行は8時から20時まで
armoredTruck|Armoured truck|Carro-forte|現金輸送車
armoredHelp|Four armoured trucks go between the shops of Central and the bank from 08:00 to 20:00. They are the green dots on the map, and each carries $500,000, $1,000,000 or $2,000,000. The first shot calls the police, who do not know it was you if you fire unseen from a roof or a window. With enough damage the truck stops and two guards get out shooting. Press F at the back doors to take the money. It is yours once you lose the police, and is lost if you are arrested or taken to the hospital. Explosives can burn it. In the mission, take it to the hideout in Delta for 10% more.|Quatro carros-fortes rodam entre as lojas do Central e o banco das 8h às 20h. São os pontos verdes no mapa, e cada um leva $500.000, $1.000.000 ou $2.000.000. O primeiro tiro chama a polícia, que não sabe que foi você se o tiro vier de um telhado ou de uma janela sem ninguém ver. Com bastante dano, o carro para e dois vigilantes descem atirando. Aperte F nas portas de trás para pegar o dinheiro. Ele é seu quando você despista a polícia, e se perde se você for preso ou parar no hospital. Explosivos podem queimá-lo. Na missão, leve o dinheiro ao esconderijo em Delta e ganhe 10% a mais.|8時から20時まで、4台の現金輸送車がCentralの商店と銀行の間を走ります。地図では緑の点で、積み荷は$500,000、$1,000,000、$2,000,000のいずれかです。最初の1発で警察が呼ばれますが、屋根や窓から誰にも見られずに撃てば、あなただとは知られません。十分に傷つけると車が止まり、警備員2人が降りて撃ってきます。後部ドアで「F」を押すと現金を奪えます。警察を振り切れば自分のものになり、逮捕されるか病院に運ばれると失います。爆発物を使うと燃えることがあります。ミッションではDeltaの隠れ家へ運ぶと10%多くもらえます。
lawyer|Law office|Escritório do advogado|法律事務所
lawyerOffer|“Pay me now and all of this goes away. If the police catch you later, only what you do from here on counts.”|“Pague agora e tudo isto some da sua ficha. Se a polícia pegar você depois, só conta o que você fizer daqui em diante.”|「今お支払いいただければ、これはすべて帳消しにします。あとで逮捕されても、数えられるのはこれからの分だけです」
lawyerClean|There is no charge against you. Come back if you ever need a lawyer.|Não há nenhuma acusação contra você. Volte se precisar de um advogado.|あなたへの告発はありません。弁護士が必要になったらまたどうぞ。
lawyerArrest|If you are arrested, with the station fee|Se você for preso, com a taxa da delegacia|逮捕された場合（警察署の手数料込み）
lawyerFee|Lawyer: $300 for the consultation + 30% of the charges|Advogado: consulta de $300 + 30% das acusações|弁護士費用：相談料$300＋告発額の30%
lawyerPay|Pay and clear every charge|Pagar e anular todas as acusações|支払ってすべての告発を取り消す
lawyerShort|You are # short|Faltam # para pagar|#足りません
lawyerLater|Not now|Agora não|今はやめておく
lawyerChased|The lawyer receives nobody with the police at the door. Lose them and come back.|O advogado não atende ninguém com a polícia na porta. Despiste os policiais e volte.|警察に追われている間は相談を受けられません。振り切ってからまた来てください。
acquitted|All charges cleared|Todas as acusações foram anuladas|すべての告発が取り消されました
lawyerHelp|The law office is on the central avenue, next door to the police station, and is open day and night. On the map it is the J key. Walk in and press F to see every charge against you. For $300 plus 30% of what they add up to, paid in advance, the lawyer clears them all: people killed, robberies, thefts, damage and everything else. If you are arrested or go to the hospital later, the bill only has what you did after that visit. The lawyer receives nobody during a police chase, and a stolen car stays stolen until you legalize it.|O escritório do advogado fica na avenida central, ao lado da delegacia, e atende dia e noite. No mapa, é a tecla J. Entre a pé e aperte F para ver todas as acusações contra você. Por $300 mais 30% do que elas somam, pagos na hora, o advogado anula tudo: mortes, assaltos, roubos, estragos e o resto. Se depois você for preso ou parar no hospital, a conta traz só o que você fez após a visita. Ele não atende durante uma perseguição policial, e um carro roubado continua roubado até você legalizar.|法律事務所は中央の大通り、警察署の隣にあり、昼も夜も開いています。地図では「J」キーで選べます。歩いて中に入りFを押すと、あなたへの告発がすべて表示されます。$300に告発額の30%を加えた費用を前払いすると、死亡事件、強盗、盗難、損害など、すべて取り消されます。その後に逮捕されたり入院したりしても、請求されるのは相談後にしたことだけです。警察に追われている間は相談できません。また、盗んだ車は合法化するまで盗難車のままです。
awake|You woke up at the hospital|Você acordou no hospital|病院で目を覚ましました
carTowed|Car towed to Aura Auto|Carro guinchado para a Aura Auto|車はAura Autoにレッカー移動されました
crashHelp|Cars and motorcycles can cross curbs and low medians. A glancing blow deflects the vehicle and a harder one makes it bounce or spin, depending on the speed, the angle and the weight of what it hit. Riders are thrown from motorcycles and bicycles: walk up to the motorcycle to lift it. Above 200 km/h, a hard impact rolls the car over or past the obstacle. Parked cars, motorcycles, posts and young trees are thrown away, while old trees, buildings, buses and trucks stay in place. Traffic pulls over for the ambulance, which waits when the road is blocked. Once the occupants reach the hospital, the repaired car is parked outside Aura Auto. Anyone can steal it, day or night. Each occupant pays $1,000 for hospital care on the way out.|Carros e motos sobem em meios-fios e canteiros baixos. De raspão, a batida desvia o veículo. Mais forte, ele quica ou roda, conforme a velocidade, o ângulo e o peso do obstáculo. Quem está de moto ou bicicleta é arremessado: chegue perto da moto a pé para levantá-la. Acima de 200 km/h, uma batida forte faz o carro capotar por cima ou ao lado do obstáculo. Carros parados, motos, postes e árvores jovens são arremessados. Árvores antigas, prédios, ônibus e caminhões ficam no lugar. Os carros abrem caminho para a ambulância, que espera se a rua estiver bloqueada. Quando os ocupantes chegam ao hospital, o carro fica consertado e estacionado em frente à Aura Auto. Qualquer pessoa pode roubá-lo, de dia ou à noite. Cada ocupante paga $1.000 pela internação na saída.|車とバイクは縁石や低い中央分離帯を乗り越えられます。軽い接触では進路がそれ、強くぶつかると速度、角度、相手の重さに応じて跳ね返ったりスピンしたりします。バイクや自転車の乗り手は投げ出されます。倒れたバイクは歩いて近づくと起こせます。時速200 kmを超えて激しく衝突すると、車は障害物を飛び越えるか脇を抜けながら横転します。駐車中の車、バイク、ポール、若い木は遠くへ飛ばされますが、大木、建物、バス、トラックは動きません。救急車が来ると車は道を譲り、道がふさがっていれば救急車は待ちます。乗員が病院に着くと、修理された車がAura Autoの店先に停められます。昼夜を問わず誰でも盗めます。入院費は1人につき1,000ドルで、退院するときに支払います。
keys|WASD / arrows · move, Shift · run, Space · jump on foot, drag · look, F · interact, S / ↓ · brake, hold to reverse, X · reverse, Space + turn from 30 km/h · handbrake drift, E · drift in the steering direction, C · camera, N or double-click · face the road, M · map, 1/2 · low/high gear, B · drone, Q/E · altitude, H · return, 3 · lane assist in a car, V · audio. On touch, drag the left stick, swipe to look and tap the action.|WASD / setas · mover, Shift · correr, espaço · pular a pé, arraste · olhar, F · interagir, S / ↓ · frear, segure para dar ré, X · ré, espaço + direção a partir de 30 km/h · drift com freio de mão, E · drift na direção da curva, C · câmera, N ou clique duplo · olhar para a frente no carro, M · mapa, 1/2 · marcha lenta/rápida, B · drone, Q/E · altitude, H · voltar, 3 · assistente de faixa no carro, V · som. No toque, use o direcional, deslize para olhar e toque na ação.|WASD・矢印で移動、Shiftで走る、徒歩ではスペースでジャンプ、ドラッグで視点、Fで操作、S・↓でブレーキ、押し続けるかXでバック、30 km/h以上で旋回中にスペースでドリフト、Eでハンドルを切った方向にドリフト、Cでカメラ、Nまたはダブルクリックで車内の視点を正面に戻す、Mで地図、1/2で低速・高速ギアに切り替え、Bでドローン、Q/Eで高度、Hで帰還、車では3で車線維持アシスト、Vで音。タッチは左スティックとスワイプで操作。
revHelp|In a combustion car, hold Q to rev the engine without driving the wheels. A moving car coasts. From a stop, hold Q to build revs, then press W for a quick launch with a short tire squeal. On touch, hold RPM and tap ▲. Teslas have no engine sound or Q launch.|Nos carros a combustão, segure Q para subir o giro do motor com a embreagem apertada. Em movimento, o carro segue por inércia. Para arrancar cantando pneu, pare, segure Q e aperte W quando o giro subir. No toque, segure RPM e aperte ▲. Nos Tesla, o motor é silencioso e o Q não tem efeito.|エンジン車でQを長押しすると、クラッチを切ったままエンジンを吹かせます。走行中は惰性で進みます。停車中にQを押し続け、回転数が上がったらWを押すと、タイヤが一瞬鳴って勢いよく発進します。タッチ操作ではRPMを押しながら▲を押します。テスラはエンジン音がなく、Qを押しても反応しません。
tips|Choose a gear in Actions while driving. Stop to park or sell. Park near your garage or accept an offer and bring the same car to a scrapyard. Avoid returning home while wanted to prevent a fine. Select a map point to navigate. Chat · Enter.|Troque de marcha em Ações enquanto dirige. Pare para estacionar ou vender. Estacione na garagem ou aceite uma oferta e entregue o mesmo carro a um ferro-velho. Voltar para casa procurado gera multa. Marque um ponto no mapa. Chat · Enter.|運転中は行動メニューでギアを切り替えられます。車庫に駐車するか、買取を承諾して同じ車を納車。手配中に帰宅すると罰金。地図で目的地を選択。チャットはEnter。`;
export const strings = Object.fromEntries(
  messages.split('\n').map((line) => {
    let [key, ...values] = line.split('|');
    return [key, values];
  }),
);
