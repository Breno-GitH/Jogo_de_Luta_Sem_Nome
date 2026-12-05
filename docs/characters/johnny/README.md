# Johnny Joestar & Gyro Zeppeli — etapa 1

Branch: `codex/johnny-gyro-dupla-v1`. Base preservada: `main` em `42c7875`.

Esta entrega estabelece a base jogável e incorpora a referência de movimentação indicada em 05/12/2026. O personagem completo do pedido de Steel Ball Run permanece em desenvolvimento. ACT2/ACT3, as duas Steel Balls físicas, Slow Dancer/Valkyrie, as rotas avançadas e a Super de ACT4 ainda não estão implementados nesta etapa.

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

1. Steel Balls físicas finitas, especiais restantes, Tusk ACT1/2/3 e portais com saídas válidas.
2. Slow Dancer, montaria temporária e fuga após o segundo golpe confirmado de um combo sofrido.
3. Cooperações avançadas, Valkyrie, ACT4 e Infinite Rotation com abertura confirmada, restauração segura e arte própria.
4. Validação dessas novas ações, multiplayer, balanceamento, navegador e publicação por etapa.

Não considerar esta base como a conclusão do personagem completo.
