# Validação — base de Johnny, 05/12/2026

## TypeScript e build

`npx tsc --noEmit` passou. Build Vite isolada em `deployment/msfd-work/johnny-validation` passou, sem substituir a publicação ativa antes dos testes. O aviso de bundles maiores que 500 kB permanece; não é apresentado como erro de compilação nem como medição de FPS.

## Simulação de Johnny

`tests/johnny-base.test.ts`: 27 testes passaram. Cobrem avanço/recuo nas duas orientações, colisão baixa, arrancadas sem decolagem, impulso voluntário abaixo de 55 px, seleção das animações, contato real dos disparos, defesa, ausência de dano fora da trajetória, consumo de unhas, chá interrompido, ingestão, teto de cura, nove normais, término do agarrão nas duas paredes e snapshot/restore determinístico.

## Multiplayer LAN

`tests/johnny-network.test.ts`: passou com dois clientes Socket.IO reais, sala e seleção de Johnny no servidor. Os clientes recebem 240 passos autoritativos e verificam o mesmo hash em todos eles; o roteiro inclui chá, avanço, impulso curto e disparo. Munição, cura, cooldown, projéteis e posição/tick de Gyro permanecem iguais.

O teste respeita o limite real de frequência de inputs do servidor. A primeira tentativa enviava os frames mais rápido que esse limite e foi corrigida no teste, preservando a proteção do servidor.

## Regressão

196 testes passaram em `movement`, `combat`, `dio-movement`, `yuta-base`, `yuta-capture-safety`, `yuta-beam`, `yuta-network`, `ben-combat`, `kaneki-combat`, `entrances-lan` e `bot`. Depois da adaptação do BOT para munição vazia, os sete testes de BOT passaram novamente junto dos 26 testes novos de Johnny (33 no conjunto), antes dos dois testes adicionais da revisão final.

Não foi alegado resultado verde de toda a suíte. Há dois problemas anteriores conhecidos em `tests/entrances.test.ts`, referentes à quantidade de frames da entrada de Yuta na base `42c7875`; esse arquivo e a arte de Yuta não foram alterados.

## Navegador e arte em execução

`e2e/johnny-base.pw.mjs`: dois testes passaram no Chrome real. O primeiro entra pelo menu, seleciona a dupla, joga pelo teclado e grava `evidence/base/movement-keyboard.webm`. O segundo verifica as seis bibliotecas registradas, transparência, ausência de resíduos vermelhos visíveis nas células, margens e orientação espelhada.

O teste encontrou que soltar o segundo S antes de J não era aceito pelo leitor de movimento reutilizado. A tolerância foi adicionada apenas ao comando de Johnny, com testes das duas maneiras de executar `↓↓J`; os demais personagens mantêm suas prioridades de input.

As imagens `idle`, `crawl-forward`, `crawl-backward`, `low-dash`, `short-hop`, `nail-shot`, `tea`, `registered-idle` e `mirrored-crawl` são capturas da execução. Foram inspecionadas dentro do jogo, incluindo escala de Johnny/Gyro e bordas dos sprites. Não há alegação de benchmark de FPS ou de validação das mecânicas futuras que ainda não existem.

## Limites desta entrega

Esta é a etapa inicial jogável. Steel Balls físicas, Tusk ACT2/3, especiais restantes, cavalos, rotas avançadas e Super ACT4 permanecem pendentes; não houve integração desses sistemas à `main` nem declaração de personagem completo.

