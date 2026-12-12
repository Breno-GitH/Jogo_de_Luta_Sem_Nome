# Johnny & Gyro 5.0 — revisão e validação

Branch: `codex/johnny-gyro-dupla-v1`. PR: [#25](https://github.com/Breno-GitH/Jogo_de_Luta_Sem_Nome/pull/25). Base preservada: `9e5ce9a`. Implementação: `76851dd` e `374eb2d`. Evidências finalizadas em 12/12/2026. A main permanece intacta.

## Comportamento implementado

- **Munição:** uma unidade somente na emissão física da unha. Interrupção antes do lançamento custa zero. Barrage começa com uma, duas ou três unidades e cobra somente o que realmente disparou. Golden Rectangle usa uma. Portais reutilizam a identidade de um disparo elegível, sem cobrar novamente.
- **Normais no chão:** J/K/L e agachados são físicos. K pode manifestar ACT2; pesados usam ACT3. Heavy confirmado permite cancelar em especial, respeitando hitstun e o limite global. No ar, apenas K emite uma unha. Johnny mantém o rastejamento e o salto curto.
- **Normais montados:** J golpe curto, K patas dianteiras, L investida; S+J tiro baixo (uma unha), S+K patas baixas, S+L pisoteio; trás+K prepara coice traseiro. Nenhuma ação física cobra munição.
- **Nove comandos montados:** tiro, rajada e Golden Gallop em deslocamento; Wormhole Pursuit; evasão física com custo de 8 de Spin; Crossfire de Johnny com Gyro em Valkyrie; desmontar para beber chá; desmontagem voluntária; Golden Cavalry física. Cavalaria não exige uma Steel Ball disponível para seu próprio impacto físico.
- **Gyro:** uma instância e duas bolas, com retornos independentes. A visita tem até três ações manuais, idade máxima, recuperação e saída. Não existe IA ofensiva de parceiro, prompt ou captura de QTE. A seleção não recupera esferas já lançadas.
- **Tandem:** launcher inicial; K escolhe duas bolas disponíveis ou outro lançamento; S+K seleciona Muscle Control; J próximo usa Twisting Spin Punch, distante prepara Spin Transfer; L confirmado permite finalizar com Tusk. Novas escolhas custam 8 de Spin e respeitam recursos e cancelamentos normais.
- **Crossfire:** zona temporária de Whirling mais os disparos pelo portal. Sem Gyro disponível, a versão de Tusk continua funcionando. Golden Ricochet altera uma unha existente; Wormhole Mark usa uma bola física; Spin Transfer modifica somente uma propriedade do próximo disparo.
- **Golden Skin/Guard:** seleção manual durante a assistência defensiva, interceptando um único projétil pequeno elegível. Não é imunidade a dano ou resposta automática a combos.
- **Muscle Control:** exige acerto não bloqueado de uma Steel Ball; desloca brevemente durante o hitstun já existente e não prolonga o stun nem captura o alvo.
- **Glide:** deslize baixo sem consumir unhas. J na janela planejada permite um disparo em movimento, cobrado somente na emissão.
- **Fim da montaria:** expiração cancela ataques montados ainda sem impacto e assistências montadas ainda não lançadas. Johnny retorna ao chão sem hitboxes invisíveis, munição debitada ou alvo preso.
- **Super:** preservada a coreografia ACT4 e seu orçamento de dez impactos/335 de dano. A abertura continua bloqueável e dependente de contato. Sem QTE; alvo liberado no fim. A escala permanece comparada ao Samurai em pé.

Scan e Ball Breaker foram estudados e não adicionados como novos poderes extras. Scan não se torna uma passiva permanente de Gyro. Ball Breaker tem origem e desenho próprios, exigiria outra biblioteca e não deve substituir ACT4 nem impor envelhecimento irreversível. Fontes e limites de acesso estão na [matriz de referências](reference-matrix.md).

## Arte e apresentação

Nove sheets originais novas, totalizando 204 cels de corpo e efeitos: golpes físicos de Johnny, ações de ACT1–3, três bibliotecas montadas, Valkyrie, cooperação de Gyro, entrada e FX de Spin. As células montadas usam 384×320, com espaço para coices e patas; efeitos possuem centro fixo e escala pelo maior quadro da linha, evitando recorte na expansão. Os lançamentos da rajada têm poses sincronizadas aos ticks 17/24/34.

Unhas, Steel Balls, impactos e buracos usam sprites separados. As PNGs têm alpha real; Gyro recebeu limpeza adicional de fundo pela geração de imagens. Os arquivos aprovados de ACT4 foram preservados. [Prompts](rework-v5-prompts.json), [procedência/hashes](asset-provenance.json) e [auditoria de alpha](evidence/rework-v5/source-alpha.json).

## Registro de testes

O registro final, sete vídeos e capturas estão na [galeria de execução real](evidence/rework-v5/index.html). O [resumo verificável](evidence/rework-v5/validation-summary.json) preserva também as rodadas que falharam e suas reexecuções. As contagens abaixo se sobrepõem; não são somadas como testes únicos.

Executados até esta revisão:

- TypeScript sem emissão, build de produção de prévia e `npm run build:lan` aprovados. A build mantém o aviso de chunks acima de 500 kB do Vite; não houve erro de compilação.
- Rodada geral de Vitest: **2.272 aprovações em 2.280 testes**, com oito falhas iniciais: cinco timeouts durante carga concorrente e três expectativas antigas de integração. Essa rodada não foi integralmente verde.
- Reexecução dos arquivos afetados: **118 aprovações e uma falha de fixture de Sasuke**. A fixture foi corrigida para colocar a montaria dentro dos limites físicos da arena; a reexecução seguinte, incluindo Sasuke, entradas, controles e cooperação, teve **131 aprovações**.
- Rodada final de Johnny/entradas/rede: **176 aprovações e uma expectativa de tempo inadequada no teste novo do cancelamento pesado**. O teste agora respeita o hitstop; os **11 testes de cooperação passaram** na repetição. Não foi aplicado um disparo durante uma pausa da simulação para satisfazer o teste.
- As reexecuções cobrem as cinco falhas por timeout da rodada geral, incluindo dois clientes Socket.IO para eventos e rotas de arenas; os timeouts não foram ocultados removendo os testes.
- Sasuke erra um agarrão de pulso alto contra Johnny rastejando; conecta contra seu corpo montado em posição válida. Ambos os casos recuperam sem travas. Vida de Arcade é comparada à vida definida pelo personagem, e Rika é validada contra a biblioteca colossal vigente, sem alterar sua lógica.

- Última regressão de expiração, montaria e rede: **48/48 aprovados**, incluindo o novo caso de expiração, snapshots e dois clientes Socket.IO. Os 17 testes específicos de munição também passaram.
- **13 casos distintos de navegador validados entre prévia e XAMPP:** 11 casos existentes passaram na prévia; o caso principal 5.0 passou no XAMPP após corrigir a coleta de `states` do próprio teste; o novo caso de expiração/atlas passou no XAMPP após ajustar a leitura de alpha ao limiar real do carregador (≥128). Os logs das tentativas anteriores continuam disponíveis: [prévia](evidence/rework-v5/browser-preview.log), [XAMPP](evidence/rework-v5/browser-xampp.log), [reexecução final](evidence/rework-v5/browser-published-expiry.log). Não se trata de uma única rodada integralmente verde.
- Os nove especiais começaram no chão e montados. Capturas comprovam contato físico sem unhas, três ações manuais de Gyro, defesa manual de um projétil, Muscle Control, Glide com tiro e fuga do cavalo. Os nove atlases preparados apresentaram zero pixels tocando as bordas das células auditadas.
- **ACT4:** 140,4 px de altura visual contra Samurai de 130 px no mesmo plano; 124 células distintas, dez impactos/335 de dano. Direita, esquerda e início montado encerraram em 404/404/406 frames (~6,7 s), sem alvo preso ou cavalo duplicado. Os arquivos `super-v3.json` e testes com nomes 3.0 são os testes existentes reexecutados sobre o código 5.0, não resultados reaproveitados de outra build.
- **Desempenho local:** 180 frames reais de `requestAnimationFrame`, média de 60,8 FPS; simulação + desenho p95 de 4 ms; intervalo p95 de 16,8 ms e máximo de 166,8 ms. Medida em Chrome local sem janela; não garante o mesmo resultado em outro computador.
- **LAN no serviço publicado:** dois clientes independentes reproduziram **687 passos com hashes iguais**, sem divergências; 430 frames de luta por cliente, Nail Shot, Tea e Crossfire executados, Gyro ativo e três unhas debitadas. Prova: [published-lan.json](evidence/rework-v5/published-lan.json). Reproduzir com o backend publicado ligado: `npx tsx scripts/check-johnny-lan.ts`.

Os testes de gamepad exercitam o mapeador USB real com entradas padronizadas simuladas e desconexão. Não representam uma sessão com hardware físico conectado. As gravações são do motor real, sem áudio; não são imagens conceituais.

## Publicação

Build real publicado pelo XAMPP e validado nos dois endereços:

- [Endereço principal](http://localhost/2025/Jogo_de_Luta_Sem_Nome/) — [prova](evidence/rework-v5/publication-primary.json), [log](evidence/rework-v5/publication-primary.log).
- [Alias M.S.F.D.](http://localhost/2025/M.S.F.D/) — [prova](evidence/rework-v5/publication-alias.json), [log](evidence/rework-v5/publication-alias.log).

Fonte do build servido: **`374eb2d9d5653e55629fc19d605983f929d6e7bf`**. Versão do motor: **`acfb64c0a90e33be2a207e85`**. Em cada endereço, 295 arquivos servidos conferiram por SHA-256 com `dist`, além do backend e Socket.IO. As 41 PNGs de Johnny conferiram entre fonte, build e Apache. O commit posterior de entrega contém apenas documentação, evidências, o verificador LAN e ajuste da asserção de teste; não altera o jogo servido.

Comandos de conferência: `node scripts/check-msfd-publication.mjs URL COMMIT` e `node scripts/check-johnny-publication.mjs URL`. O navegador precisa recarregar a página para usar o novo JavaScript.

As capturas extras e vídeos duplicados foram preservados localmente em `deployment/msfd-work/johnny-v5-extra-evidence` (188 arquivos), fora do pacote de revisão. A galeria versionada conserva os sete vídeos finais e as provas principais. Não houve push forçado nem integração à main.

Limites: não foi executada uma nova rodada geral integralmente verde após os ajustes; os casos falhos foram reexecutados nos conjuntos indicados. Gamepad foi validado por simulação de entradas do mapeador, sem hardware USB físico. Os vídeos são testes do motor real com pausa/avanço controlado e sem áudio.
