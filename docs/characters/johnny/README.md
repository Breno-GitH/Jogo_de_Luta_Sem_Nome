# Johnny Joestar & Gyro Zeppeli — base e técnicas

Branch: `codex/johnny-gyro-dupla-v1`. Base preservada: `main` em `42c7875`.

Esta entrega estabelece a base jogável e incorpora a referência de movimentação indicada em 05/12/2026. A base foi ampliada com oito especiais, Steel Balls físicas e ACT1/2/3. Slow Dancer/Valkyrie, as rotas avançadas e a Super de ACT4 permanecem para as etapas seguintes. O personagem completo do pedido de Steel Ball Run continua em desenvolvimento.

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

## Técnicas e Tusk — etapa atual

Os quatro modelos v2 foram aprovados explicitamente pelo usuário em 05/12/2026. A sheet rejeitada não foi importada. ACT1/2/3 agora usam atlases próprios em golpes reais; a biblioteca de ACT4 fica preparada para a Super da etapa final, sem aparecer em normais/especiais.

Há oito especiais executáveis. A nona entrada, Slow Dancer, permanece bloqueada até a etapa de montaria para não oferecer um comando sem apresentação funcional. Nail Barrage gasta três unhas e dispara em três momentos; Drill gasta duas e tem preparação maior; Tracking Hole exige contato do projétil com o chão, avisa por 12 ticks, percorre no máximo 245 px e expira; ACT3 permite frente/trás/cima curta, respeitando paredes, corpos, terreno e bordas. Crossfire usa um braço parcial próprio entre dois portais, com unhas e uma esfera física se disponível.

Gyro dispõe de exatamente duas Steel Balls na simulação. Seus novos sprites e os do chá têm mãos/holsters vazios: as esferas são desenhadas separadamente nas mesmas coordenadas que colidem. Preparação, lançamento, ricochete, retorno e recuperação são serializados. Só a ida pode atingir. Golden Spin Tandem gasta duas unhas e 35 de Spin, combina dois disparos e uma esfera disponível, e oferece até quatro coberturas de normais comandados durante quatro segundos, sem renovar a duração. Recarga de 12 segundos.

Os treze atlases ativos foram auditados no navegador: pivôs comuns, alpha e margens preservados. As estrelas vermelhas legítimas de ACT3 são diferenciadas do matte vermelho de recorte. `evidence/powers/` contém capturas de execução real dos seis novos ataques e o resultado da medição de 180 frames. Essa medição avalia tempo de simulação/renderização na máquina de teste; não representa uma garantia de FPS em outros computadores.
