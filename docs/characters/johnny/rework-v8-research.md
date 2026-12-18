# The Final Lesson — diagnóstico e referências

## Medição anterior às alterações

Base: `8e542c9283de4a21fb59b8bcfaea889258f8c57c`. Relatório reproduzível: [before.json](evidence/rework-v8/before.json), gerado por `scripts/benchmark-johnny.ts` no motor real, sem alterar vida, resultado ou regras de round.

40 partidas completas de BOT difícil, dez oponentes, dois lados, Dojo clássico/interativo, sementes 731/732. Johnny venceu 8 partidas e 24 rounds; os oponentes venceram 64 rounds. Cobertura útil de Gyro: 17,40% dos 173.811 quadros ativos observados. Preparação: 40.719 quadros; recuperação: 40.099. São uma amostra de BOT, não uma taxa competitiva de vitórias. A medição não é prova visual e não determina sozinha o balanceamento.

O código confirma os problemas: Bullet exige 12+1+24 quadros; Tandem prende Johnny por 67 quadros apesar de Gyro ter uma simulação independente; o labirinto mantém seu controlador preso ao ataque de 109 quadros; o primeiro benefício do chá só chega após 32 quadros; Gyro espera 110/170 quadros mesmo quando outra bola já está disponível. O corpo que desaparece visualmente em ACT3 conserva a hurtbox original inteira. A rede limita ACT2 a dois buracos e ACT3 a três saídas.

## Fontes consultadas e aplicação

As páginas abaixo foram consultadas por texto indexado/página pública. Não foram lidos capítulos completos de mangá nesta sessão; os acontecimentos são uma adaptação cinematográfica do jogo, com separação entre memória e alvo real.

| Fonte | Estudo aplicado |
|---|---|
| [Tusk](https://jojowiki.com/Tusk) | ACT1 dispara unhas; ACT2 deixa rotação residual móvel; ACT3 transporta o corpo; ACT4 depende da energia do cavalo. Não conceder mobilidade convencional. |
| [Spin](https://jojowiki.com/Spin), [Steel Ball](https://jojowiki.com/Steel_Ball) | Duas bolas reutilizáveis, controle muscular, transferência, Scan e ricochetes físicos. Scan depende de contexto canônico; não é leitura permanente dos inputs. |
| [Capítulo 85 — índice/sinopse](https://jojowiki.com/SBR_Chapter_85) | Queda de Gyro, compreensão de Johnny e impulso do cavalo orientam a narrativa. A cronologia será condensada, sem representar a animação como reprodução literal de páginas. |
| [Gyro ASBR](https://jojowiki.com/ASBR/Gyro_Zeppeli) | Recursos separados das bolas, montaria, Scan e Golden Spin. |
| [Patch oficial ASBR](https://media-center.bandainamcoent.eu/games/jojo/patch-notes/JOJOASBR-UpdatePatchVersion1-6v2.pdf) | O retorno ofensivo da bola tem regras de interrupção. Não transformar assistência em quebra de combo. |
| [Valentine oficial ASBR](https://jojoasbr.bn-ent.net/character/character.php?chara=j5iy8hwc) | Modelo visual efetivamente inspecionado: cabelos em cachos, casaco claro, pernas segmentadas; D4C azul/ciano e rosa, orelhas longas e costuras. Apenas referência, sem importar a arte. |
| [Ball Breaker](https://jojowiki.com/Ball_Breaker) | Silhueta estreita curvada, aba larga lateral, cabeça comprida, pontos rosados, anatomia própria. Imagem de aparência efetivamente inspecionada; não reutilizar ACT4 recolorido. |
| [YBA Tusk ACT4](https://your-bizarre-adventure.fandom.com/wiki/Tusk_(Act_4)), [Beatdowns](https://your-bizarre-adventure.fandom.com/wiki/Beatdowns) | Ritmo de duas rajadas ORA, golpes pesados intermediários e queda final. Valores de versões diferentes não são transferidos. |
| [Vídeo YBA consultado](https://www.youtube.com/watch?v=Ta4e0qcVcGw) | Reprodução aberta e trechos verificados; o guia tem montagens e os quadros observados não demonstram um beatdown completo. Não alegamos ter jogado Roblox ou validado seu balanceamento atual. |
| [Doctor Strange — guia Capcom](https://static.capcom.com/umvc3/manuals/04A_Doctor_Strange.pdf) | Orbes preparados modificam projéteis, preparando pressão com recuperação punível. Rede de interações, sem acumular todos os bônus. |
| [Hilda — manual oficial](https://www.arcsystemworks.jp/uniclr/manual-ps4/en/character/hilda.html), [gameplay](https://in-birth.fandom.com/wiki/Hilda/Gameplay) | Ameaças em alturas e tempos distintos. Evitar baixo e overhead inevitáveis no mesmo quadro. |
| [Carl — manual oficial](https://www.blazblue.jp/cf/manual-ps4/character/carl.html) | Liberação do lutador enquanto a entidade executa a ordem. Gyro continua intermitente e sem IA ofensiva. |
| [Nu-13 — estratégia](https://mail.dustloop.com/w/BBCF/Nu-13/Strategy), [Dormammu](https://archive.supercombo.gg/t/the-ultimate-dormammu-thread/130272) | Cobertura de regiões, preparação protegida e risco de recovery. Não importar teleporte/mobilidade ou regras de equipes 3v3. |

Os estudos anteriores de Venom, JP, Testament, Happy Chaos, Axl, Rachel, Peacock, Erron Black, Quan Chi, Zato, Rosalina e jogos de equipes permanecem registrados em [rework-v7-research.md](rework-v7-research.md). Eles são referência complementar, não substituem a medição atual.

## Correções visuais com as referências do usuário

A referência enviada em 14/12 determina o Valentine de roupa rosa/magenta e D4C ciano/rosa. O primeiro D4C produzido foi descartado: a cruz no peito, a calcinha rosa e as placas de joelho inventavam uma armadura que não corresponde ao modelo. A substituição foi redesenhada com rosto estreito, projeções longas e achatadas, costuras rosadas ao longo dos membros e manchas escuras orgânicas no tronco. [D4C](https://jojowiki.com/D4C) e o [modelo de All-Star Battle R](https://jojowiki.com/File:ASBR_D4C_Model_1-2.png) complementam a identificação; nenhum sprite desses projetos foi importado. O registro de produção está em [rework-v8-d4c-prompts.json](rework-v8-d4c-prompts.json).

As orelhas entram na altura total de 180 px de D4C; o corpo abaixo delas mantém proporção humana diante de Valentine. ACT4 conserva os próprios sprites aprovados em aproximadamente 140 px. Johnny mantém uma escala anatômica única nas seis poses de atuação: sentar ereto e inclinar-se mudam a altura da silhueta, sem redimensionar cada pose pelo seu retângulo. Os closes do rosto foram removidos do estado da Super e da apresentação; a terceira linha de estudos não é carregada no atlas usado pelo jogo.

## Regras de implementação

- Manter os 43 PNGs aprovados bit a bit; registrar seus hashes na medição anterior. Novas poses ficam em arquivos separados.
- Dez unhas, duas bolas, três buracos ACT2 e quatro saídas ACT3. Cada entidade mantém identidade, vida e contatos finitos.
- Separar o tempo de Johnny do tempo das ordens e da rede; interrupções, captura e round continuam encerrando/controlando os estados.
- Prioridade de projétil usa contato físico e orçamento finito, preservando Supers.
- Comparar novamente a mesma amostra após mudanças, sem fabricar a meta de cobertura ou resultados.
- A nova Super precisa de arte, narrativa, testes e gravação própria. A etapa de combate não será apresentada como conclusão dessa cinematográfica.
