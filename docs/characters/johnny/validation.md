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

## Slow Dancer — validação da etapa 3

A nona entrada `↓↓K` foi habilitada com custo, entrada física, montagem, cinco segundos ativos, combate montado e desmontagem. A fuga só começa após o segundo hit confirmado do mesmo combo. Dano, combo, stun e velocidades recebidas não são limpos. O aviso antes da corrida dura dez ticks; o cavalo admite defesa e causa no máximo um contato físico. A montaria é encerrada com segurança em capturas, Supers, KO, fim de round e viagens de arena.

Os 29 testes da montaria incluem as duas orientações, entrada interrompida, falta de recurso, piso/obstáculo, nove normais montados, origem dos tiros, defesa, fim por duração, cooldown, recuperação de controle, snapshots de aproximação/montaria/pânico e preservação de dano/stun. Um agarrão real de Samurai e a Super completa de Yuta foram executados contra Johnny montado sem pânico ou softlock. A apresentação de Johnny respeita as reações da captura de Yuta, em vez de manter a pose da sela.

A rede foi ampliada para 900 frames por dois clientes Socket.IO reais, comparando o hash em cada frame e reproduzindo a chamada, o tiro montado, o combo sofrido e o pânico. TypeScript passou. O conjunto final inclui 216 testes em dez arquivos: Johnny base/poderes/montaria/rede, combate, movimento, captura de Yuta, Ben, Kaneki e BOT. Um conjunto adicional de 95 testes de Johnny/Yuta também passou durante a verificação de compatibilidade.

Os testes reais de navegador confirmaram teclado, ataques montados, dois contatos normais de um combo, queda e fuga. Os dezoito atlases ativos passaram na auditoria de alpha e margens. A primeira auditoria identificou uma cauda cortada em Slow Dancer; o atlas passou a usar células mais largas de 384×256 sem reduzir o cavalo. Quadros de transição com fundo inadequado ou penas cortadas foram substituídos antes da integração final.

A gravação `evidence/horse/mount-combo-panic.webm` usa 260 frames reais do motor com entradas de jogador. A medição de 180 frames em Chrome local de produção registrou cerca de 60,8 FPS médios, p95 de 16,8 ms entre frames e custo de simulação/desenho p95 de 2,5 ms. O maior intervalo foi 150 ms. Não é uma garantia de desempenho em outros equipamentos. Os PNGs temporários de recorte não ficam duplicados no cache após registrar o atlas.

A etapa 4 continua pendente: rotas cooperativas avançadas, atuação de Valkyrie nessas rotas e Super Infinite Rotation. ACT4 tem arte própria preparada, mas ainda não é uma Super funcional. A branch permanece em PR draft; não há integração na main nem declaração de personagem completo.


## Rotas cooperativas e Infinite Rotation — etapa 4

A etapa final substitui os avisos de pendência das etapas anteriores. Seis famílias usam 18 ações com trajetórias e poses distintas, três ou quatro QTEs por rota, confirmação normal do starter e impactos cinematográficos autorizados pela simulação. Acrescentadas três bibliotecas originais de 24 cels: Johnny, Gyro e ACT4 cinematográfico. Valkyrie participa da rota montada.

A Super usa dez impactos únicos em 465 ticks de coreografia, acrescidos de hitstop e encerramento. Custo de 100 de Spin e uma unha; abertura física, defesa, whiff e interrupção verificados. Dano neutro de 335, scaling na entrada; comparação com dados atuais de Xebec (334), Asta (340) e Kaneki (343). ACT4 permanece exclusivo da Super. Não foi criada outra Rika, arena ou sistema de combate independente.

Testes novos cobrem todas as rotas, Perfect/Good/Miss, parceiro distante, vítima aérea, lados invertidos, bordas, recursos, dano único, interrupção da preparação, captura, KO, mudança de arena, timeout, idempotência, snapshot/restore por frame, BOT e entradas de controle USB simuladas pela classe real de gamepad. Não houve teste com um controle USB físico conectado.

O conjunto de regressão reúne os testes de Johnny, combate, movimento, capturas de Yuta, Ben, Kaneki e BOT. Os testes LAN usam dois clientes Socket.IO locais reais, envio com atraso de input e comparação de hash em todos os frames. Foram verificados uma rota com QTE e a Super inteira, além do teste anterior de 900 frames. Isso não mede latência de dois computadores em uma rede física.

Chrome executa as seis rotas com starters reais; captura os prompts, contatos, retângulo áureo, revelação, ORA, Infinite Rotation e retorno. A gravação usa `captureStream` do canvas e um avanço por `requestAnimationFrame`, sem imagens conceituais. Testes separados usam teclado real para J+K, J e R e contam os desenhos de cavalo na Super iniciada no chão ou na sela. A auditoria de 21 atlases verifica alpha e margens; não constitui garantia subjetiva de fidelidade absoluta.

Comandos principais:

```powershell
npx tsc --noEmit
npm run build
npx vitest run tests/johnny-base.test.ts tests/johnny-powers.test.ts tests/johnny-horse.test.ts tests/johnny-scenes.test.ts tests/johnny-network.test.ts tests/johnny-scenes-network.test.ts tests/combat.test.ts tests/movement.test.ts tests/yuta-capture-safety.test.ts tests/ben-combat.test.ts tests/kaneki-combat.test.ts tests/bot.test.ts --maxWorkers=1
npx playwright test e2e/johnny-base.pw.mjs e2e/johnny-powers.pw.mjs e2e/johnny-horse.pw.mjs e2e/johnny-performance.pw.mjs e2e/johnny-scenes.pw.mjs --workers=1
```

Os resultados finais de navegador/XAMPP e os números de desempenho ficam nos JSONs de evidência. O aviso de chunks acima de 500 kB permanece na build. As duas falhas herdadas da entrada de Yuta, já reproduzidas em `main` e descritas acima, não foram alteradas; não se afirma que a suíte inteira do repositório está verde. A entrega fica na branch/PR, sem merge ou push forçado na `main`.

Resultado final do conjunto automatizado: **255 testes em 12 arquivos aprovados**, incluindo 37 testes novos de coreografia e dois cenários novos por Socket.IO. TypeScript aprovado. Os 21 atlases ativos passaram na auditoria do navegador. O teste inicial de teclado foi ajustado para observar o primeiro frame do prompt por RAF; a janela de gameplay não foi ampliada para fazê-lo passar.


## Johnny 2.0 — substitui a identidade de dupla/QTE da versão 1

Gyro permanente e todos os QTEs de Johnny foram retirados do runtime. Os antigos testes de notas/aceite/captura deram lugar a testes dos seis conceitos em combate físico, assistência temporária, entrada/saída, interrupção antes/depois do lançamento, defesa direcional do portal, anti-aéreo real, janelas manuais de cancelamento e limites de combo. A classe de QTE e os estados de Yuta/Rika não foram removidos.

A recarga foi validada antes do primeiro intervalo, após uma, duas e quatro unhas, cancelada voluntariamente, interrompida por dano e concluída com cura. Foram preservados teto de munição, teto de cura por round e cooldown de cura independente da recarga parcial.

A nova Super foi validada nos dois lados, com defesa/whiff, KO/timeout/interrupção, restauração de snapshots e duração finita. No navegador, 245 frames desde a ativação em curta distância, oito impactos distintos, 335 de dano neutro e ausência de cavalo duplicado. ACT4 neutro registrado com 183px, comparado a Samurai com 130px: razão 1,408; ambos sob a mesma câmera. A forma elevada do uppercut usa desenho próprio, sem esticar o sprite de gameplay.

A auditoria de 22 atlases ativos passou após acrescentar os 12 cels originais de ACT4. As margens da mão elevada foram corrigidas por geração de imagem antes da integração. Prompts e procedência foram registrados. Evidências atuais ficam em `evidence/rework-v2/`; as pastas anteriores são histórico da versão 1, não demonstrações do rework.

Dois clientes Socket.IO locais reais reproduzem assistência e Super sem inputs de QTE, comparando hash por frame. Também foi preservado o teste LAN anterior de 900 frames, com movimento, munição, chá, montaria e pânico. Não se afirma teste físico em dois computadores nem com controle USB conectado.


Resultado do rework antes de publicar: **336 testes em 15 arquivos aprovados**, incluindo testes de rede por dois clientes Socket.IO e a regressão de QTE/domínio/manifestação de Yuta. TypeScript aprovado. A primeira bateria de Chrome de produção passou nos quatro testes de assistência/mix-up, recarga parcial, escala/Super compacta e auditoria de sprites. A publicação final também é conferida pelo commit servido, hashes dos arquivos e testes reais de navegador.


Validação real no XAMPP: os dez cenários de Chrome foram aprovados. Nove passaram na primeira bateria; o teste legado de especiais tentava iniciar Golden Spiral a 500px, acima do limite novo de 440px. Ele foi corrigido para verificar a assistência em média distância e também a recusa fora do alcance sem gastar munição ou Spin; a repetição desse teste passou. Não houve mudança adicional de gameplay para acomodar o teste.

Os dois endereços Apache serviram o commit de gameplay `006a864d607007d80f5ad52197ba9cbbfb377c3b`, motor `207443922128d8bd827e10ce`: 295 arquivos conferidos por SHA-256, 25 PNGs de Johnny iguais à fonte/build e backend/Socket.IO ativos. A atualização posterior deste teste e do registro é republicada com o mesmo motor. Chrome mediu aproximadamente 60,8 FPS no ensaio de montaria, p95 de simulação/desenho de 1,9ms; é uma medição local, não garantia para outro hardware. Os JSONs e vídeos dessa execução ficam em `deployment/msfd-work/johnny-v2-xampp-browser/`; as evidências versionadas de gameplay permanecem em `evidence/rework-v2/`.
