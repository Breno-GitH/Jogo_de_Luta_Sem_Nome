# Budokai e Cairo: intervenções ambientais

Etapa de 30/11/2026, branch `arenas-pr19`. O sistema existente de combate, os nove lutadores e as outras sete arenas permanecem preservados. As intervenções pertencem ao cenário: não criam competidores adicionais nem barras de HP.

## Como jogar

No Budokai Caótico, Tenshinhan, Chiaotzu, Jackie Chun, Nam, Yamcha e Piccolo Jr. alternam entradas, preparação, técnica, recuperação e saída. O aviso antecede o contato. A plateia e o apresentador reagem. Não há buraco ou destruição do templo sobreposta ao fundo.

No Cairo, o combate começa na rua escolhida pelo usuário (anexo 7). Próximo à borda esquerda/direita, segure **baixo + interação** (padrão **S + T**) para percorrer o caminho indicado. Mansão, rua e viaduto possuem ligação visual e movimento da câmera. A passagem conserva HP, barras, placar, round e relógio. Os controles voltam na chegada.

- Mansão: Pet Shop com Horus, Iggy/The Fool e Cream; Polnareff/Silver Chariot participam da reação a Cream.
- Rua e viaduto: Kakyoin/Hierophant Green e Joseph; Jotaro/Star Platinum é raro no viaduto.
- Os temas são homenagens a momentos diferentes de Stardust Crusaders, não uma afirmação de simultaneidade canônica.

Horus tem seis braços, crista craniana, bico longo e corpo segmentado. Cream usa a pose enviada pelo usuário, com braços abertos e o próprio corpo sendo engolido. Ele avança por uma rota limitada e recua ou sobe para sair; sua esfera apaga objetos atingidos sem morte instantânea. Não há sprite de Vanilla Ice nessa intervenção.

## Técnicas e balanceamento

- Kikōhō: preparação elevada, mãos características e impacto quadrangular avisado.
- Telecinese: interferência breve com saída por alternância de comandos.
- Thunder Shock Surprise: eletricidade sai das mãos de Jackie Chun, com contato ao longo da descarga.
- Nam: salto alto, sombra/aviso, mergulho de braços cruzados e pouso.
- Wolf Fang Fist: avanço curto de Yamcha, golpe e retirada.
- Piccolo Jr.: preparação mais longa, evento raro e impacto amplo.
- Horus: estacas formadas junto ao Stand, voo rasante e congelamento breve.
- Cream: aviso do percurso, contato circular, apagamento localizado e saída definida.
- Emerald Splash: esmeraldas facetadas; a rede tem duas linhas, qualquer jogador pode acionar qualquer linha, com espaço para fugir ou saltar.

Cada ataque pode atingir cada lutador apenas uma vez. Defesa e invulnerabilidade são respeitadas; vítimas já presas em combo não recebem outro ataque ambiental. Os danos ambientais são não letais. Imobilizações expiram e podem ser rompidas alternando golpes/pulo; não modificam os atributos do personagem. O alvo não é escolhido por HP.

As intervenções normais ficam separadas por preparação e cooldown; as raras têm intervalo próprio maior. No treino há seleção de frequência. O modo Clássico mantém cameos sem dano, aprisionamento ou destruição. Não há dois grandes ataques ambientais simultâneos.

O acidente urbano foi adaptado à fachada aprovada: o táxi atinge um poste existente na cena. Não aparece um toldo verde colado no prédio. Postes, bueiro e torre de água têm origem visível e estado persistente por região. Rotas essenciais continuam acessíveis após destruição.

## Efeitos e integração

Energia, raios, gelo, esmeraldas, filamentos, areia, vazio, poeira, rastros e auras de viagem/ressurreição são desenhados por código. Sprites representam personagens, Stands, objetos materiais, Esferas do Dragão e Shenlong. Os atlas experimentais de efeitos não são carregados.

`arena-assists.ts` concentra definições, fases, volumes, contatos, condições, frequência e cooldowns. `cairo-areas.ts` conserva regiões, viagens e objetos. Os estados integram snapshots e a versão do motor. Os relógios ambientais reutilizam a paralisação de tempo existente de DIO, incluindo NPCs, projéteis e partículas; não existe outro Time Stop.

A primeira derrota de round continua enviando ambos ao Caminho da Serpente. A cena integra Tenshinhan ou Piccolo à explosão. Se o primeiro perdedor empatar 1–1, a cena na Terra mostra o pedido, Shenlong e a ressurreição para o round decisivo. Uma vitória 2–0 termina no Outro Mundo. O evento não dispara em treino/Clássico e não muda os golpes dos lutadores.

## Referências e arte

Referências visuais prioritárias: imagens do anime/mangá fornecidas pelo usuário; [palcos oficiais de All-Star Battle R](https://jojoasbr.bn-ent.net/stage/) e [personagens oficiais](https://jojoasbr.bn-ent.net/character/). Os modelos de [Hierophant Green](https://jojowiki.com/File:HierophantGreenClean-MS.png), [Silver Chariot](https://jojowiki.com/File:SilverChariotClean-MS.png) e a [apresentação de Iggy/The Fool](https://gnn.gamer.com.tw/detail.php?sn=105483) foram exibidos e comparados. Não foram usados modelos de Requiem ou da OVA.

Dragon Ball: [torneios](https://en.dragon-ball-official.com/news/01_833.html), [Jackie Chun](https://en.dragon-ball-official.com/news/01_1504.html), [Nam](https://en.dragon-ball-official.com/news/01_390.html), [Chiaotzu](https://en.dragon-ball-official.com/news/01_2088.html), [Tenshinhan](https://en.dragon-ball-official.com/news/01_142.html) e [Yamcha](https://en.dragon-ball-official.com/news/01_302.html).

As técnicas têm referência nas obras; frequência, dano neutro, condições de transição e ressurreição ligada ao placar são adaptações de gameplay do M.S.F.D. Os fundos e sprites foram redesenhados para o jogo em pixel art. O manifesto `intervencoes-artes.json` registra os arquivos finais e suas origens; os originais nativos foram preservados.

## Validação

Os testes exercitam entrada/aviso/ataque/saída de todas as intervenções, dano único, guarda/esquiva, saída da temas, Classic, Time Stop, snapshots, transições, preservação de recursos e destruição. Dois clientes Socket.IO reais comparam hashes de cada ataque e rota; a sequência de rounds também testa desconexão/retomada e revanche.

O navegador verifica 16 intervenções, o menu normal, as três áreas do Cairo, 27 combinações de Super no Cairo, 18 no Budokai/Serpente, ring-out, Shenlong e devolução dos controles. Capturas e vídeos reais estão em `evidencias/intervencoes-budokai-cairo` e `evidencias/budokai-outro-mundo`.

O registro final de entrega informa o código publicado, contagem dos testes, build, comparação dos arquivos nos dois aliases do Apache e verificação do backend. A medição de renderização é sintética, não uma garantia de FPS em qualquer computador. O teste de rede usa duas instâncias locais; não foi realizada uma sessão em dois computadores físicos nesta etapa.
