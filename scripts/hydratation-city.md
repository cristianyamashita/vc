# Hydratation City

## Início livre

Na raiz de vc, execute `(cd page && python3 -B ../scripts/dev_server.py 8914)`. Abra [o jogo solo](http://127.0.0.1:8914/game/hydratation-city/). O navegador precisa de WebGL 2 e acesso ao CDN do Three.js. O servidor multiplayer é opcional e possui um README próprio na pasta irmã `game-server/hydratation-city`.

Você começa a pé em frente de casa, sem missão ou rota marcada. Há carros estacionados na rua perto das casas. Aproxime-se de um carro parado e pressione **F** quando aparecer **Roubar veículo**. No celular, toque na ação. Você assume a direção imediatamente e a polícia recebe o chamado. Use **W** para acelerar e **A/D** para virar. Pare e pressione **F** para sair. Para dirigir o mesmo carro outra vez, aproxime-se e use **Entrar no veículo**.

Use **C** para trocar de câmera, **M** para marcar um destino e **B** para usar o drone a pé. No drone, **Q/E** controlam a altitude. A ajuda traduzida fica em **?**.

### Casas

Em **Mapa → Minha casa**, o destino a pé é a varanda. De veículo, o destino continua sendo a garagem. As 42 casas desse modelo têm a porta da frente aberta. Atravesse a entrada a pé ou use **F** na varanda. Para sair, faça o caminho de volta ou use **F** junto à porta.

Ao entrar, vire à esquerda para a sala e a cozinha. O banheiro fica nos fundos, à direita. A escada central dá acesso ao corredor dos dois quartos. A câmera em primeira pessoa pode ser ativada com **C**. Visitar uma casa não transfere a propriedade nem dá acesso aos carros guardados por outro jogador.

### Recarregar a sala

Ao recarregar a mesma aba, o jogo tenta retomar a sessão. O servidor reserva sua vaga por 15 segundos após uma queda de conexão. Durante a reserva, você mantém o personagem e o lugar no veículo, mesmo com a sala lotada. A senha da sala não fica salva. Se a reserva expirar, o jogo tenta entrar de novo com sua identidade na mesma sala aberta, desde que haja vaga e ela não exija senha. Em salas protegidas, informe a senha novamente após o prazo.

Para encerrar a sessão, use **Salas → Voltar ao solo**. Ao recarregar, você continuará no modo solo.

### Modo solo sem servidor

Se a tentativa de entrar ou reconectar falhar, o jogo retoma a partida solo deste navegador. A conexão inicial tem um limite de 5 segundos. Durante a partida, o jogo tenta se reconectar e volta ao solo se ficar 8 segundos sem receber o estado da sala. Os dois mundos têm progresso separado. Para voltar ao multiplayer, abra **Salas** quando a conexão estiver disponível.

Para abrir o jogo com o servidor desligado, carregue primeiro [a página do jogo](http://127.0.0.1:8787/game/hydratation-city/) com conexão e deixe o navegador concluir o cache. Depois, use o mesmo navegador, endereço e porta, incluindo o caminho `/game/hydratation-city/`. O cache depende de HTTPS ou de um endereço local como `127.0.0.1` e permanece disponível enquanto o navegador conservar os arquivos. No desktop integrado, o cache segue a configuração offline do desktop.

### Carona

Perto de um carro parado, pressione **G** ou toque em **Entrar de carona**. Há um banco de passageiro na frente. Para viajar com um NPC, procure um carro parado no semáforo. Em uma sala, você pode entrar no carro de outro jogador ou esperar que ele assuma a direção. A carona não gera uma ocorrência policial.

Use **C** para ver o interior e arraste para olhar em volta. Com o carro em movimento, **F** pede uma parada. O NPC freia automaticamente e o motorista humano recebe um aviso. Com o carro parado em uma rua, **F** permite descer.

### Perseguição policial

A polícia chega ao local da ocorrência após 10 segundos de simulação. O radar destaca as viaturas em vermelho e azul. O painel mostra a contagem regressiva e depois a distância até a viatura mais próxima. A perseguição acompanha o jogador a pé e ao trocar de veículo.

| Ocorrência | Reforços | Distância para escapar |
| --- | ---: | ---: |
| Roubo de veículo | 1 viatura | 500 m |
| Atropelamento fatal | 2 viaturas por vítima | 1 km |

Cada chamado mantém seu próprio horário e local. As viaturas se somam até o limite de dez por jogador. Após uma vítima fatal, a distância para escapar passa a 1 km para todo o grupo. Se já estiver fora do raio quando a polícia chegar, o jogador escapa. Caso contrário, precisa se afastar de todas as viaturas. O tempo sozinho não encerra a perseguição.

A pé ou em um veículo, se o procurado ficar abaixo de 7,2 km/h a até 7 m de uma das viaturas que o perseguem, o painel mostra **Prisão em 2 s**. A contagem reinicia se ele acelerar ou sair do alcance. Uma parede ou um desnível entre a rua e a via elevada impede a prisão. A presença de mais viaturas não encurta o prazo.

Ao ser preso, o jogador volta para casa, a missão em andamento é cancelada e a perseguição termina. A multa é de até $150, limitada ao saldo disponível, como ao usar a ação de voltar para casa durante uma perseguição. Um passageiro sem ocorrência não recebe multa.

Como regra de jogo, um atropelamento por carro ou moto de um jogador a partir de 60 km/h no impacto é fatal. O personagem atingido fica caído por cinco segundos. Jogadores reaparecem em casa. No caso de um pedestre, outra pessoa entra na rota 30 segundos após o acidente.

### Centro e serviços

No mapa, escolha **Concessionária** para visitar a Aura Auto. Das 8h às 20h, entre a pé pela porta central e pressione **F**. A loja exibe os sete modelos de carro, com a velocidade máxima e o preço. A compra reserva uma vaga na frente da loja e marca seu carro no mapa. Se as vagas estiverem ocupadas, o saldo fica intacto.

Das 20h até antes das 8h, a Aura Auto fica sem atendente. Aproxime-se do carro desejado dentro da loja e pressione **F** quando aparecer **Roubar veículo**. Você assume a direção ali mesmo. Saia pela porta central. Uma viatura chega em dez segundos e a distância de fuga é de 500 m. Ao abrir, a loja repõe as vagas desocupadas. Cada carro está disponível apenas uma vez por noite para toda a sala.

O **Motors** fica a oeste da loja. Com o carro parado, escolha **Ações → Vender este veículo**. Aceite a oferta e leve o mesmo veículo ao retângulo amarelo no pátio. Se chegar sem oferta, pressione **F** ao volante dentro da marcação para consultar o preço. Quando o botão mostrar **Concluir venda** e o valor, pressione **F** ou toque nele. A entrega também funciona a pé dentro do pátio se o carro da oferta continuar estacionado no retângulo e sem outro motorista. A **Loja de armas** é um cenário visitável, sem itens à venda.

Na outra margem, a **Rua dos bares** reúne Sol, Luna e Onda. Entre a pé pela porta iluminada entre os balcões ou pressione **F** no terraço. Lá dentro, use **F** para abrir o menu e escolher **Fazer um brinde** ou **Sair do bar**. Também dá para sair pela porta. No celular, toque no botão de ação.

Nas salas, a placa usa o apelido de quem está ao volante e volta ao número original quando o motorista sai. Os carros recebem um terço do dano anterior por impacto. A resistência das motos e bicicletas permanece igual.

Somente táxis podem aceitar o serviço de táxi. Para fazer entregas com uma moto de baú laranja, selecione **Moto de entrega** no mapa, pegue uma moto parada com **F**, depois escolha **Ações → Aceitar entrega**. Use **F** para retirar a comida em frente à Maré e novamente ao chegar ao Alto 48. Cada entrega paga $600 e a moto continua com você.

### Entrega opcional

Para trabalhar com entregas, selecione **Maré** no mapa. Abra a porta listrada com **F**, entre e fale com o atendente. A missão oferece um carro, uma moto ou uma bicicleta por empréstimo. Pegue o veículo marcado, siga para leste pela ponte e pelo túnel e pare na marca dourada. Pressione **F** para receber $600. A rota desaparece ao concluir ou cancelar a missão.

## Via Expressa

Pressione M ou clique no minimapa. Escolha uma das quatro entradas pela lista ou pelo símbolo no mapa. A lista mostra a distância em linha reta. O anel I é verde e o II é azul. Ambos têm um acesso a oeste e outro a leste do rio, na avenida central.

Da casa inicial, siga pela avenida cerca de 360 m para oeste até a entrada I Oeste. A primeira placa avisa a 100 m. Na bifurcação, vire à direita para subir ao norte ou à esquerda para subir ao sul. A rota dourada aponta para a entrada e volta ao objetivo da missão ao entrar na rampa. No elevado, procure as placas de saída para a Av. Central.

Os anéis I e II têm cerca de 4,8 e 10,8 km. As ligações entre eles passam em alturas diferentes sobre o rio. A via regional tem cerca de 27,3 km e mantém os quatro pontos de controle da corrida. As setas pretas em fundo amarelo indicam o sentido da curva. Se um carro estava em um trecho de elevado que mudou de lugar, ele volta ao mesmo circuito na nova pista.

### Estradas nas montanhas

Na visão de 10 km, a pista regional de 30 m tem a mesma altura nas duas bordas em cada seção transversal. O traçado acompanha as subidas e descidas com inclinação longitudinal máxima de 8%. Cortes e aterros ligam o acostamento ao relevo. Os dois acessos vindos da cidade chegam a trechos planos. A simulação usa o mesmo perfil do asfalto para a altura dos veículos, as marcações e os postes.

## Condução e gráficos

Dentro do carro, C alterna entre a câmera externa e o banco do motorista à direita. Arraste para olhar em volta. A direção do olhar fica mantida quando você solta o mouse. Use R ou clique duas vezes para voltar a olhar a estrada. O velocímetro e o conta-giros têm ponteiros físicos. O painel indica D1, D2 ou R. O conta-giros e o som do motor acompanham a velocidade e a marcha selecionada. Os três retrovisores usam recortes de uma câmera traseira compartilhada, atualizada em frequência reduzida quando Reflexos está ligado.

Use **1** para a marcha lenta e **2** para a rápida. Em **Ações**, os botões mostram os limites do carro atual. A primeira marcha dá mais força na arrancada. Ao reduzir acima do limite, o carro desacelera gradualmente até alcançá-lo. A ré continua no comando de recuo.

| Carro | 1 · Lenta | 2 · Rápida |
| --- | ---: | ---: |
| SUV | 70 km/h | 180 km/h |
| Táxi | 75 km/h | 190 km/h |
| Sedã | 80 km/h | 210 km/h |
| Esportivo | 80 km/h | 250 km/h |
| Tesla | 80 km/h | 250 km/h |
| Tesla Model 3 | 80 km/h | 230 km/h |
| Cybertruck | 80 km/h | 210 km/h |

### Piloto automático dos elétricos

A pé, abra **Mapa** e escolha **Tesla**, **Tesla Model 3** ou **Cybertruck** para localizar o exemplar livre mais próximo. Há três sedãs Model 3 em frente à Aura Auto. Dentro da loja, selecione o modelo e escolha branco, vermelho ou preto. A garagem de casa vende o Tesla original e a Cybertruck. Entrar em um carro de rua segue as regras de perseguição da cidade.

Ao volante, pressione **P** ou abra o mapa. O botão **Piloto automático** indica se a seleção vai iniciar a viagem. Para marcar apenas o caminho, desative o botão antes de selecionar o ponto. O radar mostra a rota do piloto. **Minha casa** leva à garagem e um acesso à Via Expressa leva à pista elevada. Para destinos fora da rede viária, o piloto procura uma via próxima. Use **Ir ao objetivo** para navegar até uma missão ativa.

No modo normal, o piloto freia nos sinais, acompanha o trânsito e reduz a velocidade na chuva. Ative **Hacked Bad Boy** no mapa ou em **Ações**. O piloto engata a marcha rápida, avança o sinal vermelho e busca a velocidade máxima nas retas livres (250 km/h no Tesla, 230 km/h no Model 3 e 210 km/h no Cybertruck). Mantém a mão certa e tenta ultrapassar pela faixa ao lado. Se o trânsito fechar a passagem, usa a contramão em trechos sem canteiro e retorna depois de passar a fila. A calçada livre é o último recurso nas ruas da cidade. Nas curvas fechadas, pode iniciar um drift e reacelerar na saída. O painel indica **Contramão** quando o carro cruza para o lado oposto. As colisões continuam valendo. Se a via continuar bloqueada, o piloto solicita intervenção. **P**, direção, acelerador, freio ou drift devolvem o controle. **1** desliga o modo rápido. O piloto envia comandos de direção durante a sessão. Uma viagem interrompida ao fechar a página precisa ser selecionada de novo.

### Manobras

Na **moto**, segure **W** ou **↑** para empinar. A roda dianteira permanece levantada enquanto você acelera. Solte o acelerador para baixá-la. Ao frear em movimento com **Espaço**, **S** ou **↓**, a roda traseira levanta e volta ao chão quando a velocidade diminui. O piloto acompanha a inclinação nas curvas. Para passar entre veículos, o jogo considera a orientação e as dimensões de cada um.

Para fazer um **drift**, mantenha **Q** ou **E** pressionado em movimento. No celular, use **↶** e **↷**. Solte para recuperar a aderência ou vire no sentido contrário para corrigir. Para um **cavalo de pau**, chegue a pelo menos 36 km/h, vire com **A/D** ou as setas e pressione **Espaço** ou **S**. Perto de 70 km/h, comece com uma manobra de cerca de um segundo. O giro varia com o carro, o tempo de frenagem e a chuva.

O meio-fio tem 7 cm. Cada roda sobe separadamente e a suspensão absorve o desnível. Na Via Expressa, a grade desvia o carro para o centro da mesma pista. A força da batida depende da velocidade perpendicular à grade. O motorista pode retomar a direção assim que se afasta da lateral. O jogo também reposiciona os carros de partidas antigas que ficaram sobre a grade.

O jogo começa em qualidade automática. A engrenagem oferece os perfis Baixa, Equilibrada, Alta e Ultra, além das opções individuais. Mudar o perfil redefine os efeitos gráficos. O modo automático varia a resolução interna, a distância de desenho e os níveis de detalhe de veículos, sombras e reflexos. A simulação continua em passos de 1/30 s.

Nos prédios urbanos, a altura da primeira fileira de janelas leva em conta o ponto mais alto do lote. As entradas com marquise e os canteiros são decorativos. O gramado combina texturas de grama e terra em todos os perfis. Na qualidade Equilibrada, as folhas em 3D aparecem até 19 m da câmera. Em Alta e Ultra, o alcance é de 27 m. A qualidade Baixa usa apenas as texturas do solo.

Os 42 lotes residenciais deixam espaço livre para as calçadas e as saídas das garagens. A varanda e a iluminação das casas são decorativas. O acesso às compras e ao estacionamento continua na garagem. Ao carregar uma partida anterior, os veículos guardados acompanham a mudança de lote se a nova vaga estiver livre.

Os carros circulam em dois sentidos na avenida central, com um circuito ao norte e outro ao sul. Reduzem a velocidade nas curvas. Os pedidos do restaurante usam uma fila na mesma faixa para deixar espaço para o trânsito no sentido oposto. Há pedestres na orla e no comércio da outra margem. A renderização interpola o movimento do jogador, do veículo e do drone entre passos da simulação.

Nas salas, a latência ao lado do FPS mostra o tempo de ida e volta ao servidor em milissegundos. A medição é atualizada a cada segundo e acompanha a opção **FPS e latência do servidor** nas configurações.

Nas salas, o navegador usa o mesmo relógio para desenhar o carro local e os demais veículos. Entre mensagens, estima o movimento com base na velocidade, aceleração e curva dos últimos dois estados. Quando faltam atualizações, o movimento na tela desacelera e a previsão fica limitada a 200 ms para os dois carros. Os comandos continuam sendo enviados enquanto a conexão está ativa. A previsão é apenas visual. O servidor continua decidindo posições e colisões.

Os carros de NPCs freiam para pedestres. A frenagem é mais longa na chuva. Em um impacto não fatal a partir de 1,6 m/s, o pedestre cai e se levanta sozinho em 2,4 segundos. Durante esse tempo ele ocupa espaço no chão. As colisões consideram a altura da via, os ocupantes de cada veículo e a posição dos pedestres. A simulação usa volumes simples e a animação da queda é articulada.

Árvores, postes e cercas usam as mesmas posições na cena e na simulação. Um toque abaixo de 6 m/s (21,6 km/h) para o carro sem danificá-lo. Acima disso, o impacto pode deformar a frente ou a traseira. O conserto restaura a carroceria. Postes cedem a partir de 12 m/s (43,2 km/h). Para derrubar um painel de cerca, a velocidade perpendicular à cerca precisa atingir 8 m/s (28,8 km/h). Os troncos e pórticos estruturais permanecem de pé. Os trechos derrubados ficam registrados no mundo. Um carro pode cair no rio pela margem ou ao romper a grade de uma ponte urbana. O reboque leva o carro e os ocupantes até uma margem livre após cerca de três segundos. A queda acrescenta 15 pontos percentuais de dano, além da batida.

Os cruzamentos urbanos têm esquinas curvas, piso tátil e faixas de pedestres. Há 28 cruzamentos com semáforos. Os carros de trânsito usam os mesmos três ciclos das luzes para frear e retomar o percurso. As placas de velocidade são indicativas. As ruas sobem e descem entre quarteirões, com patamares junto a cruzamentos e garagens. A calçada passa por trás das 12 vagas das lojas. Na subida, o túnel tem calçadas internas e termina antes da rua transversal.

As avenidas sob os anéis I e II têm canteiros de 3,6 m de largura e aberturas nos cruzamentos. A placa azul indica por onde passar. As bases bloqueiam carros e pedestres no chão. Os veículos no elevado passam por cima sem colisão. Ao restaurar um jogo anterior, o simulador procura uma posição livre próxima se um veículo estiver dentro de uma nova base.

O céu, o sol e a luz ambiente acompanham a hora e as nuvens. À noite, os postes próximos iluminam veículos, pessoas e fachadas. Em aparelhos com suporte a HDR no WebGL 2, a opção **Brilho das luzes** controla o halo de faróis, vitrines e janelas independentemente de **Reflexos**.

Com a qualidade Alta, Ultra ou Automática, a pintura, o cromado e os vidros compartilham uma captura do entorno que se atualiza por partes durante o trajeto. O rio reflete a cena perto da margem. Com **Reflexos** e **Asfalto molhado** ligados, a câmera de reflexão do asfalto acompanha a inclinação local, inclusive nas rampas e nos elevados. A nitidez varia entre as poças e o restante da pista. A qualidade Automática reduz os efeitos mais caros quando a escala cai abaixo de 80%. Os efeitos visuais não alteram a aderência.

As formas de pessoas e veículos usam a base procedural do Mercer Street. A dinâmica, as rodas, as dianteiras e o táxi adaptam o código local de Tokyo Stroll. O táxi ganhou a identidade da Maré e o interior para a câmera do motorista. Os modelos distantes e os bancos do restaurante vêm do kit Sculta. Execute `python3 -B scripts/build_hydratation_kit.py` para regenerá-lo.

## Dados e escopo

O progresso solo fica no IndexedDB HydratationCityDB e as preferências em vc.hydratationCity.prefs.v1. O utilitário de backup inclui ambos. Cada origem, inclusive cada porta, tem dados próprios. A chave do multiplayer fica em HydratationCityIdentityDB e tem exportação criptografada separada em Salas. Importar troca a chave atual. Guarde antes uma cópia e a senha.

O mundo mede 10 × 10 km. A malha central ocupa 3,2 × 3,2 km. O detalhe concentra-se na avenida inicial, no restaurante e na orla. Há 1.311 volumes de edifícios e casas. Uma amostragem de 10 m encontrou cerca de 96,6 km² de solo sem bloqueio estático para pedestres, incluindo grandes áreas rurais esparsas. A medição exclui a água fora das pontes e testa colisões com raio de 32 cm. Ela não garante conectividade nem mede a área de interiores.

A simulação de trânsito, as missões secundárias, os imóveis, o sistema de procurado e o interior dos veículos são iniciais. Algumas peças de mobiliário são visuais. Só o restaurante possui o interior interativo do percurso. O streaming por célula cobre parte dos objetos, enquanto a geometria principal é carregada na abertura.

## Verificação

Com Node, Playwright e o canal Chrome disponíveis, use os comandos abaixo. Os testes de navegador usam perfis descartáveis. O teste de LAN requer o serviço externo em 8787.

```sh
node scripts/tests/hydratation-city/houses.mjs
node scripts/tests/hydratation-city/city-life-ui.mjs
node scripts/tests/hydratation-city/standalone.mjs
node scripts/tests/hydratation-city/core.mjs
node scripts/tests/hydratation-city/contacts.mjs
node scripts/tests/hydratation-city/passenger.mjs
node scripts/tests/hydratation-city/impacts.mjs
node scripts/tests/hydratation-city/river.mjs
node scripts/tests/hydratation-city/dealer.mjs
node scripts/tests/hydratation-city/handling.mjs
node scripts/tests/hydratation-city/electric.mjs
node scripts/tests/hydratation-city/electric-ui.mjs
node scripts/tests/hydratation-city/police.mjs
node scripts/tests/hydratation-city/roads.mjs
node scripts/tests/hydratation-city/relief.mjs
node scripts/tests/hydratation-city/access-map.mjs
node scripts/tests/hydratation-city/medians.mjs
node scripts/tests/hydratation-city/free-roam.mjs
node scripts/tests/hydratation-city/passenger-ui.mjs
node scripts/tests/hydratation-city/browser.mjs
node scripts/tests/hydratation-city/backup.mjs
node scripts/tests/hydratation-city/graphics.mjs
node scripts/tests/hydratation-city/lighting.mjs
W=1600 H=943 node scripts/tests/hydratation-city/scenes.cjs
node scripts/tests/hydratation-city/lan.mjs
```

VC_URL muda a base HTTP do site. HC_SERVER muda o endereço do servidor de salas. HC_SHOTS define a pasta de capturas. O teste scenes verifica a posição da câmera e da cabine em quatro carrocerias e faz capturas sem interface no Ultra. Para comparar a visão interna, passe os nomes cockpit, sport, suv, taxi, passenger, window, rear, night, instruments e low. O último usa a qualidade Baixa. O teste browser faz a entrega por teclado com a interface normal. O ensaio de 14/12/2026 cobriu seis voltas e 24 travessias de conexões na simulação. Houve testes em Chrome com toque emulado e com clientes de rede no mesmo host. Ainda falta medir em aparelhos móveis e computadores menos potentes.
