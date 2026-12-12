# Johnny & Gyro 5.0 — revisão e validação

Branch: `codex/johnny-gyro-dupla-v1`. PR: [#25](https://github.com/Breno-GitH/Jogo_de_Luta_Sem_Nome/pull/25). Base preservada: `9e5ce9a`. Primeira etapa publicada: `76851dd`. Não integrar à main.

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
- **Super:** preservada a coreografia ACT4 e seu orçamento de dez impactos/335 de dano. A abertura continua bloqueável e dependente de contato. Sem QTE; alvo liberado no fim. A escala permanece comparada ao Samurai em pé.

Scan e Ball Breaker foram estudados e não adicionados como novos poderes extras. Scan não se torna uma passiva permanente de Gyro. Ball Breaker tem origem e desenho próprios, exigiria outra biblioteca e não deve substituir ACT4 nem impor envelhecimento irreversível. Fontes e limites de acesso estão na [matriz de referências](reference-matrix.md).

## Arte e apresentação

Nove sheets originais novas, totalizando 204 cels de corpo e efeitos: golpes físicos de Johnny, ações de ACT1–3, três bibliotecas montadas, Valkyrie, cooperação de Gyro, entrada e FX de Spin. As células montadas usam 384×320, com espaço para coices e patas; efeitos possuem centro fixo e escala pelo maior quadro da linha, evitando recorte na expansão. Os lançamentos da rajada têm poses sincronizadas aos ticks 17/24/34.

Unhas, Steel Balls, impactos e buracos usam sprites separados. As PNGs têm alpha real; Gyro recebeu limpeza adicional de fundo pela geração de imagens. Os arquivos aprovados de ACT4 foram preservados. [Prompts](rework-v5-prompts.json), [procedência/hashes](asset-provenance.json) e [auditoria de alpha](evidence/rework-v5/source-alpha.json).

## Registro de testes

O registro final e as capturas estão em [evidence/rework-v5](evidence/rework-v5/index.html). Resultados da última rodada de navegador e publicação devem ser preenchidos após sua execução, sem interpretar uma gravação anterior como aprovação do build final.

Executados até esta revisão:

- TypeScript sem emissão e build de produção de prévia.
- Rodada geral de Vitest: **2.272 aprovações em 2.280 testes**, com oito falhas iniciais: cinco timeouts durante carga concorrente e três expectativas antigas de integração. Essa rodada não foi integralmente verde.
- Reexecução dos arquivos afetados: **118 aprovações e uma falha de fixture de Sasuke**. A fixture foi corrigida para colocar a montaria dentro dos limites físicos da arena; a reexecução seguinte, incluindo Sasuke, entradas, controles e cooperação, teve **131 aprovações**.
- Rodada final de Johnny/entradas/rede: **176 aprovações e uma expectativa de tempo inadequada no teste novo do cancelamento pesado**. O teste agora respeita o hitstop; os **11 testes de cooperação passaram** na repetição. Não foi aplicado um disparo durante uma pausa da simulação para satisfazer o teste.
- As reexecuções cobrem as cinco falhas por timeout da rodada geral, incluindo dois clientes Socket.IO para eventos e rotas de arenas; os timeouts não foram ocultados removendo os testes.
- Sasuke erra um agarrão de pulso alto contra Johnny rastejando; conecta contra seu corpo montado em posição válida. Ambos os casos recuperam sem travas. Vida de Arcade é comparada à vida definida pelo personagem, e Rika é validada contra a biblioteca colossal vigente, sem alterar sua lógica.

Os testes de gamepad exercitam o mapeador USB real com entradas padronizadas simuladas e desconexão. Não representam uma sessão com hardware físico conectado. As gravações são do motor real, sem áudio; não são imagens conceituais.

## Publicação

Pendente de concluir a rodada final de navegador, guardar os resultados, fazer o segundo commit, publicar o build XAMPP e verificar os arquivos efetivamente servidos. A main deve permanecer intacta.
