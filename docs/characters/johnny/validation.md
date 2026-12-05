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

## XAMPP

A publicação do código 4232f422e9287b7d63e735c8b45c95f56157bd51, motor 97bbc30c97bbd1e20106e911, foi verificada em http://localhost/2025/Jogo_de_Luta_Sem_Nome/ e http://localhost/2025/M.S.F.D/. Em cada endereço, 295 arquivos do aplicativo/arenas coincidem por SHA-256 com o build, e backend/Socket.IO respondem com a mesma versão. Os sete PNGs próprios de Johnny também coincidem entre fonte, pacote e Apache. Os dois testes Chrome passaram novamente contra o XAMPP final; capturas em deployment/msfd-work/johnny-final-browser. A revisão final passou 52 testes de Johnny, rede, combate e BOT.

## Técnicas e modelos aprovados — 05/12/2026

Implementados oito especiais, ACT1/2/3 animados, duas Steel Balls físicas, Tracking Hole, portais ACT3 e Tandem com contatos físicos e recursos finitos. Slow Dancer continua bloqueado até sua etapa dedicada; ACT4 está preparado em atlas próprio, sem ser usado fora da futura Super. O personagem completo ainda não foi entregue.

Os 23 testes específicos de poderes cobrem as nove entradas de comando (montaria ainda bloqueada), consumo, interrupções, três tiros da rajada, origem das Steel Balls, retorno, defesa nas duas orientações, limites e vida dos buracos, saída segura dos portais, obstáculos, impulso curto, cooldown, Tandem e restauração de snapshots ativos. Os testes LAN usam dois clientes Socket.IO reais por 420 frames, comparando o hash a cada frame, incluindo rajada, ACT3 e Crossfire. As rotinas de dano compartilham defesa, scaling e limites de combo do motor.

TypeScript e build Vite de produção passaram. O conjunto de regressão inclui base/poderes/rede de Johnny, combate, movimento, capturas de Yuta, Ben, Kaneki e BOT. Os testes Chrome de teclado, auditoria dos treze atlases e execução dos novos golpes passaram em execuções separadas. Uma tentativa de navegador foi interrompida por reload de desenvolvimento durante formatação; foi repetida com arquivos estáveis e passou. A verificação anterior que confundia estrelas vermelhas de ACT3 com matte foi corrigida para identificar somente vermelho puro de recorte; não se removeu o detalhe legítimo do personagem.

Capturas reais e medições estão em `evidence/powers/`. Em 180 frames locais de simulação/renderização, mediana de 0,8 ms, p95 de 1,1 ms e máximo de 11,1 ms. Isso não mede refresh de monitor nem latência de rede e não garante a mesma performance em outras máquinas. O aviso Vite de chunks acima de 500 kB permanece. As duas falhas preexistentes de entrada de Yuta em `tests/entrances.test.ts`, documentadas na base, não foram alteradas; não se declara suíte global inteiramente verde.
