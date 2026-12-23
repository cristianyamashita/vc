// Original Aoba study cards. Each translation is ordered EN, PT, JA.
// Each card has two different statements so a new attempt can test the same concept.
export const ruleLessons = [
  {
    id: 'alcohol',
    topic: 'ready',
    name: ['Alcohol and driving', 'Álcool e direção', '飲酒運転'],
    rule: [
      'Do not drive after drinking. Alcohol from the night before can still affect you the next morning.',
      'Não dirija depois de beber. O álcool da noite anterior ainda pode afetar você pela manhã.',
      '飲酒後は運転しません。前夜のお酒が翌朝まで残ることもあります。',
    ],
    yes: [
      'Even after a night of sleep I may still be under the influence of alcohol.',
      'Mesmo depois de uma noite de sono, ainda posso estar sob efeito do álcool.',
      '一晩寝ても、前夜のお酒の影響が残ることがある。',
    ],
    no: [
      'After drinking I can drive a short distance if I feel alert.',
      'Depois de beber, posso dirigir uma distância curta se me sentir alerta.',
      '飲酒後でも自分では意識がはっきりしていれば短い距離を運転できる。',
    ],
  },
  {
    id: 'fatigue',
    topic: 'ready',
    name: ['Fatigue', 'Cansaço', '疲労'],
    rule: [
      'Exhaustion slows judgment. Rest and choose another way to travel if you cannot drive safely.',
      'O cansaço retarda as decisões. Descanse e use outro transporte se não estiver em condições de dirigir com segurança.',
      '疲労で判断が遅れます。安全な運転ができないときは休み、別の移動手段を選びます。',
    ],
    yes: [
      'When I am too tired to concentrate, I should postpone my drive.',
      'Quando estou cansado demais para me concentrar, devo adiar a viagem.',
      '集中できないほど疲れているときは運転を見合わせる。',
    ],
    no: [
      'Driving below the speed limit makes it acceptable to drive when exhausted.',
      'É permitido dirigir mesmo exausto se eu ficar abaixo do limite de velocidade.',
      '制限速度を下回れば、過労の状態でも運転できる。',
    ],
  },
  {
    id: 'medicine',
    topic: 'ready',
    name: ['Drowsiness warning', 'Aviso de sonolência', '薬の影響'],
    rule: [
      'Check medicine warnings before driving. Avoid driving after taking a medicine whose label tells you not to drive.',
      'Leia os avisos do medicamento. Se a bula proíbe dirigir após o uso, não assuma o volante.',
      '薬の注意書きを確認し、服用後の運転を禁じている薬を飲んだら運転しません。',
    ],
    yes: [
      'Even a cold remedy can carry a warning against driving.',
      'Até um remédio para resfriado pode ter um aviso para não dirigir.',
      '風邪薬にも服用後の運転を禁じるものがある。',
    ],
    no: [
      'If I feel fine I can ignore the medicine label telling me not to drive.',
      'Se eu me sentir bem, posso ignorar o aviso do medicamento que proíbe dirigir.',
      '体調がよければ、薬の「服用後は運転しないこと」という注意を無視してよい。',
    ],
  },
  {
    id: 'learner',
    topic: 'ready',
    name: ['Learner supervision', 'Acompanhante na aprendizagem', '仮免許での練習'],
    rule: [
      'When practicing on public roads with a provisional license, a qualified supervisor must sit beside you and provide guidance.',
      'Ao treinar em via pública com a licença provisória japonesa, um acompanhante qualificado deve sentar-se ao seu lado e orientar você.',
      '仮免許で路上練習をするときは、資格のある指導者を助手席に乗せて指導を受けます。',
    ],
    yes: [
      'My qualified supervisor needs to sit beside me during road practice.',
      'Meu acompanhante qualificado precisa ficar ao meu lado durante o treino em via pública.',
      '仮免許で路上練習をするとき、指導者には自分の横に乗ってもらう。',
    ],
    no: [
      'With a provisional license I can practice alone on quiet public streets.',
      'A licença provisória me permite treinar sozinho em ruas públicas tranquilas.',
      '仮免許があれば交通量の少ない公道で一人で運転練習ができる。',
    ],
  },
  {
    id: 'learnerPlates',
    topic: 'ready',
    name: ['Learner plates', 'Avisos de aprendizagem', '仮免許練習標識'],
    rule: [
      'For road practice under a provisional license, display the designated learner plates on both the front and rear of the car.',
      'No treino em via pública com licença provisória, use os avisos próprios de aprendizagem na frente e atrás do carro.',
      '仮免許での路上練習では、車の前と後ろの決められた位置に仮免許練習標識を付けます。',
    ],
    yes: [
      'Both ends of the car need learner plates for provisional road practice.',
      'O treino em via pública com licença provisória exige avisos nas duas extremidades do carro.',
      '仮免許での路上練習には、車の前後に練習標識が必要だ。',
    ],
    no: [
      'One learner plate at the rear is enough for practice on public roads.',
      'Para treinar em via pública basta um aviso de aprendizagem na traseira.',
      '路上練習では仮免許練習標識を後ろだけに付ければ十分だ。',
    ],
  },
  {
    id: 'license',
    topic: 'ready',
    name: ['License category', 'Categoria da habilitação', '免許の種類'],
    rule: [
      'Check that your license covers the vehicle you intend to drive. Carry valid proof of your license when driving.',
      'Confira se a categoria da habilitação permite dirigir aquele veículo. Leve a habilitação válida ao dirigir.',
      '運転する車に合った免許が必要です。運転するときは有効な免許証を携帯します。',
    ],
    yes: [
      'I should check the license category before driving a borrowed vehicle.',
      'Antes de dirigir um veículo emprestado, devo verificar se minha habilitação cobre a categoria.',
      '借りた車を運転する前に、自分の免許で運転できる車種か確かめる。',
    ],
    no: [
      'Permission from the owner lets me drive a vehicle outside my license category.',
      'A autorização do dono me permite dirigir um veículo fora da categoria da minha habilitação.',
      '持ち主の許可があれば、自分の免許の範囲外の車種でも運転できる。',
    ],
  },
  {
    id: 'lend',
    topic: 'ready',
    name: ['Lending a car', 'Empréstimo do carro', '車の貸し借り'],
    rule: [
      'Do not provide a vehicle to someone you believe will drive it after drinking. Arrange a sober driver instead.',
      'Não empreste o carro a quem possa dirigi-lo após beber. Providencie um motorista sóbrio.',
      '飲酒運転をするおそれのある人には車を貸しません。お酒を飲んでいない運転者を手配します。',
    ],
    yes: [
      'I should refuse to lend my car to a friend who plans to drive after drinking.',
      'Devo recusar o empréstimo do carro a um amigo que pretende dirigir após beber.',
      '飲酒運転をしようとしている友人には車を貸してはいけない。',
    ],
    no: [
      'I may lend my car to a friend about to drive drunk because only the driver is responsible.',
      'Posso emprestar o carro ao amigo que vai dirigir alcoolizado, pois só o motorista tem responsabilidade.',
      '責任は運転者だけにあるので、飲酒運転をする友人に車を貸してもよい。',
    ],
  },
  {
    id: 'openDoor',
    topic: 'departure',
    name: ['Opening a door', 'Abertura da porta', 'ドアを開けるとき'],
    rule: [
      'Look behind before opening the door. Open a little first and check again for people and cyclists.',
      'Olhe para trás antes de abrir a porta. Abra uma fresta e confira novamente se há pedestres ou ciclistas.',
      'ドアを開ける前に後方を確認し、少し開けて止め、歩行者や自転車がいないかもう一度見ます。',
    ],
    yes: [
      'I should check behind me for bicycles before opening the car door.',
      'Antes de abrir a porta do carro, devo verificar se vêm bicicletas por trás.',
      'ドアを開ける前に後ろから来る自転車を確認する。',
    ],
    no: [
      'When the engine is off I can swing the door open without checking behind.',
      'Com o motor desligado, posso abrir a porta de uma vez sem olhar para trás.',
      'エンジンを切ったら後方を確認せずにドアを全開にしてよい。',
    ],
  },
  {
    id: 'seat',
    topic: 'departure',
    name: ['Driving position', 'Posição ao volante', '運転姿勢'],
    rule: [
      'Set the seat before moving. Keep your elbows slightly bent at the wheel. In a manual, keep a slight bend in the knee with the clutch fully down.',
      'Ajuste o banco antes de sair. Mantenha os cotovelos levemente flexionados. Em carros manuais, o joelho deve ficar levemente dobrado mesmo com a embreagem no fundo.',
      '発進前に座席を調整します。ハンドルを握ったときは肘が、ＭＴ車でクラッチを踏み込んだときは膝が少し曲がる位置にします。',
    ],
    yes: [
      'My elbows should be slightly bent when I hold the wheel with both hands.',
      'Meus cotovelos devem ficar um pouco dobrados quando seguro o volante com as duas mãos.',
      '両手でハンドルを握ったとき、肘が少し曲がるように調節する。',
    ],
    no: [
      'I should sit so far back that my arms lock straight when holding the wheel.',
      'Devo recuar o banco até os braços ficarem totalmente esticados ao segurar o volante.',
      'ハンドルを握ると両腕が伸び切る位置まで座席を下げるのがよい。',
    ],
  },
  {
    id: 'belts',
    topic: 'departure',
    name: ['Seat belts', 'Cintos de segurança', 'シートベルト'],
    rule: [
      'In normal use everyone in a car equipped with belts must buckle up, including passengers in the back. Airbags complement belts.',
      'Em condições normais, todos no carro equipado com cintos devem usá-los, inclusive quem vai atrás. O airbag complementa o cinto.',
      '通常、ベルトのある車では後部座席を含め全員が着用します。エアバッグ付きでも同じです。',
    ],
    yes: [
      'Rear seat passengers normally have to wear seat belts even on local roads.',
      'Em condições normais, passageiros no banco de trás também devem usar cinto em vias locais.',
      '一般道路でも後部座席の人は原則としてシートベルトを着用する。',
    ],
    no: [
      'An airbag makes the front passenger’s seat belt optional.',
      'Com airbag, o cinto do passageiro da frente passa a ser opcional.',
      'エアバッグがあれば助手席のシートベルトは任意である。',
    ],
  },
  {
    id: 'childSeat',
    topic: 'departure',
    name: ['Child restraint', 'Cadeirinha infantil', 'チャイルドシート'],
    rule: [
      'In an ordinary family car, children under six generally need a suitable child restraint. Use one that fits the child’s size.',
      'No carro da família, crianças menores de seis anos em geral precisam de uma cadeirinha adequada ao seu tamanho.',
      '自家用車では原則として6歳未満の幼児に体格に合ったチャイルドシートを使います。',
    ],
    yes: [
      'For a four-year-old in our family car I normally need a suitable child seat.',
      'Para uma criança de quatro anos no carro da família, normalmente preciso de uma cadeirinha adequada.',
      '自家用車に4歳の子供を乗せる場合、原則として体格に合うチャイルドシートが必要だ。',
    ],
    no: [
      'On a short family trip an adult can hold a toddler instead of using a child seat.',
      'Num trajeto curto em família, um adulto pode substituir a cadeirinha levando a criança de dois anos no colo.',
      '自家用車での短距離の移動なら、2歳の子を大人が抱けばチャイルドシートは不要だ。',
    ],
  },
  {
    id: 'phone',
    topic: 'departure',
    name: ['Phone and navigation', 'Celular e GPS', 'スマートフォンとカーナビ'],
    rule: [
      'Set your route before leaving. Do not make handheld calls or stare at a navigation screen while driving.',
      'Ajuste a rota antes de sair. Ao dirigir, não fale com o celular na mão nem fixe o olhar na tela do GPS.',
      '出発前に経路を設定し、運転中は携帯電話を手に持って通話したり、カーナビの画面を注視したりしません。',
    ],
    yes: [
      'I should set the navigation destination before starting to drive.',
      'É melhor definir o destino no GPS antes de começar a dirigir.',
      '出発前にカーナビの目的地を設定しておくのがよい。',
    ],
    no: [
      'I may make a handheld call while the car is moving slowly in a queue.',
      'Posso falar ao celular com o aparelho na mão enquanto o carro anda devagar na fila.',
      '渋滞で低速走行中なら携帯電話を手に持って通話してよい。',
    ],
  },
  {
    id: 'blindSpots',
    topic: 'departure',
    name: ['Blind spots', 'Pontos cegos', '死角の確認'],
    rule: [
      'Mirrors leave areas out of view. Check around the car directly as well, especially for small children near the vehicle.',
      'Os retrovisores deixam áreas fora de vista. Confira também diretamente o entorno do carro, em especial se houver crianças pequenas por perto.',
      'ミラーだけでは見えない場所があります。車の周り、特に小さな子供がいないか目でも確かめます。',
    ],
    yes: [
      'A child near the car might be hidden from all of my mirrors.',
      'Uma criança perto do carro pode ficar fora do campo de todos os retrovisores.',
      '車の近くの子供がどのミラーにも映らないことがある。',
    ],
    no: [
      'With carefully adjusted mirrors I can skip a direct check around the car.',
      'Com os retrovisores bem ajustados, posso dispensar a verificação direta ao redor do carro.',
      'ミラーを正しく調節すれば、発進時に車の周囲を目で確かめる必要はない。',
    ],
  },
  {
    id: 'moveOff',
    topic: 'departure',
    name: ['Moving off', 'Entrada no trânsito', '発進時の合図'],
    rule: [
      'Check around you, signal, then check again before pulling away from the roadside. Look for vehicles coming up from behind.',
      'Confira o entorno, sinalize e olhe novamente antes de sair da beira da via. Observe quem se aproxima por trás.',
      '路端から発進するときは周囲を見て合図を出し、もう一度後方などの安全を確かめて動き出します。',
    ],
    yes: [
      'I should check for traffic again after signaling to pull away.',
      'Depois de sinalizar a saída, devo verificar o trânsito mais uma vez.',
      '発進の合図を出した後も、もう一度周りの安全を確かめる。',
    ],
    no: [
      'As soon as I signal I can pull into traffic without checking again.',
      'Assim que aciono a seta, posso entrar no trânsito sem olhar de novo.',
      '合図を出したら、もう一度確認せずにすぐ発進してよい。',
    ],
  },
  {
    id: 'leftSide',
    topic: 'lanes',
    name: ['Keep left', 'Mão inglesa', '左側通行'],
    rule: [
      'In Japan vehicles normally travel on the left. After a turn onto a two-way street, join its left side.',
      'No Japão os veículos normalmente circulam pela esquerda. Ao entrar em uma rua de mão dupla, ocupe o lado esquerdo dela.',
      '日本では車は原則左側通行です。曲がった先が対面通行なら、その道路の左側に入ります。',
    ],
    yes: [
      'After a right turn into a two-way street, I should end up on its left side.',
      'Ao virar à direita para uma rua de mão dupla, devo terminar a curva no lado esquerdo dela.',
      '対面通行の道へ右折した後も、その道路の左側を走る。',
    ],
    no: [
      'On a two-way street without a center line I should normally drive on the right.',
      'Numa rua de mão dupla sem linha central, normalmente devo circular pela direita.',
      '中央線のない対面通行の道では、原則として右側を走る。',
    ],
  },
  {
    id: 'twoLanes',
    topic: 'lanes',
    name: ['Choosing a lane', 'Escolha da faixa', '通行帯の選択'],
    rule: [
      'With two marked lanes going your way, the left is the usual travel lane. Other rules apply when passing, turning or following lane signs.',
      'Com duas faixas demarcadas no seu sentido, normalmente circule na esquerda. Considere as exceções para ultrapassar, virar ou seguir a sinalização.',
      '同じ方向に車両通行帯が二つあるときは原則左側です。追越し、右折、通行区分の指定などの場合は例外があります。',
    ],
    yes: [
      'On a clear road with two lanes in my direction, I normally use the left lane to continue straight.',
      'Numa via livre com duas faixas no meu sentido, em geral uso a esquerda para seguir em frente.',
      '同じ方向に2車線あり、特別な指定もなく空いているとき、通常は左の車線を直進する。',
    ],
    no: [
      'With two lanes going my way, the right lane is normally for slow traffic.',
      'Com duas faixas no mesmo sentido, a direita é normalmente a dos veículos lentos.',
      '同じ方向に2車線あるとき、遅い車は原則右側の車線を走る。',
    ],
  },
  {
    id: 'ambulance',
    topic: 'lanes',
    name: ['Emergency vehicle', 'Veículo de emergência', '緊急自動車'],
    rule: [
      'On a two-way road near an intersection, clear the junction, move left and stop for an approaching emergency vehicle.',
      'Em uma rua de mão dupla junto a um cruzamento, mantenha o cruzamento livre, encoste à esquerda e pare para dar passagem ao veículo em emergência.',
      '対面通行の道路で交差点付近に緊急自動車が近づいたら、交差点を避けて左に寄り一時停止します。',
    ],
    yes: [
      'Near a junction on a two-way road I should keep the junction clear, pull left and stop for an approaching ambulance on an emergency call.',
      'Perto de um cruzamento em via de mão dupla, devo deixar o cruzamento livre, encostar à esquerda e parar para a ambulância em emergência.',
      '対面通行の交差点付近で救急車が緊急走行で近づいたら、交差点を避けて左に寄り一時停止する。',
    ],
    no: [
      'I should stop in the middle of the intersection to make way for an ambulance coming up behind me.',
      'Devo parar no meio do cruzamento para dar passagem à ambulância em emergência que vem atrás.',
      '後ろから救急車が緊急走行で来たら、交差点の真ん中で停止して道を譲る。',
    ],
  },
  {
    id: 'bus',
    topic: 'lanes',
    name: ['Bus leaving a stop', 'Ônibus saindo do ponto', '路線バスの発進'],
    rule: [
      'Let a route bus pull out when it signals from its stop, unless doing so would require sudden braking or swerving.',
      'Deixe o ônibus de linha sair do ponto quando ele sinalizar, salvo se isso exigir uma freada ou desvio brusco.',
      '停留所から発進の合図を出した路線バスを妨げてはいけません。急ブレーキや急ハンドルが必要な場合は例外です。',
    ],
    yes: [
      'A bus ahead signals to leave its stop. I have room to ease off and should let it out.',
      'O ônibus à frente sinaliza a saída do ponto. Tenho espaço para reduzir suavemente e devo deixá-lo sair.',
      '前の路線バスが発進の合図をした。緩やかに減速できるので発進を妨げないようにする。',
    ],
    no: [
      'I should speed up to block a route bus signaling to leave its stop.',
      'Devo acelerar para impedir a saída de um ônibus de linha que está sinalizando no ponto.',
      '発進の合図をしている路線バスを出さないように加速するのがよい。',
    ],
  },
  {
    id: 'island',
    topic: 'lanes',
    name: ['Safety islands', 'Ilhas de segurança', '安全地帯'],
    rule: [
      'A marked safety island is for protection. Keep the car outside its boundaries even when nobody is standing there.',
      'A ilha de segurança demarcada é um espaço de proteção. Mantenha o carro fora dela mesmo quando estiver vazia.',
      '安全地帯は人を保護する場所です。人がいないときも車で中に入ってはいけません。',
    ],
    yes: [
      'I must keep out of a marked safety island even when it is empty.',
      'Preciso ficar fora da ilha de segurança demarcada mesmo quando estiver vazia.',
      '人がいなくても安全地帯に車で入ってはいけない。',
    ],
    no: [
      'An empty safety island can serve as a shortcut around a stopped vehicle.',
      'Uma ilha de segurança vazia pode servir de atalho para contornar um veículo parado.',
      '人のいない安全地帯なら、停止車両を避ける近道に使ってよい。',
    ],
  },
  {
    id: 'obstruction',
    topic: 'lanes',
    name: ['Obstacle on my side', 'Obstáculo do meu lado', '進路上の障害物'],
    rule: [
      'When an obstruction blocks your side of a narrow two-way road, slow or stop and give the oncoming vehicle room first.',
      'Se um obstáculo bloquear seu lado numa via estreita de mão dupla, reduza ou pare e deixe passar primeiro quem vem em sentido contrário.',
      '狭い対面通行の道路で自分の側に障害物があれば、減速や停止をして対向車に道を譲ります。',
    ],
    yes: [
      'A van blocks my side and there is only room for one car. I should wait for the oncoming car to pass.',
      'Uma van bloqueia meu lado e só cabe um carro. Devo esperar o veículo em sentido contrário passar.',
      '自分の側に駐車車両があり1台分しか通れないので、対向車が通過するまで待つ。',
    ],
    no: [
      'An obstacle in my lane gives me priority over oncoming cars.',
      'Um obstáculo na minha faixa me dá preferência sobre o trânsito em sentido contrário.',
      '自分の進路に障害物があるときは、対向車より自分が優先される。',
    ],
  },
  {
    id: 'hiddenCrossing',
    topic: 'people',
    name: ['Obscured crossing', 'Faixa com pouca visibilidade', '見通しの悪い横断歩道'],
    rule: [
      'Slow enough to stop before an unsignaled crossing unless it is clear nobody is crossing or about to cross.',
      'Aproxime-se da faixa sem semáforo em velocidade que permita parar antes dela, salvo se estiver claro que ninguém atravessa nem vai atravessar.',
      '信号のない横断歩道では、渡る人や渡ろうとする人がいないことが明らかな場合を除き、手前で止まれる速度で近づきます。',
    ],
    yes: [
      'A hedge hides part of a crossing without lights. I need to approach at a speed that lets me stop before it.',
      'Uma cerca esconde parte de uma faixa sem semáforo. Preciso me aproximar em velocidade que permita parar antes dela.',
      '植え込みで信号のない横断歩道の一部が見えないので、手前で止まれる速度で近づく。',
    ],
    no: [
      'If a wall hides the pavement by an unsignaled crossing, I can maintain speed until I actually see someone.',
      'Se um muro encobrir a calçada junto à faixa sem semáforo, posso manter a velocidade até ver alguém.',
      '塀で横断歩道の脇が見えなくても、人が実際に見えるまでは減速を考えなくてよい。',
    ],
  },
  {
    id: 'stoppedAtCrossing',
    topic: 'people',
    name: ['Car at a crosswalk', 'Veículo parado antes da faixa', '横断歩道の手前の停止車両'],
    rule: [
      'If a vehicle has stopped at or just before an unsignaled crosswalk, stop before pulling ahead alongside it. A pedestrian may be hidden.',
      'Se outro veículo parou na faixa sem semáforo ou logo antes, pare antes de passar à frente dele pelo lado. Ele pode esconder um pedestre.',
      '信号のない横断歩道やその手前に停止車両があるときは、その横を通って前に出る前に一時停止します。人が隠れているかもしれません。',
    ],
    yes: [
      'A van has stopped just before an unsignaled crosswalk. I must stop before moving ahead of it in the next lane.',
      'Uma van parou logo antes de uma faixa sem semáforo. Devo parar antes de avançar à frente dela pela faixa ao lado.',
      '信号のない横断歩道の手前に車が止まっている。隣の車線からその前に出る前に一時停止が必要だ。',
    ],
    no: [
      'I may roll past a bus stopped just before an unsignaled crossing if I sound my horn first.',
      'Posso passar devagar sem parar por um ônibus parado logo antes de uma faixa sem semáforo se eu buzinar antes.',
      '信号のない横断歩道直前で止まったバスの横は、警音器を鳴らせば一時停止せず前に出られる。',
    ],
  },
  {
    id: 'sidewalk',
    topic: 'people',
    name: ['Across a sidewalk', 'Ao cruzar a calçada', '歩道の横断'],
    rule: [
      'When crossing a sidewalk to enter or leave a driveway, first stop immediately before the sidewalk. Yield to pedestrians.',
      'Para cruzar a calçada ao entrar ou sair de uma garagem, pare logo antes da calçada. Dê passagem aos pedestres.',
      '車庫などへの出入りで歩道を横切るときは、歩道の直前で一時停止し、歩行者の通行を妨げません。',
    ],
    yes: [
      'I must stop before crossing a sidewalk into my driveway even if it looks empty.',
      'Antes de cruzar a calçada para entrar em casa, devo parar mesmo que pareça vazia.',
      '車庫へ入るために歩道を横切るとき、人が見えなくても歩道の手前で一時停止する。',
    ],
    no: [
      'When leaving a driveway, looking both ways alone is enough to cross the sidewalk without stopping.',
      'Ao sair da garagem, basta olhar para os dois lados para cruzar a calçada sem parar.',
      '車庫から出るときは、左右を見れば歩道の手前で止まる必要はない。',
    ],
  },
  {
    id: 'noCrosswalk',
    topic: 'people',
    name: ['Unmarked crossing', 'Cruzamento sem faixa', '横断歩道のない交差点'],
    rule: [
      'At or near an intersection without a crosswalk, do not obstruct a pedestrian who is crossing the road.',
      'Num cruzamento sem faixa, ou nas proximidades, não impeça a passagem de quem está atravessando a rua.',
      '横断歩道のない交差点やその近くでも、道路を渡っている歩行者の通行を妨げてはいけません。',
    ],
    yes: [
      'I still need to let someone already crossing at an unmarked junction pass.',
      'Mesmo sem faixa pintada no cruzamento, devo deixar passar quem já está atravessando.',
      '横断歩道がない交差点でも横断中の人の通行を妨げてはいけない。',
    ],
    no: [
      'At a junction with no painted crosswalk I may force a crossing pedestrian to stop.',
      'Num cruzamento sem faixa, posso obrigar o pedestre que está atravessando a parar.',
      '横断歩道のない交差点では、横断中の人を止めて車が先に進んでよい。',
    ],
  },
  {
    id: 'schoolBus',
    topic: 'people',
    name: ['Stopped school bus', 'Transporte escolar parado', '通学通園バス'],
    rule: [
      'Pass a stopped school or nursery bus slowly enough to stop immediately and check carefully for children.',
      'Ao passar por um ônibus escolar parado, avance devagar o suficiente para parar imediatamente e observe se há crianças.',
      '止まっている通学通園バスのそばを通るときは、徐行して子供の安全を確かめます。',
    ],
    yes: [
      'I should proceed very slowly as I pass a stopped school bus.',
      'Devo passar bem devagar ao lado de um ônibus escolar parado.',
      '停止中の通学バスのそばでは徐行して安全を確かめる。',
    ],
    no: [
      'I can pass a stopped school bus at normal speed if I see no children yet.',
      'Posso passar por um ônibus escolar parado na velocidade normal se ainda não vejo crianças.',
      '子供がまだ見えなければ、停止中の通学バスのそばを通常の速度で通ってよい。',
    ],
  },
  {
    id: 'childAlone',
    topic: 'people',
    name: ['Child walking alone', 'Criança desacompanhada', '一人歩きの子供'],
    rule: [
      'Be ready for unexpected movement. Stop or proceed at a crawl so a child walking alone can pass safely.',
      'Preveja movimentos inesperados. Pare ou passe bem devagar para proteger uma criança que anda sozinha.',
      '子供の急な動きを予測します。一人で歩く子供が安全に通れるよう、一時停止や徐行をします。',
    ],
    yes: [
      'Near a child walking alone I should slow to a crawl or stop for their safety.',
      'Perto de uma criança caminhando sozinha devo avançar bem devagar ou parar para protegê-la.',
      '子供が一人で歩いているときは、安全のため徐行か一時停止をする。',
    ],
    no: [
      'If a child is walking alone at the edge of the road, a quick honk replaces slowing down.',
      'Se uma criança caminha sozinha à beira da via, uma buzinada rápida substitui a redução de velocidade.',
      '道端を一人で歩く子供には、減速する代わりに短く警音器を鳴らせばよい。',
    ],
  },
  {
    id: 'cane',
    topic: 'people',
    name: ['White cane or guide dog', 'Bengala branca ou cão-guia', '白いつえ・盲導犬'],
    rule: [
      'Stop or slow to a crawl near a person using a white cane or a guide dog so they can move safely.',
      'Pare ou passe bem devagar perto de uma pessoa com bengala branca ou cão-guia, permitindo que ela circule com segurança.',
      '白いつえを持つ人や盲導犬を連れた人が安全に通れるよう、一時停止か徐行をします。',
    ],
    yes: [
      'I should be prepared to stop to protect a person walking with a guide dog.',
      'Devo estar pronto para parar para proteger uma pessoa com cão-guia.',
      '盲導犬を連れた人の安全を守るため、必要なら一時停止する。',
    ],
    no: [
      'When a guide dog is present, I need not slow or stop to protect its handler.',
      'Se houver cão-guia, não preciso reduzir nem parar para proteger quem está com ele.',
      '盲導犬がいるなら、その人の安全のために徐行や一時停止をする必要はない。',
    ],
  },
  {
    id: 'clearance',
    topic: 'people',
    name: ['Passing a pedestrian', 'Passagem junto a pedestre', '歩行者との間隔'],
    rule: [
      'Leave a safe gap beside a pedestrian. If there is too little space, slow to a crawl and wait if necessary.',
      'Deixe uma distância lateral segura do pedestre. Se o espaço for insuficiente, avance bem devagar e espere se for preciso.',
      '歩行者のそばでは安全な間隔をとります。間隔がとれないときは徐行し、必要なら待ちます。',
    ],
    yes: [
      'With little space beside a pedestrian, I need to slow enough to stop immediately.',
      'Com pouco espaço ao lado de um pedestre, preciso reduzir até conseguir parar imediatamente.',
      '歩行者との間に安全な間隔がとれないときは徐行する。',
    ],
    no: [
      'I may pass close to a pedestrian without slowing if I stay under the posted limit.',
      'Posso passar bem perto de um pedestre sem reduzir se estiver abaixo do limite da via.',
      '制限速度以下なら、歩行者のすぐそばを減速せずに通過できる。',
    ],
  },
  {
    id: 'stopping',
    topic: 'speed',
    name: ['Stopping distance', 'Distância de parada', '停止距離'],
    rule: [
      'Include the distance traveled while you react and the distance the car travels while the brakes slow it to a stop.',
      'Some a distância percorrida durante a reação à distância de frenagem até parar.',
      '危険を感じてからブレーキが効き始めるまでの空走距離と、その後の制動距離の合計が停止距離です。',
    ],
    yes: [
      'The car covers some distance before the brakes begin to work.',
      'O carro percorre certa distância antes de os freios começarem a agir.',
      '危険に気づいてからブレーキが効き始めるまでにも車は進む。',
    ],
    no: [
      'Total stopping distance begins only when the brakes start working.',
      'A distância total de parada só começa a contar quando os freios já estão agindo.',
      '停止距離はブレーキが効き始めてから止まるまでの距離だけを指す。',
    ],
  },
  {
    id: 'following',
    topic: 'speed',
    name: ['Following distance', 'Distância de segurança', '車間距離'],
    rule: [
      'Leave enough room to stop even if the driver ahead brakes suddenly. Reassess the gap when the speed or surface changes.',
      'Deixe espaço para parar mesmo se o veículo à frente frear de repente. Reavalie a distância quando a velocidade ou o piso mudar.',
      '前車が急停止しても追突しない間隔をとります。速度や路面の状態に応じて車間距離を調節します。',
    ],
    yes: [
      'I should leave enough room for the car ahead to stop suddenly.',
      'Devo manter espaço suficiente para o caso de o carro da frente parar de repente.',
      '前車の急停止を想定して車間距離をとる。',
    ],
    no: [
      'At any speed, a gap equal to the length of one car is sufficient.',
      'Em qualquer velocidade basta manter um carro de distância.',
      'どんな速度でも車1台分の車間距離があれば十分だ。',
    ],
  },
  {
    id: 'wetRoad',
    topic: 'speed',
    name: ['Grip and braking', 'Aderência e frenagem', '路面と制動距離'],
    rule: [
      'A wet road can increase braking distance. Slow down and leave more space ahead.',
      'O piso molhado pode aumentar a distância de frenagem. Reduza a velocidade e amplie o espaço à frente.',
      'ぬれた路面では制動距離が長くなります。速度を落として車間距離を広げます。',
    ],
    yes: [
      'At the same speed, the car can take longer to stop on a wet road.',
      'Na mesma velocidade, o carro pode demorar mais para parar no piso molhado.',
      '同じ速度でも路面がぬれていると停止までの距離が延びることがある。',
    ],
    no: [
      'I can shorten the usual following distance when the pavement is wet.',
      'Posso encurtar a distância de segurança habitual quando o asfalto está molhado.',
      '路面がぬれていれば、普段より車間距離を短くしてよい。',
    ],
  },
  {
    id: 'hardBrake',
    topic: 'speed',
    name: ['Sudden braking', 'Frenagem brusca', '急ブレーキ'],
    rule: [
      'Brake progressively in normal driving. Sudden braking is for situations where you have no alternative to avoid danger.',
      'Em condições normais, freie progressivamente. Reserve a freada brusca para quando for inevitável para evitar perigo.',
      '通常は余裕をもって減速します。危険を避けるためにやむを得ない場合以外、急ブレーキは禁止です。',
    ],
    yes: [
      'Sudden braking can be necessary to avoid an immediate danger.',
      'Uma freada brusca pode ser necessária para evitar perigo imediato.',
      '危険を避けるためやむを得ず急ブレーキをかける場合がある。',
    ],
    no: [
      'I may brake sharply to warn a driver who is following too closely.',
      'Posso frear bruscamente para advertir o motorista que está colado atrás.',
      '後続車が近すぎるときは警告のため急ブレーキをかけてよい。',
    ],
  },
  {
    id: 'safeLimit',
    topic: 'speed',
    name: ['Choosing a safe speed', 'Velocidade segura', '安全な速度'],
    rule: [
      'The speed limit is the upper boundary. Choose a lower speed when pedestrians, visibility or the road surface call for it.',
      'O limite é o valor máximo. Adote uma velocidade menor conforme os pedestres, a visibilidade e as condições da via.',
      '最高速度は上限です。歩行者や見通し、路面の状態によってはそれより遅く走ります。',
    ],
    yes: [
      'I may need to drive well below the maximum when I cannot see far ahead.',
      'Com pouca visibilidade posso precisar dirigir bem abaixo da velocidade máxima.',
      '見通しが悪いときは最高速度を大きく下回る速度が必要なこともある。',
    ],
    no: [
      'Driving at the maximum posted speed is always safe on a narrow road.',
      'Numa estrada estreita é sempre seguro dirigir na velocidade máxima indicada.',
      '狭い道でも標識の最高速度で走れば常に安全である。',
    ],
  },
  {
    id: 'turnTiming',
    topic: 'changing',
    name: ['Signaling a turn', 'Seta para virar', '右左折の合図'],
    rule: [
      'At an ordinary intersection, start signaling 30 m before the turn. Signal on the side you will turn toward.',
      'Em um cruzamento comum, comece a sinalizar 30 m antes da conversão. Use a seta do lado para o qual vai virar.',
      '通常の交差点で右左折するときは、交差点の30メートル手前で曲がる方向の合図を出します。',
    ],
    yes: [
      'For a left turn at an ordinary junction I signal left 30 m before it.',
      'Para virar à esquerda num cruzamento comum, aciono a seta esquerda 30 m antes dele.',
      '通常の交差点で左折するときは、30メートル手前で左の合図を出す。',
    ],
    no: [
      'For a right turn at an ordinary junction I wait until I turn the wheel to signal.',
      'Para virar à direita num cruzamento comum, espero começar a virar o volante para dar seta.',
      '通常の交差点ではハンドルを右に切り始めてから右折の合図を出せばよい。',
    ],
  },
  {
    id: 'laneTiming',
    topic: 'changing',
    name: ['Signaling a lane change', 'Seta para mudar de faixa', '進路変更の合図'],
    rule: [
      'For a lane change in the same direction, check first and signal about three seconds before moving over. Recheck before crossing.',
      'Para mudar de faixa no mesmo sentido, confira o trânsito e sinalize cerca de três segundos antes do deslocamento. Verifique de novo antes de mudar.',
      '同じ方向に進みながら進路を変えるときは、安全を確かめて約3秒前に合図を出し、移る前に再確認します。',
    ],
    yes: [
      'I signal about three seconds before starting a lane change.',
      'Aciono a seta cerca de três segundos antes de começar a mudar de faixa.',
      '進路変更の約3秒前に合図を出す。',
    ],
    no: [
      'The signal for a normal lane change starts exactly 30 m before I move over, regardless of speed.',
      'Para uma mudança comum de faixa devo sinalizar exatamente 30 m antes de me deslocar, em qualquer velocidade.',
      '通常の進路変更の合図は、速度にかかわらず必ず30メートル手前で出す。',
    ],
  },
  {
    id: 'cancel',
    topic: 'changing',
    name: ['Canceling a signal', 'Desligar a seta', '合図の終了'],
    rule: [
      'Keep the signal on throughout the maneuver and cancel it promptly when finished. A forgotten signal misleads other drivers.',
      'Mantenha a seta durante a manobra e desligue-a ao terminar. Uma seta esquecida confunde os outros motoristas.',
      '動作を終えるまで合図を続け、終わったら速やかにやめます。消し忘れは周りの誤解を招きます。',
    ],
    yes: [
      'After completing a lane change I should check that my indicator is off.',
      'Ao terminar de mudar de faixa, devo conferir se a seta desligou.',
      '進路変更が終わったら方向指示器が消えたか確認する。',
    ],
    no: [
      'I should cancel my signal as soon as the car starts moving sideways.',
      'Devo desligar a seta assim que o carro começar a se deslocar para o lado.',
      '横に移動し始めたら、進路変更の途中でもすぐに合図をやめる。',
    ],
  },
  {
    id: 'merging',
    topic: 'changing',
    name: ['Finding a safe gap', 'Espaço para mudar de faixa', '進路変更の判断'],
    rule: [
      'A signal communicates intent. Wait if moving into the lane would force the next driver to brake or swerve sharply.',
      'A seta comunica sua intenção. Espere se a mudança obrigar o motorista de trás a frear ou desviar bruscamente.',
      '合図は意思を知らせるものです。後続車に急ブレーキや急ハンドルを強いる場合は進路を変えません。',
    ],
    yes: [
      'Even after signaling, I must wait if moving over would make the car behind brake sharply.',
      'Mesmo com a seta ligada, devo esperar se minha mudança levar o carro de trás a frear bruscamente.',
      '合図を出していても、後続車に急ブレーキを強いるなら進路を変えてはいけない。',
    ],
    no: [
      'Signaling for three seconds gives me the right to move over immediately, even into a small gap.',
      'Depois de três segundos com a seta ligada tenho direito de entrar imediatamente, mesmo num espaço apertado.',
      '3秒間合図を出せば、狭い隙間でも優先して進路を変えられる。',
    ],
  },
  {
    id: 'laneDivider',
    topic: 'changing',
    name: ['Yellow lane divider', 'Divisória amarela', '黄色の車線境界線'],
    rule: [
      'A solid yellow lane boundary on your side prohibits crossing it to change lanes. Plan your lane choice early.',
      'Uma linha amarela contínua do seu lado entre faixas impede cruzá-la para mudar de faixa. Escolha a faixa com antecedência.',
      '自分側の車線境界線が黄色の実線の場合、その線を越えて進路変更はできません。早めに車線を選びます。',
    ],
    yes: [
      'I must plan my lane choice before a solid yellow line prohibits changing lanes.',
      'Preciso escolher minha faixa antes do trecho em que a linha amarela contínua impede a mudança.',
      '黄色の実線で進路変更が禁止される手前で車線を選ぶ必要がある。',
    ],
    no: [
      'If I miss my turn lane, I may cross a solid yellow lane divider just by signaling.',
      'Se perder a faixa de conversão, basta dar seta para poder cruzar a divisória amarela contínua.',
      '曲がる車線を間違えたら、合図を出せば黄色の実線を越えて車線変更できる。',
    ],
  },
  {
    id: 'horn',
    topic: 'changing',
    name: ['When to use the horn', 'Quando usar a buzina', '警音器'],
    rule: [
      'Use the horn where required by signs or when unavoidable to prevent danger. Avoid using it to express impatience.',
      'Buzine onde a sinalização exigir ou quando for inevitável para evitar perigo. Evite usar a buzina para demonstrar impaciência.',
      '標識で指定された場所や危険を避けるためやむを得ない場合に警音器を使います。相手を急かすためには使いません。',
    ],
    yes: [
      'I may use the horn when it is unavoidable to prevent a collision.',
      'Posso buzinar quando for inevitável para evitar uma colisão.',
      '衝突を避けるためにやむを得ない場合は警音器を使える。',
    ],
    no: [
      'I may honk simply because the driver in front takes a moment to move on green.',
      'Posso buzinar só porque o motorista da frente demorou um instante para sair no verde.',
      '青信号で前の車の発進が少し遅いというだけで警音器を鳴らしてよい。',
    ],
  },
  {
    id: 'passingSide',
    topic: 'overtaking',
    name: ['Passing side', 'Lado da ultrapassagem', '追越しの側方'],
    rule: [
      'Normally overtake on the right. An exception is a car already positioned toward the center of a two-way road to turn right. Pass it on the left only if legal and safe.',
      'Em geral, ultrapasse pela direita. Se o carro à frente já se posicionou no centro da via de mão dupla para virar à direita, passe pela esquerda apenas se for permitido e seguro.',
      '追越しは原則右側です。前車が右折のため道路の中央に寄っている場合は、安全に通行できるときに左側を通ります。',
    ],
    yes: [
      'To overtake a car continuing straight where permitted, I normally pass on its right.',
      'Para ultrapassar um carro que segue em frente onde a manobra é permitida, normalmente passo pela direita.',
      '直進中の車を追越し可能な場所で追い越すときは、原則その右側を通る。',
    ],
    no: [
      'Because Japan keeps left, an ordinary overtake of a car going straight is normally on its left.',
      'Como no Japão se dirige pela esquerda, a ultrapassagem comum de um carro que segue reto é pela esquerda.',
      '日本は左側通行なので、直進している車を追い越すときは原則その左側を通る。',
    ],
  },
  {
    id: 'passed',
    topic: 'overtaking',
    name: ['Being overtaken', 'Ao ser ultrapassado', '追い越されるとき'],
    rule: [
      'Do not speed up until the other car has finished passing you. Keep a predictable path.',
      'Não acelere até que o outro veículo termine a ultrapassagem. Mantenha uma trajetória previsível.',
      '追い越されるときは、相手が追越しを終えるまで速度を上げてはいけません。進路を安定させます。',
    ],
    yes: [
      'When a car is overtaking me I must wait until it finishes before increasing speed.',
      'Quando um carro está me ultrapassando, devo esperar a manobra terminar antes de aumentar a velocidade.',
      '追い越されている間は、相手が追越しを終えるまで速度を上げない。',
    ],
    no: [
      'As long as I am below the limit I may accelerate while someone is passing me.',
      'Se estiver abaixo do limite, posso acelerar enquanto outro carro me ultrapassa.',
      '最高速度以下なら、追い越されている途中でも速度を上げてよい。',
    ],
  },
  {
    id: 'crossingPass',
    topic: 'overtaking',
    name: ['Passing near a crossing', 'Ultrapassagem perto da faixa', '横断歩道付近の追越し'],
    rule: [
      'Do not pass a moving car on an unsignaled crosswalk or in the 30 m leading up to it. This also applies when staying in your own lane.',
      'Não passe à frente de um carro em movimento sobre uma faixa sem semáforo nem nos 30 m anteriores. Isso vale mesmo sem mudar de faixa.',
      '信号のない横断歩道とその手前30メートル以内では、走行中の他の車の追越しも追抜きも禁止です。',
    ],
    yes: [
      'At 20 m before an unsignaled crosswalk I must not overtake a moving car.',
      'A 20 m de uma faixa sem semáforo não posso ultrapassar um carro em movimento.',
      '信号のない横断歩道の手前20メートルでは、走行中の車を追い越せない。',
    ],
    no: [
      'The restriction on passing a moving car before an unsignaled crosswalk starts only 5 m from it.',
      'A proibição de ultrapassar um carro em movimento antes de uma faixa sem semáforo começa apenas 5 m antes dela.',
      '信号のない横断歩道の手前で追越しが禁止されるのは5メートル以内だけである。',
    ],
  },
  {
    id: 'passingCheck',
    topic: 'overtaking',
    name: ['Before overtaking', 'Antes de ultrapassar', '追越し前の確認'],
    rule: [
      'Confirm that passing is legal. Look ahead and behind and make sure you can return safely without impeding another vehicle.',
      'Confirme que pode ultrapassar. Confira a frente e a traseira e garanta espaço para voltar sem atrapalhar outro veículo.',
      '追越しが許される場所かを確かめ、前後を確認し、他車を妨げずに戻れる余地を見ます。',
    ],
    yes: [
      'I need space to return safely before I start overtaking.',
      'Antes de começar a ultrapassagem preciso ter espaço para retornar com segurança.',
      '追越しを始める前に、安全に元の進路に戻れる余地を確かめる。',
    ],
    no: [
      'An empty stretch ahead means there is no need to look behind before overtaking.',
      'Se o trecho à frente está vazio, não preciso olhar para trás antes de ultrapassar.',
      '前方が空いていれば、追越し前に後方を確認する必要はない。',
    ],
  },
  {
    id: 'railPass',
    topic: 'overtaking',
    name: ['Passing near tracks', 'Ultrapassagem nos trilhos', '踏切付近の追越し'],
    rule: [
      'Do not overtake a motor car at a level crossing or within the 30 m before it. Approach in order.',
      'Não ultrapasse um automóvel na passagem de nível nem nos 30 m anteriores. Mantenha a ordem de chegada.',
      '踏切とその手前30メートル以内では自動車の追越しは禁止です。順番に進みます。',
    ],
    yes: [
      'Overtaking a car 15 m before a level crossing is prohibited.',
      'É proibido ultrapassar um automóvel 15 m antes de uma passagem de nível.',
      '踏切の手前15メートルで自動車を追い越してはいけない。',
    ],
    no: [
      'I may overtake a car 10 m before a railway crossing if the barriers are up.',
      'Posso ultrapassar um carro 10 m antes da passagem de nível se as cancelas estiverem levantadas.',
      '遮断機が上がっていれば、踏切の手前10メートルで自動車を追い越してよい。',
    ],
  },
  {
    id: 'turnLeft',
    topic: 'junctions',
    name: ['Left turn', 'Conversão à esquerda', '左折'],
    rule: [
      'For a normal left turn, move close to the left edge in advance. Look for cyclists alongside and turn slowly along the corner.',
      'Na conversão comum à esquerda, aproxime-se da borda esquerda com antecedência. Confira os ciclistas ao lado e contorne a esquina devagar.',
      '左折前にできるだけ左端に寄せます。左後方の自転車などを確認し、交差点の端に沿って徐行します。',
    ],
    yes: [
      'Before turning left, I should check for a bicycle coming up on my left.',
      'Antes de virar à esquerda devo conferir se vem alguma bicicleta pela minha esquerda.',
      '左折する前に、左後方から近づく自転車を確認する。',
    ],
    no: [
      'At a normal junction in a small car I should swing out right before turning left.',
      'Num cruzamento comum, dirigindo um carro pequeno, devo abrir para a direita antes de virar à esquerda.',
      '普通の交差点で小型の乗用車を左折させる前には、いったん右に大きく膨らむのがよい。',
    ],
  },
  {
    id: 'turnRight',
    topic: 'junctions',
    name: ['Right turn', 'Conversão à direita', '右折'],
    rule: [
      'When turning right from an ordinary two-way road, approach near the center line without crossing it and turn slowly just inside the junction center.',
      'Para virar à direita a partir de uma via comum de mão dupla, aproxime-se da linha central sem invadi-la e vire devagar pelo lado interno do centro do cruzamento.',
      '通常の対面通行の道路から右折するときは、あらかじめ中央に寄り、交差点の中心のすぐ内側を徐行します。',
    ],
    yes: [
      'On a two-way street I normally move toward the center of the road before turning right.',
      'Em via de mão dupla, normalmente me aproximo do centro da via antes de virar à direita.',
      '対面通行の道路では、通常は右折前に道路の中央に寄る。',
    ],
    no: [
      'I should wait on the oncoming side of the center line before making a right turn.',
      'Antes de virar à direita devo esperar do outro lado da linha central, na contramão.',
      '右折待ちをするときは中央線を越えて対向車線で待つ。',
    ],
  },
  {
    id: 'oncoming',
    topic: 'junctions',
    name: ['Yield on a right turn', 'Preferência ao virar à direita', '右折時の優先関係'],
    rule: [
      'When turning right on a common green signal, let oncoming vehicles going straight or turning left clear the junction. Check for motorcycles behind larger vehicles.',
      'Ao virar à direita no verde comum, dê passagem ao trânsito contrário que segue reto ou vira à esquerda. Procure motos atrás de veículos maiores.',
      '通常の青信号で右折するときは、対向する直進車や左折車の進行を妨げません。大型車の陰の二輪車にも注意します。',
    ],
    yes: [
      'Even if I enter first, I must avoid blocking oncoming traffic going straight when I turn right on a common green.',
      'Mesmo entrando primeiro no cruzamento, ao virar à direita no verde comum devo dar passagem a quem vem em sentido contrário e segue reto.',
      '通常の青信号で先に交差点に入っても、右折時に対向直進車を妨げてはいけない。',
    ],
    no: [
      'At a common green light my right turn takes priority over an oncoming left turn.',
      'No verde comum, minha conversão à direita tem preferência sobre quem vem em sentido contrário e vira à esquerda.',
      '通常の青信号での右折は、対向車の左折より優先される。',
    ],
  },
  {
    id: 'blocked',
    topic: 'junctions',
    name: ['Blocked exit', 'Saída bloqueada', '交差点の渋滞'],
    rule: [
      'Wait outside a junction if congestion ahead could leave you stuck across the path of cross traffic, even with a green signal.',
      'Mesmo no verde, espere fora do cruzamento se a fila adiante puder deixar seu carro bloqueando o trânsito transversal.',
      '青信号でも、先の渋滞で交差点内に取り残され、交差する交通の妨げになるおそれがあれば手前で待ちます。',
    ],
    yes: [
      'The light is green but my exit is blocked. I should wait if entering would block cross traffic.',
      'O sinal está verde, mas a saída está bloqueada. Se minha entrada impedir o tráfego transversal, devo esperar.',
      '青信号でも、先が詰まって交差道路をふさぐおそれがあるので手前で待つ。',
    ],
    no: [
      'A green light lets me enter a queue even if my car will block the center of the junction.',
      'O verde me permite avançar na fila mesmo que meu carro fique bloqueando o centro do cruzamento.',
      '青信号なら渋滞で交差点の中央をふさぐことが分かっていても進入できる。',
    ],
  },
  {
    id: 'equalRoads',
    topic: 'junctions',
    name: ['Equal roads', 'Vias de mesma largura', '同程度の道幅の交差点'],
    rule: [
      'Where two roads of similar width meet without signals, priority designations or stop signs, do not impede vehicles coming from your left.',
      'Em cruzamento sem semáforo, preferência indicada ou placa de parada, com vias de largura semelhante, dê passagem aos veículos que vêm pela esquerda.',
      '交通整理も優先指定も一時停止の標識もなく同程度の道幅の交差点では、左から来る車の進行を妨げません。',
    ],
    yes: [
      'Two straight-moving cars meet at an uncontrolled junction of equal roads with no priority signs. I must let the car from my left proceed.',
      'Dois carros seguem em frente num cruzamento de vias iguais, sem sinalização nem agente. Devo dar passagem ao que vem da esquerda.',
      '交通整理や優先指定などのない同じ幅の交差点で、互いに直進する場合は左からの車を妨げない。',
    ],
    no: [
      'At an uncontrolled crossing of equal roads without priority signs the car from my right always has priority.',
      'Num cruzamento de vias iguais sem sinalização nem agente, o carro da direita sempre tem preferência.',
      '交通整理も優先指定もない同じ幅の交差点では、必ず右からの車が優先する。',
    ],
  },
  {
    id: 'wideRoad',
    topic: 'junctions',
    name: ['Wider road', 'Via mais larga', '幅の広い交差道路'],
    rule: [
      'At an uncontrolled junction, if the crossing road clearly is wider and neither road has a priority designation, slow to a crawl and yield to its traffic.',
      'Num cruzamento sem controle ou preferência indicada, se a via transversal for claramente mais larga, avance bem devagar e dê passagem ao trânsito dela.',
      '交通整理や優先指定がなく、交差する道路の幅が明らかに広いときは、徐行してその道路の車の通行を妨げません。',
    ],
    yes: [
      'Where neither road has priority signs or signals, I yield to vehicles on a clearly wider crossing road.',
      'Sem placas de preferência nem semáforo, dou passagem aos veículos da via transversal claramente mais larga.',
      '優先指定も交通整理もなく、交差道路が明らかに広いので、そちらの車に道を譲る。',
    ],
    no: [
      'At an uncontrolled junction, arriving first from the much narrower road automatically gives me priority over the wider road.',
      'Num cruzamento sem controle, chegar primeiro pela rua bem mais estreita automaticamente me dá preferência sobre a via mais larga.',
      '交通整理のない交差点では、明らかに狭い道からでも先に着けば必ず広い道路の車より優先される。',
    ],
  },
  {
    id: 'roundabout',
    topic: 'junctions',
    name: ['Roundabout', 'Rotatória', '環状交差点'],
    rule: [
      'At a designated roundabout in Japan, enter slowly, yield to traffic already circulating and travel clockwise.',
      'Em uma rotatória sinalizada no Japão, entre bem devagar, dê passagem a quem já circula e siga no sentido horário.',
      '環状交差点では徐行して入り、すでに中を走っている車の進行を妨げず、時計回りに通行します。',
    ],
    yes: [
      'At a designated roundabout, vehicles already circulating take priority over me as I enter.',
      'Numa rotatória sinalizada, os veículos que já circulam têm preferência sobre mim quando entro.',
      '環状交差点に入るときは、中を通行している車の進行を妨げてはいけない。',
    ],
    no: [
      'In a designated Japanese roundabout I drive counterclockwise.',
      'Em uma rotatória sinalizada no Japão, circulo no sentido anti-horário.',
      '日本の環状交差点では反時計回りに通行する。',
    ],
  },
  {
    id: 'officer',
    topic: 'junctions',
    name: ['Police directions', 'Ordem do agente', '警察官の手信号'],
    rule: [
      'If a police officer directing traffic gives a hand signal different from the traffic light, follow the officer.',
      'Se o gesto de um policial que organiza o trânsito divergir do semáforo, siga a ordem do policial.',
      '警察官が交通整理をしているときは、信号機と手信号が違っても警察官の手信号に従います。',
    ],
    yes: [
      'The light is green, but the officer directing traffic signals me to stop. I must stop.',
      'O sinal está verde, mas o policial que controla o trânsito manda parar. Devo parar.',
      '信号が青でも交通整理中の警察官が停止を指示したら止まる。',
    ],
    no: [
      'I should follow the traffic light whenever it conflicts with the hand signal of a police officer directing traffic.',
      'Quando houver conflito entre o semáforo e o gesto do policial que orienta o trânsito, devo seguir o semáforo.',
      '交通整理をしている警察官の手信号と信号機が違う場合は信号機に従う。',
    ],
  },
  {
    id: 'blindJunction',
    topic: 'junctions',
    name: ['Blind junction', 'Cruzamento sem visibilidade', '見通しの悪い交差点'],
    rule: [
      'When the view to the sides is obstructed at an uncontrolled junction and you are not on a priority road, slow enough to stop immediately.',
      'Sem controle de trânsito e fora de via preferencial, se a visão lateral estiver obstruída no cruzamento, reduza até conseguir parar imediatamente.',
      '交通整理のない交差点で優先道路を走っていない場合、左右が見通せなければ徐行します。',
    ],
    yes: [
      'At an uncontrolled blind junction off a priority road I must slow to a crawl even without a slow sign.',
      'Num cruzamento de visibilidade ruim, sem controle e fora de via preferencial, devo avançar bem devagar mesmo sem placa de redução de velocidade.',
      '交通整理がなく優先道路でもない、左右が見えない交差点では、徐行の標識がなくても徐行する。',
    ],
    no: [
      'When walls hide both sides at a junction of two equal roads without signals, I can keep my usual speed until I hear a horn.',
      'Se muros escondem os dois lados num cruzamento de vias iguais sem sinalização, posso manter a velocidade até ouvir uma buzina.',
      '信号や優先指定のない同幅の交差点で左右を塀に遮られても、警音器が聞こえるまでは普段の速度で進める。',
    ],
  },
  {
    id: 'selectDrive',
    topic: 'automatic',
    name: ['Selecting D or R', 'Seleção de D ou R', 'ＤとＲの選択'],
    rule: [
      'With the car stopped, hold the brake firmly while selecting D for forward or R for reverse. Verify the gear before moving.',
      'Com o carro parado, mantenha o freio pressionado ao selecionar D para frente ou R para ré. Confira a posição antes de sair.',
      '停止中にブレーキをしっかり踏み、前進はＤ、後退はＲに入れます。動く前に選んだ位置を確認します。',
    ],
    yes: [
      'Before reversing an automatic car, I hold the brake and verify that I have selected R.',
      'Antes de dar ré com o automático, seguro o freio e verifico se selecionei R.',
      'ＡＴ車で後退するときは、ブレーキを踏んでＲに入れたことを確認する。',
    ],
    no: [
      'To move off in an automatic I should press the accelerator as I shift from P to D.',
      'Para sair com o automático, devo pisar no acelerador enquanto passo de P para D.',
      'ＡＴ車の発進時はアクセルを踏みながらＰからＤに入れる。',
    ],
  },
  {
    id: 'creep',
    topic: 'automatic',
    name: ['Automatic creep', 'Movimento sem acelerar', 'クリープ現象'],
    rule: [
      'Many automatic cars start moving slowly in D or R when you release the brake, even without accelerator input.',
      'Em muitos carros automáticos, soltar o freio em D ou R faz o carro se deslocar lentamente, mesmo sem acelerar.',
      '多くのＡＴ車はＤやＲでブレーキを緩めると、アクセルを踏まなくてもゆっくり動きます。',
    ],
    yes: [
      'A car in D may roll forward as I ease off the brake, without pressing the accelerator.',
      'Um carro em D pode avançar quando alivio o freio, mesmo sem tocar no acelerador.',
      'Ｄのままブレーキを緩めると、アクセルを踏まずに前進することがある。',
    ],
    no: [
      'With R selected an automatic car cannot move unless I press the accelerator.',
      'Em R, um carro automático não pode se mover sem que eu pise no acelerador.',
      'Ｒに入れたＡＴ車は、アクセルを踏まない限り動かない。',
    ],
  },
  {
    id: 'holdBrake',
    topic: 'automatic',
    name: ['Waiting at lights', 'Espera no semáforo', '信号待ち'],
    rule: [
      'For a brief stop in D, hold the foot brake firmly to prevent creeping into the vehicle in front.',
      'Em uma parada breve em D, mantenha o pedal do freio firme para impedir que o carro avance sobre o veículo da frente.',
      'Ｄに入れたまま短く停止するときは、クリープによる追突を防ぐためブレーキをしっかり踏み続けます。',
    ],
    yes: [
      'When waiting briefly in D without brake hold, I should keep the brake pedal depressed.',
      'Numa espera breve em D sem retenção automática, devo manter o pedal de freio pressionado.',
      '自動ブレーキ保持のないＡＴ車でＤのまま信号待ちをするときは、ブレーキを踏み続ける。',
    ],
    no: [
      'With D selected on a flat road, removing my foot from the accelerator alone guarantees the car will stay still.',
      'Em D numa rua plana, tirar o pé do acelerador basta para garantir que o carro fique parado.',
      '平地でＤに入れていれば、アクセルから足を離すだけで確実に止まったままでいられる。',
    ],
  },
  {
    id: 'autoStart',
    topic: 'automatic',
    name: ['Starting an automatic', 'Partida do automático', 'ＡＴ車の始動'],
    rule: [
      'Check the parking brake and select P on a conventional automatic. Locate both pedals and press the brake before starting.',
      'No automático convencional, confira o freio de mão e a posição P. Localize os dois pedais e pressione o freio antes de dar partida.',
      '一般的なＡＴ車の始動前は、駐車ブレーキとＰの位置を確認し、ペダルを確かめてブレーキを踏みます。',
    ],
    yes: [
      'I should check the parking brake and P position before starting a conventional automatic.',
      'Antes de dar partida no automático convencional, devo conferir o freio de mão e a posição P.',
      '一般的なＡＴ車の始動前に、駐車ブレーキとＰの位置を確認する。',
    ],
    no: [
      'It is best to find out which pedal is the brake only after the car starts moving.',
      'É melhor descobrir qual pedal é o freio só depois de o carro começar a andar.',
      'ブレーキペダルの位置は、車が動き出してから初めて確かめるのがよい。',
    ],
  },
  {
    id: 'railStop',
    topic: 'hazards',
    name: ['Crossing the tracks', 'Travessia dos trilhos', '踏切の安全確認'],
    rule: [
      'At a level crossing without a road traffic signal, stop before the line or the tracks. Look and listen in both directions, even behind another car.',
      'Na passagem de nível sem semáforo viário, pare antes da linha ou dos trilhos. Olhe e escute nos dois sentidos mesmo seguindo outro carro.',
      '道路の信号機がない踏切では、前車に続くときも停止線か踏切の直前で止まり、目と耳で左右を確認します。',
    ],
    yes: [
      'The car ahead has just crossed unsignaled tracks. I still need to make my own stop and check.',
      'O carro à frente acabou de cruzar os trilhos sem semáforo viário. Também preciso parar e conferir.',
      '道路の信号機がない踏切で、前車が渡った直後でも自分で一時停止して確認する。',
    ],
    no: [
      'At a crossing without a road traffic signal, a raised barrier lets me follow the car ahead without stopping.',
      'Na passagem sem semáforo viário, a cancela levantada permite seguir o carro da frente sem parar.',
      '信号機のない踏切で遮断機が上がっていれば、一時停止せず前車に続いてよい。',
    ],
  },
  {
    id: 'railQueue',
    topic: 'hazards',
    name: ['Queue beyond the tracks', 'Fila depois dos trilhos', '踏切の先の渋滞'],
    rule: [
      'Wait until there is room for the whole car to clear the crossing. Never enter while the alarm sounds or the gate is lowering or down.',
      'Espere haver espaço para o carro inteiro depois dos trilhos. Não entre com o alarme tocando ou a cancela baixando ou fechada.',
      '車全体が向こう側に出られるまで待ちます。警報中や遮断機が下り始めたとき、下りているときは進入しません。',
    ],
    yes: [
      'I must wait if the queue beyond the tracks might leave my car stranded on them.',
      'Preciso esperar se a fila depois dos trilhos puder deixar meu carro preso sobre eles.',
      '踏切の先が渋滞し、踏切内で動けなくなるおそれがあれば手前で待つ。',
    ],
    no: [
      'I may enter a crossing when its alarm starts if the gate is still up.',
      'Posso entrar na passagem de nível quando o alarme começa se a cancela ainda estiver levantada.',
      '警報機が鳴り始めても遮断機が上がっていれば踏切に入ってよい。',
    ],
  },
  {
    id: 'hillStart',
    topic: 'hazards',
    name: ['Hill start', 'Saída em rampa', '坂道発進'],
    rule: [
      'Keep the car from rolling back. On an uphill start in a manual car, the parking brake can hold it while you prepare to move.',
      'Evite deixar o carro voltar. Em uma subida com câmbio manual, o freio de mão ajuda a segurar o veículo enquanto você prepara a saída.',
      '上り坂での後退を防ぎます。ＭＴ車で発進するときは、準備ができるまで駐車ブレーキを活用します。',
    ],
    yes: [
      'Using the parking brake can help prevent rollback when starting uphill.',
      'Usar o freio de mão pode evitar que o carro recue na saída em subida.',
      '上り坂での発進時に駐車ブレーキを使うと後退を防ぎやすい。',
    ],
    no: [
      'On an uphill start in a manual car, using the parking brake is prohibited.',
      'É proibido usar o freio de mão para arrancar na subida com um carro manual.',
      'ＭＴ車で上り坂を発進するときは駐車ブレーキを使ってはいけない。',
    ],
  },
  {
    id: 'hillCrest',
    topic: 'hazards',
    name: ['Hill crest', 'Topo da subida', '上り坂の頂上付近'],
    rule: [
      'Slow to a crawl as you approach the crest. You may not be able to see the road beyond it. Do not overtake a car there.',
      'Avance bem devagar perto do topo da subida. Pode ser impossível ver o outro lado. Não ultrapasse outro carro ali.',
      '上り坂の頂上付近は先が見えにくいので徐行します。そこで自動車を追い越してはいけません。',
    ],
    yes: [
      'I must slow enough to stop immediately near the top of an uphill road.',
      'Perto do topo da subida devo reduzir o suficiente para parar imediatamente.',
      '上り坂の頂上付近では徐行しなければならない。',
    ],
    no: [
      'I may overtake a car just before the crest of a hill if I accelerate quickly.',
      'Posso ultrapassar um carro perto do topo da subida se acelerar rapidamente.',
      'すぐに加速できれば、上り坂の頂上付近でも自動車を追い越せる。',
    ],
  },
  {
    id: 'curveSpeed',
    topic: 'hazards',
    name: ['Entering a curve', 'Entrada na curva', 'カーブの進入'],
    rule: [
      'Reduce speed on the straight approach. Abrupt steering or braking while cornering can cause a skid.',
      'Reduza ainda na reta antes da curva. Virar o volante ou frear bruscamente na curva pode provocar derrapagem.',
      'カーブの手前の直線で十分減速します。曲がりながらの急操作や急ブレーキは横滑りの原因になります。',
    ],
    yes: [
      'I should adjust my speed before steering into a tight bend.',
      'Devo ajustar a velocidade antes de começar a virar numa curva fechada.',
      '急なカーブの手前でハンドルを切る前に十分減速する。',
    ],
    no: [
      'The safest way to take a sharp bend is to wait until midway through it to brake hard.',
      'O jeito mais seguro de fazer uma curva fechada é esperar até o meio dela para frear com força.',
      '急カーブでは、途中まで進んでから強くブレーキを踏むのが最も安全だ。',
    ],
  },
];
