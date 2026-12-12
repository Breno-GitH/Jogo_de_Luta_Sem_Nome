# Johnny Joestar 3.0 — zoner, mix-up e recursos

Branch `codex/johnny-gyro-dupla-v1`, [PR #25](https://github.com/Breno-GitH/Jogo_de_Luta_Sem_Nome/pull/25). Johnny conserva o rastejamento, impulso curto sem superpulo, nove normais, nove especiais, dez unhas, ACT1–3, Slow Dancer e fuga ao segundo golpe do combo. Gyro é uma assistência temporária comandada pelo jogador. Johnny não possui QTE.

## Nove especiais e chamadas manuais

| Comando | Função | Variação / assistência |
|---|---|---|
| ↓→J | Nail Shots: uma unha | Cima / neutro / baixo durante a preparação escolhem a trajetória fixa |
| ↓→K | Nail Barrage: três unhas, disparos separados | Só o terceiro muda de ângulo. K novamente na preparação chama Golden Ricochet: uma bola altera **uma unha existente**, preservando sua identidade. Shift nas janelas após cada disparo permite cancelar, sem devolver munição |
| ↓→L | Golden Rectangle Nail: duas unhas | J na preparação chama Spin Transfer: cima = ângulo; baixo = menor empurrão para confirmação; trás = atravessa uma interação de projétil elegível; neutro = pressão de guarda. Só uma propriedade |
| ↓←J | Wormhole Nails | Reusa uma unha recente que errou, uma única vez; sem fonte, gasta uma unha nova como semente. Portal anuncia a saída por 14 ticks. K na preparação chama Wormhole Mark: bola física marca um piso válido |
| ↓←K | Wormhole Uppercut de ACT3 | Solte a direção para o ataque próximo. Segure trás / frente no começo para Travel recuado / ofensivo curto. K após Uppercut acertado chama Launcher; precisa de contato físico e confirmação normal |
| ↓←L | Spatial Crossfire: duas unhas | Cima = saída alta descendente; trás = cruzamento limitado. K na preparação chama uma bola; L novamente chama Double Steel Balls, se ambas estiverem disponíveis |
| ↓↓J | Tea Time | Uma unha por gole completo, até quatro; cancelável com recuperação. Ingestão completa cura até 4%, teto de 12% por round e recarga de cura independente |
| ↓↓K | Slow Dancer | Montaria temporária; repetir desmonta. Preserva tiros montados, Horseback Crossfire e fuga ao segundo golpe confirmado |
| ↓↓L | Whirling Steel Ball / Golden Spin Tandem | 35 de Spin, nenhuma unha. Zona física fixa, curta, até dois contatos. J durante a ação permite Twisting Spin Punch se Gyro estiver suficientemente perto; custo adicional 6 |

As chamadas manuais de Gyro custam 8 de Spin e respeitam a disponibilidade dele e das duas bolas. Uma só assistência por vez; entrada física curta de 155 px, aproximadamente nove ticks, ação, recuperação e saída. Interromper Johnny cancela preparações; bolas já legitimamente lançadas conservam sua trajetória. Bolas retornando não causam dano.

Backdash próximo chama cobertura física de recuo. K durante sua entrada escolhe **Golden Guard**, que intercepta um único projétil pequeno elegível na janela ativa. Não concede armadura passiva, não bloqueia Super ou feixe e não rompe combos confirmados contra Johnny.

**S + Shift** executa Nail Glide: custo 6 de Spin, recarga de 100 ticks, startup e recuperação vulneráveis, sem atravessar o rival, sólidos ou falhas do piso. Teclado e controle USB usam as mesmas ações; não se adicionou uma tecla exclusiva.

## Combate e limites

As seis ideias cooperativas anteriores continuam no combate comum: Ricochet, Ambush, Launcher, Ground Predator, Horseback Crossfire e Golden Spiral. As novas chamadas diferenciam trajetória, região, defesa, posição e oportunidade de confirmação. O oponente mantém defesa e movimentação; nenhum desses golpes captura o alvo para uma cena ou garante dano sem colisão.

O chá mantém preparação de 18 ticks, unha nos ticks 32/46/60/74 e ingestão no tick 80. Movimento ou ataque encerra a postura com 12 ticks vulneráveis. A cura tem recarga de 18 s. Não há regeneração passiva de unhas, cura ao trocar estado ou munição gratuita por portais.

Estado das unhas, bolas, marcas, ângulos, Glide, cooldowns, assistências e Super integra a simulação e os snapshots. Renderização não aplica dano. O motor global conserva scaling e orçamento de combo; uma oportunidade manual de cancelamento por combo.

## Super R — Arigato Gyro: Infinite Rotation

100 de Spin e uma unha. Abertura bloqueável de alcance curto; somente contato válido captura. A coreografia de 342 ticks apresenta Golden Spin com Gyro e Slow Dancer, Infinite Nail, revelação de ACT4, uppercut, primeira rajada ORA, três golpes pesados distintos, perseguição com segunda rajada mais rápida, breve agradecimento e golpe final de Rotação Infinita. O alvo cai, é liberado e os controles retornam. Não há QTE.

25 ações visuais utilizam 20 famílias ofensivas de corpo inteiro. Dez eventos de dano únicos somam 335 no neutro, sujeitos ao scaling da entrada; muitos socos visuais não multiplicam o dano. A sequência inteira, incluindo abertura, hitstop e encerramento, ocupa aproximadamente 6,7 s a 60 Hz nos testes próximos.

ACT4 usa a mesma redução de escala em todas as poses e lados. A medição da pose em pé no navegador remove o zoom de câmera: alvo de **140,4 px contra 130 px de Samurai**. Braços erguidos alteram naturalmente a altura total da silhueta; não se redimensionam membros isolados. Não se compara o Stand à altura de Johnny rastejando.

## Arte, evidências e validação

Sete novas sheets originais: quatro bibliotecas ACT4 (96 cels), ACT3 Uppercut (18), Johnny direcionais/chá/Glide (24) e Gyro tático (24). Corpos completos, pivôs registrados, alpha e margens auditados na versão carregada. Prompts: [rework-v3-prompts.json](rework-v3-prompts.json); procedência: [asset-provenance.json](asset-provenance.json); pesquisa: [reference-matrix.md](reference-matrix.md).

As gravações reais, comparações de escala e resultados ficam em `evidence/rework-v3/`. Os testes de navegador podem regenerá-los usando `MSFD_JOHNNY_EVIDENCE_DIR`, `MSFD_JOHNNY_SCENE_EVIDENCE_DIR` e `MSFD_JOHNNY_TACTICS_EVIDENCE_DIR`. Consulte [validation-v3.md](validation-v3.md) para resultados e limites. A branch não é integrada automaticamente à main.
