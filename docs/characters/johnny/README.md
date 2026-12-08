# Johnny Joestar 2.0 — zoner / mix-up

Implementação na branch `codex/johnny-gyro-dupla-v1`, PR #25. Johnny conserva o rastejamento, o impulso curto sem superpulo, nove normais, nove especiais, dez unhas, ACT1–3, Slow Dancer e os sprites aprovados. Gyro agora é uma assistência temporária, comandada pelas ações de Johnny.

## Gyro contextual

No neutro, somente Johnny é renderizado. Gyro percorre entrada, ação, recuperação e saída pela borda. Uma assistência por vez, com cooldown; duas Steel Balls físicas precisam sair e retornar. Gyro não possui IA ofensiva nem uma segunda barra de vida. Interromper Johnny cancela a preparação da assistência; bolas já lançadas continuam suas trajetórias legítimas. Após KO/captura/transição, o motor limpa as ações com segurança.

- Nail Barrage (`↓→K`): **Golden Ricochet**, três unhas e uma esfera por outro ângulo, se Gyro estiver disponível e em média distância.
- Spatial Crossfire (`↓←L`): **Wormhole Ambush**, saída de ACT3 com antecipação e direção física própria; Gyro cobre a frente, sem hits garantidos.
- `S+L`: **Steel Ball Launcher**, cobertura ascendente para interceptar saltos. Sem gasto de unhas. O contato abre um follow-up manual, sujeito ao hitstun normal.
- `S+K`: **Ground Predator**, unha baixa e esfera mais alta em tempos separados, permitindo mudar a defesa.
- Barrage montado: **Horseback Crossfire**, Johnny em Slow Dancer e Gyro em Valkyrie, no campo normal de combate.
- `↓↓L`: **Golden Spiral**, duas unhas e 35 de Spin; preparação de uma assistência de média distância e confirmação para cancelar em Tusk, pagando a munição do novo golpe.

Backdash próximo do adversário pode chamar cobertura por oito de Spin se Gyro estiver disponível. Essa ação não quebra hitstun. Um contato confirmado abre apenas uma janela curta de cancelamento por combo; não captura o alvo. Paredes, defesa, esquiva, trajetórias, recuperação, scaling e limites globais continuam ativos.

**Todos os QTEs de Johnny foram removidos.** Não há aceite J+K, prompts, notas de timing ou rotas cinematográficas de combo. As mecânicas de Yuta e Rika permanecem próprias daquele personagem.

## Chá: recarga manual

`↓↓J` prepara o chá por 18 ticks. Cada intervalo completo de 14 ticks recupera uma unha, até quatro: ticks 32, 46, 60 e 74. Movimento ou ataque cancela a postura com 12 ticks de recuperação vulnerável. Um intervalo interrompido não concede sua unha. Johnny pode carregar uma ou duas e sair, sem esperar as quatro.

A ingestão completa no tick 80 cura até 4% de vida, respeita o teto de 12% por round e inicia cooldown de cura de 18 segundos. Esse cooldown não bloqueia a recarga de munição. Segurar W no início de um disparo escolhe uma diagonal ascendente; no ar, S escolhe uma descendente. A direção fica fixa após o lançamento, sem perseguir o alvo. Isso permite confirmar uma Steel Ball ascendente em unha diagonal com hitstun normal. Sem regeneração passiva, munição acima de dez ou cura durante hitstun. A HUD mostra as dez unidades e o progresso do próximo intervalo.

## Super R — Infinite Rotation: Tusk ACT4

100 de Spin e uma unha. Abertura física curta, bloqueável e interrompível. Só o contato válido inicia a captura da Super. Gyro entra e orienta a preparação, Slow Dancer transfere o Golden Spin, ACT4 surge, executa direita/esquerda/uppercut/finalização e a Rotação Infinita encerra com liberação segura.

O teste próximo terminou em **245 frames desde R**, com oito impactos únicos e 335 de dano neutro, sujeito a scaling na entrada. A coreografia tem 188 ticks, hitstop limitado e encerramento curto. Não há QTE. A montaria anterior é preservada; não se criam cavalos, Johnnys ou Gyros duplicados.

ACT4 foi medido pelo sprite renderizado: **183 pixels contra 130 de Samurai em pé**, razão **1,408**. A comparação usa o mesmo enquadramento, sem tomar Johnny rastejando como referência. O atlas existente foi preservado e ganhou 12 cels originais de uppercut e finalização, com margem reparada antes da integração. Prompts da geração integrada: `rework-v2-prompts.json`; procedência: `asset-provenance.json`.

## Evidências e validação

`evidence/rework-v2/` contém os seis mix-ups em combate real, a recarga parcial, medidas de escala, contagem de cavalos e gravações de gameplay/Super. Os testes antigos que esperavam QTE foram substituídos por testes de controle livre, contatos físicos, defesa, recursos, cancelamentos, snapshots, LAN e cleanup. `validation.md` conserva o histórico e registra o rework atual. A main não foi integrada automaticamente.
