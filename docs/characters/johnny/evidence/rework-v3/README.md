# Capturas reais — Johnny 3.0

[Abrir o painel com players e sprites](index.html).

| Demonstração | Arquivo |
|---|---|
| Nove comandos, chá e montaria | [nine-specials-v3.webm](nine-specials-v3.webm) |
| Ricochet, Transfer, Mark, Double, Whirl, Recoil, Guard e Launcher | [gyro-strategic-functions-v3.webm](gyro-strategic-functions-v3.webm) |
| Glide, Uppercut, unha reaproveitada, colisão, bloqueio e punição de recuperação, dos dois lados | [glide-uppercut-wormhole-defense-v3.webm](glide-uppercut-wormhole-defense-v3.webm) |
| Super completa para a direita, sem cortes | [act4-beatdown-right-v3.webm](act4-beatdown-right-v3.webm) |
| Super completa para a esquerda, sem cortes | [act4-beatdown-left-v3.webm](act4-beatdown-left-v3.webm) |

Os especiais usam resets de Training entre exemplos. A Super inclui abertura, todos os golpes, pausa, finalização e retorno. Os vídeos são silenciosos, capturados diretamente do canvas a 60 FPS. A faca no exemplo Golden Guard é uma fixture física; Samurai não ganhou esse golpe.

## Escala no mesmo enquadramento

| Direita | Esquerda |
|---|---|
| ![ACT4 e Samurai, direita](act4-right-72.png) | ![ACT4 e Samurai, esquerda](act4-left-72.png) |

A medição do sprite efetivamente desenhado, retirando o zoom comum, foi de 140,4 px contra 130 px: razão 1,08. Ver [super-v3.json](super-v3.json). A pose dos braços pode alterar a altura total dos ataques; o corpo recebe o mesmo fator de escala.

## Sprites novos em uso

![Amostras dos novos cels registrados no motor](new-sprites-v3.png)

O painel usa um cel de cada família das sete novas sheets, já registrado pelo motor. Os quatro atlases de ACT4 acrescentam 16 ataques de corpo inteiro com seis cels cada; as outras bibliotecas mostram ACT3, Johnny e Gyro. [Prompts da produção original](../../rework-v3-prompts.json) e [procedência](../../asset-provenance.json).

![Golpe pesado real](act4-right-188.png)
![Finalização Infinite Rotation](act4-right-320.png)

Auditoria dos 29 atlases ativos: [atlas-audit.json](atlas-audit.json). Funções e resultados dos exemplos: [tactics-browser.json](tactics-browser.json). Comparação histórica: [Super da versão 2.0](../rework-v2/infinite-rotation-v2.webm), que não demonstra a implementação atual.
