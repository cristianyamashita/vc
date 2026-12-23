# Aurélia

Jogo de estratégia por turnos para uma pessoa e quatro civilizações controladas pela IA. Cada turno corresponde a uma estação. Depois de um ciclo de quatro estações, o conselho escolhe uma política para a próxima geração. As decisões dos outros líderes são calculadas no navegador e fazem parte da partida salva.

## Executar

A partir da raiz do repositório, sirva a pasta `page` por HTTP.

```sh
python3 -m http.server 8779 --bind 127.0.0.1 --directory page
```

Abra [Aurélia](http://127.0.0.1:8779/game/aurelia/index.html) em um navegador com WebGL 2. O primeiro acesso precisa carregar o Three.js 0.164.1 do jsDelivr. A página também integra o catálogo do desktop do projeto.

## Primeira partida

A primeira meta é construir uma segunda casa. Clique em **Casa**, escolha um dos sinais de **+** e use a outra ação para construir uma serraria ou coletar madeira. **Encerrar turno** aplica a produção e o consumo de recursos.

- **G** mostra recursos e melhorias disponíveis. **L** abre a lista de construções.
- **M** abre o mapa do vale. **T** abre as pesquisas e os requisitos da próxima era.
- **I** abre o império. Selecione uma região no mapa para ver seus moradores, sua produção e suas construções.
- **V** abre a diplomacia. Os retratos dos líderes em jogo levam às embaixadas.
- **C** alterna o modo de fotografia. **?** abre a ajuda com todos os controles.
- A seção **Crônica** acompanha as metas, os caminhos de vitória e o histórico da cidade.

## As quatro cortes

| Civilização | Líder | Procura | Oferece | Estratégia |
| --- | --- | --- | --- | --- |
| Solara | Nala | Madeira | Ouro | Desenvolve mercados e negocia com outras cortes. |
| Verdânia | Edrik | Minério | Madeira | Expande o território e prioriza fortificações. |
| Ferralta | Maura | Alimentos | Minério | Mantém tropas de reserva e arrisca ataques mais cedo. |
| Astris | Ren | Ouro | Água | Investe em bibliotecas e acelera a pesquisa. |

Na primeira partida, abra **Embaixadas → Solara**. Reserve madeira em troca de ouro e envie um presente. A confiança passará de 40 e você poderá firmar uma aliança. As rotas reservam quatro cargas de cada lado. Cada entrega acrescenta um ouro extra para cada parceiro. Use **Seguir caravana** para percorrer o trajeto.

Em **Mundo**, acompanhe tratados e exércitos estrangeiros. É possível mediar a paz por 10 de ouro quando os dois lados têm confiança não negativa em Aurélia e estão em paz com ela. Aliados podem pedir sua participação numa guerra. A entrada exige confirmação. Você decide se deseja enviar tropas.

## Cidades e conquistas

Em **Império → Fundar cidade**, escolha um prado livre na sua fronteira ou no seu território, a pelo menos três casas de qualquer sede. A fundação gasta uma ação, 10 de madeira, 4 de comida, 4 de minério e 8 de ouro. A nova cidade ocupa o local e até dois terrenos vizinhos livres. São necessários dois moradores por cidade, contando a nova. No mapa inicial é possível fundar uma segunda cidade no turno 2, se você reservar os recursos do primeiro turno.

Cada terreno pertence à sede mais próxima do seu império. Empates favorecem a capital e depois a sede mais antiga. A distribuição dos moradores considera a capacidade das casas em cada região. Em **Império**, as coroas indicam as capitais e os ícones de casa marcam as demais cidades. Para visitar uma construção específica, selecione a cidade, abra **Construções** e clique na linha correspondente.

1. Em **Diplomacia**, escolha o líder e confirme **Declarar guerra**. Uma aliança deve ser encerrada antes, respeitando a trégua.
2. Abra **Exército**. Use o mapa ou a lista de alvos. A prévia mostra a força atual, os moradores, os terrenos e as construções que estão em disputa. A guarnição pode mudar antes da chegada.
3. Escolha o contingente e clique em **Enviar tropas**. O exército parte da cidade mais próxima. As tropas em marcha deixam de defender o império. A fortificação dá mais 4 de defesa às suas cidades durante os três turnos seguintes.
4. A batalha acontece na chegada. O defensor vence empates. Uma cidade usa toda a guarnição e soma 3 na capital ou 1 em outra cidade. Cada terreno vizinho sob o controle do atacante dá 2 de apoio ao cerco, até 6. Uma fronteira comum usa metade da guarnição arredondada para cima e recebe 1 extra em floresta.
5. Use **Notícias → Rever batalha** para ver a reconstituição. Quando uma cidade cai, a bandeira muda e a torre preserva a arquitetura de quem a fundou.

A captura de uma fronteira comum destrói as construções naquele terreno. O núcleo inicial do mapa só muda de dono com a tomada de uma cidade. **Vencer um cerco incorpora a região inteira**, com seus moradores, terrenos, construções e melhorias. A produção local entra no balanço do próximo turno. O vencedor pode receber até 16 de ouro e 8 de minério. As pesquisas continuam pertencendo a cada civilização.

Se a capital cair, a cidade restante mais populosa se torna a nova sede. As rotas comerciais passam por ela. Um exército cuja cidade de origem foi tomada volta à guarnição sobrevivente. A guerra pode continuar e cidades podem ser reconquistadas.

Perder a última cidade elimina a civilização, inclusive quando o derrotado é o jogador. Suas tropas se dispersam, os tratados acabam, as cargas ainda não entregues voltam aos parceiros e exércitos a caminho de alvos conquistados retornam. A lista de civilizações eliminadas aparece em **Império → Todas as cidades**. Em caso de derrota, é possível consultar o mapa, rever batalhas e começar outra partida.

## Vitória e salvamento

A **Coroa do vale** é concedida ao último império em jogo em qualquer era. Na Era Elétrica também é possível vencer por ciência, comércio, população ou diplomacia. A **Liga das nações** requer paz e três alianças com três rotas ativas. Se restarem menos de três rivais, firme alianças e rotas com todos os sobreviventes. Depois de vencer, você pode continuar construindo.

A partida é salva em `vc.aurelia.game.v1` e as preferências em `vc.aurelia.prefs.v1`. Partidas anteriores à diplomacia recebem as quatro cortes em terras livres e mantêm todos os terrenos do jogador. Vitórias e tributos anteriores permanecem registrados. Cercos anteriores à atualização mantêm as fronteiras da época. A migração é gravada após a primeira ação aceita. A origem do navegador inclui o endereço e a porta do servidor. Para trocar de navegador ou de origem, use o [backup da coleção](../../utils/backup.html).

## Testes

A partir da raiz do repositório, `node scripts/tests/aurelia.mjs` executa os testes de regras, idiomas, integridade dos dados e partidas completas em quatro mapas. `node scripts/tests/aurelia-diplomacy.mjs` cobre a migração de partidas, os tratados, as campanhas e a simulação autônoma. Use `node scripts/tests/aurelia-empire.mjs` para verificar fundações, conquistas, mudanças de capital, reconquistas, eliminações, devolução de cargas e compatibilidade dos salvamentos. Com Playwright instalado, Chrome disponível e o servidor em execução, os comandos abaixo também verificam os cinco caminhos de vitória e a interface diplomática.

```sh
VC_URL=http://127.0.0.1:8779 node scripts/tests/aurelia.mjs --browser --all-wins
VC_URL=http://127.0.0.1:8779 node scripts/tests/aurelia-diplomacy.mjs --browser
VC_URL=http://127.0.0.1:8779 node scripts/tests/aurelia-empire.mjs --browser
```

Se o Playwright estiver fora do projeto, indique a pasta `node_modules` correspondente na variável `NODE_PATH`. Os testes usam perfis isolados do Chrome.

Os [créditos de arte e som](art/CREDITS.md) registram as ilustrações, as gravações e as versões de áudio para o navegador.
