# Johnny Joestar & Gyro Zeppeli

Branch: `codex/johnny-gyro-dupla-v1`. A base recente de `main` e os personagens/arenas anteriores foram preservados. Alterações disponíveis no PR #25.

## Combate e movimento

Um único lutador, uma barra de vida, Johnny como corpo controlado e Gyro como parceiro permanente na simulação. Seleção, Arcade, VS BOT, Training e LAN usam o mesmo registro `johnny`.

Johnny avança e recua pelos braços. W produz um impulso curto, abaixo de 55 px; não há superpulo. [A referência de movimento escolhida pelo usuário](https://www.youtube.com/watch?v=XOdC5G4B-fc) orientou a postura, sem extrair sprites. As pernas permanecem passivas nas poses novas.

Nove normais, dez unhas e nove especiais: Nail Bullet, Nail Barrage, Golden Rectangle Drill, Tracking Hole, Wormhole Travel, Spatial Crossfire, chá, Slow Dancer e Golden Spin Tandem. Sem unhas, os golpes físicos continuam disponíveis. Chá repõe quatro unhas e até 4% de vida apenas na ingestão, com recarga de 18 s e teto de cura de 12% por round.

Gyro usa exatamente duas Steel Balls físicas, com preparação, ida, ricochete limitado, retorno e recuperação. Mãos e holsters dos sprites ficam vazios; a simulação controla as esferas visíveis. O retorno não causa dano. Portais respeitam trajetórias livres, piso, corpos e recarga. Tracking Hole exige contato real com o chão, avisa antes de atingir e expira.

## Slow Dancer

`↓↓K` custa 20 de Spin e exige acesso firme pela borda. O cavalo entra, Johnny monta e passa a ter movimento, colisões e nove normais próprios por 300 ticks ativos. Recarga de 900 ticks desde a chamada. O mesmo comando desmonta sem cobrar novamente. Chá e portais exigem desmontar; tiros elevados e investida permanecem disponíveis. W conserva o impulso curto.

O segundo contato não bloqueado do mesmo combo provoca queda sem apagar dano, stun ou knockback. Slow Dancer avisa por dez ticks e foge, podendo atingir fisicamente uma única vez por 14 de dano base, com defesa e esquiva possíveis. Agarrões, Supers adversárias, KO e transições encerram a montaria com segurança.

## Seis rotas cooperativas

Após um starter confirmado, a HUD oferece `J + K`. Os dois botões podem entrar com intervalo de até seis ticks. A rota depende da situação do starter:

- **Golden Ricochet:** sem direção; pressão de Gyro, trajetória de unha e conclusão de Spin.
- **Wormhole Ambush:** Spatial Crossfire; entrada de ACT3, braço parcial e arremesso de Gyro.
- **Steel Ball Launcher:** W; Steel Ball ascendente, tiros no impulso curto e perfuração final.
- **Ground Predator:** S; avanço rastejante, arremesso baixo e ataque pelo chão.
- **Horseback Crossfire:** montado; Slow Dancer e Valkyrie em deslocamento, alternando esferas e unhas.
- **Golden Spiral:** trás; preparação de Gyro, disparos em ângulos diferentes e conclusão conjunta.

Custam 25–35 de Spin e duas ou três unhas, com uma rota por combo e recarga de seis segundos ativos. Os QTEs usam somente ataques J/K/L e direções WASD, ou seus equivalentes configurados no controle. O resultado depende apenas da entrada e do tempo. Depois da captura legítima, a coreografia controla os três participantes e aplica cada impacto aprovado uma única vez. Erro não aplica o dano da etapa e libera o alvo; danos anteriores permanecem.

O combate normal continua utilizável sem aceitar QTEs. As rotas respeitam 11 hits, seis contatos aéreos, orçamento de recursos e encerramento finito. Relógio, resultados, posições, Steel Balls e impactos ficam no estado serializado.

## Super R — Infinite Rotation

Custa 100 de Spin e uma unha. O disparo inicial percorre uma distância curta, pode ser defendido e não captura alvos fora do contato. Interromper Johnny impede um projétil residual de iniciar a Super.

A sequência mostra preparação da dupla, chegada e galope de Slow Dancer, retângulo áureo, revelação de Tusk ACT4, Infinite Nail, socos ORA com poses distintas, trajetória rotatória da vítima e encerramento. ACT4 usa uma biblioteca cinematográfica própria, baseada no modelo aprovado; não aparece nos especiais normais. A arena permanece visível e a câmera fica dentro dos limites.

Dano neutro de 335, com scaling calculado na entrada da Super. O valor acompanha os orçamentos atuais de Pandemonium (334), Asta (340) e Kaneki (343), sem importar os movimentos ou a apresentação deles. A entrada exige orçamento de combo suficiente; não reinicia uma sequência infinita. Se Johnny já estava montado, a montaria anterior é preservada com o tempo restante, sem criar outro cavalo. A apresentação no chão usa chegada e saída próprias.

## Arte e evidências

Os quatro modelos de Tusk v2 aprovados pelo usuário permanecem como base anatômica. A sheet rejeitada não foi integrada. Arte final original do projeto, produzida com geração integrada de imagens, sem extrair sprites de mangá, ASBR ou M.U.G.E.N. Prompts e procedência: `asset-provenance.json`, `scene-prompts-v1.json`, `horse-prompts-v1.json`, `animation-prompts-v2.json` e `reference-matrix.md`.

São 21 atlases ativos, com registro por alpha, escala fixa por biblioteca, pivôs definidos e desenho sem interpolação. Slow Dancer usa células 384×256; ACT4 cinematográfico usa 512×384; os demais, 256×256. Resíduos quase transparentes não entram no corpo registrado; os recortes intermediários são liberados após preparar o atlas.

`evidence/base/`, `powers/`, `horse/` e `scenes/` contêm capturas e gravações do motor real. `scenes/infinite-rotation.webm` registra a Super; `scenes/execution.json` documenta as seis rotas, resultados, impactos e medição de custo. Consulte `validation.md` para comandos, resultados e limites dos testes. As coreografias, quantidades, cura, duração e regras de combate são adaptações do M.S.F.D., não afirmações de reprodução literal de todas as regras do mangá.
