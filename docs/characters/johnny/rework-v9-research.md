# Spin Arsenal — pesquisa e diagnóstico

Base local: `16d7df2`, gameplay 8.1. A experiência relatada pelo jogador é tratada como problema de design a reproduzir, e não refutada pelas vitórias dos BOTs.

## Diagnóstico inicial executado

`scripts/diagnose-johnny9.ts` executou 144 cenários de 300 ticks: oito políticas de pressão de Goku × nove respostas solicitadas × duas orientações. Inputs passam pelo buffer real; vida, colisões, stun e dano não são impostos. Posições e barra são condições iniciais controladas. O oponente tenta atacar, aproximar e pressionar quando pode agir. O chá solta a direção durante a ingestão; manter a direção cancela legitimamente a postura.

| Pressão | Solicitações | Respostas executadas | Hitstun, quadros agregados | Blockstun, quadros agregados |
|---|---:|---:|---:|---:|
| Kamehameha leve | 72 | 36 | 720 | 464 |
| Kamehameha médio | 72 | 40 | 1.544 | 1.016 |
| Kamehameha pesado | 72 | 24 | 2.194 | 1.152 |
| Kamehameha pesado no canto | 72 | 32 | 2.138 | 924 |
| Teletransporte/corpo a corpo | 72 | 14 | 1.265 | 444 |

[Traços completos da referência](evidence/rework-v9/pressure-baseline.json). Solicitação não executada não significa automaticamente bug: há entradas durante stun, recuperação, sem munição e fora da janela. As mesmas políticas serão repetidas. O teste de ki/aéreo não causou dano nesta política/distância; isso é uma limitação desse cenário, não prova de invulnerabilidade a esses ataques.

### Constatações no código

- A defesa espacial 8.1 oculta um fragmento estreito do corpo; a porção restante continua exposta. O golpe demora 12/12/12 declarados e o novo tiro remoto só aparece no tick 16.
- `absorbJohnnyProjectile` exclui explicitamente beams, Supers e ondas grandes. A prioridade da unha pesada só disputa a lista permitida de projéteis leves. Logo, não existe disputa real da unha com Kamehameha.
- O beam de Goku usa volume persistente e pulsos de dano reais. Seus três níveis têm preparação 13/19/25, atividade 12/25/40 e recuperação 18/24/32 no JSON local. Não se deve resolver sua defesa apagando apenas um efeito visual.
- Inputs são registrados durante stun e têm validade de oito ticks; o motor não permite ação durante hitstun/blockstun. Será testada a aceitação na primeira oportunidade, sem criar combo breaker.
- O chá é vulnerável e a cobertura já lançada tem relógio próprio. O rework deve melhorar o tipo de cobertura e a escolha, preservando interrupções.

## Referências consultadas e aplicação

As linhas abaixo são princípios de design, não autorização para copiar assets ou números de outro jogo. Não se presume que patches de jogos diferentes compartilhem frame data.

| Referência verificável | Observação e aplicação ao M.S.F.D. |
|---|---|
| [Asuka, página oficial](https://www.guiltygear.com/ggst/en/character/ask/) e [mecânicas/feitiços](https://guiltygear.wiki.gg/wiki/Howling_Metron) | Ferramentas e recursos têm funções distintas. Separar munição, preparação e ameaça persistente, sem cartas aleatórias ou um menu de feitiços. |
| [Nine, dados indexados de Central Fiction](https://mail.dustloop.com/w/BBCF/Nine_the_Phantom) | Slots e magias permitem preparar outra ameaça durante pressão estabelecida. Aplicar ao arsenal, sem copiar seus teletransportes de mobilidade ou vinte combinações de mana. |
| [Nu-13](https://blazblue.wiki/index.php?title=%CE%9D-No.13-) e [Lambda-11](https://blazblue.wiki/wiki/Lambda-11) | Ataques de lâminas remotas em diferentes ângulos inspiram origens espaciais físicas e legíveis, sem lâminas copiadas. |
| [Hilda, manual oficial](https://www.blazblue.jp/tag/manual-switch/en/character/uni.html) e [comandos](https://inbirth.wiki.gg/wiki/Interference) | Colunas, ameaças distantes e alteração de direção após preparação inspiram Mortar/Vertical Mine. Não copiar a mobilidade aérea. |
| [Peacock, notas da equipe](https://store.steampowered.com/news/posts/?appgroupname=Skullgirls&appids=245170&enddate=1713310106&feed=steam_community_announcements) e [guia oficial](https://skullgirls.com/guides/Skullgirls_CharacterGuide_EN_ARCADE.pdf) | Ameaças simultâneas têm limites e regras de interrupção. Preparações podem persistir, sem gerar ataques novos automaticamente enquanto o dono sofre combo. |
| [Cable, guia técnico](https://gamefaqs.gamespot.com/arcade/562932-marvel-vs-capcom-2/faqs/7935) | Punição distante e cobertura antiaérea. Aplicar precisão e mira fixa; não copiar AHVB nem criar beam de Goku recolorido. |
| [Doctor Strange, guia oficial Capcom](https://static.capcom.com/umvc3/manuals/04A_Doctor_Strange.pdf) | Pontos preparados alteram projéteis. Referência direta para infusão, reencaminhamento e interação de bolas, mantendo uma mesma entidade paga. |
| [Dormammu, guia de movimentos](https://gamefaqs.gamespot.com/ps3/637240-ultimate-marvel-vs-capcom-3/faqs/63785) | Carpet e cargas separam terreno de disparo frontal. Adaptar como minas e artilharia, sem manter hitbox automática indefinida. |
| [JP, análise de contrajogo](https://mobalytics.gg/blog/street-fighter-6/how-to-beat-jp/) e [guia em vídeo](https://www.youtube.com/watch?v=M4hvZZ6rh4E) | Saída preparada, finta e defesa reativa são decisões diferentes. Shell terá proteção geométrica curta e retaliação manual, sem copiar Amnesia nem garantir golpe. Vídeo localizado; não se afirma revisão integral. |
| [Quan Chi, lista de MK1](https://www.mksecrets.net/games/mortal-kombat-1/moves/quan-chi/) | Portais e ameaças dimensionais como vocabulário de preparação. Não transportar fatalidades ou capturas para o combate normal. |
| [Erron Black, comandos MK11](https://www.kamidogu.com/mortal-kombat-11/erron-black/) | Munição e saída voluntária da postura; preservar o chá gradual, sem recarga passiva. |
| [Happy Chaos, notas oficiais 2.00](https://www.guiltygear.com/ggst/en/news/post-2851/) e [mecânicas](https://guiltygear.wiki.gg/wiki/Steady_Aim) | Há diferenças entre documentação antiga de recarga parcial e o patch 2.00, que passa a recarregar seis. Johnny conserva sua própria recarga manual solicitada; não importar informação antiga como valor atual ou auto-aim garantido. |
| [Venom, guia oficial em vídeo](https://www.youtube.com/watch?v=uiBlTvrHvRg) e [estratégia de interação](https://mail.dustloop.com/w/GGACR/Venom/Strategy) | Referência prioritária de Gyro: colocação, velocidade, trajetória e contato entre ferramentas. Inspeção visual de trechos e legenda automática do guia oficial: 0:22–1:03 formação/ângulo, 1:32–2:04 atraso com custo, 2:38–3:32 lançamento e nova interação. Não gerar quatro bolas: Gyro continua com duas. |
| [Rachel, manual de BlazBlue](https://epix.xbox.com/shaXam/0201/d3/70/d370b24e-8bfd-4f57-8812-b18aba4f315d.PDF?v=1) | Silpheed/Tiny Lobelia orientam a ideia de manipular uma ameaça existente. Gyro deve alterar o estado físico de sua bola, sem um vento automático que lê o rival. |
| [Zato, estratégia](https://mail.dustloop.com/w/GGST/Zato-1/Strategy) | Cobrir a recuperação de uma entidade com a outra. Ordens explícitas independentes; não importar negative edge obrigatório ou parceiro permanente. |

As páginas Dustloop/JoJoWiki que falharam na abertura direta foram consultadas apenas pelo conteúdo indexado retornado pela busca; esse limite não é tratado como leitura integral de cada frame table. A pesquisa complementar de Bridget, I-No, Carl/Nirvana, assistências e outros zoners continua registrada como pendência, sem fingir que vídeos não observados foram assistidos.

## Fidelidade e procedência

[VIZ](https://www.viz.com/jojo-s-bizarre-adventure) confirma a publicação oficial. As descrições secundárias de [Tusk](https://jojowiki.com/Tusk) e [Steel Ball](https://jojowiki.com/Steel_Ball), e o [manual oficial de All-Star Battle](https://static.jojowiki.com/images/6/6f/latest/20210515102916/All-Star_Battle_US_Instruction_Manual.pdf), distinguem unhas giratórias, buracos de ACT2, ocultação parcial de ACT3, Spin muscular e montaria. As [notas oficiais de ASBR](https://media-center.bandainamcoent.eu/games/jojo/patch-notes/JOJOASBR-UpdatePatchVersion1-6v2.pdf) também documentam o limite de hitbox de Steel Ball no retorno após recoil. A lista de [Spin em YBA](https://your-bizarre-adventure.fandom.com/wiki/Spin) é adaptação de um jogo de fãs, não evidência canônica.

Dead Eye, Mortar, Cannon, Minefield, Shell, Omnidirectional Execution, Safe Haven e Master's Gambit são coreografias/sistemas originais para este motor. Colunas de Spin, orçamento de disputa de beam e interferência defensiva não são apresentados como técnicas literais demonstradas no mangá. Não foram importados sprites ou arquivos dessas referências.
