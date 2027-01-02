# Hydratation City

## Início livre

Na raiz de vc, execute `(cd page && python3 -B ../scripts/dev_server.py 8914)`. Abra [o jogo solo](http://127.0.0.1:8914/game/hydratation-city/). O navegador precisa de WebGL 2 e acesso ao CDN do Three.js. O servidor multiplayer é opcional e possui um README próprio na pasta irmã `game-server/hydratation-city`.

O jogo é só para computador. Em um celular ou tablet, a abertura para em um aviso com o modelo do aparelho, quando o navegador informa, e não há como seguir. Nada do jogo é baixado. O iPhone e o iPad aparecem só com esses nomes, porque o navegador não diz qual é a versão. O bloqueio também vale para o celular que pede o site para computador e para o tablet com Windows sem teclado nem mouse. Notebooks com tela sensível ao toque funcionam normalmente. Quem tinha um jogo salvo no celular pode levá-lo para o computador com o utilitário de backup.

Ao abrir o jogo, uma barra mostra o progresso: primeiro os arquivos, depois a montagem das ruas e por fim os moradores. A primeira vez demora mais, porque o navegador ainda não tem nada guardado. Se a conexão for lenta, a cidade abre até 8 segundos depois de ficar pronta, com os personagens simples, e eles mudam quando o resto chegar. Se algo falhar, use **Tentar de novo**.

Na primeira vez, o jogo faz três perguntas. A primeira é o idioma: 日本語, Português ou English, com o do navegador já em destaque. A segunda é o personagem, **Masculino** ou **Feminino**, com os dois lado a lado. **Continuar** segue em frente, e **Cabelo, pele e rosto** abre o editor completo antes. A terceira é se você quer ajuda para conhecer a cidade; dá para pedir depois em **Ações**. Pelo teclado, use os números e **Enter**. **Esc** segue com inglês (ou o idioma já escolhido no site) e o personagem padrão. As perguntas não voltam, e quem já tinha um jogo salvo não as vê. Para mudar depois, use o seletor de idioma no alto e **Ações → Seu personagem**.

Você começa a pé em frente de casa, sem missão ou rota marcada. Há carros estacionados na rua perto das casas. Aproxime-se de um carro parado e pressione **F** quando aparecer **Roubar veículo**. Em uma tela sensível ao toque, toque na ação. Você assume a direção imediatamente e a polícia recebe o chamado. Use **W** para acelerar e **A/D** para virar. Pare e pressione **F** para sair. Para dirigir o mesmo carro outra vez, aproxime-se e use **Entrar no veículo**.

Use **C** para trocar de câmera, **M** para marcar um destino e **B** para usar o drone a pé. A ajuda traduzida fica em **?**.

### Menus e atalhos

Pressione **I** para abrir a **Mochila** e **O** para abrir **Ações**. Os dois painéis podem ficar abertos juntos à direita enquanto você joga. Para fechar um deles, pressione a mesma tecla ou toque no botão dele outra vez.

Com a Mochila aberta, use **3** para calçar ou guardar os patins e **4** para usar ou guardar o skate. Quando disponível, **5** deixa o skate no chão ou o devolve durante a fuga. Em Ações, as opções acompanham o que o personagem está fazendo. Cada botão mostra a tecla correspondente.

Use **L** para salas, **K** para configurações, **U** para idioma, **T** para tema e **?** para ajuda. Ao abrir uma janela, escolha uma opção com a tecla indicada. Enquanto ela estiver aberta, os atalhos dos painéis ficam suspensos. **Esc** fecha a janela.

O jogo não usa as teclas F1 a F12, que no Mac controlam o brilho, o volume e outras funções do sistema. No lugar delas:

| Tecla | Abre |
| --- | --- |
| **,** (vírgula) | Vida na cidade |
| **.** (ponto) | Missões |
| **;** (ponto e vírgula) | Dupla com Noa ou Léo |
| **; → G** | Guia do jogo e progresso |
| **[** | Modo foto |
| **]** | Replay |
| **?** | Ajuda |

Os atalhos também funcionam enquanto você segura **Shift** para correr ou mirar.

### Dupla no modo solo

Personagens masculinos fazem dupla com Noa e femininos com Léo. Ao mudar o personagem, a companhia muda automaticamente no guia, nas lojas, nos veículos, nas lutas e nos treinos. Cada parceiro mantém seu visual e sua confiança. As atividades concluídas continuam marcadas. Os exemplos abaixo usam Noa e valem também para Léo.

O rosto dos dois acompanha o momento: a boca segue a fala, e eles sorriem, comemoram, piscam, ficam ofegantes depois de correr, com sono de madrugada e com medo numa batida ou fuga. O rosto do seu personagem também muda.

Clique em **Noa** ou **Léo** acima do mapa ou pressione **;**. A confiança aparece no alto, junto da ajuda **?**. Os botões verdes indicam o que você pode fazer agora. **3** chama Noa e encerra a ordem anterior. A pé, **4** pede que ela espere onde está.

- **F · Me siga com o carro** — pare com Noa a bordo. Você sai e ela segue de carro, mesmo se você entrar em outro.
- **S · Fique no carro** — ao sair, você deixa Noa esperando no banco do passageiro.
- **R · Proteja a retaguarda** — na rua, Noa vigia suas costas e atira nos policiais que perseguem você por trás.
- **A · Vamos roubar carros** — Noa marca um carro caro no GPS. Roube o carro, leve-o ao comprador e conclua a venda. Noa então procura outro alvo.
- **M · Mais → C · Traga todos os meus carros** — Noa aparece em cada carro seu que esteja a mais de 200 m, volta dirigindo bem rápido, sem esperar o sinal, e estaciona na vaga livre mais próxima de onde você fez o pedido. Cada carro leva uns 10 segundos. Longe da sua vista ela percorre a rota em poucos segundos, e o carro aparece na rua a cerca de 160 m de você. Se não conseguir chegar dirigindo, o carro surge direto na vaga. Em casa, ela usa a garagem, depois o jardim e por fim a rua. Valem os carros comprados, legalizados, guardados na garagem ou com GPS. Motos, ônibus e caminhões ficam onde estão. O mapa e o radar mostram onde ela está, com a inicial do nome. **; → M → C** de novo ou **; → 3** chama Noa de volta. Carro roubado continua roubado, e a polícia pode reconhecê-lo na rua.
- **Q · Configs da Noa** — abra o guarda-roupa ou ajuste rosto, pele, olhos e físico.

Enquanto acompanha você, Noa faz o que você está fazendo. Se você sentar, ela senta no lugar livre mais próximo, no mesmo sofá, banco ou mesa. Se você deitar, ela deita do outro lado da cama ou na espreguiçadeira ao lado. Quando você levanta, ela levanta também. Ela ainda dança, comemora e acena com você. Sem um lugar livre por perto, ela fica em pé ao seu lado. Com **4 · Espere aqui**, ela continua como está, até sentada ou deitada.

Para ela dirigir ou dar cobertura, você precisa estar em um carro, com um dos bancos da frente livre. Vale estar ao volante ou de carona em um carro seu (**G**). Quando não dá, o menu mostra o motivo. Ficam de fora:

- ônibus, caminhões, motos e viaturas
- carros de outra pessoa, se você estiver de carona
- carros com o banco da frente ocupado, quebrados, na água ou em cima de um caminhão
- durante os rachas, e enquanto você está detido ou no hospital

- **1 · Me dê cobertura** — você dirige. Durante uma perseguição, Noa reage a viaturas e policiais armados que estejam perseguindo você. Ela sai pela janela, acompanha o alvo com a pistola, segura o disparo se houver um obstáculo na frente, recarrega sozinha e volta para o banco quando não há mais ninguém atrás. **; → 0** interrompe a cobertura.
- **2 · Dirija até…** — marque um destino no mapa. Noa assume o volante mesmo sem o acessório de piloto automático, e você passa para o banco do passageiro. Para mudar o destino no caminho, abra o mapa (**M**) e escolha outro. Se o mapa já tiver um ponto marcado, por você ou pelo serviço em andamento, ele aparece no alto da lista como **Ponto marcado** (**P**). Para ir à sua marcação sem abrir o mapa, use **; → 5**. Sem perseguição, ela dirige com calma e respeita o trânsito, os limites e os semáforos.
- **Vá mais rápido** — com Noa ao volante, pressione **2**. Ela passa a andar a até 72 km/h na cidade, em vez de 43, e a até 170 km/h nas vias expressas, em vez de 110. Também ultrapassa quem está mais devagar. Continua parando no sinal vermelho e não invade a contramão para ultrapassar quem está andando. **1** pede para ela voltar a dirigir com calma. As duas opções também estão no menu (**; → V**) e em **Ações**. O pedido vale até o fim da viagem, mesmo se você mudar o destino no caminho. Durante uma fuga ela já usa toda a potência, então o pedido não muda nada.
- **7 · Fuja da polícia** — só aparece durante uma perseguição. Noa assume o volante e foge, sem destino. Depois de despistar todos, ela dirige com calma, encosta no lugar livre mais próximo e devolve o volante. O alto da tela mostra quantos metros faltam para encostar. Em uma via expressa regional, a próxima saída pode ficar a mais de 10 km. Se não quiser esperar, use **H** para assumir. Se a polícia voltar antes disso, ela foge de novo.
- **Em fuga**, Noa muda de jeito assim que a polícia aparece: usa toda a potência, ignora limites e semáforos, ultrapassa, freia antes das curvas, usa o nitro se o carro tiver e muda de rota quando algo fecha o caminho. Ela procura uma via longa em que o carro seja mais rápido que as viaturas. Com **Sem expressas** ligado no mapa, ela foge só pelas ruas. Quando despista todos, volta a dirigir com calma até o destino. O carro obedece à mesma física de quando você dirige, então um carro lento ou danificado pode ser alcançado.
- **No banco do passageiro**, você viaja dentro do carro. Use as setas ou arraste o mouse para olhar em volta. **C** troca entre a visão de fora e a de dentro.
- **Sair pela janela** é a tecla **G**, ou o botão verde na tela. Você põe o corpo para fora, com a arma, pela janela do lado do passageiro, e mira em volta do carro inteiro. A mira fica no alvo enquanto o carro faz a curva. O vidro dessa janela desce antes e sobe quando você volta. **G** de novo volta para o banco.

  O lado depende do carro. A maioria tem o volante à direita, como no Japão, e o passageiro fica à esquerda. Nos modelos com volante à esquerda, como o Cayenne, o Bentayga, o Cybertruck e o Opala, ele fica à direita.

  | Para | Tecla |
  | --- | --- |
  | Atirar | Clique ou **Espaço**. Segure para continuar |
  | Aproximar a mira | Segure o botão direito, ou **Z** |
  | Recarregar | **R** |
  | Trocar de arma | Roda do mouse, ou clique no painel das balas |
  | Ver o carro por fora ou pela janela | **C** |
  | Voltar para o banco | **G** |
  | Olhar para a frente | **N** |
  | Soltar o mouse | **Esc** |
  | Retomar o volante | **WASD** ou **H** |

  Pela janela dá para usar a pistola, o revólver e a metralhadora da mochila, a começar pela que estava na sua mão. Sem nenhuma delas, você usa a pistola que Noa empresta, com munição à vontade. Os disparos podem levar a perseguições, multas e danos.
- A confiança aumenta um nível a cada três pontos, até o nível 5. Viagens de pelo menos 100 m concluídas por Noa valem um ponto, e fugas em dupla valem dois. A confiança melhora a precisão e a frequência da cobertura. Os resultados ficam no jogo salvo. Ao recarregar, solicite a dupla novamente.

#### Treinos com Noa

Em **; → T**, pratique socos (**Q**), chutes (**E**) e defesa (**X**) com Noa sem sofrer dano. Volte ao jogo com **; → X**.

Em **; → 8**, escolha entre dois treinos de direção e cobertura, em qualquer lugar e sem precisar de carro. Cada um começa com duas viaturas logo atrás, em uma cidade separada. Seu dinheiro, seus carros e o jogo salvo não mudam.

- **8 · Treino 1** — você dirige um Mustang, e Noa dá cobertura.
- **9 · Treino 2** — Noa foge com um SUV com nitro, e você já começa na janela para atirar.

O treino acaba quando vocês escapam, são presos, o carro quebra ou passam 4 minutos. O resultado mostra o tempo, os acertos e o dano do carro, com as opções de repetir, fazer o outro treino ou voltar ao seu jogo. Para sair antes, use **; → X**. Também dá para abrir direto pelo endereço da página, com `?drill=1` ou `?drill=2` no final.

### Tutor e lista de atividades

Se você quiser, o guia anda com você e ensina o jogo. Na primeira visita, depois do idioma e do personagem, o jogo pergunta se você quer ajuda. Com **Sim, vem comigo**, o passeio começa. Com **Não precisa**, ninguém acompanha você. Para mudar de ideia, use **; → Guia do jogo**. Quem já tinha um jogo salvo e ainda não respondeu vê a mesma pergunta no cartão acima do radar.

O cartão mostra a atividade atual, o que fazer e quais teclas ou botões usar. Quando existe um lugar certo, o GPS leva até ele. No modo solo, **Ir direto** faz a viagem na hora. Se faltar dinheiro, **Ganhar dinheiro** troca para a entrega do Maré e depois volta à atividade.

Escolha **Guia do jogo** no menu da Noa. O botão mostra o número de atividades concluídas e o total disponível no modo atual. Cada uma ganha um ✓ quando você a faz, mesmo sem ter escolhido na lista. Você pode repetir quantas vezes quiser e o ✓ continua. A lista também mostra o preço e a distância.

Para zerar a lista, use **Z** e confirme. Um jogo salvo antes desta versão já começa com ✓ no que dá para reconhecer, como a casa comprada ou as ilhas visitadas.

Quem acompanha você anda, corre, patina e esquia ao seu lado, entra nas casas, nos prédios e no elevador, senta no banco do passageiro, na garupa da moto, na lancha, no jet ski e no avião e sobe no teleférico. Em caminhões, com o drone e quando não há lugar, espera e reaparece depois. Só você vê o seu tutor, inclusive nas salas. Ele sai nas fotos e nos replays e não atrapalha ninguém no caminho. A lista fica neste navegador e entra no backup.

### Vida na cidade

Use a tecla **,** (vírgula) ou o botão **Vida na cidade**. No mapa (**M**), **Buscar todos os endereços** (**R**) reúne as novas atividades e os lugares que você já descobriu. Para começar sem dinheiro, faça um plantão ou uma entrega no Maré.

**Rio e litoral.** Ao sul dos 100 km² originais há uma faixa marítima de 10 × 5 km, com praia e seis ilhas. As marinas de Sora, Central e Laguna ficam na margem oeste do rio. A quarta fica na Praia do Sul, a quinta no Rio Sereno Resort e a sexta no [Píer Maré Alta](#píer-maré-alta). Aproxime-se a pé e pressione **F** para alugar um jet ski por $150 ou uma lancha de quatro lugares por $350. Outros jogadores podem embarcar na lancha parada.

- Use **W/S** para acelerar ou reduzir e **A/D** para virar. Use **Espaço** para frear. Entre as colunas das pontes, siga o centro do canal.
- Na marina de Sora, já embarcado, abra **Vida na cidade → Copa do Rio**. Passe entre as oito duplas de boias na ordem, de norte a sul. A chegada rende $1.200. Cada tipo de embarcação tem seu próprio recorde.
- Continue pelo rio até o mar. A seta de terra à vista aponta em relação à proa. Pare perto da ponta do cais e pressione **F** para desembarcar. O retorno a partir de uma ilha é gratuito. A pista de Bruma tem uma vaga amarela para escala. Ao desembarcar na ilha pela primeira vez, você revela a pista no mapa e libera as passagens para Bruma.
- As ilhas e três esconderijos no continente só aparecem no mapa depois da sua visita. Abra baús com **F** para ganhar $750 por baú. Com quatro baús, vá a pé à sua garagem, deixe a vaga livre e abra **Vida na cidade → Compras em casa** para retirar o Coral GT.

**Compras em casa.** Dentro de um imóvel seu, abra **Vida na cidade → Compras em casa**. Ali você decora o imóvel, marca seus endereços no GPS e escolhe onde mora. Os imóveis são comprados e alugados na [Imobiliária](#imobiliária). Só a ilha Sol continua à venda nesse menu, depois que você a descobre. O trailer e a casa de praia não têm troca de móveis. Na torre da cobertura, use o elevador de **Vida na cidade**. Escolha uma peça ou acabamento, confira a prévia e confirme a entrega instantânea. Uma opção que já comprou pode ser reaplicada de graça. A garagem original pode passar de uma para duas e depois quatro vagas. Estacione com **F**. Para retirar um veículo guardado, libere a vaga de saída e acesse a loja a pé junto à garagem.

**Plantões e socorro.** Escolha paramédico, bombeiro ou policial em **Vida na cidade → Iniciar plantão**. Vá à base indicada e inicie a pé. Como bombeiro ou policial, pare o veículo de serviço perto da ocorrência e use **F**. Volte à base e use **F** novamente para receber.

**Paramédico.** Comece no Hospital Central. Dirija até o chamado, pare a até 26 m do paciente e desça. Ao lado dele, use **F** para examinar. O alto da tela mostra o problema, e você escolhe o tratamento nos botões ou nas teclas: **1** curativo para corte no braço, **2** tala para a perna, **3** oxigênio para falta de ar. Um paciente pode precisar de dois. Com tudo tratado, **F** chama a equipe com a maca. Volte ao volante, dirija até o hospital, pare na porta e use **F** para entregar. A porcentagem ao lado do ✚ mostra como o paciente está. Ela cai com o tempo, com o tratamento errado e a cada batida da ambulância, e o pagamento acompanha. Entregas seguidas rendem um bônus. O próximo chamado vem em seguida, e quem for derrubado por perto tem prioridade. Se a porcentagem chegar a 0, outra equipe assume o chamado. Para parar, use **Vida na cidade → Encerrar plantão**.

Em acidentes graves, a ambulância recolhe os feridos na maca. Do embarque até a saída do hospital em Central, são no máximo 10 segundos com a rua livre. Um contador mostra o tempo restante e espera quando o trânsito segura a ambulância. Jogando sozinho, use **Vida na cidade → Acelerar transporte** para reduzir a espera para até 3 segundos após o embarque.

**Rachas de Laguna.** Entre 22h e 4h, pare um carro no encontro e escolha o percurso e a aposta em **Vida na cidade**. Passe pelos pontos em ordem antes dos três rivais. A polícia pode aparecer. O piloto automático fica indisponível durante a prova.

**Banco Central.** Em uma sala com dois a quatro jogadores, cada participante escolhe seu veículo ao entrar no plano por **Vida na cidade**, já ao volante. O líder pode alternar as funções e mudar a divisão dos $12.000. Todos confirmam. O motorista aguarda no carro perto do banco e envia a sequência de símbolos ao operador pelo chat. Dentro do banco, o operador usa **Vida na cidade → Banco Central** para reproduzi-la. Todos, exceto o motorista, pegam uma bolsa e guardam no próprio carro com **F**. Despistem a polícia e confirmem a chegada juntos no ponto de encontro.

**Rádio.** No veículo, pressione **4** ou o botão **Rádio**, ao lado de **K** na barra de cima. A lista abre logo abaixo, sem parar o carro: **1**, **2** e **3** escolhem a emissora, e **0** desliga. **4**, **Esc** ou um clique na cidade fecham a lista. O botão fica verde com o rádio ligado. Só quem dirige troca de emissora, e o volume da lista é individual. O caminho por **Vida na cidade → Rádio** continua valendo. As músicas, os locutores e as propagandas são gravações feitas para o jogo. Os locutores falam em inglês, com legendas no idioma da página.

### Missões

Abra **Missões** com a tecla **.** (ponto) ou pelo botão ao lado de **Ações**. Escolha uma missão de **1** a **6**, confira as etapas e pressione **Enter** para aceitar. Siga o GPS e use **F** com o veículo parado para carregar ou entregar. Abra **Missões** novamente para consultar a etapa atual, retomar o GPS com **M** ou cancelar com **8**.

| Missão | Etapas | Pagamento |
| --- | --- | ---: |
| Frete de caminhão | Retire o caminhão em Nova, carregue em Laguna e deixe o caminhão com a carga em Lima. | $1.800 |
| Alvo na mansão | Com uma arma de fogo na mochila, vá até a mansão em Laguna e elimine a tiros o alvo de vermelho. | $2.600 |
| Roubo de Tesla Model 3 | Roube o carro marcado em Sora e entregue em Delta. A polícia será avisada. | $2.100 |
| Entrega autorizada de SUV | Retire o SUV do cliente em Nova e entregue na oficina em Mira. | $950 |
| Correio aéreo | Embarque em Mira na vaga A1. Pouse em Duna para carregar e em Vale para descarregar, usando a vaga V1 nas duas escalas. Devolva o avião em Mira na vaga A1. | $6.500 |
| Assalto ao carro-forte | Com uma arma de fogo na mochila, siga o GPS até o carro-forte mais valioso, atire até ele parar, pegue o dinheiro e leve ao esconderijo em Delta sem a polícia atrás. | $550.000 a $2.200.000 |

O pagamento entra ao concluir a última etapa. Cada missão volta a ficar disponível depois de **2 horas reais**, mesmo com o jogo fechado. Você pode aceitar outra missão durante esse intervalo. Cancelar ou falhar permite tentar de novo imediatamente, sem pagamento.

### Carros-fortes

Das 8h às 20h, quatro carros-fortes rodam entre as lojas do Central e o banco. No mapa são os pontos verdes. Cada um leva $500.000, $1.000.000 ou $2.000.000, sorteados por carro.

- Dá para assaltar qualquer um a qualquer momento, com ou sem a missão.
- O primeiro tiro, ou uma batida forte, chama a polícia na hora, e o carro acelera para fugir.
- Com bastante dano ele para, e dois vigilantes descem atirando.
- Vá até as portas de trás e aperte **F** para pegar o dinheiro. Ele só entra no seu saldo quando você despista a polícia. Se você for preso ou parar no hospital, perde tudo.
- Balas não destroem o carro, mas explosivos sim, e o dinheiro queima junto.
- Com o dinheiro na mão não há teletransporte. Um carro assaltado é substituído cerca de 10 minutos depois de sair da rua.
- Na missão, o dinheiro vai para o esconderijo em Delta e rende 10% a mais.

### Jornal

O botão do jornal, à esquerda da **Mochila**, ou a tecla **−** abre a Gazeta de Hydratation. Um ponto amarelo avisa que há notícia não lida.

- Cada edição é de um dia real e mistura o que **entrou no jogo** com o que **você fez**: mortes, roubos, assaltos, brigas, fugas, prisões, batidas, veículos e viaturas destruídos, postes derrubados, quedas de avião, imóveis comprados e corridas vencidas.
- **Engarrafamentos** também viram notícia, quando cinco carros ou mais ficam parados por mais tempo do que dura um sinal vermelho.
- Quanto mais coisas do mesmo tipo no dia, maior a notícia. A mais grave vira a manchete.
- **←** e **→**, ou a lista de datas, mostram as outras edições. Ficam guardadas as últimas 20. Dia sem notícia não tem edição.
- Os treinos com Noa não saem no jornal.

### Patins e skate

Abra a **Mochila** ou, a pé, pressione **1** para calçar os patins ou **2** para subir no skate, caso já tenha um. Os patins estão sempre disponíveis. Use **0** para guardar o equipamento.

Com os patins ou o skate em uso, **1** seleciona a velocidade normal e **2** dobra a velocidade. Na tela de toque, use **1×** ou **2×**. Use **W** para dar impulso, **A/D** para virar, **Shift** para acelerar mais, **S** para frear e **Espaço** para pular. Com Shift, os patins chegam a 32,4 ou 64,8 km/h e o skate a 43,2 ou 86,4 km/h. Dá para andar com uma arma na mão: veja [Armas e assaltos](#armas-e-assaltos).

Há um skate no hall de entrada da sua casa. Entre, avance até o skate e pressione **F** para guardá-lo na mochila. Na rua, os pontos roxos indicam skates disponíveis. **Mapa → Skate** traça a rota até o mais próximo. Pegá-lo com **F** já coloca o personagem sobre o skate. Você pode levar um por vez e usar **Mochila → Deixar skate aqui** para largá-lo na rua.

A **pista de skate** fica à beira do rio, ao lado da torre do mirante (**Mapa → Pista de skate**). É uma valeta em curva com uma bacia em cada ponta: desça por um lado e suba pelo outro. Com velocidade, você passa da borda voando. Há ainda pirâmide, rampa, muretas, corrimão e um skate para pegar.

Na areia da praia as rodinhas travam: o skate e os patins param em cerca de um metro e não saem do lugar. Guarde com **0** e siga a pé, ou volte ao calçadão.

Para roubar um skate, aproxime-se de um skatista sem levar outro skate e pressione **F**. O dono vai correr atrás de você. Afaste-se **100 m** do ponto do roubo para ficar com o skate. O círculo no radar marca o limite da fuga e o ponto vermelho mostra o dono. Se ele alcançar você, se você cair ou se abandonar a fuga, ele recupera o skate.

### Drone

Pressione **B** a pé para decolar. O drone inicia em voo de precisão (**1**, até 36 km/h). Use **2** para voar a até 115 km/h. **W/S** controlam o avanço e o recuo, **A/D** fazem deslocamentos laterais e as setas esquerda e direita mudam a direção. Segure **E** para subir ou **Q** para descer. O painel de voo mostra a altura sobre o terreno e a velocidade horizontal.

Arraste para virar e inclinar a câmera. **C** alterna entre a visão externa e a câmera a bordo. **R**, clique duplo ou o botão central entre **E** e **Q** restauram o ângulo inicial. **H**, **F** ou **B** recolhem o drone.

### Aeródromos e locadoras

No mapa, use **M → R** e busque por **Aeródromo** para localizar Mira, Kiri no noroeste, Yuki no nordeste, Vale no sudoeste e Duna no sudeste. As quatro pistas fora da cidade têm ruas de acesso pelo circuito regional. Na serra, ganhe altitude antes de se aproximar das montanhas.

Em **M → R**, busque **Locadora** para ver as sete unidades por distância. Há um balcão azul em cada aeródromo e outros dois em Central, a noroeste e a sudeste. Vá a pé ao balcão e use **F → 1** para escolher o sedã de **$500**. Selecione os extras desejados e confirme o total com **R**. Caminhe até o carro azul e use **F** para entrar. Para devolver, escolha qualquer locadora, pare numa vaga azul, aguarde os passageiros saírem e pressione **F**. Use **0** para apenas desembarcar.

Ao alugar outro carro em qualquer locadora ou no Autódromo Oeste, o jogo devolve automaticamente o aluguel anterior, mesmo que tenha ficado longe. O carro deve estar vazio. Se faltar saldo ou vaga, você mantém o aluguel anterior e não paga pela tentativa. Seu carro próprio permanece onde foi estacionado.

### Passagens aéreas

No balcão do aeródromo, use **F → 3 · Comprar passagem aérea** e escolha o destino. Depois de descobrir a Ilha da Bruma, você pode ir até lá a partir dos cinco aeródromos do continente. Para voltar, procure o balcão no extremo oeste da pista de Bruma e pressione **F**. O balcão da ilha só vende passagens. A passagem de ida custa **$300**. Você embarca automaticamente como passageiro e pode usar **C** para alternar entre a cabine e a câmera externa. O piloto pousa e deixa você no terminal de destino. O avião volta sozinho à vaga **A1** de origem e fica disponível para outro voo ou aluguel.

### Aluguel de aeronaves

Selecione um aeródromo no mapa e siga o GPS até o escritório junto ao pátio. Pare o carro fora das vagas amarelas e vá a pé até o balcão. Use **F** e escolha **1 · Avião** por **$1.000** ou **2 · Trike duplo** por **$800**. O aluguel termina na vaga de origem. Vá à vaga indicada e pressione **F** para embarcar. Com o piloto parado na vaga, outros jogadores da sala podem usar **G** para embarcar. O avião leva dois passageiros além do piloto. O trike leva um.

- **Decolagem** — mantenha **W** para acelerar e **E** para levantar o nariz. O avião sai do chão a cerca de 80 km/h e o trike a 51 km/h. Solte **E** para nivelar. **C** alterna entre a cabine e a câmera externa.
- **Voo** — use **A/D** para inclinar as asas e virar, **W/S** para ajustar a potência e **E/Q** para subir e descer. O painel mostra a altura sobre o terreno, a velocidade, a razão de subida ou descida, o rumo e a curva até o destino. Se aparecer **Estol**, solte **E** e acelere para recuperar velocidade.
- **Piloto automático** — na pista ou em voo, pressione **P** e defina a altura sobre o solo em metros e a velocidade em km/h. Confirme com **Enter** ou **Ativar**. Se ainda estiver na pista, decole com **W + E**. Solte as teclas depois de sair do chão. Use **A/D** para virar e **P** para ajustar os valores. **Espaço**, **W/S** ou **E/Q** devolvem o controle manual em voo. Desligue antes de pousar manualmente. O sistema tenta acompanhar o relevo, respeitando a capacidade de subida e o teto de 550 m de altitude. Cabe ao piloto evitar obstáculos e encostas íngremes.
- **Retornar para casa** — em voo, pressione **P** e escolha **Retornar para casa**. O avião ou trike volta ao aeródromo do aluguel, mesmo após uma escala, alinha-se com a pista, pousa e freia. Para interromper o retorno, use **Espaço** ou os comandos de voo. Depois da parada, conduza a aeronave até a vaga para devolvê-la.
- **Pouso** — para chegar de frente para as vagas, voe em direção ao pátio. Em Mira e Vale, aproxime-se pelo sul. Em Kiri, venha do oeste. Em Yuki e Duna, venha do leste. Alinhe as asas, reduza até a velocidade de aproximação indicada e use **Q** em toques curtos. Pouse suavemente na pista. Freie com **Espaço** ou **S**. Na tela de toque, use o manche à esquerda e os controles de altura e freio à direita.
- **Escala** — em outro aeródromo, pare na vaga verde **V1** e use **F**. A aeronave fica reservada enquanto você visita a região ou aluga um carro. Retorne à aeronave e pressione **F** para continuar o voo.
- **Devolução** — após pousar na pista de origem, use **W** em toques curtos e **A/D** para manobrar até a vaga de origem, **A1** para o avião ou **A2** para o trike. Pare e use **F**. Outro voo exige novo aluguel. Colisões e pousos violentos encerram o aluguel e acionam o resgate de todos a bordo, com cobrança de **$1.000** por pessoa.

### Bairros e circulação

| Oeste | Centro | Leste |
| --- | --- | --- |
| 1 · Porto | 2 · Sora | 3 · Nori |
| 4 · Lima | 5 · Central | 6 · Mira |
| 7 · Delta | 8 · Laguna | 9 · Nova |

Os 42 lotes de jogadores ficam no noroeste de Nova, perto do acesso I-2. Porto, Nori, Delta e Nova têm casas menores, trailers, blocos de apartamentos e ruas internas irregulares. Lima e Mira têm casas de dois ou três andares. Em Sora e Laguna, as casas têm jardins maiores e algumas têm piscina. O comércio e os edifícios altos ficam em Central. Nas duas margens do rio há praças e calçadões ao longo de Sora, Central e Laguna.

**Casas de luxo.** As 169 casas de Sora e Laguna podem ser visitadas, sem tela de entrada: **F** abre a porta da frente, e o personagem entra andando. Todas têm a mesma planta, com cinco cores de parede, e as visitas não custam nada.

- **Térreo:** entrada com pé-direito duplo, lustre e escada, sala de estar com lareira, piano e mesa de bilhar, cozinha com ilha, sala de jantar, escritório, academia e banheiro.
- **Andar de cima:** suíte principal com closet e banheiro, dois quartos, mais um banheiro e uma sala íntima.
- **Varandas:** três portas de vidro de correr levam da sala à varanda dos fundos, com sofás, mesa de jantar, espreguiçadeiras e churrasqueira. Outras três, no andar de cima, levam à varanda que acompanha a fachada inteira. De lá se pula para o jardim ou para a piscina com **F**.
- **Portas e janelas:** **F** abre e fecha as 16 portas e 15 janelas. Tiros atravessam o vidro e param na parede, e a polícia também entra.
- **Móveis:** dá para sentar ou deitar em todos os sofás, poltronas, cadeiras, bancos, camas e espreguiçadeiras, dentro e fora.
- **Dono da casa:** quem compra a mansão em **Vida na cidade → Compras em casa** pode comer na geladeira, dormir ali e escolher as cores do sofá, da cama, da mesa, do quadro e da peça da entrada.
- **Ladeira:** a casa fica sobre uma base de pedra, com degraus até a rua e até o jardim. Em terreno inclinado, a base chega a cerca de 3 m de um dos lados.

**Piscinas das casas.** Em Sora e Laguna, 73 casas têm piscina no jardim dos fundos. A borda de pedra passa por baixo das duas espreguiçadeiras e continua, no mesmo nível, até a varanda da casa.

- Para entrar na água, basta passar da borda. Ela chega ao peito, o personagem anda mais devagar e não pula. Para sair, ande até qualquer lado.
- Do lado do jardim, a borda fica mais alta onde o terreno desce. Até 62 cm, o personagem sobe andando. Acima disso, pule com **Espaço** ou use a escadinha.
- Junto à espreguiçadeira, **F** senta e levanta.
- Quem cai na água não se machuca. Quem chega de skate ou patins cai na água, e eles vão para a mochila.
- Carros não passam pela borda. Policiais entram na água atrás do jogador.

**Barra de carregamento.** Ao entrar em um prédio, ou ao passar para a câmera de dentro do carro com **C**, a última imagem fica na tela e uma barra mostra quanto falta. Ela só aparece quando há espera, em geral na primeira vez de cada tipo de interior. Jogando sozinho, a cidade espera junto. Em sala, ela continua.

**Trailers.** Os 358 trailers de Porto, Nori, Delta e Nova ficam sobre uma base de concreto nivelada, que acompanha o terreno. Têm rodas, calços, engate com botijões de gás e uma escadinha de madeira até a porta. Lá em cima, **F** entra.

- **Dentro:** quarto, banheiro, cozinha, mesa com dois bancos e sala com sofá e TV. O tamanho muda de um para outro, de 10 a 15 m, e há cinco combinações de cores.
- **Janelas:** mostram a vizinhança de verdade, na hora e no clima do jogo.
- **Portas e móveis:** **F** abre e fecha a porta do quarto e a do banheiro. Dá para deitar na cama e sentar no sofá, na poltrona, na cadeira e nos bancos da mesa.

Nos demais imóveis, aproxime-se a pé da porta e pressione **F** quando aparecer **Entrar**. Cada porta dá acesso à loja da placa. Em algumas lojas ela fica ao lado da vitrine, e não no meio. Em becos estreitos, vire-se para a loja desejada. Nos fundos, caminhe pela escada da esquerda para a direita para subir e no sentido inverso para descer. Para sair, use **F** na porta da frente do térreo. Os balcões de serviço externos continuam funcionando.

A avenida tem 32 lojas de nomes inventados, duas de cada tipo: café, floricultura, conveniência, galeria, mercado, móveis, padaria, roupas, livraria, farmácia, eletrônicos, lámen, pet shop, discos, lavanderia e fliperama. O mesmo nome só volta a aparecer na avenida a mais de 150 m, e lojas vizinhas têm tipos e fachadas diferentes. O que se vê pela vitrine é a própria sala: os móveis, as cores e os produtos são os mesmos quando você entra. De dentro, a vitrine mostra a avenida de verdade. Nos andares de cima há estoques, escritórios e apartamentos. Nas laterais dos prédios ficam também a portaria e o depósito. Mesas, caixas de frutas, vasos e bancos na calçada param quem anda, e dá para subir nos mais baixos com **Espaço**. As compras nessas lojas ainda não existem.

Quando a fachada fica na lateral do prédio, há um calçadão em frente, e não mais gramado. Entre dois prédios próximos, a passagem inteira é pavimentada, com árvores, bancos e postes no meio. Ao lado de um gramado maior, o calçadão tem 9 m de largura e a grama continua depois do meio-fio. São 38 trechos, da calçada da avenida até os fundos dos prédios. Dá para sentar em todos os bancos com **F**, e as lojas de lá também põem mesas, vasos e bicicletas para fora.

Os 176 prédios do Central têm 15 formas: sobrados geminados, galpões de tijolo, terraços em degraus, pátios, blocos com sacadas, telhados com mansarda, cantos curvos, telhados de duas águas, torres escalonadas, torres de vidro, torres gêmeas, cilindros, estruturas em X, jardins suspensos e volumes empilhados. O hospital e a delegacia têm prédios próprios. Vizinhos próximos nunca repetem a forma. Há oito tipos de entrada, com nome e número, e no topo aparecem caixas-d'água, jardins, piscinas, painéis solares, claraboias e antenas. À noite, alguns nomes acendem no telhado. O drone e as aeronaves passam por cima dos recuos e por dentro dos jardins suspensos. Portas, endereços e alturas são os mesmos de antes, e as janelas de dentro são do mesmo tipo das de fora. Nos prédios residenciais, há portaria no térreo e, nos andares, um corredor com a porta de cada apartamento, numerada; nos demais, escritórios. Cada apartamento tem sala, cozinha, quartos, banheiro e, na frente, varanda. Há várias plantas e seis estilos de decoração. Pelas janelas se vê a cidade de verdade, da altura daquele andar.

Todo endereço com três andares ou mais tem elevador, além da escada. São 628, em todos os andares e sempre no mesmo lugar. Entre na cabine e escolha o andar no painel, que tem um botão para cada andar do prédio, até o 41º. No teclado, digite o número e pressione **Enter**. As portas abrem quando você chega perto, e **F** abre o painel de novo. Em uma sala, até nove pessoas cabem na cabine e cada uma escolhe o seu andar.

Por dentro, escritórios, hospital, delegacia, terminais e oficinas têm o tamanho do prédio visto de fora, com salas, corredores, banheiros e copa. As janelas ficam nos lados que têm vidro e mostram a cidade daquele ponto e daquela altura.

Nos bairros, os 84 blocos de apartamentos têm cinco estilos. Cada andar tem dois apartamentos, e só um deles é o que a imobiliária vende ou aluga: o da porta colorida, com o número no alto da tela.

Dirija pela esquerda. Há três faixas por sentido na avenida que atravessa a cidade de leste a oeste, no retângulo de avenidas a 1.200 m do centro e nas duas avenidas norte–sul a 600 m do centro. O GPS mostra o nome do bairro atual.

#### Nomes das ruas

As placas azuis nos cruzamentos dizem o nome das duas ruas. As que vão de norte a sul são **V1** a **V16**, contadas do oeste para o leste, e as que vão de leste a oeste são **H1** a **H17**, contadas do norte para o sul. A avenida principal é a **H9**. As ruas curtas dentro dos quarteirões continuam a contagem: **V17** a **V76** e **H18** a **H80**. O circuito regional, que dá a volta em tudo, é a **C**. As Vias Expressas continuam com os números I e II.

A placa virada para quem chega mostra a rua que cruza, e a outra mostra a rua em que você está. Elas ficam nos postes que já existiam: nos braços dos semáforos, em cima das placas de faixa de pedestre, nos postes de luz junto das ruas curtas e nos pórticos do circuito. Só cinco postes são novos, onde não havia nenhum por perto. Quando um carro derruba o poste, as placas caem junto e voltam com o conserto.

No mapa (**M**), os nomes ficam nas bordas da cidade: **V1** a **V16** em cima e embaixo, **H1** a **H17** dos dois lados. Com o zoom mais perto, eles acompanham a borda do mapa. Bem de longe, aparece só uma parte deles. As ruas curtas não têm nome no mapa.

Dentro de uma casa ou de um prédio, aperte **/** ou clique no nome do lugar, no canto superior esquerdo. O painel mostra o endereço, o bairro e a rua, ou o cruzamento quando o lugar fica em uma esquina. O número é o mesmo de **Buscar todos os endereços** e da imobiliária. Em casas e apartamentos, aparece também se o imóvel é seu.

### Carros turbinados nos bairros populares

Abra **M → Localizar carro** a pé e selecione o modelo. Os dois Fuscas aparecem separadamente pela cor. Aproxime-se, pressione **F** para entrar, **C** para ver a cabine e **2** para usar a marcha rápida. Os carros já vêm com o turbo da oficina.

Cada mundo recebe um exemplar de cada linha da tabela, inclusive ao carregar um jogo antigo. A tabela indica o bairro inicial. Se você guardar, mudar de lugar ou vender um carro, o jogo preserva essa alteração. Nas salas, o mapa só recebe do servidor os veículos nas proximidades.

| Bairro | Modelo e referências de desenho | Detalhes para reconhecer | Máxima no jogo |
| --- | --- | --- | ---: |
| Nova | [Porsche Cayenne GTS Coupé](https://www.porsche.com/brazil/pt/models/cayenne/cayenne-coupe-models/cayenne-coupe-gts/) · [Medidas](https://newsroom.porsche.com/dam/jcr%3Aedd6154d-3289-4094-bad9-ed6f215c2ea0/pag-cayenne-gts-coupe-td-en.pdf.PDF#page=3) · [Aerofólio](https://newsroom.porsche.com/en_AU/2019/products/porsche-cayenne-turbo-coupe-suv-rear-section-spoiler-roof-concepts-17277.html) | Vermelho com teto preto, rodas de cinco raios, quatro ponteiras, aerofólio retrátil e painel de três mostradores | 275 km/h |
| Nova | [Bentley Bentayga S Black Edition](https://cdn.bentleymotors.com/downloads/e-brochures/New_Bentayga_CustomerBook.pdf#page=61) · [Black Edition](https://www.autocarindia.com/car-news/bentley-bentayga-s-black-edition-revealed-431301) | SUV grafite com frisos laranja, grade preta em losangos, lanternas ovais e relógio entre as saídas de ar | 290 km/h |
| Nova | [Chevrolet Opala SS 1978](https://retroauto.com.br/chevrolet-opala-safra-1975-a-1979-muitas-novidades-para-este-campeao-chevrolet/) · [Evolução das faixas](https://sistemabu.udesc.br/pergamumweb/vinculos/000000/000000000006/000006E5.pdf#page=82) | Cupê preto, faixas em dois tons, quatro lanternas redondas e volante perfurado | 252 km/h |
| Nova | Jeep CJ-5 | Vermelho, sete fendas, santantônio, pneus de lama com letras brancas, estepe na traseira, painel vermelho e três alavancas | 210 km/h |
| Nova | Mitsubishi Pajero Wide Exceed | Prata e preto com filete dourado, quebra-mato com faróis amarelos, entrada de ar no capô, estepe com capa, volante à direita e, no alto do painel, altímetro, inclinômetro e bússola que funcionam | 210 km/h |
| Nova | [BMW 507 1956](https://www.bmwgroup-classic.com/en/models/bmw-classics/product-description-page.ad-2771-1.bmw-507-roadster.html) · [Interior](https://supercarnostalgia.com/blog/bmw-507) | Roadster marfim com bancos vermelhos, grade dupla baixa, saídas de ar laterais e relógio entre os mostradores | 258 km/h |
| Nova | [Aston Martin DB4 GT Zagato](https://astonmartinzagato.com/The-Cars/aston-martin-db4-gt-zagato/) · [Instrumentos](https://supercarnostalgia.com/blog/aston-martin-db4-gt-zagato) | Verde escuro, rodas raiadas, sete instrumentos e volante de madeira com raios pretos | 300 km/h |
| Porto | [Ford Mustang Boss 429 1969](https://over-drive-magazine.com/wp-content/uploads/2023/04/1969-Boss-429-Mustang-Foldout-Brochure-1-4C.pdf#page=4) · [Acabamento](https://rmsothebys.com/auctions/fl14/lots/r0407-1969-ford-mustang-boss-429/) | Entrada de ar elevada, quatro faróis, lanternas triplas e bancos pretos altos | 294 km/h |
| Porto | [Bugatti Type 57 SC Atlantic 1938](https://newsroom.bugatti.com/press-releases/bugatti-type-57-sc-atlantic-a-style-icon) · [Interior do chassi 57591](https://commons.wikimedia.org/wiki/File:RL_1938_Bugatti_57SC_Atlantic_interior.jpg) | Friso central rebitado, para-lamas separados, painel de madeira e volante à direita | 270 km/h |
| Porto | [Volkswagen Fusca 1300 L 1975 preto](https://farolredondo.com.br/fusca-1973-1979-bizorrao-1300l-1600/) | Carroceria preta, estribos, calotas cromadas, painel na cor do carro, bancos pretos e velocímetro único | 216 km/h |
| Nori | [Porsche 911 Singer Classic](https://singervehicledesign.com/ja/singer-in-the-world/classic-services/) · [Personalização](https://singervehicledesign.com/press/unique-hand-painted-porsche-911-reimagined-by-singer/) | Para-lamas largos, rodas de cinco pétalas, bancos com trama e conta-giros verde central | 318 km/h |
| Nori | [Rolls-Royce Silver Dawn 1949](https://newsroom.rolls-roycemotorcars.com/models-of-the-marque---the-1940s-the-rolls-royce-silver-dawn) · [Drophead de referência](https://commons.wikimedia.org/wiki/File:Rolls-Royce_Silver_Dawn_Drophead_Coup%C3%A9_by_Park_Ward,_interior.jpg) | Conversível vinho, grade vertical, bancos claros, painel de madeira e pneus com faixa branca | 222 km/h |
| Nori | [Ford Maverick GT V8 1975](https://quatrorodas.abril.com.br/carros-classicos/ford-maverick-v8-e-antigo-raro-e-seu-preco-ate-supera-os-r-300-000/) | Cupê de duas portas, faróis redondos, calotas cromadas e conta-giros sobre a coluna | 264 km/h |
| Delta | [Jaguar E-Type Série 1](https://rmsothebys.com/auctions/mc16/lots/r220-1961-jaguar-etype-series-1-38litre-fixed-head-coupe/) · [Painel](https://jaguarrules.ru/wp-content/uploads/2018/11/Jaguar-E-Type-3.8-litre-Series-1-service-manual-4.2-supplementary-information.pdf#page=9) | Cupê 3.8, capô alongado com venezianas, faróis carenados e cinco instrumentos centrais | 288 km/h |
| Delta | [Chevrolet Special DeLuxe 1940](https://xr793.com/wp-content/uploads/2017/08/1940-Chevrolet.pdf#page=6) · [Painel](https://xr793.com/wp-content/uploads/2017/08/1940-Chevrolet.pdf#page=9) | Cupê azul com grade bipartida, para-brisa dividido, banco dianteiro inteiriço e velocímetro semicircular | 216 km/h |
| Delta | [Volkswagen Fusca 1300 L 1975 verde](https://farolredondo.com.br/fusca-1973-1979-bizorrao-1300l-1600/) | Carroceria verde, piscas no alto dos para-lamas, lanternas vermelhas e brancas e volante de dois raios | 216 km/h |

O Maverick começa laranja em Nori. Na **Oficina Laguna**, use **Trocar pintura** para escolher outra cor de graça. Laranja, branco, vermelho e amarelo têm faixas pretas. O preto tem faixas prateadas. Essas cinco versões também levam entrada de ar no capô e faróis auxiliares. Azul-neblina, verde-floresta, prata e vinho têm capô liso e grade cromada.

Em Nova, o Cayenne fica na mesma rua do Bentley, 27 m à frente, em frente ao Opala. O aerofólio da tampa traseira sobe a partir de 90 km/h e volta a baixar ao reduzir a velocidade. Com a asa da oficina, ele permanece levantado. O Pajero fica na mesma fila, 27 m depois do Cayenne. O motorista senta à direita, e o mostrador central do painel indica a tração 4×4 e a marcha. No alto do painel há três instrumentos que acompanham o carro: o altímetro mostra a altura sobre o mar (uma volta do ponteiro são 400 m); no inclinômetro, uma bola que flutua mostra a subida ou descida e a inclinação para os lados, e balança ao acelerar, frear e fazer curvas; e a bússola mostra o rumo e a temperatura de fora, que muda com a hora, a chuva, a altura, a neve do norte e o deserto do leste. O relógio entre as saídas de ar marca a hora do jogo.

As velocidades foram medidas na simulação em reta seca, sem danos e sem nitro. A modelagem 3D adapta as referências ao estilo do jogo. As escalas dos instrumentos acompanham o desempenho modificado. Para o Silver Dawn, usei o ano de lançamento do modelo e o interior de um Drophead Park Ward de cerca de 1952 como referência de acabamento.

### Casas

Você começa com uma casa em Nova, que é sempre sua. Em **Mapa → Minha casa**, o destino a pé é a entrada da casa. De veículo, o destino é a garagem. Se você passar a morar em outro endereço, **Minha casa** leva para lá: veja [Imobiliária](#imobiliária). Os carros guardados vão junto. As portas começam fechadas. Aproxime-se e pressione **F** para abrir ou fechar. Na tela de toque, use a ação indicada. Atravesse a pé e deixe a passagem livre para fechar a porta.

Na sua casa, abra a mochila com **I** e escolha **Tirar mochila**, ou use **F** junto ao aparador à direita da entrada. Para colocá-la de volta, use o mesmo comando ou saia da casa. Use **F** perto do sofá para sentar, na cozinha para comer uma maçã e recuperar a vida, ou perto de uma das camas para deitar. Pressione **F** de novo para levantar. Na cama, o personagem fica descalço, e **G** serve para se cobrir com o edredom ou tirá-lo. Isso vale em qualquer cama, e quem acompanha você faz o mesmo.

A geladeira fica no canto dos fundos da cozinha. Com **F**, ela abre um menu, tudo de graça: **Comer um sanduíche**, que recupera a vida, **Beber uma cerveja** ali mesmo, ou **Levar uma cerveja na mão** para andar com ela por até 4 minutos. Com a cerveja na mão, **F** longe de portas e móveis bebe o resto. **Ações (O)** também tem **Largar a cerveja**. Ela é deixada de lado ao empunhar uma arma, sentar, dormir, subir em um veículo ou calçar os patins.

Suas armas continuam na **Mochila (I)** dentro de casa e na varanda, mesmo sem a mochila nas costas. Paredes, lajes e portas fechadas param os tiros. Janelas, portas de vidro e o vão do guarda-corpo deixam passar, então dá para atirar da varanda ou da janela para a rua. Foguetes só passam por portas abertas. Dentro de lojas e prédios visitáveis, as armas também funcionam. A polícia estaciona em frente e entra atrás de você: veja [Perseguição policial](#perseguição-policial).

Para descer da varanda direto para o jardim, encoste no guarda-corpo de frente para a rua e use **F · Pular da varanda**, ou pule com **Espaço** andando em direção a ele. Os dois funcionam com uma arma na mão. A queda não machuca, e a mochila volta às costas ao chegar ao chão.

Ao entrar, vire à esquerda para a sala e a cozinha. O banheiro fica nos fundos, à direita. A escada fica junto à parede dos fundos. Passe por trás da ilha da cozinha e vire à direita para subir ao corredor dos dois quartos. Cada quarto tem uma porta de vidro de correr para a varanda da frente. Você pode atravessar a varanda e entrar no outro quarto. A câmera em primeira pessoa pode ser ativada com **C**. Visitar uma casa não transfere a propriedade nem dá acesso aos carros guardados por outro jogador.

### Banco de investimentos e tablet

O **Banco de investimentos** fica na avenida de Central, em frente à imobiliária, do outro lado da rua, e abre das 8h às 20h. No mapa (**M**), use o botão **Banco de investimentos** (**N**). Entre a pé, pressione **F** e escolha **Abrir conta grátis**. Depois disso, você compra e vende pelo tablet, de qualquer lugar e a qualquer hora.

O **tablet** abre com a tecla **+** (a mesma do =), a pé ou em um veículo. Ele tem **Investimentos**, **Imóveis** (suas casas, os inquilinos e a vitrine do dia), **Notícias**, **Meu dinheiro** e atalhos para o mapa, as missões, **Vida na cidade** e a ajuda. A compra e a venda de imóveis continuam na imobiliária. No solo, a cidade espera enquanto ele está aberto. Ele não abre se você estiver preso, caído, no hospital ou usando o drone.

| Investimento | Como se comporta | Dividendos por dia |
| --- | --- | --- |
| Ações: Aura Auto, Hydratation Group, Nova Cargo, Sol Energy, Nori Tech | Mudam mais e seguem as notícias. A Nori Tech é a que mais cresce e a mais arriscada | 0,8% a 2%, menos a Nori Tech, que não paga |
| Fundos imobiliários: Central Towers, Laguna Homes | Mudam pouco | 2,2% e 2,6% |
| Ouro e prata | Sobem devagar | Não pagam |
| Título da cidade | O preço nunca muda | 1,2% |

- Um dia são 60 minutos jogados, como na imobiliária. Os preços mudam a cada 10 segundos, e os dividendos caem no saldo a cada 15 minutos.
- O banco fica com 1% de cada venda. Os preços também caem, então dá para perder dinheiro.
- O que está investido não faz parte do saldo. Nenhuma conta, fiança ou hospital leva. Se o saldo não cobrir a conta, ele fica negativo e os investimentos continuam inteiros.
- Com o jogo fechado, nada é pago e nenhum preço muda.

### Escritório do advogado

O **Escritório do advogado** fica na avenida de Central, ao lado da delegacia, e atende dia e noite. No mapa (**M**), use o botão **Escritório do advogado** (**J**). Entre a pé e pressione **F** para ver todas as acusações contra você e quanto custaria ser preso com elas.

- A consulta custa $300 mais 30% do que as acusações somam, pagos na hora. Uma morte ($1.500 de fiança), por exemplo, sai por $750.
- O advogado anula tudo o que estava na sua ficha: mortes, assaltos, agressões, roubos, invasões e estragos. Se depois você for preso ou parar no hospital, a conta traz só o que você fez após a visita.
- Ele não vende fiado e não atende durante uma perseguição. Despiste a polícia antes.
- Um carro roubado continua roubado: a polícia ainda pode reconhecê-lo até você legalizar.

### Imobiliária

A **Imobiliária** fica na avenida de Central, a oeste da barbearia, e abre das 8h às 20h. Fora desse horário, uma placa de **Fechado** na entrada e outra no balcão mostram o horário, como na concessionária e nas lojas de carros usados. No mapa (**M**), use o botão **Imobiliária** (**H**). Entre a pé e pressione **F**. Os cartazes da fachada mostram os imóveis e os preços do dia.

**Placas na rua.** Cada imóvel da vitrine tem uma placa verde de **Vende-se** ao lado da porta. Nas mansões do lago, ela fica entre os dois portões. Perto dela ou dentro do imóvel, o canto da tela mostra o tipo e o preço. A placa some quando o imóvel é vendido ou sai da vitrine.

**Vitrine.** São até 24 imóveis sorteados por dia, mais as mansões do Lago Esmeralda que estiverem livres, separados por tipo. Escolha um para ver o endereço, o preço, o aluguel e o que ele inclui.

- **Fotos:** a ficha mostra o lugar de verdade, fotografado na hora e de dia. **Por fora** (**[**) e **Por dentro** (**]**) trocam a foto.
- **Ver no mapa:** abre o mapa com o imóvel já selecionado e identificado pelo nome. Use o zoom, arraste o mapa ou ligue o **Satélite**. **Marcar** (**F**) traça a rota.
- **Voltar** (**Esc**), no alto do menu, volta para a tela anterior: do mapa para a ficha e da ficha para a lista, no ponto em que você estava. O **×** fecha tudo.
- **Comprar** e **Alugar** ficam apagados quando falta dinheiro e mostram quanto falta.

**Marcar no GPS** leva até a porta, e você pode entrar para conhecer antes de fechar negócio.

| Imóvel | Preço médio | Aluguel por dia |
| --- | ---: | ---: |
| Trailer | $12.000 | $360 |
| Casa simples | $30.000 | $900 |
| Apartamento | $45.000 | $1.350 |
| Sobrado | $90.000 | $2.700 |
| Casa de praia | $220.000 | $6.600 |
| Mansão | $400.000 | $12.000 |
| Cobertura | $600.000 | $18.000 |

O preço de cada endereço varia até 20% conforme o bairro, o tamanho, o andar, a vaga e a piscina. O aluguel é 3% do preço.

As mansões do [Lago Esmeralda](#lago-esmeralda-e-mansões) têm preço fixo e ficam na vitrine até alguém comprar ou alugar:

| Mansão do lago | Preço | Aluguel por dia |
| --- | ---: | ---: |
| Brisa | $1.200.000 | $36.000 |
| Duna | $1.350.000 | $40.500 |
| Aurora | $1.500.000 | $45.000 |
| Estrela | $1.650.000 | $49.500 |
| Coral | $2.000.000 | $60.000 |

**O dia.** Para a imobiliária, um dia são 60 minutos jogados. O relógio da cidade não conta, então mudar a hora ou pausar o relógio não adianta nem atrasa nada. Com o jogo fechado, nada é cobrado, nenhum inquilino paga e nada valoriza.

**Comprar e vender.** O imóvel comprado valoriza 1% do preço por dia, até 50%. Na venda, a imobiliária fica com 5%, então o lucro começa no sexto dia. **Meus imóveis** mostra quanto cada um vale e quanto você ganha se vender.

**Alugar para alguém.** Cada imóvel comprado tem um uso por vez: morar nele, alugar para alguém ou deixar vazio. Escolha na imobiliária, em **Meus imóveis**, ou dentro do próprio imóvel, em **Vida na cidade → Meus imóveis**.

- O inquilino chega entre 10 e 60 minutos jogados depois do anúncio e fica de 5 a 10 dias.
- Ele paga no fim de cada dia, direto no seu saldo, 3% do que o imóvel custou para você. A valorização não aumenta o aluguel.
- Quando o contrato termina, a imobiliária procura outro inquilino sozinha. **Deixar vazio** cancela o anúncio.
- **Encerrar o contrato** tira o inquilino na hora. O dia que já começou não é pago. O mesmo vale ao vender um imóvel alugado.
- Se você alugar a casa em que mora, a sua casa volta a ser a de Nova. Para morar em um imóvel com inquilino, encerre o contrato antes.

**Meus imóveis.** Em qualquer lugar da cidade, **Vida na cidade → Meus imóveis** mostra o valor total, a renda por dia e os aluguéis já recebidos. Cada imóvel mostra quem mora nele e quanto rende. Abra um deles para ver os dias que faltam e o tempo até o próximo pagamento.

**Visitar o inquilino.** Entre no imóvel alugado para encontrar o inquilino em casa: sentado durante o dia e na cama das 22h às 7h. Chegue perto e use **F** para conversar. A resposta aparece em um balão, sem voz. Se o contrato acabar com você lá dentro, ele se despede e sai. Se ele morrer, o contrato acaba e a imobiliária procura outra pessoa.

**Alugar para morar.** Você paga o primeiro dia na hora, e o imóvel vira a sua casa. Os outros dias são descontados do saldo enquanto você joga. Se faltar dinheiro, a dívida acumula e é paga assim que você tiver o valor. Com 2 dias sem pagar, o contrato acaba e a sua casa volta a ser a de Nova. Só dá para alugar um imóvel por vez. Você pode comprar o imóvel em que mora de aluguel.

**Minha casa.** Dentro de qualquer imóvel seu, abra **Vida na cidade** (**,**) e escolha **Esta é a minha casa**. Também dá para escolher na imobiliária, em **Meus imóveis**. A partir daí, **Minha casa** no mapa leva ao novo endereço. Para voltar, use a mesma opção dentro da casa de Nova ou **Voltar a morar em Nova** na imobiliária.

**Garagem da casa nova.** A garagem acompanha a sua casa. Ali você guarda e retira carros, conserta e abre as compras da garagem. O imóvel mostra na imobiliária o que ele tem:

- **Garagem:** as mansões, com o carro atrás do portão, e os apartamentos e coberturas em prédios com garagem, em uma vaga no subsolo ou coberta na frente.
- **Vaga na frente:** os sobrados com piso de garagem na entrada.
- **Vaga na rua:** os outros imóveis. Uma vaga com uma casinha pintada aparece no asfalto, junto ao meio-fio mais próximo, em geral a uns 30 m da porta.

Ao trocar de casa, os carros guardados vão para a vaga nova sozinhos. Se houver algo parado nela, eles esperam a vaga ficar livre. Quando você vende a casa ou perde o aluguel, eles voltam para Nova.

**Jogos salvos antes da imobiliária.** Apartamento, mansão e cobertura comprados no menu antigo continuam seus. O valor de venda e o aluguel partem do preço que você pagou na época.

### Combustível e postos

Todo carro de rua tem um tanque (ou uma bateria) de tamanho realista. O marcador fica ao lado do minimapa enquanto você dirige: mostra os litros, dez barras e a autonomia, e fica vermelho com 15% ou menos. O consumo é a média do modelo real, a mesma que aparece em **Detalhes do carro**, em qualquer velocidade: um carro de 6,5 km/l gasta menos de meio litro em 3 km. Motos, caminhões, ônibus, aeronaves e barcos não gastam combustível.

- **Abastecer:** pare ao lado de uma bomba e use **F**. Complete o tanque ou pague um valor fixo. A gasolina custa $1,60 o litro.
- **Híbrido:** o Vezel só usa gasolina e faz 25 km/l, mais que qualquer outro carro.
- **Elétricos:** os Teslas recarregam nas vagas verdes dos postos ($0,42 por kWh), onde se aluga carro, no boxe do autódromo, nas garagens dos prédios ($0,32) e do lado de fora de algumas mansões e da casa de Nova ($0,22).
- **Autódromo:** há uma bomba junto aos carros de aluguel. O carro alugado vem de tanque cheio.
- **Carro roubado:** começa com 50 a 90% do tanque, conforme o carro.
- **Tanque vazio:** o carro para. Use **F** para pedir ajuda a um posto. Uma picape traz 8 litros por $182, ou 10 kWh por $165 para um elétrico. Funciona também nas vias expressas e no anel externo.

**Onde ficam.** São 14 postos: dois em Central, um de cada lado do rio, um em cada um dos outros oito bairros e quatro no anel externo. No mapa são gotas amarelas, e **Posto de gasolina** (**G**) seleciona o mais próximo. **Vida na cidade → Postos de gasolina** lista todos pela distância.

**Comprar um posto.** No balcão da imobiliária, abra **Postos**. Os preços vão de $850.000 a $1.500.000. O dono recebe o lucro uma vez por dia de jogo (60 minutos), conforme o combustível vendido: em média 3% do preço, com dias mais fracos e mais fortes. O que os outros jogadores abastecem também conta. Você abastece no seu posto a preço de custo. O posto valoriza como os imóveis, e a imobiliária fica com 5% na venda. Em uma sala, cada posto tem um só dono.

### Garagens e carros dos moradores

Quase todo carro parado perto de uma casa é de quem mora ali. A quantidade e o tipo dependem do bairro.

| Casas | Onde o carro fica | Quantos | Modelos | Se for roubado |
| --- | --- | --- | --- | --- |
| Casas de luxo de Sora e Laguna | Em uma garagem ao lado da casa | 1 em cada uma das 169 casas | Qualquer modelo | Outro em 30 minutos, da concessionária |
| Classe média | Em uma vaga calçada na frente da casa | 1 para cada 3 casas | Comuns | Outro em 60 minutos, usado |
| Casas populares e trailers | Na rua, junto ao meio-fio | 1 para cada 5 casas | Baratos ou velhos | Outro em 120 minutos, usado |
| Prédios | No subsolo ou em vagas cobertas na frente | Parte das vagas | Comuns | Outro em 60 minutos, usado |

O portão da garagem abre sozinho quando alguém chega perto e fecha quando a pessoa se afasta. A pé, entre e use **F** ao lado do carro. A garagem também barra carros, tiros e a câmera, e tem uma calha para subir ao telhado. Quando você compra ou aluga uma mansão ou um sobrado com vaga, o carro do antigo morador sai de lá, e o lugar fica livre para os seus.

**Garagem dos prédios.** Quase todo prédio grande, comercial ou residencial, tem uma garagem no subsolo. Desça de carro pela rampa que sai da rua e pare em uma vaga livre. A porta no fundo leva ao saguão (**F**), e o painel do elevador tem o botão **P Garagem**. Os prédios pequenos têm vagas cobertas na frente. Ficam sem garagem os poucos prédios em terreno muito inclinado ou sem passagem até a rua. O piloto automático para na rua, antes da rampa.

Os minutos contam só com o jogo aberto. O carro novo aparece quando não há ninguém olhando para a vaga, então pode demorar um pouco mais se você ficar esperando ali. Um carro roubado que continua na vaga, ou volta para ela, é do dono outra vez.

As vagas da rua e o trânsito também se recompõem aos poucos quando você leva os carros embora: cerca de 10 minutos por vaga e 4 por carro em movimento. Um jogo salvo antes desta versão recebe os carros que faltavam. As casas de praia dos resorts não têm garagem.

### Móveis e portas

Perto de um móvel, **F** oferece o que ele permite, na sua casa, na casa dos outros, nos prédios, nos resorts e na rua:

| Móvel | Ação |
| --- | --- |
| Cama de casa, apartamento, hotel, hospital ou spa | **Deitar** |
| Sofá, poltrona, cadeira, banqueta de bar, banco de piano ou cadeira de barbeiro | **Sentar** |
| Espreguiçadeira da praia, da piscina ou da varanda | **Sentar**, com o encosto inclinado |
| Banco de praça, da avenida, do píer ou de ponto de ônibus | **Sentar** |

**F** de novo levanta. Cada lugar serve para uma pessoa, e uma cama de casal ou um sofá tem mais de um. Uma arma na mão vai para o bolso e volta para a mão ao levantar. A câmera vai para um lado em que nada tampe o personagem, e arrastar gira a vista. Quem é atingido sentado ou deitado cai ao lado do móvel.

As portas entre os cômodos de casas, sobrados, apartamentos, mansões e suítes abrem e fecham com **F**, e também as portas de vidro das varandas dos resorts. Todas começam fechadas. Uma porta fechada barra pessoas e balas, e não fecha em cima de quem está no vão. O jogo salva quais ficaram abertas, e nas salas todos veem a mesma porta. Os policiais que procuram alguém dentro do prédio abrem as portas do caminho. As portas de entrada de lojas, hospital, delegacia e outros prédios públicos continuam automáticas.

### Recarregar a sala

Ao recarregar a mesma aba, o jogo tenta retomar a sessão. O servidor reserva sua vaga por 15 segundos após uma queda de conexão. Durante a reserva, você mantém o personagem e o lugar no veículo, mesmo com a sala lotada. A senha da sala não fica salva. Se a reserva expirar, o jogo tenta entrar de novo com sua identidade na mesma sala aberta, desde que haja vaga e ela não exija senha. Em salas protegidas, informe a senha novamente após o prazo.

Para encerrar a sessão, use **Salas → Voltar ao solo**. Ao recarregar, você continuará no modo solo.

### Jogo aberto em duas janelas

O jogo solo fica com a última janela ou aba que você abriu. A anterior para, deixa de salvar e mostra **Aberto em outra janela**. Assim, ela não apaga o que você comprou ou ganhou na nova. Para voltar a jogar nela, use **Continuar aqui** (**Enter**): ela carrega o último jogo salvo, e a outra para. Quem está em uma sala continua na sala e só vê o aviso ao voltar ao solo.

### Modo solo sem servidor

Se a tentativa de entrar ou reconectar falhar, o jogo retoma a partida solo deste navegador. A conexão inicial tem um limite de 5 segundos. Durante a partida, o jogo tenta se reconectar e volta ao solo se ficar 8 segundos sem receber o estado da sala. Os dois mundos têm progresso separado. Para voltar ao multiplayer, abra **Salas** quando a conexão estiver disponível.

Para abrir o jogo com o servidor desligado, carregue primeiro [a página do jogo](http://127.0.0.1:8787/game/hydratation-city/) com conexão e deixe o navegador concluir o cache. Depois, use o mesmo navegador, endereço e porta, incluindo o caminho `/game/hydratation-city/`. O cache depende de HTTPS ou de um endereço local como `127.0.0.1` e permanece disponível enquanto o navegador conservar os arquivos. No desktop integrado, o cache segue a configuração offline do desktop.

Com o servidor desligado, recarregar a página abre a cópia guardada no navegador, que pode ser antiga. Nesse caso o jogo avisa e mostra **⚠ Cópia guardada** ao lado do relógio; clique para ver a explicação. O jogo procura o servidor a cada 30 segundos e, quando ele volta, o aviso vira o botão **↻ Recarregar**.

### Carona

Perto de um carro parado, pressione **G** ou toque em **Entrar de carona**. Há um banco de passageiro na frente. Para viajar com um NPC, procure um carro parado no semáforo. Em uma sala, você pode entrar no carro de outro jogador ou esperar que ele assuma a direção. A carona não gera uma ocorrência policial.

Use **C** para ver o interior e arraste para olhar em volta. Com o carro em movimento, **F** pede uma parada. O NPC freia automaticamente e o motorista humano recebe um aviso. Com o carro parado em uma rua, **F** permite descer.

### Caminhões

Abra **Mapa → Localizar carro** (**M**, depois **C**) para encontrar um caminhão-baú fechado ou um caminhão-plataforma. Em Nova, perto da casa inicial, há um carro vermelho alinhado atrás de uma plataforma amarela, do outro lado da avenida.

1. Entre no carro com **F**. Pare logo atrás da plataforma vazia e estacionada, no mesmo sentido, com menos de 5 m entre os veículos.
2. Pressione **G** ou toque em **Subir na plataforma**. A rampa se estende, o carro sobe e você assume o caminhão. Cabe um carro por vez.
3. Para descarregar, pare em uma rua com espaço livre atrás. Use **G** ou **Descer o carro** para voltar ao volante do carro. **F** continua disponível para sair do caminhão sem descarregar.

### Trabalho de caminhoneiro

Abra **M** e escolha **E · Transportadora**. Vá à entrada da **Nova Cargo**, em Nova, a pé e pressione **F** para escolher o serviço. A empresa fornece o caminhão.

- **1 · Caminhão-baú** — siga o GPS até o bairro indicado. Pare no marcador e use **F** para entregar a carga e receber **$800**.
- **2 · Plataforma** — pare no marcador à frente do carro quebrado e use **F** para guinchá-lo. Aguarde a rampa recolher. O GPS passa a indicar a oficina **Mira Auto**, em Mira, também disponível em **M → W**. Pare ali e use **F** para entregar o carro e receber **$1.200**.

O próximo serviço aparece automaticamente. Você pode sair e voltar ao caminhão da empresa. Para encerrar, pare o veículo, abra **O · Ações** e escolha **8**. O trabalho em andamento fica sem pagamento e você mantém o valor das entregas anteriores.

### Ônibus

As linhas circulares **101 a 104** ligam os oito bairros a Central. Para achar a parada mais próxima, abra **Mapa → Parada de ônibus**. Em Nova, a linha **101** para na calçada perto da casa inicial. Cada placa indica a linha pela cor e pelo número.

Perto de um ônibus, pressione **F** e escolha uma opção pelo teclado ou pelo toque.

- **1 · Entrar como passageiro**. O ônibus segue a rota e o GPS indica a próxima parada. Com um NPC ao volante, pressione **F** em movimento para descer na próxima parada. Pressione de novo para cancelar o pedido. Com o ônibus parado, **F** desembarca na hora.
- **2 · Roubar o ônibus e trabalhar como motorista**. O roubo alerta a polícia. Siga o GPS, freie na parada indicada e pressione **F** para receber **$200** e ver a próxima. Para encerrar o trabalho, saia do ônibus.

Use **C** para ver o interior. Fora do menu, **1** e **2** continuam selecionando as marchas ao dirigir, o ritmo de Noa quando ela dirige e as velocidades ao andar de skate ou patins.

### Perseguição policial

A cidade tem 30 policiais. Dez viaturas patrulham as ruas com dois policiais cada uma, e outros dez são da delegacia, dois deles em ronda a pé. No radar, as viaturas em ronda aparecem como pontos azuis pequenos.

**Carros roubados.** Se o carro estiver vazio, na rua ou na garagem, ninguém chama a polícia. Depois de **um minuto de jogo**, uma viatura que veja o carro a até **30 m** começa a perseguir quem estiver dirigindo. Se o carro tiver motorista, ele avisa a polícia na hora. A viatura vai ao local do roubo e pode reconhecer o carro já no caminho.

Afastar-se **500 m** encerra a perseguição pelo roubo. A placa continua procurada e uma nova viatura pode reconhecer o carro. Você pode legalizar o carro, vendê-lo ou abandoná-lo. Guardá-lo na garagem não o legaliza. Se uma viatura encontrar o carro vazio na rua após a denúncia, chama um guincho para devolvê-lo ao dono.

**Multas de trânsito.** Uma viatura que veja uma infração a até **60 m** vai atrás de você. Sem viatura por perto, nada acontece.

| Infração | Multa |
| --- | ---: |
| Passar no sinal vermelho | $200 |
| Mais de 15 km/h acima do limite, por 1 segundo | $150 |
| Acima de uma vez e meia o limite | $300 |
| Bater em outro carro | $250 |

O limite é o das placas: 60 km/h nas avenidas principais e 40 km/h nas outras ruas da cidade. As vias expressas não têm multa por velocidade. Bicicletas não são multadas.

- **Pagar:** encoste e fique parado. Um policial vem até a janela, e a multa aparece na tela. O **OK** desconta o valor, e fechar a janela também paga. Se o dinheiro não der, o resto vira dívida.
- **Fugir:** afaste-se **500 m** da viatura. A multa deixa de existir.

Cada tipo de infração conta uma vez por perseguição. Ninguém é preso nem leva tiro por causa de uma multa, mas sacar uma arma, atropelar alguém ou estar em um carro que a polícia reconheça como roubado transforma a abordagem em uma perseguição comum. Se você for preso, as multas entram na conta da delegacia. Se Noa estiver ao volante, ela foge. Aperte **H** para assumir e encostar.

Quando há uma ocorrência, a viatura mais próxima dirige até o local a cerca de 80 km/h. O tempo depende de onde ela está. O painel mostra **Chamando uma viatura** e, em seguida, em quantos segundos ela chega, depois a distância até a mais próxima, e quantos policiais ainda restam. O radar destaca em vermelho e azul as viaturas que procuram você. A perseguição acompanha o jogador a pé e ao trocar de veículo.

| Ocorrência | Reforços | Distância para escapar |
| --- | ---: | ---: |
| Roubo de veículo | 1 viatura | 500 m |
| Morte ou ataque à polícia | 2 viaturas, e mais uma a cada morte | 1 km |

Até cinco viaturas perseguem o mesmo jogador ao mesmo tempo. Para escapar, ele precisa se afastar de todas as que já chegaram. O tempo sozinho não encerra a perseguição.

Quem entra em uma casa ou em um prédio, ou sobe em um telhado, não está a salvo. A viatura estaciona na frente, e os policiais entram a pé, abrem portas, sobem escadas, usam o elevador ou escalam a calha.

**Tiros sem testemunhas.** Quem atira de um telhado ou de dentro de um prédio, sem ninguém por perto que veja, não é perseguido na hora. A polícia só sabe onde a bala acertou:

1. Uma viatura vai até lá, e os policiais descem e olham em volta. O painel mostra **ninguém sabe que foi você**.
2. Uns 20 segundos depois, se o lugar dos tiros fica a até 150 m, um deles vai até lá, pela escada ou pelo elevador.
3. Sem encontrar ninguém, eles vão embora depois de cerca de um minuto.

Guarde a arma com **H** e saia com calma. A perseguição começa se um policial vir a arma na sua mão a até 34 m, se encontrar você no lugar dos tiros ou se vir outro disparo. Na rua, ou com alguém por perto que veja você atirar, ela continua começando na hora. Os crimes ficam na sua conta mesmo que ninguém descubra.

Quando uma dupla é abatida, a próxima viatura só é chamada 15 segundos depois e ainda precisa vir dirigindo. Esse é o momento de fugir. Se os 30 caírem, a perseguição acaba e ninguém mais vem. O próximo turno começa cerca de 5 minutos após a última baixa, e os novos policiais não procuram pelo que passou.

A pé ou em um veículo, se o procurado ficar abaixo de 7,2 km/h a até 7 m de uma das viaturas que o perseguem, o painel mostra **Prisão em 2 s**. A contagem reinicia se ele acelerar ou sair do alcance. Uma parede ou um desnível entre a rua e a via elevada impede a prisão. A presença de mais viaturas não encurta o prazo. Com uma arma na mão, ninguém é preso: veja [Armas e assaltos](#armas-e-assaltos).

Quem está a pé e desarmado e continua andando não é mais seguido sem fim. A abordagem tem três etapas, e parar em qualquer uma delas leva à prisão sem ferimentos:

| Etapa | Quando | O que os policiais fazem |
| --- | --- | --- |
| 1. Ordem | Assim que veem você, por 2,5 segundos de movimento | Apontam a arma e mandam parar e levantar as mãos |
| 2. Derrubar | Se você não parar, por até 7 segundos | Correm até você e se jogam para derrubar. Quem anda sempre cai. Quem corre escapa em 40% das vezes |
| 3. Atirar | Se você escapar duas vezes ou passar do tempo | Avisam **Pare, ou eles atiram!** e, 1,5 segundo depois, atiram. Cada tiro que acerta tira 15% da vida e derruba |

Os tempos só contam enquanto você se move à vista de um policial. Depois de 20 segundos fora da vista de todos, a abordagem volta para a primeira etapa. No chão, um policial segura você com o joelho e começa a prisão.

A prisão é uma cena de cerca de 18 segundos. Quem foi derrubado primeiro é levantado do chão. O jogador levanta as mãos, um policial vem por trás e coloca as algemas, segura o jogador pelo braço até a viatura e o coloca no banco de trás. A viatura sai, a imagem escurece e o jogador aparece na delegacia. Quem está ao volante desce do carro primeiro, e o carro fica onde estava. Pressione **F** ou toque em **Pular** para ir direto à delegacia. Em uma sala, os outros jogadores veem a cena.

Na delegacia, no bairro Central, o jogador sai pela porta e caminha automaticamente até a calçada. Ali, como na saída do hospital, ele fica de frente para a câmera, com o prédio ao fundo. Quando começa a andar, a câmera dá a volta e passa para trás dele. A missão em andamento é cancelada e a perseguição termina. Ao sair, ele recebe a [conta](#conta-do-hospital-e-da-delegacia). Voltar para casa durante uma perseguição custa até $150, limitados ao saldo disponível.

Como regra de jogo, um atropelamento por carro ou moto de um jogador a partir de 60 km/h no impacto é fatal. O personagem atingido fica caído por cinco segundos. A ambulância leva os jogadores atingidos ao hospital. No caso de um pedestre, outra pessoa entra na rota 30 segundos após o acidente.

### Centro e serviços

Escolha **Barbearia** no mapa e entre a pé pela porta entre os postes listrados, na avenida de Central, a oeste da concessionária. Pressione **F** ou toque em **Barbearia**. Há 12 cortes para cada personagem e 14 cores prontas. No masculino estão militar, social, degradê, topete, cacheado, afro curto e surfista, entre outros. No feminino, a lista é outra, com cortes longos, curtos e presos. Se o corte atual não existir na lista do outro personagem, a troca escolhe um parecido. Para escolher outra cor, abra o seletor ao lado do nome da cor.

Arraste a prévia ou use **Q** e **E** para girar. **R** recupera o visual atual. Trocar o penteado custa $50 e pintar o cabelo custa $80. **Pagar** confirma as mudanças e desconta o total indicado. Fechar com **Esc** cancela sem custo.

No jogo solo, os botões **Você** (**V**) e **Noa** (**N**), acima da prévia, escolhem para quem é o corte. Quem paga é sempre você. Para personagens femininos, o segundo botão é **Léo**.

Para escolher seu personagem, use **Criar personagem** (**Y**) no início do jogo, **Ações → Seu personagem** ou a aba **Personagem** (**G**) da barbearia. Há dois corpos, oito tons de pele, quatro formatos de rosto e quatro cores de olhos, além de barba no corpo masculino e óculos escuros. Essas mudanças são grátis. O primeiro penteado também é. Depois, o cabelo só muda na barbearia. Ao entrar em uma sala nova, você começa com o personagem do jogo solo. Um servidor de salas que já estava ligado antes desta versão precisa ser reiniciado para aceitar a escolha.

A **Loja de roupas** fica ao lado da barbearia, na direção da concessionária. Marque a loja no mapa, entre a pé e pressione **F**. No provador, escolha uma camiseta, regata, polo, camisa social, moletom ou jaqueta e combine com jeans, calça cargo, calça social, jogger, bermuda ou short esportivo. A lista muda com o personagem: o feminino tem modelos próprios, como vestido e saia, e o caimento de cada peça acompanha o corpo. Arraste a prévia ou use **Q** e **E** para girar o personagem.

As abas **Roupas** (T), **Praia** (H), **Mochilas** (M) e **Calçados** (S) mostram o conjunto, a roupa de banho, as costas e os pés. Há seis mochilas e seis pares de calçados, de tênis a botas e sapatos sociais. Você pode escolher entre 14 cores para as roupas e 16 para os acessórios, ou usar uma cor personalizada em cada peça. Trocar a mochila preserva o conteúdo. Ao guardar os patins, o personagem volta a usar os calçados escolhidos.

**Roupa de banho.** Na aba **Praia** (**H**) há a bermuda de banho ($65) para o personagem masculino, e o biquíni ($80) e o maiô ($95) para o feminino e para Noa. Escolha a cor como nas outras peças. Quem veste a roupa de banho fica descalço e sem mochila nas costas, mas tudo o que está guardado nela continua disponível. As roupas do dia a dia ficam esperando: escolha **Nenhuma** na aba **Praia**, ou qualquer peça da aba **Roupas**, para voltar a elas com os últimos calçados. A roupa de banho pode ser usada em qualquer lugar, na praia, na piscina, no rio ou na rua. Também dá para combinar com calçados na aba **Calçados**.

**Descalço.** A última opção da aba **Calçados** (**S**) é **Descalço**. É grátis, vale com qualquer roupa e já está no guarda-roupa de todos. Os patins continuam funcionando.

Os preços vão de $45 a $340 por peça. **Pagar** desconta o total das quatro abas e veste as peças escolhidas. Cada modelo comprado naquela cor fica disponível em **Minhas peças**, inclusive a jaqueta vermelha da garagem. Volte à loja para combinar peças que já tem e use **Vestir** sem pagar de novo. **R** recupera a roupa atual e **Esc** cancela.

A loja também tem os botões **Você** (**V**) e **Noa** (**N**). Cada um tem o próprio guarda-roupa, então uma peça comprada para Noa não aparece nas suas, e vice-versa. Você pode escolher algo para um, passar para o outro e voltar sem perder a escolha. Cada compra é paga separadamente: depois da primeira, a loja continua aberta se faltar pagar a do outro.

Para trocar de roupa fora da loja, a pé e de graça:

- **A sua:** abra a **Mochila** (**I**) e escolha **Roupas** (**P**).
- **A de Noa:** abra **Configs da Noa** (**; → Q**) e escolha **Roupas da Noa** (**Q**).

Aparecem só as peças que cada um já tem, nas mesmas quatro abas. Escolha e pressione **Vestir** (**P**). Os botões **Você** e **Noa** também estão ali. As roupas e o cabelo de Noa ficam no jogo salvo e valem também dentro do carro e nos treinos. Nas salas, só dá para trocar a sua roupa, e um servidor que já estava ligado antes desta versão precisa ser reiniciado para mostrar **Roupas** na mochila, a aba **Praia** e a opção **Descalço**.

**Mochila e skate nas costas.** Na aba **Mochilas** (**M**) de **Roupas**, os botões **Mochila** (**,**) e **Skate** (**.**) escolhem o que aparece nas costas. Vale separadamente para você e para Noa. Esconder não tira nada de você: o skate e tudo o que está na mochila continuam disponíveis. O skate de Noa começa escondido e só aparece quando você também tem um.

No mapa, escolha **Concessionária** para visitar a Aura Auto. Das 8h às 20h, entre a pé pela porta central e pressione **F**. A vitrine tem 13 modelos. O catálogo inclui os 36 modelos de **Localizar carro**, com velocidade máxima e preço, inclusive os clássicos e os dois caminhões. No mapa, um asterisco (*) ao lado do nome indica que você já tem um veículo daquele modelo. Use **Buscar carros** para filtrar por nome e escolha a ordem por nome ou preço de compra. A compra reserva uma vaga na frente da loja e marca seu carro no mapa. Se as vagas estiverem ocupadas, o saldo fica intacto.

O Mitsubishi Lancer Evo IX, o Toyota Supra Mk4, o Nissan GT-R R35 e o Mazda RX-7 FD têm seis opções de pintura cada. Escolha a cor na compra ou use **Trocar pintura** na **Oficina Laguna** de graça. Há também um exemplar de cada modelo estacionado do outro lado da avenida. Para achar um disponível, abra o mapa com **M** e use **Localizar carro**.

Das 20h até antes das 8h, a Aura Auto fica sem atendente. Aproxime-se do carro desejado dentro da loja e pressione **F** quando aparecer **Roubar veículo**. Você assume a direção ali mesmo. Saia pela porta central. Uma viatura chega em dez segundos e a distância de fuga é de 500 m. Ao abrir, a loja repõe as vagas desocupadas. Cada carro está disponível apenas uma vez por noite para toda a sala.

**Carros usados.** Há duas lojas, **Segunda Marcha** em Central e **Boa Quilometragem** em Nova. No mapa elas têm uma etiqueta branca com **$**. **Mapa → Carros usados** (tecla **.** no mapa) leva à mais próxima, e as duas também estão em **Vida na cidade**, no grupo Carros usados. Das 8h às 20h, vá a pé até o carro ou até o balcão e pressione **F**. A lista mostra cor, placa, velocidade máxima, estado e preço, com o mais próximo primeiro. O carro comprado é seu e sai dali mesmo, dirigindo. À noite não há vendedor, e os carros podem ser roubados.

O preço de um usado é 40% maior que o de revenda da tabela abaixo e diminui conforme o dano. As lojas começam com 8 carros cada e recebem os que os jogadores vendem no ferro-velho, os que foram abandonados e os que a oficina reconstrói. Todos chegam com outra cor e outra placa, cerca de 3 minutos depois.

**Serviços extras.** As duas lojas também fazem serviços por baixo do pano, no mesmo horário. Entre no pátio dirigindo o carro, desça, vá até o balcão e pressione **F**. No fim da lista, escolha **Serviços extras** (**;**). O serviço vale para o carro com que você chegou.

| Serviço | Preço | O que faz |
| --- | --- | --- |
| **Legalizar carro roubado** | 10% do valor de revenda, já com o desconto do dano | Placa nova, numeração do chassi e documentos no seu nome. O carro passa a ser seu: ninguém mais pode pegá-lo, e ele não some da rua |
| **Adicionar GPS no carro** | $300 | O mapa mostra onde o carro está. Também vale para um carro roubado que você não legalizou e para um usado que acabou de comprar na loja |
| **Pintar o carro com faixas** | Grátis | Cor do carro, desenho das faixas e cor delas, como na Oficina Laguna. A câmera mostra o carro no pátio enquanto você escolhe. Também vale para um carro roubado. Táxi e Cybertruck mantêm a cor |
| **Fazer tudo** | A soma do que falta | Legaliza, instala o GPS e pinta de uma vez. Pressione **4**, escolha as cores e confirme com **S**. O que o carro já tem não é cobrado |

Um serviço que já foi feito, ou que não vale para o carro, aparece desativado no menu, com o motivo. A loja recusa caminhões, carros alugados ou emprestados, viaturas, carros de outra pessoa e os que fazem parte de um trabalho ou de uma venda em andamento. Legalizar não apaga o roubo da conta da delegacia nem encerra uma perseguição.

Há um ferro-velho Motors em cada um dos bairros Porto, Nori, Delta e Nova. **Mapa → Ferro-velho** indica o mais próximo. Para escolher outro, selecione o quadrado dourado do pátio no mapa. Com o carro parado, escolha **Ações → Vender este veículo**. Aceite a oferta e leve o mesmo veículo ao retângulo amarelo em qualquer um dos quatro pátios. Se chegar sem oferta, pressione **F** ao volante dentro da marcação para consultar o preço. Quando o botão mostrar **Concluir venda** e o valor, pressione **F** ou toque nele. A entrega também funciona a pé dentro do pátio se o carro da oferta continuar estacionado no retângulo e sem outro motorista.

Na outra margem, a **Rua dos bares** é um bairro de pedestres com 86 bares e restaurantes, em todos dá para entrar:

- **De frente para o rio**: **TSUBOHACHI**, **TORIKIZOKU**, **HYDRATATION DEPARTMENT**, **KAWABATA** e **DRAGÃO DOURADO**, com mesas no calçadão. A porta dos fundos dá na viela de trás.
- **Atrás deles**: vielas de bares japoneses e chineses, com lanternas e portais, até a V9 e a H9.
- **Do outro lado da H9**, junto à torre do mirante: uma rua de pubs, grelhados e pizzarias.

Entre a pé pela porta ou pressione **F** diante dela. Lá dentro, **F** abre o cardápio, ou senta quando há um banco livre ao lado. Cada casa vende o que é da sua cozinha: cerveja ($8), batatas fritas ($6), espetinho ($9), guioza ($10), hambúrguer ($11), frango frito ($12), pizza ($13), lámen ($14) e sushi ($18). O valor sai do saldo na hora. O cardápio também tem o brinde grátis e a saída do bar. Carros não entram nessas ruas.

Nas salas, a placa usa o apelido de quem está ao volante e volta ao número original quando o motorista sai. Os carros recebem um terço do dano anterior por impacto. A resistência das motos e bicicletas permanece igual.

Somente táxis podem aceitar o serviço de táxi. Para fazer entregas com uma moto de baú laranja, selecione **Moto de entrega** no mapa, pegue uma moto parada com **F**, depois escolha **Ações → Aceitar entrega**. Use **F** para retirar a comida em frente à Maré e novamente ao chegar ao Alto 48. Cada entrega paga $600 e a moto continua com você.

### Preços dos carros

Valores do jogo para veículos sem danos. O mapa e a Motors usam a mesma tabela de revenda. Cada 10% de dano reduz a oferta em 7,5% do valor original. Por exemplo, com 40% de dano, a oferta pelo Opala SS cai de $11.000 para $7.700. Depois de aceitar uma oferta, o preço fica garantido até a entrega.

O preço de compra vale na Aura Auto. O aluguel do sedã fica nas locadoras e os outros quatro aluguéis ficam no Autódromo Oeste. Os preços de aluguel abaixo são os valores antes dos extras.

| Modelo | Revenda | Compra | Aluguel |
| --- | ---: | ---: | ---: |
| Bugatti 57SC Atlantic 1938 | $85.000 | — | — |
| Aston Martin DB4 GT Zagato | $65.000 | — | — |
| BMW 507 1956 | $52.000 | — | — |
| Ferrari F40 | $45.000 | — | $1.350 |
| Porsche 911 Singer Classic | $41.000 | — | — |
| Ford Mustang Boss 429 1969 | $38.000 | — | — |
| Lamborghini Huracán EVO | $35.000 | — | $1.200 |
| Rolls-Royce Silver Dawn Drophead 1949 | $32.000 | — | — |
| Ford GT | $30.000 | — | $850 |
| Bentley Bentayga S Black Edition | $28.000 | — | — |
| Jaguar E-Type Série 1 | $25.000 | — | — |
| Porsche Cayenne GTS Coupé | $21.000 | — | — |
| Mustang GT 2026 | $18.000 | — | $600 |
| Nissan GT-R R35 | $15.750 | $31.500 | — |
| Ford Maverick GT V8 1975 | $14.500 | — | — |
| Toyota Supra Mk4 | $14.000 | $28.000 | — |
| Toyota Hilux | $12.000 | — | — |
| Mazda RX-7 FD | $11.500 | $23.000 | — |
| Chevrolet Opala SS 1978 | $11.000 | — | — |
| Caminhão-plataforma | $10.000 | — | — |
| Mitsubishi Lancer Evo IX | $9.500 | $19.000 | — |
| Caminhão-baú | $8.600 | — | — |
| Chevrolet Special DeLuxe 1940 | $8.000 | — | — |
| Cybertruck | $7.200 | $18.000 | — |
| Esportivo | $6.600 | $16.500 | — |
| Tesla Model Y | $6.320 | $15.800 | — |
| Tesla Model 3 Performance | $5.800 | $14.500 | — |
| Tesla Model 3 | $5.400 | $13.500 | — |
| Honda Vezel 2026 | $5.120 | $12.800 | — |
| SUV | $4.720 | $11.800 | — |
| Mitsubishi Pajero Wide Exceed | $6.500 | — | — |
| Jeep CJ-5 | $4.200 | — | — |
| Volkswagen Fusca 1975 · Preto | $2.500 | — | — |
| Volkswagen Fusca 1975 · Verde | $2.500 | — | — |
| Táxi | $2.250 | $9.000 | — |
| Sedã | $1.850 | $8.000 | $500 |

### Brigas

A pé e com as mãos livres, você luta com socos e chutes. Ninguém morre em uma briga.

| Para | Tecla |
| --- | --- |
| Soco | **Q**, ou clique sem arma na mão |
| Chute | **E** |
| Defesa | Segure **X** |
| Coronhada, com uma arma na mão | **Q**. O clique continua atirando |

O chute é mais lento, alcança mais longe e tira mais força do que o soco. A coronhada é o golpe mais forte. A defesa segura o que vem da frente até se gastar, e um chute gasta mais. Durante a briga, uma faixa embaixo da tela mostra as teclas, a sua força, a do outro e a sua defesa.

Quem fica sem força desmaia: uma pessoa ou um policial por 8 segundos, você por menos de 5. A força volta quando deixam você em paz.

- **A maioria das pessoas foge.** Cerca de uma em cada três revida.
- **Quem viu pode ligar para a polícia.** A ligação leva 4,5 segundos. Chegue perto de quem está no telefone e ela acaba.
- **Cada pessoa agredida** entra na [conta](#conta-do-hospital-e-da-delegacia) da delegacia, por $200, ou $280 se for um policial.

#### Brigas com a polícia

Com você de mãos vazias e só **um ou dois policiais** no local, eles não sacam a arma: tentam agarrar você. Segure-os com a defesa, desvie ou bata.

- **Agarrado**, uma barra mostra quanto falta para se soltar. Três socos ou dois chutes bastam. Depois de cerca de 2,5 segundos nas mãos deles, você é algemado.
- **Um policial pode desmaiar.** Isso dá tempo para fugir, mas chama mais uma viatura.
- **A partir de três policiais**, ou se você tiver uma arma na mão, vale a abordagem de sempre.

### Armas e assaltos

No mapa, escolha **Loja de armas** no Central para comprar uma pistola ou um revólver. A **Loja clandestina · Delta** vende metralhadora, rifle de precisão e lança-foguetes. Na loja do Central, aproxime-se a pé do balcão e pressione **F**. Em Delta, entre pela porta sob a placa Δ / 07, vá até a bancada do vendedor e pressione **F** outra vez. A arma vem carregada e com seis carregadores de reserva.

A compra equipa a arma, e ela fica **abaixada** na mão. Assim, nada muda no jogo: a câmera é a mesma, e você corre, pula com **Espaço**, anda de skate e de patins, abre portas e entra em prédios normalmente. Um ponto na tela mostra aonde iria um tiro.

| Para | Computador | Toque |
| --- | --- | --- |
| Atirar sem mirar | Clique | **Atirar** |
| Mirar | Segure o botão direito do mouse, ou **Z** para ligar e desligar | **Mirar** |
| Atirar mirando | Clique ou **Espaço** | **Atirar** |
| Continuar atirando | Segure o clique ou **Espaço** enquanto mira | Segure **Atirar** |
| Recarregar | **R** | **Recarregar** |
| Trocar de arma | Roda do mouse | |
| Nivelar a mira | **N** | |
| Soltar o mouse | **Esc**, e um clique no jogo devolve | |
| Guardar | **H** | **Guardar** |

Ao mirar, o personagem levanta a arma e a câmera chega perto do ombro. O rifle de precisão abre a luneta. O retículo se desloca até o ponto que o tiro vai atingir. Sem espaço atrás do personagem, a visão passa para primeira pessoa até você se afastar da parede. Depois de um tiro, a arma fica levantada por um segundo e meio e abaixa sozinha. Use **C** para alternar entre terceira e primeira pessoa. Também dá para trocar de arma pela **Mochila (I)**.

Com uma arma na mão, **o mouse gira a visão sozinho**, sem segurar botão. O primeiro clique entrega o mouse ao jogo e não atira. Ele volta com **Esc**, ao abrir qualquer menu e ao guardar a arma. Em **K** ficam a **Velocidade da mira**, o eixo vertical invertido, o **Tremor da câmera ao atirar** e a opção de desligar o mouse livre e arrastar, como antes.

#### Munição

O painel acima dos botões mostra a arma, as balas no carregador e as da mochila. **R** recarrega a qualquer momento. Sem balas no carregador, a arma faz um clique e é recarregada sozinha. Não dá para atirar durante a recarga.

| Arma | Carregador | Recarga | Caixa na loja | Máximo na mochila |
| --- | ---: | ---: | --- | ---: |
| Pistola | 15 | 1,5 s | 30 por $45 | 180 |
| Revólver | 6 | 2,3 s | 12 por $40 | 72 |
| Metralhadora | 30 | 2,0 s | 60 por $150 | 360 |
| Rifle de precisão | 5 | 2,8 s | 10 por $160 | 60 |
| Lança-foguetes | 1 | 2,0 s | 2 por $700 | 12 |

A munição é vendida na mesma loja da arma, para quem já tem uma. A da loja clandestina fica na bancada, lá dentro. Quem já tinha armas em um jogo salvo recebe todas carregadas e com a reserva inicial. No clube de tiro e nas salas com outros jogadores, a munição não acaba.

De skate ou patins, só a pistola e o revólver atiram. As armas longas vão junto, abaixadas.

Quando as mãos ficam ocupadas, a arma vai para o bolso e volta sozinha para a mão. Isso vale para carro, moto, barco, escada, cama, banco, comida, gestos e quedas. Quem guarda com **H** continua com ela guardada. A polícia considera uma arma na mão uma ameaça, mesmo abaixada. No bolso, não.

A porcentagem na mira indica a resistência restante do alvo. Um foguete também causa dano ao redor do impacto e pode atingir quem disparou.

Para assaltar um pedestre, vire para um civil a até 4 m com a arma na mão e pressione **F** quando aparecer **Assaltar pedestre**. Com a arma abaixada, carros, portas e lojas ao alcance vêm antes. Mirando, o assalto vem primeiro. O mesmo pedestre não entrega dinheiro novamente por um minuto. Disparos e assaltos atraem viaturas. Atingir policiais aumenta a perseguição.

Quem cai com um tiro morre e não levanta mais. O corpo fica no chão por um minuto, ou por até dois minutos e meio se você estiver a menos de 45 m, e depois desaparece aos poucos. Os outros passam por cima e os carros desviam. O primeiro tiro costuma derrubar um pedestre, e três tiros de pistola sempre derrubam. Quem continua em pé foge mancando com a mão no ferimento e se recupera em 30 segundos. Todos que ouvem o disparo param, olham e correm para longe. Alguns se abaixam com as mãos na cabeça. Quando fica quieto, eles observam por uns instantes e voltam ao caminho. Cada arma é ouvida a uma distância:

| Arma | Alcance do barulho |
| --- | ---: |
| Pistola | 46 m |
| Revólver | 54 m |
| Metralhadora | 62 m |
| Rifle de precisão | 78 m |
| Lança-foguetes | 95 m |

Diante de alguém armado, os policiais descem da viatura, apontam a arma e mandam guardar a sua. O painel mostra **Polícia! Guarde a arma (H)**. Você tem cerca de 2,5 segundos. Se guardar, eles abaixam a arma e prendem você. Se não guardar, ou se atirar, eles atiram. Cada tiro tira 15% da vida e deixa a borda da tela vermelha. Quem cai é levado de ambulância e a perseguição termina. Policiais usam colete e aguentam até quatro tiros de pistola, com mais chance de cair a cada um. Feridos, eles se protegem atrás da viatura. Quem cai não levanta mais, e outras viaturas são chamadas. Os policiais que fazem ronda a pé reagem do mesmo jeito.

### Tiro ao volante

Dá para atirar pela janela enquanto você dirige um carro, com a pistola, o revólver ou a metralhadora. O vidro desce, um braço sai com a arma e a outra mão fica no volante.

| Para | Tecla |
| --- | --- |
| Pôr a arma para fora | Segure o botão direito do mouse ou **Shift** |
| Mirar | Mouse ou setas |
| Atirar | Clique ou **Espaço** |
| Continuar dirigindo | **WASD** |
| Trocar de arma | Roda do mouse |
| Recarregar | **R** |

Enquanto a arma está para fora, **Espaço** atira em vez de frear, e as setas miram em vez de virar o carro. A mira fica no alvo quando o carro faz a curva. Ao soltar, a arma volta para o bolso e a câmera olha para a frente.

- **Para o outro lado**, o braço passa por dentro do carro. Com alguém no banco ao lado, a mira fica apagada e a arma não atira.
- **A velocidade abre a mira.** Com o carro parado, os tiros quase não se espalham. A 100 km/h, podem passar a um metro e meio do alvo a 20 m. O retículo cresce para mostrar isso.
- **O piloto automático (P) e o assistente de faixa (3)** mantêm o carro na pista enquanto você mira.
- **O rifle de precisão e o lança-foguetes** ficam no bolso. De moto, caminhão, ônibus ou barco não dá para atirar assim.
- **Em uma sala**, os outros jogadores veem e ouvem os tiros, mas não o braço para fora.

**A polícia atira de volta.** Com a arma no bolso, a perseguição é como sempre foi. Se você a deixa para fora com uma viatura por perto, ou se atira, o policial do banco do passageiro sai pela janela e responde. No máximo duas viaturas atiram ao mesmo tempo, a até 48 m. Os tiros danificam o carro, e alguns acertam você. Guarde a arma, e eles param em poucos segundos.

### Marcas de tiro

Uma bala deixa um furo onde acerta: parede, porta, móvel, chão, vitrine, janela ou veículo. A marca muda com o material: reboco lascado, farpas de madeira, lata amassada ou vidro trincado. Um foguete deixa uma mancha queimada. Quando a porta abre ou o carro anda, o furo vai junto.

As marcas são temporárias. Cada uma dura três minutos, some aos poucos nos últimos 15 segundos e sai da memória. Ficam no máximo 140 ao mesmo tempo, e as mais antigas dão lugar às novas. Elas não são salvas com o jogo. No clube de tiro, os alvos têm as suas próprias marcas. Na água não fica nada.

### Tiro no motorista

Um tiro na direção de quem está ao volante mata o motorista. Vale para qualquer arma, menos o lança-foguetes, e para carros, táxis, viaturas, ônibus, caminhões e motos. A mira mostra **Motorista morto**.

O carro não explode e quase não sofre dano. Sem ninguém nos pedais, ele rola até parar, com o corpo sobre o volante. Aproxime-se e pressione **F** para ficar com o veículo: o corpo fica no chão, ao lado. O motociclista cai junto com a moto. Pela traseira de um caminhão ou de um ônibus, o tiro não chega ao motorista.

Na viatura, morre o policial que dirige, e ele conta entre os 30. O colega desce ou assume o volante. A morte entra na [conta](#conta-do-hospital-e-da-delegacia) e chama a polícia, como qualquer outra. Um carro que ninguém pegou volta ao trânsito com outro motorista depois de até 2 minutos.

Em uma sala, um jogador ao volante perde vida como se estivesse a pé, sem morrer com um tiro só.

### Veículos destruídos

Um carro, caminhão ou moto que levou tiros até explodir continua sendo o mesmo veículo, só que queimado: sem vidros, com os pneus murchos, a lataria torta e coberta de fuligem e ferrugem. Na viatura ainda dá para ler **POLÍCIA** na porta. O fogo dura uns 45 segundos e a fumaça, quase três minutos. Ninguém consegue dirigir a sucata. O caminhão-guindaste a leva de 3 a 5 minutos depois para o ferro-velho mais próximo. Sem ninguém por perto, ela some da rua nesse mesmo prazo. No canto do pátio, a oficina desmonta e reconstrói o carro em cerca de 10 minutos: dá para ver primeiro a sucata e depois a lataria com fundo cinza. Pronto, ele vai para uma das lojas de carros usados, com outra cor e outra placa. Viaturas, caminhões e outros veículos de serviço não são reconstruídos.

### Torre do mirante

A torre na margem leste do rio, no Central, tem um shopping embaixo, com entradas nos quatro lados: livraria, eletrônicos, loja de roupas e praça de alimentação. Na loja de roupas e nos balcões de lanche, use **F** para comprar. A livraria e a loja de eletrônicos são só para visitar.

No meio fica o elevador de vidro. Aperte **F** na porta ou dentro da cabine para subir ao mirante, a 71 m. Durante a subida dá para olhar em volta. No mirante, atrás do elevador, uma escada passa por um alçapão e leva ao teto. Dali, a escada do mastro leva à ponta, a 103 m. O teto e a ponta têm grade de 2 m, que não dá para pular. Quem solta a escada com **Espaço** ainda cai. A polícia também usa o elevador e as escadas.

### Telhados

Toda casa, todo prédio e toda loja tem um caminho para o telhado do lado de fora. Nas casas e nas lojas térreas é uma calha com cano de descida. Nos prédios e galpões é uma escada de aço amarela. Os dois ficam em geral nos fundos ou em uma das laterais. Prédios com recuos têm uma escada para cada nível.

Fique de frente para a calha ou para a escada e use **F · Subir ao telhado**.

| Tecla | Na escada ou na calha |
| --- | --- |
| **W** e **S** | Sobe e desce |
| **Shift** | Sobe e desce mais rápido |
| **F** | Escorrega até o chão, sem se machucar |
| **Espaço** | Solta e cai |

No telhado, você anda, pula e usa todas as armas. Perto da borda, os tiros passam por cima da mureta. Para descer, vá até o topo da escada e use **F · Descer do telhado**. Pular de uma casa baixa não machuca. De 6 m a 9,5 m, a queda machuca. De mais alto, ela termina no hospital. As muretas dos prédios altos seguram quem chega andando na borda.

Os policiais atiram da rua e sobem um de cada vez, com a arma guardada enquanto escalam.

### Clubes de tiro

Há três clubes, todos com estrada até a porta, estacionamento e placa:

| Clube | Onde fica | Raias |
| --- | --- | --- |
| Clube de Tiro Central | No Central, coberto. A entrada é pela rua. | Papel a 10, 10, 15 e 25 m, placas a 15 m e alvo móvel a 20 m |
| Clube de Tiro da Neve | Ao norte, ao lado do YUKI. Saia do anel regional pela placa **Clubes de tiro**. | Papel a 25, 50 e 100 m, placas a 25 e 50 m e alvo móvel a 35 m |
| Clube de Tiro do Deserto | A sudeste, no deserto. Saia do anel regional pela placa **Clubes de tiro**. | Papel a 25, 50, 100 e 200 m, placas a 25 m e alvo móvel a 35 m |

No mapa, cada clube tem um alvo laranja com o nome. Os que ficam fora da área mostrada aparecem na borda, com a distância e a direção. Para localizar um deles, abra **Vida na cidade** (tecla **,**), escolha **Clubes de tiro** e clique no clube: o mapa abre com você e o clube na mesma imagem e o destino já marcado. A mesma lista está em **Vida na cidade** dentro do mapa. Também dá para tocar no alvo e em **Marcar**. O piloto automático também leva até lá. Na recepção, **F** mostra as regras, as raias, seus recordes e a rota para os outros clubes.

Para treinar, pare em uma raia, aperte **F** e escolha a arma. O clube empresta de graça; se você já tem a arma, usa a sua. As opções dependem da distância: pistola e revólver até 50 m, metralhadora até 100 m e rifle de precisão a partir de 50 m. A série tem 10 tiros, ou 30 com a metralhadora, e vale até 100 pontos: **ouro** a partir de 90, **prata** a partir de 75 e **bronze** a partir de 55. No papel, o centro vale 10 e o anel de fora vale 1. Cada placa derrubada vale 10, e a fileira se levanta quando a última cai.

O cartão com o alvo mostra cada furo, e o valor do tiro aparece ao lado da mira. Cada tiro desloca um pouco a mira, então corrija antes do próximo. Use **Z**, **Mirar** ou o botão direito do mouse para aproximar: quanto mais longe o alvo, mais fino é o ajuste e mais perto a luneta chega. **F**, ou sair da raia, encerra a série e devolve a arma.

Na raia, atirar para dentro do estande não chama a polícia. Não há arma emprestada para quem está sendo procurado. Em uma sala, cada raia atende uma pessoa por vez, e todos veem os furos e as placas caídas. O melhor resultado de cada clube fica salvo com o mundo.

### Lago Esmeralda e mansões

O Lago Esmeralda fica a sudoeste da cidade. Um braço dele chega ao rio, então dá para ir de barco: desça o rio e vire a oeste antes do litoral. A **Estrada do Lago** dá a volta inteira e tem três acessos: a saída própria na via expressa e duas ruas que vêm da estrada do sul. Sobre o canal há uma ponte em arco, alta o bastante para as lanchas passarem por baixo.

Na margem ficam cinco mansões. Todas têm praia, píer com iate, piscina, fonte, spa de vidro, lounge com fogueira, cozinha externa, garagem e estacionamento coberto para seis carros. Dá para entrar em todas. Cada uma tem algo só dela:

| Mansão | O que só ela tem |
| --- | --- |
| Aurora | Quadra de padel |
| Brisa | Jardim zen |
| Coral | Heliponto |
| Duna | Campo de golfe curto |
| Estrela | Cinema ao ar livre |

Em cada píer, use **F** a pé para alugar uma lancha por $350 ou um jet ski por $150. Quem cai na água sai pela escada do píer ou pela praia. As cinco mansões estão à venda e para alugar na [Imobiliária](#imobiliária).

**Sentar e relaxar.** Use **F** no sofá redondo em volta da fogueira, nos sofás do cinema da Estrela e na jacuzzi do spa de vidro. Dentro de casa, as banheiras também funcionam, assim como as dos hotéis e dos apartamentos. **F** de novo para sair.

Para achar o lago, abra **Vida na cidade** (tecla **,**) e escolha **Lago Esmeralda**. No mapa, ele tem um símbolo de ondas, e cada mansão, uma casa dourada. O GPS e o piloto automático levam até a porta.

### Avenida Beira-Mar e resorts

A Avenida Beira-Mar acompanha a praia inteira, por 4,6 km, com três faixas por sentido e um canteiro de palmeiras no meio. Ao lado da areia há um calçadão de ondas pretas e brancas, com ciclovia, bancos, postes, faixas de pedestres e quiosques de água de coco. Dá para sentar nos bancos com **F**. Duas ruas ligam a avenida à estrada circular, uma a oeste e outra a leste. Na estrada, saia pela placa **Resorts · Avenida Beira-Mar**. Nas duas pontas da avenida há um retorno.

| Resort | Onde fica | O que tem |
| --- | --- | --- |
| Costa Dourada Resort | Na Avenida Beira-Mar, de frente para a praia | Três prédios de quatro e cinco andares: recepção, spa e academia, restaurante. Piscina com ponte, bar, quadra de tênis e estacionamento |
| Rio Sereno Resort | Na margem oeste do rio, na rua de acesso leste | Dois prédios de quatro e cinco andares: recepção e restaurante. Piscina com ponte, bar, deque e a **Marina Rio Sereno** |

Pare embaixo da marquise e entre com **F** pela porta de trás, ou dê a volta até o terraço e entre pela frente. O elevador e a escada levam a todos os andares. Cada prédio tem o seu elevador, e nos andares 2, 3 e 4 uma passagem com janelas liga os corredores: no Costa Dourada, o prédio do meio se liga aos outros dois, e no Rio Sereno, um prédio ao outro. No encontro dos corredores há uma sala de estar com sofás e mesas. São 161 quartos, e em todos dá para entrar: cama, banheiro e, nos da frente, varanda. As portas começam fechadas e abrem com **F**. No último andar as três da frente são maiores e têm hidromassagem. O número na porta começa pelo andar que aparece no painel do elevador. Pelas janelas e varandas se vê a cidade de verdade, com a hora e o tempo do jogo.

Dá para entrar a pé nas piscinas. A água chega ao peito e o personagem anda mais devagar. Carros não entram. Nos fundos de cada prédio há uma escada de metal até o telhado.

Na Marina Rio Sereno, pare a pé perto do portal do píer e use **F** para alugar uma lancha por $350 ou um jet ski por $150. Para devolver, volte ao píer e use **F** com o barco parado.

Para achar os resorts, abra **Vida na cidade** (tecla **,**) e escolha **Resorts**. No mapa, eles têm um guarda-sol verde. O GPS e o piloto automático levam até a marquise.

#### Hospedar-se

No balcão da recepção, na entrada do prédio principal, **F** abre a lista de quartos. Escolha o número de diárias, de 1 a 14, e o tipo:

| Tipo | Por diária | Como é |
| --- | ---: | --- |
| Quarto padrão | $180 | Lado do jardim, sem varanda |
| Suíte | $420 | Varanda para o mar, ou para o rio no Rio Sereno |
| Cobertura | $1.500 | Último andar, com sala de estar, hidromassagem e varanda |

O valor é pago na hora, e o quarto fica reservado só para você. O alto da tela mostra o número, o andar e quantas diárias faltam. Cada diária termina ao meio-dia do jogo. No balcão dá para prolongar a estadia ou encerrar antes: as diárias que não começaram são devolvidas. Só dá para ter um quarto por vez, e a recepção não atende quem está sendo procurado. A estadia fica salva com o jogo.

Ao lado de cada porta, uma luz mostra a situação do quarto: **azul** é o seu, **verde** está livre e **vermelha** está ocupado. Num quarto livre dá para entrar sem pagar, e ninguém reclama.

#### Hóspedes

Os resorts têm hóspedes e funcionários na recepção, no restaurante, no spa, na academia, nos corredores e nos quartos ocupados, cerca de 60% deles. Eles passeiam, sentam, conversam e, à noite, dormem. Com **F** perto de alguém, você puxa conversa. Ao meio-dia, alguns vão embora e outros chegam.

Se você entrar num quarto ocupado, os hóspedes acordam e pedem para você sair. Quem sai logo não tem problema. Se você ficar, depois de alguns segundos eles chamam a polícia, e a invasão soma **$400** à [conta](#conta-do-hospital-e-da-delegacia). Dá para expulsá-los com **F · Expulsar os hóspedes** ou com uma arma na mão. Eles saem correndo pelo corredor, e o quarto fica vazio por 10 minutos. A polícia sobe até o quarto, abre a porta e prende você lá dentro: veja [Perseguição policial](#perseguição-policial).

### Praia e mar

**Entrar no mar.** A pé, siga em direção à água em qualquer praia, também nas ilhas. O fundo desce aos poucos, e a água segura o passo cada vez mais. Do peito para cima o personagem boia com a cabeça de fora, até 90 m da areia. Ele entra de roupa mesmo. Do píer, dá para pular no mar por cima do guarda-corpo sem se machucar, nadar por baixo dele e voltar pela praia.

**Areia.** Cada veículo reage de um jeito:

| Veículo | Velocidade máxima na areia |
| --- | ---: |
| Pajero, Jeep e Hilux | cerca de 90 km/h |
| Outros SUVs, Cybertruck e Model Y | 52 km/h |
| Carros comuns e viaturas | 34 km/h |
| Motos | 30 km/h |
| Ônibus e caminhões | 22 km/h |
| Esportivos | 20 km/h |

Quem entra correndo na areia perde a velocidade em cerca de dois segundos, sem bater. O alto da tela avisa **Areia fofa**. O calçadão e a avenida continuam firmes.

**Casas de praia.** As 37 casas da beira da praia e das ilhas podem ser visitadas. **F** abre e fecha as portas. No térreo há hall, sala, cozinha e banheiro, e uma porta de vidro de correr leva ao deque com espreguiçadeiras. A escada sobe para o quarto, que tem outra porta de vidro para a varanda de frente para o mar. Dá para sentar e deitar em todos os móveis, olhar o mar pelas janelas e pular da varanda para a areia com **F**. Paredes param tiros, e vidros deixam passar. A polícia também entra nelas.

### Píer Maré Alta

O píer sai da Avenida Beira-Mar a leste do Costa Dourada Resort e avança 380 m em direção ao mar. Pare o carro na avenida, atravesse na faixa e entre a pé pelo arco. No primeiro trecho, à esquerda de quem vai para o mar, fica o **Parque Estrela do Mar**. Mais adiante, à direita, uma rampa desce até o ancoradouro. Na ponta há um farol, lunetas, bancos e um quiosque.

| Brinquedo | Preço | Como é |
| --- | ---: | --- |
| Roda-gigante | $10 | Dezesseis cabines, com vista da praia e do mar |
| Montanha-russa | $15 | Volta de 46 segundos em 342 m de trilho, até 57 km/h e 17,6 m de altura |
| Torre de queda | $12 | Sobe devagar, para no alto e cai |
| Barco viking | $12 | Balança cada vez mais alto |
| Carrossel | $8 | Cavalos que sobem e descem |

Na entrada do brinquedo, use **F** para entrar na fila. O alto da tela mostra em quantos segundos começa. Quando o brinquedo para, o personagem embarca, e só então o preço é cobrado. **C** alterna entre a visão de fora e a primeira pessoa. Dá para olhar em volta arrastando. **F** sai da fila. Durante a volta, espere ele parar. Em uma sala, até quem está em outro lugar vê os brinquedos na mesma posição, e cada pessoa ocupa um assento.

As barracas vendem cachorro-quente, algodão-doce, bebidas e outros lanches por $8, com **F**. Um lanche recupera a vida.

**Ancoradouro.** Alugue uma lancha por $350 ou um jet ski por $150 com **F**. Para ancorar, volte com o barco, freie perto do pontão e use **F**. Aqui o barco não é devolvido: fica preso na vaga até você voltar e embarcar de novo com **F**, inclusive depois de recarregar o jogo.

Para achar o píer, abra **Vida na cidade** (tecla **,**) e escolha **Píer e parque de diversões**. No mapa, ele tem uma estrela rosa. O GPS e o piloto automático levam até a avenida, em frente ao arco. À noite, o parque inteiro fica iluminado.

### Entrega opcional

Para trabalhar com entregas, selecione **Maré** no mapa. Abra a porta listrada com **F**, entre e fale com o atendente. A missão oferece um carro, uma moto ou uma bicicleta por empréstimo. Pegue o veículo marcado, siga para leste pela ponte e pelo túnel e pare na marca dourada. Pressione **F** para receber $600. A rota desaparece ao concluir ou cancelar a missão.

## Via Expressa

O minimapa gira com o personagem, o veículo ou o drone. A seta aponta sempre para cima. Pressione **M** ou clique no minimapa para abrir o mapa completo com o norte no topo. Arraste para explorar e ajuste o zoom pela barra vertical, pelos botões **+** e **−** ou pela roda do mouse. A área visível varia de 10 km a 250 m de largura. Ao dirigir um carro com piloto automático, o painel mostra os controles de navegação.

Ao dirigir com uma rota ativa, veja as próximas instruções acima do botão de Noa ou Léo. A primeira distância diminui conforme você avança. A segunda é contada a partir da primeira manobra. Na reta final, aparece apenas a distância até o destino.

No mapa, pressione **C** ou toque em **Localizar carro**. A lista começa em ordem alfabética e mostra o carro estacionado disponível mais próximo de cada modelo. Digite parte do nome em **Buscar carros** e ordene por nome ou valor de revenda, em ordem crescente ou decrescente. A revenda usa a oferta da Motors e leva em conta os danos. Toque no modelo para marcá-lo no GPS ou pressione **Enter** no campo de busca para marcar o primeiro resultado.

O mapa e o radar só indicam o carro que você selecionar em **Meus carros**. Instale o GPS nos **Serviços extras** das lojas de carros usados. A lista **Meus carros** (**[**) traz modelo, placa e distância, avisa quando outra pessoa está dirigindo e traça a rota até o carro escolhido. Se ele sair do lugar, a marca vai junto. O GPS também funciona com o carro na garagem, e nas salas, a qualquer distância. Quando o carro é vendido, o GPS vai embora com ele.

Ative **Satélite** para ver o relevo, o rio, as ruas, as árvores e os telhados no mapa e no GPS. A camada é gerada com os dados do cenário. O navegador guarda a escolha da camada e o último nível de zoom do mapa completo.

Clique ou toque no mapa para ver a rota pontilhada. O ícone amarelo no topo mostra as coordenadas do destino. Clique em outro ponto para ajustar a prévia, em **Marcar** para confirmar e fechar, ou em **×** para manter o destino anterior. Arrastar move o mapa sem marcar. Os atalhos laterais continuam selecionando o destino diretamente.

Ligue **Sem expressas** (**/**), ao lado de **Satélite** no topo do mapa, para ignorar as vias expressas e ir só pelas ruas de baixo. A escolha vale para a linha do GPS, para o piloto automático e para Noa ao volante, e fica guardada no navegador. Se você ligar no meio do caminho, a rota é refeita dali, e quem já está em uma expressa sai no próximo acesso. Noa respeita a escolha também quando foge da polícia: ela procura um cruzamento distante e despista pelas ruas. A única exceção são os lugares aonde só uma expressa chega.

No modo solo ou quando você é a única pessoa na sala, selecione um ponto no mapa e use **TelePort (Z)**. Sem uma nova seleção, o botão usa o destino indicado no mapa. Você chega em um espaço livre próximo, com o veículo que estiver usando, inclusive como passageiro. Veículos terrestres chegam parados. Fora de uma pista ou pátio, aeronaves chegam em voo.

Clique no relógio ou abra **Configurações → Hora e clima**. Ajuste a hora, marque **Pausar relógio** para manter o horário fixo e escolha entre clima automático, céu limpo, nublado, chuva e neblina. **Consertos da cidade** define quanto tempo a equipe de manutenção demora. Pressione **Aplicar**. A pausa afeta apenas a hora do dia. Quando outra pessoa entra na sala, o relógio volta a andar a partir da hora atual e o clima volta à configuração do servidor. A chuva e a neve não caem em lugares cobertos, como casas, prédios, lojas, pontes, túneis e toldos.

No topo, a posição do jogador aparece em metros, com o centro do mundo em **0 / 0**. A primeira coordenada cresce para leste e a segunda para sul. O visor arredonda a cada 3 m. Use **?** para consultar a legenda. Em **Registrar local atual**, dê um nome à posição e salve. **Locais salvos** marca a posição original no GPS, com a altura da pista. Os locais ficam neste navegador, disponíveis no modo solo e nas salas, e entram no backup.

Reduza o zoom para ver as quatro expressas regionais em lilás. **NW** (noroeste), **NE** (nordeste), **SW** (sudoeste) e **SE** (sudeste) ligam a Via Expressa II ao circuito regional. Há bifurcações nos dois extremos e placas de aproximação. Selecionar o símbolo lilás ou o nome em **Buscar todos os endereços** marca o meio da ligação como destino.

Em **Buscar todos os endereços** (**R**), digite parte do nome, bairro ou código, com ou sem acentos. **Enter** seleciona o primeiro resultado. A busca inclui locais salvos, entradas de edifícios e destinos como **Minha casa**. Para achar entradas e saídas, digite **expressa** ou clique no símbolo no mapa. Os códigos seguem o sentido horário, começando a leste.

| Anel | Acessos |
| --- | --- |
| I · Verde | I-1 Leste · Alto, I-2 Mirante, I-3 Oeste · Maré, I-4 Pomares |
| II · Azul | II-1 Leste · Colinas, II-2 Jardins, II-3 Porto, II-4 Oeste · Vale, II-5 Serra Norte, II-6 Dunas |

Os dez acessos têm rampas para os dois sentidos. Na cidade, a rota dourada leva à entrada. No próprio anel, selecione o acesso para seguir até a saída no sentido de circulação. O objetivo anterior volta ao entrar na rampa. A entrada I-2 fica a cerca de 240 m da casa inicial.

Os anéis I e II têm cerca de 4,8 e 10,8 km. As ligações entre eles passam em alturas diferentes sobre o rio. A via regional tem cerca de 27,3 km e mantém os quatro pontos de controle da corrida. As setas pretas em fundo amarelo indicam o sentido da curva. Se um carro estava em um trecho de elevado que mudou de lugar, ele volta ao mesmo circuito na nova pista.

### A pé nas vias expressas

Dá para sair do veículo com **F** em qualquer ponto das vias expressas, das ligações e das rampas, e também subir ou descer as rampas a pé, de skate ou de patins. O trânsito freia para quem está na faixa. Com o veículo parado, use **F** para roubá-lo ou **G** para pegar carona. Se houver motorista, ele avisa a polícia na hora, como em qualquer rua. A viatura sobe pelas rampas, e a prisão pode acontecer lá em cima.

A grade lateral segura pessoas e carros em toda a borda das pistas elevadas, inclusive nas entradas, saídas e cruzamentos. Uma pessoa só passa por ela pulando por cima, e a queda machuca.

### Trânsito na estrada C

A estrada circular **C** tem trânsito permanente: cinco caminhões e um carro pequeno em cada sentido, distribuídos pela volta de 27 km. Os caminhões andam a cerca de 80 km/h na faixa de fora. Todos freiam para pessoas e veículos parados e podem ser roubados. Quando um deles é roubado ou destruído, outro entra em circulação longe dos jogadores.

### Estradas nas montanhas

No extremo norte, em Kiri e Yuki, a neve cobre as montanhas e os pinheiros o ano todo. Quando chove no resto do mapa, neva nessa região. As estradas e pistas de pouso ficam livres de neve.

Na visão de 10 km, a pista regional de 30 m tem a mesma altura nas duas bordas em cada seção transversal. O traçado acompanha as subidas e descidas com inclinação longitudinal máxima de 8%. Cortes e aterros ligam o acostamento ao relevo. Os dois acessos vindos da cidade chegam a trechos planos. A simulação usa o mesmo perfil do asfalto para a altura dos veículos, as marcações e os postes.

## Condução e gráficos

Dentro do carro, C alterna entre a câmera externa e o banco do motorista à direita. Arraste para olhar em volta. A direção do olhar fica mantida quando você solta o mouse. Use R ou clique duas vezes para voltar a olhar a estrada. O velocímetro e o conta-giros têm ponteiros físicos. O painel indica D1, D2 ou R. O conta-giros e o som do motor acompanham a velocidade e a marcha selecionada. Os três retrovisores usam recortes de uma câmera traseira compartilhada, atualizada em frequência reduzida quando Reflexos está ligado.

Use **1** para a marcha lenta e **2** para a rápida. Em **Ações**, os botões mostram os limites do carro atual. A primeira marcha dá mais força na arrancada. Ao reduzir acima do limite, o carro desacelera gradualmente até alcançá-lo. Nos carros e nas motos, **S** ou **↓** freiam até parar, inclusive nas curvas. Continue segurando **S** ou **↓** para dar ré. Também é possível usar **X** ou o botão **R** na tela de toque.

Para estacionar, pressione **B** ou toque em **Vista de cima** na barra superior. A câmera mantém a frente do veículo no topo da tela para você ver a distância até a guia, a vaga e os outros carros. Ela fica disponível com o veículo parado, em marcha à ré ou em movimento para a frente até **20 km/h**. Pressione **B** ou **C** para voltar à câmera anterior. Ela volta automaticamente ao passar de 20 km/h para a frente.

Ao dar ré na **Vista de cima**, duas linhas mostram a trajetória dos cantos do para-choque traseiro se você mantiver o volante na posição atual. Elas se curvam conforme você vira. As marcas indicam o avanço em marcha à ré, com **vermelho** em 0,60 m, **amarelo** em 1,35 m e **verde** em 2,25 m. As cores são referências de distância e não detectam obstáculos.

| Carro | 1 · Lenta | 2 · Rápida |
| --- | ---: | ---: |
| SUV | 70 km/h | 180 km/h |
| Táxi | 75 km/h | 190 km/h |
| Sedã | 80 km/h | 210 km/h |
| Esportivo | 80 km/h | 250 km/h |
| Tesla | 80 km/h | 250 km/h |
| Tesla Model 3 | 80 km/h | 230 km/h |
| Cybertruck | 80 km/h | 210 km/h |

A partir de **120 km/h**, a direção dos carros fica progressivamente mais precisa até **240 km/h**. Dê toques curtos em **A/D** ou **←/→** para ajustar a trajetória na reta. Mantenha a tecla pressionada para fechar a curva. Na tela de toque, pequenos desvios perto do centro do controle são ignorados para facilitar a aceleração em linha reta.

### Autódromo Oeste

No mapa, abra **Buscar todos os endereços** (**R**) e procure **Autódromo Oeste**. Siga a avenida para oeste e atravesse o circuito regional. A entrada é livre com seu carro. Para alugar, aproxime-se a pé do escritório e pressione **F**. Você pode buscar por nome e ordenar por nome ou preço do aluguel. Escolha Mustang ($600), Ford GT ($850), Ferrari F40 ($1.350) ou Lamborghini ($1.200). Na tela seguinte, marque ou desmarque os extras com **1 a 6**. Pressione **B** para trocar de modelo ou **R** para confirmar o aluguel, mesmo sem extras. **Esc** cancela sem cobrar. Pare no pátio e use **F** para devolver.

O oval tem cerca de 7,05 km, com duas retas de 2,74 km e 36 m de largura. Nos 400 m antes de cada curva, a pista se alarga até 68 m. A faixa externa, além da linha amarela tracejada, aumenta a inclinação de 25° até 50° para apoiar o carro em alta velocidade. Ela também vale para a volta cronometrada. Ao sair da curva, volte para a faixa principal antes de a pista estreitar. Cruze a faixa quadriculada em qualquer sentido para iniciar a cronometragem. Passe pela reta oposta e volte à faixa sem sair do asfalto. A última volta e a melhor marca ficam registradas no carro.

### Oficina Laguna

No mapa, selecione **Oficina Laguna** (I). Pare em frente aos portões e use **F**. Cada instalação é cobrada uma vez por carro. A oficina não instala peças em carros alugados ou emprestados. No autódromo e nas locadoras, escolha os extras no balcão antes de pagar. Os extras disponíveis para aluguel custam 20% do preço da oficina e duram até a devolução ou troca do carro.

Em outro carro, use **Igual ao último carro (R)** para rever os serviços da última personalização. Desmarque o que quiser, confira o total e pressione **Confirmar (Enter)**. Pintura, faixas e mudanças de cor do neon já instalado são grátis. Peças instaladas não são cobradas novamente. Desmarcar o Turbo também desmarca o Turbo II se o carro ainda não tiver o básico.

| Peça | Oficina | Aluguel | Efeito |
| --- | ---: | ---: | --- |
| Turbo | $1.200 | $240 | +20% de força e velocidade máxima em cada marcha |
| Turbo II | $1.800 | — | Exige Turbo. Em relação ao carro original, +45% de força e +32% de velocidade máxima em D2. Em D1 mantém o limite do Turbo |
| Pneus esportivos | $850 | — | +15% de aderência nas curvas |
| Freios esportivos | $650 | — | +25% de força no freio de pedal, sem mudar o freio de mão |
| Nitro | $900 | $180 | **H** ou **Ações** ativa +50% de aceleração e +15% de velocidade por 5 s. Recarga em 15 s |
| Blindagem | $1.500 | $300 | +50% de resistência a impactos e tiros. Capotamentos graves ainda destroem o carro |
| Aerofólio | $700 | $140 | +25% de aderência nas curvas |
| Piloto automático | $2.400 | $480 | Habilita **P** e os mesmos modos de navegação dos elétricos |
| Neon inferior | $350 | $70 | Luz sob as portas e os para-choques com cor e interruptor configuráveis |

Os indicadores no alto da oficina mostram os limites do carro sem nitro e os ganhos em relação ao modelo de série. A tração disponível, a chuva e os danos podem reduzir o ganho de aceleração. Nos elétricos, os dois estágios de potência representam ajustes do motor e do inversor.

Em **Direção no teclado → Arcade**, segure **A/D** por mais de um décimo de segundo para fechar a curva em alta velocidade. Toques breves permitem corrigir a trajetória. Se as duas direções estiverem pressionadas, vale a última tecla. Ao soltá-la, a direção volta para a tecla que continua pressionada.

**Pintura e faixas** abre com **V** na oficina. Escolha uma amostra ou clique no seletor ao lado do código da cor. Use **1** para remover o adesivo, **2** para a faixa dupla, **3** para a assimétrica e **4** para a larga e **5** para a sua assinatura. A pintura e o adesivo têm cores independentes. **S** aplica de graça e **Esc** descarta a prévia. Táxi e Cybertruck têm acabamento fixo.

**Minha assinatura.** Escolha **5** e depois **Desenhar a assinatura** (**E**). A grade mostra o carro visto de cima, com a frente para o alto, em 12 colunas por 36 linhas. Clique ou arraste para marcar onde pintar. Um traço que começa num ponto pintado apaga. Use **1** para pontos, **2** para linhas inteiras e **3** para colunas inteiras. Também dá para espelhar (**M**), desfazer (**Z**), inverter (**I**), sortear um desenho (**R**) e limpar (**C**). O carro mostra o resultado na hora, e o desenho se ajusta ao comprimento de cada modelo.

**Estilos salvos.** Com a pintura pronta, use **Salvar este estilo** (**K**) e dê um nome a ele. Em outro carro, na oficina ou numa loja de usados, clique no estilo e aplique. **Última pintura** traz de volta a mais recente, mesmo sem salvar. Cabem 24 estilos, guardados neste navegador e incluídos no backup.

**Neon inferior.** Na oficina, pressione **6** para ver a luz sob as portas e os para-choques. Escolha uma das nove cores ou toque na amostra ao lado do código para definir outra. **P** liga ou desliga a luz, **S** confirma e **Esc** descarta a prévia. Quem já tinha o kit mantém a cor e o estado ligado ou desligado.

A instalação custa $350 uma única vez por carro. Depois, pare e abra **Ações → Neon inferior** (**O**, depois **5**) ou volte à oficina para reconfigurar de graça. Desligar preserva a forma e a cor. O ajuste pelo menu Ações também funciona nos carros alugados com o extra de $70 até a devolução.

### Cybertruck

O volante fica à esquerda, como no original, e não há painel de instrumentos: velocidade, marcha, mapa e rádio aparecem na tela central de 18,5 polegadas. Em marcha à ré, a tela mostra a câmera traseira com as linhas de distância. Parado, mostra o carro de perfil. As setas ficam em botões no volante, sem alavancas.

### Luzes do carro estacionado

Em **Configurações (K)**, duas opções dizem o que fica aceso nos seus carros quando não há ninguém ao volante: **Neon inferior (N)** e **Faróis (B)**. As duas vêm ligadas e ficam guardadas. Valem para os carros que são seus, os que você roubou e o último de onde você saiu. Os faróis só acendem à noite, na chuva ou nas montanhas. Enquanto Noa ou Léo dirige, as luzes funcionam como com você ao volante.

### Assistente de faixa

Todos os carros, vans, ônibus e caminhões têm um assistente que ajuda a ficar na faixa. Ao volante, pressione **3** ou o botão **Faixa** na barra superior para ligar ou desligar. A opção também está em **Configurações**, vem desligada e fica guardada para a próxima vez.

Você continua dirigindo. O carro segura a faixa e faz as curvas das ruas, das rampas, da Via Expressa e do autódromo, com ou sem a sua mão no volante.

- **Virar junto com a curva** — o carro acompanha a curva e não sai da faixa, mesmo que você segure a tecla a curva inteira.
- **Qualquer velocidade** — os pedais são sempre seus. O carro faz a curva na velocidade em que você estiver, até no máximo com turbo e nitro (490 km/h), com sol ou chuva, e nunca reduz sozinho.
- **Desviar dos outros** — acima de 120 km/h, ele passa ao lado dos veículos mais lentos e volta para a sua faixa.
- **Entrar em outra rua** — ao chegar ao cruzamento, ou à entrada de uma rua lateral, aperte o lado que você quer. O carro faz a curva e se alinha na faixa da esquerda da rua nova. Pode soltar a tecla logo depois de começar. Para desistir, vire para o outro lado. Acima de 120 km/h, segure a tecla por quase meio segundo; acima de 245 km/h, ele segue reto. Sem comando, ele segue em frente. Onde a rua termina em outra, a escolha é sua.
- **Sair por uma rampa** — nos anéis, segure a tecla para o lado da rampa ao chegar perto dela. Acima de 120 km/h, uma tecla apertada para dentro de uma curva só acompanha a curva.
- **Trocar de faixa** — numa reta, vire com firmeza e solte. O carro segue na faixa nova, mesmo na contramão. Um toque curto só corrige a posição e ele volta ao centro.
- **Volante com você** — numa rua reta, abaixo de 120 km/h, enquanto a tecla está apertada, a direção é toda sua. Mais rápido que isso, a tecla só troca de faixa. Nas vias elevadas o volante é seu abaixo de 29 km/h, porque há muretas dos dois lados.
- **Freio de mão** — com o assistente segurando a faixa, **Espaço** só freia. Vire o volante para derrapar.

O botão fica verde, com a luz acesa, enquanto o assistente está ligado. As linhas do ícone ficam tracejadas quando não há faixa para seguir. O assistente solta o volante abaixo de 8 km/h, de ré, derrapando e fora da pista. Ele não vê semáforos nem pedestres. Numa sala, o servidor precisa ter sido iniciado com esta versão do jogo. As motos não têm assistente. Nos carros elétricos, o piloto automático tem prioridade enquanto estiver ligado.

### Piloto automático

A pé, abra **Mapa** e escolha **Tesla**, **Tesla Model 3** ou **Cybertruck** para localizar o exemplar livre mais próximo. Há três sedãs Model 3 em frente à Aura Auto. Dentro da loja, selecione o modelo e escolha branco, vermelho ou preto. A garagem de casa vende o Tesla original e a Cybertruck. Entrar em um carro de rua segue as regras de perseguição da cidade.

Ao volante, pressione **P** ou abra o mapa. O botão **Piloto automático** indica se a seleção vai iniciar a viagem. Para marcar apenas o caminho, desative o botão antes de selecionar o ponto. O radar mostra a rota do piloto. **Minha casa** leva à garagem e um acesso à Via Expressa leva à pista elevada. Para destinos fora da rede viária, o piloto procura uma via próxima. Use **Ir ao objetivo** para navegar até uma missão ativa.

No modo normal, o piloto freia nos sinais, acompanha o trânsito e reduz a velocidade na chuva. Ao entrar na Via Expressa ou nas ligações regionais, engata a segunda marcha e busca a velocidade máxima do carro nas retas livres. Ultrapassa pela faixa ao lado quando há espaço no mesmo sentido e reduz antes de curvas e saídas. Pressione **1** para reduzir a marcha sem desligar o piloto.

Ative **Hacked Bad Boy** no mapa ou em **Ações**. O piloto engata a marcha rápida, avança o sinal vermelho e busca a velocidade máxima nas retas livres (250 km/h no Tesla, 230 km/h no Model 3 e 210 km/h no Cybertruck). Mantém a mão certa e tenta ultrapassar pela faixa ao lado. Se o trânsito fechar a passagem, usa a contramão em trechos sem canteiro e retorna depois de passar a fila. A calçada livre é o último recurso nas ruas da cidade. Nas curvas fechadas, pode iniciar um drift e reacelerar na saída. O painel indica **Contramão** quando o carro cruza para o lado oposto. As colisões continuam valendo. Se a via continuar bloqueada, o piloto solicita intervenção. **P**, direção, acelerador, freio ou drift devolvem o controle. **1** desliga o modo rápido. O piloto envia comandos de direção durante a sessão. Uma viagem interrompida ao fechar a página precisa ser selecionada de novo.

### Manobras

O velocímetro mostra a tração dos carros. As configurações são escolhas de jogabilidade. Em condução manual nas ruas, a aceleração transfere carga para o eixo traseiro e a frenagem para o dianteiro. Quanto mais força um pneu usa para acelerar ou frear, menos aderência sobra para mudar de direção.

- **FWD** (dianteira) no sedã comum, táxi e Vezel. Acelerar forte na curva tende a abrir a trajetória.
- **RWD** (traseira) no esportivo, Model 3, Mustang, Ferrari, Ford GT, Supra e RX-7. A traseira pode escapar sob potência.
- **AWD** (integral) no SUV, Hilux, Cybertruck, Tesla, Model Y, Lamborghini, Lancer Evo e GT-R. Os dois eixos dividem a força de tração.

Na moto, o guidão define as manobras lentas. Em velocidade, a moto precisa se inclinar para fazer a curva e voltar à vertical antes de virar para o outro lado. A inclinação reduz a força disponível para acelerar e frear. Com uma roda no ar a capacidade de virar também cai.

Na **moto**, a marcha **1** limita a velocidade a 80 km/h e mantém as duas rodas no chão na arrancada. Para empinar, selecione **2** com a moto parada e segure **W** ou **↑**. A roda dianteira baixa quando você solta o acelerador. Trocar de marcha ou voltar a acelerar em movimento não inicia outra empinada.

A roda traseira só levanta se você começar a frear a **120 km/h ou mais** e segurar **Espaço**, **S** ou **↓** por **mais de um segundo** sem interrupção. Ela volta ao chão ao soltar o freio ou quando a moto perde velocidade. O piloto acompanha a inclinação nas curvas. Para passar entre veículos, o jogo considera a orientação e as dimensões de cada um.

Em **Configurações**, escolha a **Direção no teclado** entre **Arcade** (padrão), **Suave**, **Ágil** e **Muito ágil**. O jogo mantém o perfil que você já salvou. Nas ruas, dê toques curtos para corrigir a trajetória em alta velocidade. No modo **Arcade**, segure a tecla para fechar a curva e solte para manter a trajetória de saída. Na moto, a troca de inclinação também é mais rápida. Os outros perfis mantêm a simulação de aderência dos eixos. A pista inclinada mantém a direção própria do autódromo.

Nos carros, **S** ou **↓** freia sem iniciar o drift. Segure para engatar a ré. Para fazer **drift com o freio de mão**, vire com **A/D** ou as setas e pressione **Espaço** a partir de 30 km/h. O carro perde velocidade na entrada da curva, mesmo com o acelerador pressionado. Solte para recuperar a aderência ou vire no sentido contrário para corrigir. O atalho **E** (ou **↷** no toque) inicia o drift na direção da curva. Sem virar, o carro faz drift para a direita.

Nos carros a combustão, segure **Q** para subir o giro do motor com a embreagem apertada. Parado, o carro fica no lugar. Em movimento, ele segue por inércia, mesmo que você já esteja segurando **W**. Para **arrancar cantando pneu**, pare o carro, segure **Q** e aperte **W** ou **↑** quando o giro subir. Na tela de toque, segure **RPM** e aperte **▲**. As rodas de tração patinam por um instante e logo recuperam a aderência.

O som dos motores vem de gravações reais e muda com o modelo, o giro e o acelerador. As marchas são trocadas sozinhas, com queda no giro e no ponteiro do painel. O Fusca é discreto, o Mustang tem graves fortes e a Ferrari sobe para um tom agudo. Dentro da cabine o motor fica abafado, menos nos conversíveis e nas motos. Os seis veículos mais próximos também têm som, inclusive os de outros jogadores: aumenta quando chegam perto, vem do lado certo e muda de tom quando passam. As gravações estão em [CREDITS.md](../page/game/hydratation-city/audio/CREDITS.md). Nos **Tesla** (Model 3, Model 3 Performance, Model Y e Cybertruck), o motor é silencioso, **Q** não tem efeito e o botão **RPM** fica oculto. Os sons dos pneus e do ambiente continuam ativos.

As pessoas **falam em inglês**, com legendas no idioma da página. O seu personagem tem uma voz masculina ou feminina, conforme o corpo escolhido, e comenta o que acontece: carro roubado, batida, tiro, perseguição, corrida, compra. Pedestres, policiais, pacientes, hóspedes dos resorts e o guia (Noa ou Léo) também falam, cada um sempre com a mesma voz. Quem está longe soa mais baixo e do lado certo. A central da polícia só é ouvida com uma viatura por perto.

O **rádio** tem três estações, cada uma com duas músicas próprias, locutor e propagandas: **89,7 Maré FM** (Nina), **96,4 Laguna** (DJ Rex) e **103,2 Horizonte** (Arthur Vale). A previsão do tempo anuncia o clima que vem a seguir no jogo, mas só fala em sol do amanhecer até o fim da tarde. O locutor também avisa quando há acidente ou assalto ao banco. A música do elevador e a da perseguição tocam sozinhas. A da perseguição fica muda se o rádio estiver ligado.

Em **Configurações (K)** dá para desligar separadamente **Vozes (O)**, **Legendas (L)** e **Música de perseguição e elevador (M)**. **Som (V)** desliga tudo. Cada gravação só é baixada quando está perto de ser usada, e nenhuma faz parte da abertura do jogo.

Uma batida a partir de 14 km/h não para o carro de repente. De raspão, ele segue quase paralelo à parede e perde pouca velocidade. Em ângulo fechado, ele quica, perde mais e pode rodar. De frente, ele recua um pouco se houver espaço atrás. Durante a derrapagem os pneus decidem pouco: o freio encurta o deslize e o volante só ajuda quando o carro ainda anda para a frente. Em geral, o controle volta em meio segundo, e quase sempre em menos de três.

Entre veículos, a velocidade, o peso e o ponto do contato decidem quanto cada um anda e gira. Um carro parado é empurrado por alguns metros, um ônibus quase não se move. Um poste que cede leva parte da velocidade, e um tronco antigo joga o carro de volta.

O meio-fio tem 7 cm. Cada roda sobe separadamente e a suspensão absorve o desnível. Na Via Expressa, a grade desvia o carro para o centro da mesma pista. A força da batida depende da velocidade perpendicular à grade. De raspão, o motorista retoma a direção assim que se afasta da lateral. A partir de 36 km/h nessa direção, o carro ricocheteia e pode rodar. O jogo também reposiciona os carros de partidas antigas que ficaram sobre a grade.

O jogo começa em qualidade automática. A engrenagem oferece os perfis Baixa, Equilibrada, Alta e Ultra, além das opções individuais. Mudar o perfil redefine os efeitos gráficos. O modo automático varia a resolução interna, a distância de desenho e os níveis de detalhe de veículos, sombras e reflexos. A simulação continua em passos de 1/30 s.

Na primeira abertura, um teste curto escolhe o nível do modo automático para aquele computador, e as opções passam a mostrar, por exemplo, **Automática (Alta)**. O teste desenha a cabeceira da ponte, de frente para o Central, sempre com a mesma luz, e mede o tempo de cada imagem. Ele se repete quando a placa de vídeo é outra, quando a janela fica bem maior ou menor e uma vez mais se o primeiro resultado for Baixa ou Equilibrada. Quem escolheu um perfil fixo não passa pelo teste.

Em **K → Testar gráficos** (tecla **T**), o jogo mede os quatro perfis em poucos segundos e mostra os FPS esperados nas ruas movimentadas e o perfil recomendado. As caixas de efeitos acompanham o resultado, exceto as que foram mudadas à mão. Os FPS são uma estimativa: o fator que converte o tempo do teste em FPS de jogo foi medido em um Mac M2 Max.

Em **K → Gráficos avançados**, a resolução é uma porcentagem da resolução do perfil. Acima de 100% o jogo desenha mais pixels para suavizar as bordas. Aumentar os mapas de sombras e reflexos melhora a definição desses efeitos. Mais amostras de oclusão ambiente suavizam o sombreado junto aos pneus e às quinas. Também é possível regular a intensidade do brilho e ligar ou desligar o relevo das superfícies.

Ative as caixas de sombras, reflexos e brilho para liberar os respectivos ajustes. **Restaurar ajustes avançados** remove apenas as seis escolhas avançadas. Trocar de perfil restaura também as caixas de efeitos. As preferências ficam salvas no navegador.

Nos prédios urbanos, a altura da primeira fileira de janelas leva em conta o ponto mais alto do lote. Os arbustos são decorativos. Os vasos, as floreiras de concreto e as colunas ao lado das portas param quem anda, e dá para subir nos dois primeiros com **Espaço**. O gramado combina texturas de grama e terra em todos os perfis. Na qualidade Equilibrada, as folhas em 3D aparecem até 19 m da câmera. Em Alta e Ultra, o alcance é de 27 m. A qualidade Baixa usa apenas as texturas do solo.

Os 42 lotes residenciais deixam espaço livre para as calçadas e as saídas das garagens. O acesso às compras e ao estacionamento fica na garagem ou na vaga da sua casa. Ao carregar uma partida anterior, os veículos guardados acompanham a mudança de lote se a nova vaga estiver livre.

Os carros circulam em dois sentidos na avenida central, com um circuito ao norte e outro ao sul. Reduzem a velocidade nas curvas. Os pedidos do restaurante usam uma fila na mesma faixa para deixar espaço para o trânsito no sentido oposto. Há pedestres na orla e no comércio da outra margem. A renderização interpola o movimento do jogador, do veículo e do drone entre passos da simulação.

Nas salas, a latência ao lado do FPS mostra o tempo de ida e volta ao servidor em milissegundos. A medição é atualizada a cada segundo e acompanha a opção **FPS e latência do servidor** nas configurações.

Nas salas, o navegador usa o mesmo relógio para desenhar o carro local e os demais veículos. Entre mensagens, estima o movimento com base na velocidade, aceleração e curva dos últimos dois estados. Quando faltam atualizações, o movimento na tela desacelera e a previsão fica limitada a 200 ms para os dois carros. Os comandos continuam sendo enviados enquanto a conexão está ativa. A previsão é apenas visual. O servidor continua decidindo posições e colisões.

Há pedestres no Centro, na rua das lojas, à beira do rio e em Nova, na rua em frente às primeiras casas, onde o jogo começa. Com você por perto, eles fazem pausas de 12 a 40 segundos: mexem no celular, falam ao telefone, encostam em árvores, postes e muros, olham o rio ou param para conversar em dupla quando se cruzam. Depois voltam ao caminho. Na chuva ninguém para, e os policiais seguem a ronda. Quem está a até 6,5 m vira a cabeça para olhar você passar e não tira os olhos de quem está armado. No bar, metade das mesas conversa e a outra metade dança. Em uma sala, todos veem as mesmas pausas.

Use **Espaço** para pular a pé, de skate ou de patins. No toque, use o botão **⤒**. O pulo sobe cerca de 1 metro a pé e um pouco menos sobre rodas, e serve para subir em coisas baixas: bancos da avenida, do rio e dos pontos de ônibus, mesas, caixas e vasos das lojas, balcões, muretas, cercas de quintal, guarda-corpos das travessias, balizadores e no capô, porta-malas e teto dos carros. A pé, as mãos ajudam a alcançar o teto da maioria dos carros. Nos mais altos, como táxis e picapes, suba primeiro pelo capô. Lá de cima, pule de novo ou desça andando. Se o carro sair, você cai em pé. Sobre rodas, a velocidade se mantém no ar.

Os bancos, as coisas das lojas na calçada e os guarda-corpos param quem anda sem pular. Não dá para subir em pessoas, motos, bicicletas, caminhões e ônibus. Com uma arma na mão, **Espaço** também pula, e só atira enquanto você mira. No esqui e nos veículos, continua freando.

O seu personagem também tem gestos. A pé, **5** acena, **6** dança e **7** comemora. As mesmas opções estão em **Ações**, para usar no toque. Dá para andar acenando. A dança continua até você se mover ou apertar **6** de novo. Para sentar em um banco, veja [Móveis e portas](#móveis-e-portas). Ao dançar, comemorar ou sentar, a câmera vai para a frente do personagem, e arrastar gira a vista sem interromper o gesto. Com um ônibus parado no ponto, **F** embarca. Nas salas, todos veem os gestos.

Para tirar uma foto, aperte **[** ou abra **Ações → Modo foto**. A cena para e a câmera fica livre: **WASD** move, **Q/E** muda a altura, **Shift** acelera, arrastar ou usar as setas muda a direção, e a roda do mouse ou **+/−** controla o zoom. **R** enquadra o personagem, **Enter** salva a foto e **Esc** sai. Na tela de toque, use o direcional, arraste para olhar e faça a pinça para dar zoom. A câmera vai até 25 m do personagem e não atravessa paredes. Para sair em uma pose, comece o gesto antes. No computador, a imagem vai para os Downloads em JPG, com 3840 pixels no lado maior. Quando o toque é o controle principal do computador, ela tem 2560 pixels e abre a tela de compartilhar, se houver. Nas salas, a cidade continua para todos: só a sua tela para, e o seu personagem fica parado no lugar.

### Manutenção da cidade

Postes, placas, semáforos, cercas e árvores jovens que foram derrubados são consertados **de 10 a 30 minutos** depois da batida. O tempo conta só enquanto o jogo está aberto. Se você estiver por perto, um caminhão-guindaste chega pela rua, a equipe põe os cones, busca a peça que voou longe, levanta tudo no lugar e vai embora. As luzes voltam a acender quando o serviço termina. Se não houver ninguém a menos de 230 m, o conserto acontece sem o caminhão aparecer. Peças longe da rua, como as árvores no meio de um parque, são repostas quando você se afasta.

Um carro ou uma moto que ficou parado e vazio com **10% de condição ou menos** é rebocado **de 10 a 15 minutos** depois. O guindaste o coloca na plataforma e o caminhão o leva. Entrar no veículo ou consertá-lo cancela o reboque. O veículo que é seu vai para a oficina **Mira Auto**, em Mira, com o dano que tinha, e um aviso aparece na tela. Entre nele e use **Ações → Consertar** para voltar a rodar. Os demais voltam consertados para a frente da **Aura Auto**. Caminhões, motos de entrega, ambulâncias e carros de bombeiros não são rebocados: são consertados no lugar quando não há ninguém por perto.

No solo, clique no relógio e troque **Consertos da cidade** para **Depois de 1 a 3 min** se quiser ver a equipe trabalhar mais cedo. O reboque também fica dez vezes mais rápido. Quando outra pessoa entra na sala, valem os tempos normais.

### Replay

O jogo grava sozinho os últimos **30 minutos**. A gravação guarda posições e acontecimentos, não vídeo, e ocupa de 2 a 4 MB no navegador. Aperte **]** ou abra **Ações → Replay** para assistir. A reprodução começa 20 segundos antes do fim.

Arraste a barra para ir a qualquer momento. As marcas nela são batidas, tiros e prisões, e **B** e **N** pulam de uma para outra. **Espaço** reproduz e pausa, **←/→** andam 5 segundos (30 com **Shift**), **,** e **.** andam quadro a quadro, e **↑/↓** mudam a velocidade de 0,25× a 4×. O som toca só em 1×.

Troque a câmera com **C** ou com os números: **1** atrás, **2** primeira pessoa, **3** frente, **4** lado, **5** de cima, **6** da rua, **7** ao redor e **8** livre. Arraste para girar e use a roda ou a pinça para aproximar. A câmera livre voa com **WASD** e **Q/E**, ou com o direcional da tela de toque, e **R** mantém o jogador na imagem. **[** tira uma foto do momento.

Para guardar um trecho, marque o início com **I** e o fim com **O**. **Enter** salva com o nome que você escolher. Sem marcas, a gravação inteira é salva. **L** abre a lista, onde dá para assistir, renomear, excluir, **exportar** e **importar** em JSON. O arquivo exportado abre em outro navegador ou computador. Ele leva a cena e a aparência dos personagens e do seu tutor, sem dinheiro, compras, missões, apelidos nem a identidade dos jogadores da sala.

Em **Configurações → Gravar a partida** você escolhe 30 minutos, 15 minutos ou desligado. Desligar apaga a gravação recente e mantém os replays salvos. No solo a cidade espera enquanto você assiste. Nas salas ela continua, e o seu personagem fica parado no lugar. O replay mostra o que estava perto de você: carros e pessoas distantes podem faltar na câmera livre.

Os carros de NPCs freiam para pedestres. A frenagem é mais longa na chuva. Em um impacto não fatal a partir de 1,6 m/s, o pedestre cai e se levanta sozinho em 2,4 segundos. Durante esse tempo ele ocupa espaço no chão. As colisões consideram a altura da via, os ocupantes de cada veículo e a posição dos pedestres. A simulação usa volumes simples e a animação da queda é articulada.

Árvores, postes e cercas usam as mesmas posições na cena e na simulação. Ao raspar em outro veículo, numa parede, cerca ou poste, o carro ou a moto ricocheteia conforme a velocidade e o ângulo de contato. A velocidade perpendicular ao obstáculo determina a força da batida. Abaixo de 6 m/s (21,6 km/h), o toque não causa danos. Acima disso, o impacto pode deformar a frente ou a traseira. O conserto restaura a carroceria. Postes cedem a partir de 12 m/s (43,2 km/h). Para derrubar um painel de cerca, a velocidade perpendicular à cerca precisa atingir 8 m/s (28,8 km/h). Os troncos e pórticos estruturais permanecem de pé. Os trechos derrubados ficam registrados no mundo até a equipe de manutenção consertá-los. Um carro pode cair no rio pela margem ou ao romper a grade de uma ponte urbana. O reboque leva o carro e os ocupantes até uma margem livre após cerca de três segundos. A queda acrescenta 15 pontos percentuais de dano, além da batida.

De moto ou bicicleta, uma batida de frente a partir de 22 km/h derruba quem está em cima, que passa por cima do obstáculo e se levanta sozinho. A partir de 80 km/h, a queda leva ao hospital. A moto fica caída no lugar. Chegue perto a pé para levantá-la e use **F** para subir de novo.

Um carro do trânsito que levou uma batida espera um instante e volta sozinho para a faixa. Um carro estacionado que foi empurrado volta para a vaga quando não há ninguém por perto.

Se o carro bater **acima de 200 km/h** num ângulo de pelo menos 30° em relação à superfície, ele capota. A velocidade, o ângulo e o ponto da batida decidem o movimento: o carro passa por cima ou ao lado do obstáculo, gira, quica e desliza até parar. Carros vazios, motos, bicicletas, postes, placas, grades e árvores jovens são arremessados conforme o peso. Prédios, ônibus, caminhões e troncos antigos ficam no lugar, e o carro volta ou cai para o lado. Na Via Expressa, uma batida forte de frente na grade joga o carro para fora do viaduto. Nas pontes, ele pode cair no rio. Um carro com outro jogador dentro é só empurrado. Os veículos arremessados voltam para o lugar quando não há ninguém por perto ou, no máximo, 45 segundos depois de parar.

Quando o carro para, uma ambulância recolhe os ocupantes e os leva ao hospital em Central. Ela não passa por cima de ninguém. Com a sirene ligada, os carros da frente encostam no meio-fio e voltam para a faixa depois que ela passa. Se a rua estiver fechada, ela desvia, dá ré ou espera. Os carros também contornam os acidentes em vez de ficar parados atrás deles, e abrem caminho para a ambulância de um jogador em atendimento. A internação custa **$1.000 por pessoa** e entra na conta da saída.

### Conta do hospital e da delegacia

Na saída do hospital ou da delegacia aparece uma lista com tudo o que o jogador deve. Nada é descontado antes do **OK**. Fechar a janela também paga. Se o dinheiro não der, o saldo fica negativo e os próximos ganhos abatem a dívida.

| Item | Valor |
| --- | --- |
| Atendimento no hospital | $1.000, ou nada quando outra pessoa causou o ferimento |
| Taxa da delegacia | $150 |
| Fiança por pessoa morta | $1.500 |
| Fiança por policial morto | $3.000 |
| Fiança por assalto | $300 |
| Fiança por agressão | $200, ou $280 se for um policial |
| Fiança por veículo roubado | $500 |
| Fiança por invadir um quarto ocupado | $400 |
| Viatura destruída | $5.000 |
| Outro veículo destruído | valor de revenda do modelo, sem danos |
| Veículo batido | parte do valor igual ao dano causado |
| Poste, placa, cerca ou árvore | $80 a $2.500, conforme o objeto |

Tudo se acumula desde a última conta, mesmo que o jogador escape da polícia. O próprio carro não entra. Um carro roubado, emprestado ou alugado que ele destruir entra pelo valor cheio. Quem sair do jogo antes do OK encontra a conta na volta.

Depois do resgate, o carro volta consertado, com a mesma pintura e as mesmas melhorias, em uma vaga em frente à **Aura Auto**. Se o estacionamento estiver lotado, ele aparece assim que surgir uma vaga. Qualquer jogador, inclusive o antigo dono, pode roubá-lo a qualquer hora. Aproxime-se e pressione **F** quando aparecer **Roubar veículo**. A polícia inicia a perseguição normalmente.

Os cruzamentos urbanos têm esquinas curvas, piso tátil e faixas de pedestres. Há 28 cruzamentos com semáforos. Os carros de trânsito usam os mesmos três ciclos das luzes para frear e retomar o percurso. Passar do limite das placas só dá multa [na frente de uma viatura](#perseguição-policial). As ruas sobem e descem entre quarteirões, com patamares junto a cruzamentos e garagens. A calçada passa por trás das 12 vagas das lojas. Na subida, o túnel tem calçadas internas e termina antes da rua transversal.

As avenidas sob os anéis I e II têm canteiros de 3,6 m de largura e aberturas nos cruzamentos. A placa azul indica por onde passar. Carros e motos podem subir nos canteiros de 25 cm e atravessá-los entre os pilares. As bases dos pilares continuam sólidas. Os veículos no elevado passam por cima sem colisão. Ao restaurar um jogo anterior, o simulador procura uma posição livre próxima se um veículo estiver dentro de uma nova base.

O céu, o sol e a luz ambiente acompanham a hora e as nuvens. À noite, os postes próximos iluminam veículos, pessoas e fachadas. Em aparelhos com suporte a HDR no WebGL 2, a opção **Brilho das luzes** controla o halo de faróis, vitrines e janelas independentemente de **Reflexos**.

Com a qualidade Alta, Ultra ou Automática, a pintura, o cromado e os vidros compartilham uma captura do entorno que se atualiza por partes durante o trajeto. O rio reflete a cena perto da margem. Com **Reflexos** e **Asfalto molhado** ligados, a câmera de reflexão do asfalto acompanha a inclinação local, inclusive nas rampas e nos elevados. A nitidez varia entre as poças e o restante da pista. A qualidade Automática reduz os efeitos mais caros quando a escala cai abaixo de 80%. Os efeitos visuais não alteram a aderência.

O asfalto é cinza e fosco, como o de uma rua já usada. Em alguns quarteirões há um trecho recapeado, um pouco mais escuro e sem remendos. Se uma foto de textura demorar ou falhar, a rua e o gramado usam a cor média dela e o jogo tenta baixá-la de novo.

Tijolo, concreto, reboco, calçadas e telhados têm relevo a partir de fotos CC0 da ambientCG, as mesmas do House Planner. São 1,5 MB a mais, baixados em segundo plano. A qualidade Baixa mantém as superfícies lisas. O mesmo acontece se alguma foto não carregar.

As janelas dos prédios e das casas mostram cômodos com profundidade: parede do fundo, móveis, luminária, persianas e cortinas. À noite, só parte deles está acesa. As vitrines das lojas mostram a sala real de cada uma. O jogo só prepara a imagem de uma loja quando você chega perto, de frente para ela. Na qualidade Baixa, a vitrine mostra só as cores da sala. De longe, as janelas voltam a ser desenhadas, para manter o jogo leve. As paredes têm escorridos de chuva e sujeira perto do chão, e o tom varia de um prédio para outro. Nas ruas da cidade há remendos, rachaduras, marcas de pneu, óleo, pintura gasta, bueiros e bocas de lobo. Tudo é só visual e não muda a aderência. A qualidade Baixa mantém janelas e ruas simples.

Os personagens usam corpos, cabelos e animações de caminhada CC0 da Quaternius, com roupas modeladas sobre os mesmos corpos. O arquivo tem 9,6 MB e é baixado na primeira visita, durante a barra de progresso. Em uma conexão lenta, a cidade abre antes, com os personagens simples. Quem está a mais de uns 25 m usa uma versão mais leve. Na qualidade Baixa, a textura dos personagens tem metade da resolução. As fontes e o comando para gerar o arquivo estão em `page/game/hydratation-city/models/CREDITS.md`.

As formas dos veículos usam a base procedural do Mercer Street. A dinâmica, as rodas, as dianteiras e o táxi adaptam o código local de Tokyo Stroll. O táxi ganhou a identidade da Maré e o interior para a câmera do motorista. Os modelos distantes e os bancos do restaurante vêm do kit Sculta. Execute `python3 -B scripts/build_hydratation_kit.py` para regenerá-lo.

## Dados e escopo

O progresso solo fica no IndexedDB HydratationCityDB e as preferências em vc.hydratationCity.prefs.v1. Os replays salvos ficam em HydratationCityReplaysDB. O utilitário de backup inclui os três. A gravação dos últimos minutos fica em HydratationCityRecorderDB e não entra no backup. Cada origem, inclusive cada porta, tem dados próprios. A chave do multiplayer fica em HydratationCityIdentityDB e tem exportação criptografada separada em Salas. Importar troca a chave atual. Guarde antes uma cópia e a senha.

O mundo mede 10 × 10 km. A malha central ocupa 3,2 × 3,2 km. O detalhe concentra-se na avenida inicial, no restaurante e na orla. Há 2.548 edifícios e casas na malha urbana. Uma amostragem de 10 m encontrou cerca de 96,6 km² de solo sem bloqueio estático para pedestres, incluindo grandes áreas rurais esparsas. A medição exclui a água fora das pontes e testa colisões com raio de 32 cm. Ela não garante conectividade nem mede a área de interiores.

A simulação de trânsito, as missões secundárias, os imóveis, o sistema de procurado e o interior dos veículos são iniciais. Algumas peças de mobiliário são visuais. Os interiores de visita são carregados ao entrar. A ação de comer fica na casa do jogador. O streaming por célula cobre parte dos objetos, enquanto a geometria principal é carregada na abertura.

## Verificação

Com Node, Playwright e o canal Chrome disponíveis, use os comandos abaixo. Os testes de navegador usam perfis descartáveis. O teste de LAN requer o serviço externo em 8787.

```sh
node scripts/tests/hydratation-city/upkeep.mjs
node scripts/tests/hydratation-city/upkeep-ui.mjs
node scripts/tests/hydratation-city/drone.mjs
node scripts/tests/hydratation-city/drone-ui.mjs
node scripts/tests/hydratation-city/tickets.mjs
node scripts/tests/hydratation-city/airfields-ui.mjs
node scripts/tests/hydratation-city/districts.mjs
node scripts/tests/hydratation-city/houses.mjs
node scripts/tests/hydratation-city/at-home.mjs
node scripts/tests/hydratation-city/at-home-ui.mjs
node scripts/tests/hydratation-city/building-visits.mjs
node scripts/tests/hydratation-city/city-life-ui.mjs
node scripts/tests/hydratation-city/furniture.mjs
node scripts/tests/hydratation-city/furniture-ui.mjs
node scripts/tests/hydratation-city/room-doors.mjs
node scripts/tests/hydratation-city/linked-blocks.mjs
node scripts/tests/hydratation-city/hotel.mjs
node scripts/tests/hydratation-city/guests.mjs
node scripts/tests/hydratation-city/hotel-ui.mjs
node scripts/tests/hydratation-city/villas.mjs
node scripts/tests/hydratation-city/beach.mjs
node scripts/tests/hydratation-city/beach-ui.mjs
node scripts/tests/hydratation-city/yard-pools.mjs
node scripts/tests/hydratation-city/yard-pools-ui.mjs
node scripts/tests/hydratation-city/manors.mjs
node scripts/tests/hydratation-city/manors-ui.mjs
node scripts/tests/hydratation-city/pool.mjs
node scripts/tests/hydratation-city/leisure.mjs
node scripts/tests/hydratation-city/leisure-ui.mjs
node scripts/tests/hydratation-city/estate.mjs
node scripts/tests/hydratation-city/invest.mjs
node scripts/tests/hydratation-city/invest-ui.mjs
node scripts/tests/hydratation-city/estate-ui.mjs
node scripts/tests/hydratation-city/car-market.mjs
node scripts/tests/hydratation-city/car-market-ui.mjs
node scripts/tests/hydratation-city/car-info-ui.mjs
node scripts/tests/hydratation-city/place-info-ui.mjs
node scripts/tests/hydratation-city/car-services.mjs
node scripts/tests/hydratation-city/car-services-ui.mjs
node scripts/tests/hydratation-city/trailers.mjs
node scripts/tests/hydratation-city/trailers-ui.mjs
node scripts/tests/hydratation-city/radio-ui.mjs
node scripts/tests/hydratation-city/waiting.mjs
node scripts/tests/hydratation-city/waiting-ui.mjs
node scripts/tests/hydratation-city/standalone.mjs
node scripts/tests/hydratation-city/core.mjs
node scripts/tests/hydratation-city/contacts.mjs
node scripts/tests/hydratation-city/passenger.mjs
node scripts/tests/hydratation-city/impacts.mjs
node scripts/tests/hydratation-city/hospital.mjs
node scripts/tests/hydratation-city/billing.mjs
node scripts/tests/hydratation-city/billing-ui.mjs
node scripts/tests/hydratation-city/expansions.mjs
node scripts/tests/hydratation-city/expansions-ui.mjs
node scripts/tests/hydratation-city/crash-ui.mjs
node scripts/tests/hydratation-city/replay.mjs
node scripts/tests/hydratation-city/replay-ui.mjs
node scripts/tests/hydratation-city/replay-noa-ui.mjs
node scripts/tests/hydratation-city/river.mjs
node scripts/tests/hydratation-city/dealer.mjs
node scripts/tests/hydratation-city/barber.mjs
node scripts/tests/hydratation-city/barber-ui.mjs
node scripts/tests/hydratation-city/character.mjs
node scripts/tests/hydratation-city/character-ui.mjs
node scripts/tests/hydratation-city/clothing.mjs
node scripts/tests/hydratation-city/elevators.mjs
node scripts/tests/hydratation-city/elevators-ui.mjs
node scripts/tests/hydratation-city/tutor.mjs
node scripts/tests/hydratation-city/tutor-ui.mjs
node scripts/tests/hydratation-city/welcome-ui.mjs
node scripts/tests/hydratation-city/plazas.mjs
node scripts/tests/hydratation-city/clothing-ui.mjs
node scripts/tests/hydratation-city/partner.mjs
node scripts/tests/hydratation-city/outfits-ui.mjs
HC_SERVER=http://127.0.0.1:18787 node scripts/tests/hydratation-city/room-clothes-ui.mjs
node scripts/tests/hydratation-city/handling.mjs
node scripts/tests/hydratation-city/electric.mjs
node scripts/tests/hydratation-city/electric-ui.mjs
node scripts/tests/hydratation-city/police.mjs
node scripts/tests/hydratation-city/precinct.mjs
node scripts/tests/hydratation-city/manhunt.mjs
node scripts/tests/hydratation-city/roofs.mjs
node scripts/tests/hydratation-city/roofs-ui.mjs
node scripts/tests/hydratation-city/custody.mjs
node scripts/tests/hydratation-city/way-out.mjs
node scripts/tests/hydratation-city/way-out-ui.mjs
node scripts/tests/hydratation-city/street-names.mjs
node scripts/tests/hydratation-city/street-names-ui.mjs
node scripts/tests/hydratation-city/lake.mjs
node scripts/tests/hydratation-city/lake-ui.mjs
node scripts/tests/hydratation-city/seafront.mjs
node scripts/tests/hydratation-city/seafront-ui.mjs
node scripts/tests/hydratation-city/pier.mjs
node scripts/tests/hydratation-city/pier-ui.mjs
node scripts/tests/hydratation-city/expressway.mjs
node scripts/tests/hydratation-city/expressway-ui.mjs
node scripts/tests/hydratation-city/ring-traffic.mjs
node scripts/tests/hydratation-city/loading.mjs
node scripts/tests/hydratation-city/device.mjs
node scripts/tests/hydratation-city/gunfire.mjs
node scripts/tests/hydratation-city/aftermath.mjs
node scripts/tests/hydratation-city/aftermath-ui.mjs
node scripts/tests/hydratation-city/arrest-ui.mjs
node scripts/tests/hydratation-city/loading-ui.mjs
node scripts/tests/hydratation-city/roads.mjs
node scripts/tests/hydratation-city/relief.mjs
node scripts/tests/hydratation-city/access-map.mjs
node scripts/tests/hydratation-city/regional.mjs
node scripts/tests/hydratation-city/medians.mjs
node scripts/tests/hydratation-city/free-roam.mjs
node scripts/tests/hydratation-city/passenger-ui.mjs
node scripts/tests/hydratation-city/browser.mjs
node scripts/tests/hydratation-city/backup.mjs
node scripts/tests/hydratation-city/graphics.mjs
node scripts/tests/hydratation-city/gauge.mjs
node scripts/tests/hydratation-city/gauge-ui.mjs
node scripts/tests/hydratation-city/lighting.mjs
W=1600 H=943 node scripts/tests/hydratation-city/scenes.cjs
node scripts/tests/hydratation-city/lan.mjs
```

VC_URL muda a base HTTP do site. HC_SERVER muda o endereço do servidor de salas. HC_SHOTS define a pasta de capturas. O teste scenes verifica a posição da câmera e da cabine em quatro carrocerias e faz capturas sem interface no Ultra. Para comparar a visão interna, passe os nomes cockpit, sport, suv, taxi, passenger, window, rear, night, instruments e low. O último usa a qualidade Baixa. O teste browser faz a entrega por teclado com a interface normal. O teste de vias cobre seis voltas, 48 travessias, 20 subidas e 20 descidas na simulação. Houve testes em Chrome com toque emulado e com clientes de rede no mesmo host. Ainda falta medir em aparelhos móveis e computadores menos potentes.
