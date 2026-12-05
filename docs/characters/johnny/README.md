# Johnny Joestar & Gyro Zeppeli — base e técnicas

Branch: `codex/johnny-gyro-dupla-v1`. Base preservada: `main` em `42c7875`.

Esta entrega estabelece a base jogável e incorpora a referência de movimentação indicada em 05/12/2026. A base foi ampliada com nove especiais, Steel Balls físicas, ACT1/2/3 e Slow Dancer com combate montado e fuga instintiva. A participação de Valkyrie nas rotas avançadas e a Super de ACT4 permanecem para a etapa final. O personagem completo do pedido de Steel Ball Run continua em desenvolvimento.

## Movimentação

Referência observada no navegador: [Johnny Joestar all acts [JUS] — Dry.](https://www.youtube.com/watch?v=XOdC5G4B-fc). Trechos observados: aproximadamente 00:20–00:41 e 00:56. Johnny permanece baixo, alterna o tronco entre apoio e ataque e mantém as pernas recolhidas/arrastadas. O vídeo é referência de apresentação, não fonte de sprites.

A adaptação usa apoio dos braços no avanço, impulso das palmas no recuo e arrancadas horizontais. As pernas permanecem passivas nas novas poses. O superpulo do vídeo foi excluído conforme a instrução mais recente. W continua disponível como impulso curto: velocidade vertical inicial -8,1 e gravidade 0,72, sem corrida convencional nem lançamento vertical de dash. Testes limitam a elevação voluntária a menos de 55 pixels. Isso não limita o knockback recebido de outros personagens.

Colisão: hurtbox neutra baixa, 73×65; agachada 87×42; aérea 67×57. Pushbox 74×49. Gyro acompanha com posição e animação próprias, serializadas. Ele permanece apoiado na arena durante o impulso curto de Johnny.

## Base de combate

- Registro único `johnny`; seleção, Training, VS BOT, Arcade e lista LAN compartilham esse registro.
- Nove normais com dados próprios, animações corporais próprias e limites globais de combo.
- Dez unhas, sem regeneração passiva. Normais de disparo custam uma unha; ataques de corpo a corpo continuam disponíveis sem munição.
- `↓→J`: Nail Bullet, contato físico, orientação, defesa, dano único e recuperação.
- `↓↓J`: chá; quatro unhas e até 4% de vida no frame de ingestão, 18 segundos de cooldown, teto de cura de 12% por round. Interrupção antes da ingestão não concede recursos.
- Agarrão próximo utiliza captura confirmada e liberação do motor; testes cobrem as duas orientações perto das paredes.

O chá usa a premissa canônica de recuperação de unhas como inspiração. Quantidades, cura de vida, cooldown e teto são adaptações de balanceamento do M.S.F.D. A locomoção por impulso curto também é adaptação. Não há ACT4 em ataques normais ou especiais desta etapa.

## Arte e evidências

Modelos e cels são originais produzidos para este projeto. Nenhum sprite de M.U.G.E.N., ASBR ou mangá foi extraído. Prompts estão em `sprite-prompts.json`; fontes e procedência em `asset-provenance.json` e `reference-matrix.md`.

Os seis atlases são registrados uma vez no carregamento, isolando o corpo de cada célula por alpha, com pivô comum (128,224), escala fixa por biblioteca e renderização sem interpolação. Os componentes quase transparentes dos PNGs de origem não são usados como corpo. `atlas-audit.json` verifica ausência de resíduos vermelhos visíveis e de corpos tocando as bordas das células registradas.

`evidence/base/` contém capturas do jogo e uma gravação real do teclado. Não são imagens conceituais. O teste de navegador passa pela seleção real, caminha, recua, faz dash, salta pouco, atira e usa chá; o laboratório verifica os atlases e o espelhamento.

## Próximas etapas do pedido original

1. Finalizar a nona entrada especial com Slow Dancer na etapa de montaria.
2. Slow Dancer, montaria temporária e fuga após o segundo golpe confirmado de um combo sofrido.
3. Cooperações avançadas, Valkyrie, ACT4 e Infinite Rotation com abertura confirmada, restauração segura e arte própria.
4. Validação dessas novas ações, multiplayer, balanceamento, navegador e publicação por etapa.

Não considerar esta base como a conclusão do personagem completo.

## Técnicas e Tusk — etapa 2

Os quatro modelos v2 foram aprovados explicitamente pelo usuário em 05/12/2026. A sheet rejeitada não foi importada. ACT1/2/3 agora usam atlases próprios em golpes reais; a biblioteca de ACT4 fica preparada para a Super da etapa final, sem aparecer em normais/especiais.

Há oito especiais executáveis. A nona entrada, Slow Dancer, permanece bloqueada até a etapa de montaria para não oferecer um comando sem apresentação funcional. Nail Barrage gasta três unhas e dispara em três momentos; Drill gasta duas e tem preparação maior; Tracking Hole exige contato do projétil com o chão, avisa por 12 ticks, percorre no máximo 245 px e expira; ACT3 permite frente/trás/cima curta, respeitando paredes, corpos, terreno e bordas. Crossfire usa um braço parcial próprio entre dois portais, com unhas e uma esfera física se disponível.

Gyro dispõe de exatamente duas Steel Balls na simulação. Seus novos sprites e os do chá têm mãos/holsters vazios: as esferas são desenhadas separadamente nas mesmas coordenadas que colidem. Preparação, lançamento, ricochete, retorno e recuperação são serializados. Só a ida pode atingir. Golden Spin Tandem gasta duas unhas e 35 de Spin, combina dois disparos e uma esfera disponível, e oferece até quatro coberturas de normais comandados durante quatro segundos, sem renovar a duração. Recarga de 12 segundos.

Os treze atlases ativos foram auditados no navegador: pivôs comuns, alpha e margens preservados. As estrelas vermelhas legítimas de ACT3 são diferenciadas do matte vermelho de recorte. `evidence/powers/` contém capturas de execução real dos seis novos ataques e o resultado da medição de 180 frames. Essa medição avalia tempo de simulação/renderização na máquina de teste; não representa uma garantia de FPS em outros computadores.

## Slow Dancer — etapa 3

`↓↓K` está funcional: custa 20 de Spin, exige uma borda com acesso firme e espaço livre, traz o cavalo fisicamente e anima Johnny puxando o corpo para a sela. A montaria dura 300 ticks de combate ativo e tem cooldown de 900 ticks desde a chamada. Hitstop e cenas confirmadas respeitam o relógio da simulação. O mesmo comando permite desmontar sem pagar novamente. Terrenos sem acesso firme pela borda, como o abismo de Clover, não permitem chamar o cavalo através do vazio.

Há nove variações de normais montados, com três famílias corporais: tiro leve, rajada e investida. Os tiros partem da mão elevada e miram uma vez, seguindo uma trajetória física; não perseguem o alvo. Movimento, dash, hurtboxes e pushbox acompanham a nova forma. Chá, Tracking Hole e portais exigem desmontar; os ataques de unha/Spin permanecem disponíveis. O impulso voluntário de W continua abaixo de 55 px.

No segundo contato não bloqueado de um mesmo combo, Johnny cai mantendo vida, stun, combo e velocidade recebida. Slow Dancer avisa por dez ticks antes de fugir. Sua colisão física pode atingir uma única vez por 14 de dano base e admite defesa/esquiva. Não há ataque extra de Gyro no pânico. Recuperação real zera a contagem; golpes de combos separados não somam dois. KO, captura, fim de round e viagem de arena limpam a montaria sem modificar a captura do motor.

Os cinco atlases novos incluem entrada/corrida/pânico, combate montado, defesa/dano, transições e Valkyrie. A participação ofensiva de Valkyrie pertence às rotas da etapa 4; seu atlas está preparado. Slow Dancer usa células de 384×256 para acomodar as caudas do galope sem reduzir a personagem. Os demais mantêm 256×256, com escala fixa e pivôs definidos. Os recortes temporários são liberados depois de preparar o atlas para evitar uma segunda cópia de cada cel em memória.

`evidence/horse/` contém capturas reais, execução verificada e `mount-combo-panic.webm`: 260 frames de comandos simulados pelo motor no navegador, incluindo chamada, montaria, combo recebido e fuga. A medição de 180 frames via `requestAnimationFrame` em Chrome local de produção registrou aproximadamente 60,8 FPS médios, intervalo p95 de 16,8 ms e custo de simulação/desenho p95 de 2,5 ms. Houve um intervalo máximo de 150 ms; a medição não representa garantia de ausência de quedas em qualquer máquina.

As seis rotas cooperativas avançadas e a Super Infinite Rotation continuam pendentes. Esta etapa não declara o personagem completo nem integra a branch à `main`.
