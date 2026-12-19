# Spin Arsenal 9.0 — execução real

Os vídeos e capturas abaixo foram produzidos pelo motor e pelo renderizador do jogo. Os cenários de ferramentas declaram posições/recursos iniciais controlados; colisão, dano, defesa e resultados continuam reais. As quatro partidas completas usam BOTs e mostram a indicação **simulação 12×**. Os demais vídeos avançam um tick por quadro apresentado. Nenhuma imagem conceitual é usada como prova de gameplay.

## Nove funções, no chão e montadas

| Comando/função | Execução | Versão montada |
|---|---|---|
| ↓→J — Dead Eye | [Tiro rápido e segunda mira](final/browser/johnnyNailBullet.webm) | [Galloping Dead Eye](final/browser/mounted-johnnyNailBullet.webm) |
| ↓→K — Rotation Mortar | [Artilharia contra Goku ativo](final/browser/johnnyNailBarrage.webm) | [Cavalry Mortar](final/browser/mounted-johnnyNailBarrage.webm) |
| ↓→L — Dimensional Cannon | [Disputa física com Kamehameha](final/browser/johnnyGoldenDrill.webm) | [Golden Gallop Cannon](final/browser/mounted-johnnyGoldenDrill.webm) |
| ↓←J — Phantom Minefield | [Semente, terreno e ativação](final/browser/mine.webm) | [Phantom Trail](final/browser/mounted-johnnyTrackingHole.webm) |
| ↓←K — Dimensional Shell | [Ocultação parcial e resposta por outra origem](final/browser/shell.webm) | [Dimensional Dismount](final/browser/mounted-johnnyWormhole.webm) |
| ↓←L — Omnidirectional Execution | [Quatro saídas e ordens manuais](final/browser/omni.webm) | [Cavalry Dimensional Arsenal](final/browser/mounted-johnnyCrossfire.webm) |
| ↓↓J — Safe Haven/Chá | [Cobertura finita e recarga](final/browser/haven.webm) | [Protected Dismount & Tea](final/browser/mounted-johnnyTea.webm) |
| ↓↓K — Mobile Artillery | [Entrada real de Slow Dancer e desmontagem](final/browser/mounted-johnnySlowDancer.webm) | [Controlled Dismount, no mesmo vídeo](final/browser/mounted-johnnySlowDancer.webm) |
| ↓↓L — Master's Gambit | [Finta](final/browser/deception.webm), [Puppeteer e infusão física](final/browser/puppeteer.webm), [interceptação](final/browser/interception.webm) | [Zeppeli's Cavalry Gambit/Valkyrie](final/browser/mounted-johnnyGoldenTandem.webm) |

Todas as nove gravações montadas começam pelo comando real de entrada de Slow Dancer. Os arquivos JSON ao lado de cada vídeo registram emissões, unhas, bolas, poses, posições e contatos. Nomes montados usam prefixo próprio para preservar também os vídeos do chão.

![Cannon disputando o volume real do beam](final/browser/johnnyGoldenDrill-f32.png)

![Shell deixa o corpo restante vulnerável e apresenta a resposta remota](final/browser/shell-f32.png)

![Gyro modifica uma unha após contato físico com a bola](final/browser/puppeteer-f54.png)

## Sem munição e no canto

[Zero unhas: Reversal, golpes físicos e recarga conquistada](final/defense/zero-ammo-response.webm) · [Registro](final/defense/zero-ammo-response.json).

[Resposta a partir do canto contra Goku ativo](final/defense/corner-response.webm) · [Registro](final/defense/corner-response.json).

Nos dois cenários a primeira resposta confirmada ocorreu no tick 7, com afastamento observado acima de 300. Johnny com zero unhas sofreu dano e conseguiu recarregar. No cenário com quatro unhas o adversário atacou, mas seus golpes não conectaram; o teste verifica suas ações, sem exigir artificialmente dano recebido ou impor um vencedor. Nenhum desses recortes comprova fuga garantida de pressão.

## Quatro partidas completas

| Oponente | Vídeo completo | Dados |
|---|---|---|
| Goku | [Johnny P1, Clássico](final/browser/match-goku-p1-classico.webm) | [Estados e métricas](final/browser/match-goku-p1-classico.json) |
| Asta | [Johnny P2, Caótico](final/browser/match-asta-p2-interativo.webm) | [Estados e métricas](final/browser/match-asta-p2-interativo.json) |
| Yuta/Rika | [Johnny P1, Clássico](final/browser/match-yuta-p1-classico.webm) | [Estados e métricas](final/browser/match-yuta-p1-classico.json) |
| Luffy | [Johnny P2, Caótico](final/browser/match-luffy-p2-interativo.webm) | [Estados e métricas](final/browser/match-luffy-p2-interativo.json) |

## Super preservada

[Arigato Gyro completa contra Goku](final/super/full-super-goku.webm) · [Yuta, orientação invertida](final/super/full-super-yuta.webm) · [Asta](final/super/full-super-asta.webm) · [Dez impactos, 431 de dano e áudio](final/super/three-full-supers.json).

![ACT4 com a escala cinematográfica preservada](final/super/super-goku-heavy.png)

## Controles e novas poses

[Nove comandos no Training de produção por teclado](final/browser/keyboard.json) · [Nove comandos pelo mapeador USB, entradas simuladas](final/browser/simulated-standard-usb.json). Não foi operado um controle físico. O roteiro usa o botão Reiniciar entre golpes, conservando os atlas já carregados.

Os novos atlases complementam a biblioteca aprovada: [Johnny](../../../../../public/sprites/johnny/arsenal-shooting-v9.png), [Spin/portais](../../../../../public/sprites/johnny/arsenal-fx-v9.png), [Gyro](../../../../../public/sprites/johnny/gyro-arsenal-v9.png). São assets originais em uso no jogo; a prova de execução está nos vídeos, não nessas sheets isoladas.

[Auditoria dos 54 cels novos](packed-art-audit.json) · [49 PNGs e cinco fontes protegidas, todos intactos](protected-final.json) · [Manifesto e hashes das 28 gravações](final/manifest.json) · [Comparação 8.1/9.0](../../rework-v9-comparison.md).

## Verificação no XAMPP

[Publicação e arquivos servidos](publication-summary.json) · [937 estados LAN iguais pelo Apache](published/lan.json) · [Teclado na versão publicada](published/controls/keyboard.json) · [Mapeador USB simulado na versão publicada](published/controls/simulated-standard-usb.json).
