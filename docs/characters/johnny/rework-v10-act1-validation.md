# ACT1 — Spinning Claw

O corte não gasta munição e só causa um contato dentro da janela física 8–12. Antecipação, contato e recuperação usam o mesmo relógio da simulação. Uma interceptação de projétil leve não concede defesa universal. Ativar com hitstun, blockstun, captura ou KO continua proibido.

## Verificação executada

- 514/514 testes de Johnny; relatório Vitest integral comprimido em `evidence/rework-v10/act1/regression.json.gz`.
- TypeScript e build Vite de revisão aprovados. A build mantém o aviso já existente de bundles acima de 500kB.
- Teste `e2e/johnny10-act1.pw.mjs` aprovado em Chromium: quatro situações (contato/falha por alcance × dois lados), 38 passos por situação, 20 capturas, pelo menos quatro poses distintas e zero erros de página. Estado inicial controlado; dano, contato e animação executados pelo Match/Renderer reais.
- Atlas preparado: 1536×256, 21.755 pixels opacos, zero pixels semitransparentes e zero matte colorido detectado. O PNG original é mantido intacto; o registro de alpha/pivôs ocorre no carregamento.
- Gamepad verificado pelo mapeador automatizado, não por controle USB físico. Snapshot/replay, Time Stop, interrupção, defesa, limites de alcance e emissão montada pagos incluídos na regressão.

## Capturas reais

![Corte físico no contato](evidence/rework-v10/act1/claw-1-f8.png)

![Pose espelhada](evidence/rework-v10/act1/claw--1-f11.png)

![Tentativa fora do alcance](evidence/rework-v10/act1/clawWhiff-1-f11.png)

O relatório do navegador conserva os 20 estados observados. Três capturas representativas acompanham este registro; as demais ficam na pasta de trabalho local. Este checkpoint valida o ACT1, não declara todo o prompt 10.0 concluído. ACT3, ordens de Gyro, cavalaria e comparação de pressão continuam pendentes.
