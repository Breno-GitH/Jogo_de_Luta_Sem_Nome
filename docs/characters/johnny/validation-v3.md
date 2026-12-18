# Johnny 3.0 — validação de 12/12/2026

Implementação continua o HEAD `6ae4e3d` da branch `codex/johnny-gyro-dupla-v1`; preserva os commits de escala e entrada curta de Gyro. Não foi feito merge na main nem push forçado.

## Mecânicas exercitadas

- Nove comandos por input real da simulação; três ângulos de Nail Shots e último disparo direcional da Barrage; cancelamento sem reembolso de munição.
- Ricochet nos dois lados altera uma das três unhas existentes, preserva ID e não acrescenta um hit de Steel Ball.
- Quatro propriedades exclusivas de Spin Transfer, consumo único e confirmação manual por contato.
- Wormhole reusa uma unha recente mesmo com zero munição; não reutiliza uma segunda vez. Sem fonte e sem munição, falha sem criar projétil. Piso/obstáculo inválido não concede tiro gratuito. Marca física tem validade limitada.
- Uppercut próximo acerta, distante falha, é bloqueável e não captura. K pode ser recebido durante hitstop e executado ao retomar; a Steel Ball seguinte atinge no hitstun normal do mesmo combo, sem acerto cinematográfico garantido.
- Glide nos dois lados mantém o corpo baixo, custa recurso, possui recarga, não atravessa rival ou sólido e não escapa de hitstun.
- Órbita fixa de Whirling Steel Ball, até dois contatos únicos, retorno real, alvo distante sem dano. Soco de recuo possui contato e defesa normais. Preparação que erra perto pode ser punida por golpe baixo durante sua recuperação.
- Double Steel Balls reserva as duas esferas e lança com pelo menos 15 ticks entre elas. Golden Guard intercepta somente uma ameaça elegível na janela ativa. Não há proteção passiva.
- Interrupção, KO e fim do round limpam preparações, marcas, transferência, Glide, portais e órbitas. Bolas já legitimamente lançadas continuam físicas até retorno; não há ataque autônomo de Gyro.
- Chá parcial/completo, cura limitada, entrada e saída de Slow Dancer, queda e fuga no segundo contato de combo permanecem testados.
- BOT escolhe manualmente as chamadas contextuais na preparação dos quatro especiais pertinentes. As ações não dependem de IA própria de Gyro.

## Super e arte no navegador

342 ticks de coreografia, 25 ações visuais, 20 famílias ofensivas e 10 eventos únicos de dano. Neutro: 335 de dano. O ensaio próximo terminou em 404 frames desde R; 406 quando previamente montado. Clock da cena: 374 ticks com hitstop. Fases: spin, nail, reveal, upper, ora, heavy, ora2, thanks, rotation, release.

124 cels distintos foram efetivamente desenhados durante o ensaio completo. Biblioteca nova de ACT4: 96 cels em 16 famílias, complementada por quatro famílias anteriores. Não se afirma que 124 cels representam 124 ataques diferentes. Sete novas PNGs originais foram integradas, não somente produzidas e deixadas sem uso.

Medição capturada no `drawImage` real, com alpha do sprite e transformação de câmera: ACT4 **140,4 px**, Samurai **130 px**, razão **1,08** nos dois lados e montado. A primeira medição encontrou 148,2 px; a escala foi corrigida e o teste repetido, mantendo o mesmo fator para todas as poses. Não foi aumentado o limite do teste para acomodar o tamanho errado.

Os 29 atlases ativos passam por auditoria de alpha, resíduos de matte vermelho e margens de células. O pacote público possui 32 PNGs, incluindo bibliotecas históricas que não são todas carregadas. Os modelos aprovados e a arte anterior útil foram preservados. Origem e prompts: `asset-provenance.json`, `rework-v3-prompts.json` e `reference-matrix.md`.

As imagens e os vídeos em [evidence/rework-v3](evidence/rework-v3/README.md) são capturas reais do motor. As montagens de especiais usam resets de Training entre exemplos e legendas no vídeo; a Super é gravada integralmente, sem cortes, desde R até o retorno ao combate. Os vídeos capturam o canvas e são silenciosos. A amostra de Golden Guard injeta uma faca física como fixture de teste, não como ação normal de Samurai.

## Testes e reprodução

TypeScript: `npx tsc --noEmit`.

Resultado final antes da publicação: **649 testes em 25 arquivos aprovados**, TypeScript aprovado e build de preview Vite concluída. **11 cenários de Chrome aprovados**; a repetição dos três cenários de teclado/atlas/demonstrações também passou após acrescentar a punição real da recuperação. O alvo causou 65 de dano a Johnny nessa demonstração, nos dois lados, sem receber dano da zona distante.

Regressão selecionada: arquivos Johnny base/powers/horse/scenes/tactics/gamepad/network/scenes-network; combat, movement, bot; Yuta capture-safety/qte/relay-domain/manifest; Ben combat; Kaneki combat; Goku base/combat/specials/fury; Asta base/specials/relay/super. Execução com `npx vitest run <arquivos> --maxWorkers=1`.

O teste GamepadInput usa a API standard simulada para testar os nove comandos, edge de nova pressão, retenção, direção, Glide, chamada manual de Ricochet e desconexão. Não é apresentado como ensaio físico com um controle USB conectado.

LAN: dois clientes Socket.IO locais reais conectam-se ao servidor, recebem os inputs atrasados e comparam hash por frame para assistência, Super, Wormhole, Uppercut, Glide e Whirl. Preservado também o teste de 900 frames de munição/chá/montaria/pânico. Snapshots restaurados em meio a projéteis e Super reproduzem o estado. Não se afirma teste em duas máquinas físicas ou rede de longa distância.

Navegador Chrome: `e2e/johnny-base.pw.mjs`, `johnny-powers`, `johnny-horse`, `johnny-performance`, `johnny-scenes` e `johnny-tactics`. A primeira bateria passou nos 11 cenários. Uma repetição posterior confere o Glide pelo teclado, o painel de sprites e uma demonstração explícita de punição da recuperação.

Não se afirma aprovação da suíte inteira do repositório: duas expectativas antigas de entrada de Yuta (seis/oito variantes), previamente reproduzidas na main, permanecem fora desta alteração. A build ainda avisa sobre chunks maiores que 500 kB. As medidas de desempenho são locais e não garantem FPS em outro computador.

Os recibos completos de execução/publicação ficam em `deployment/msfd-work/`, fora do versionamento. A publicação XAMPP deve ser conferida pelo commit servido, SHA-256 da aplicação e das PNGs, backend e conexão Socket.IO; a existência de um build local, sozinha, não demonstra que o Apache foi atualizado.
