# Johnny 10.0 — comparação com 9.0

Foram executadas 120 partidas completas com o adversário congelado. Os três grupos usam as mesmas condições: 9.0 com os dois BOTs antigos; motor 10.0 com os dois BOTs antigos; motor 10.0 com a política atual de Johnny e o adversário antigo. Nenhuma vida, dano, vencedor ou posição foi imposto durante as partidas.

Goku: 12 condições por grupo, combinando três sementes/arenas, os dois modos e os dois lados. Outros sete adversários: 28 condições por grupo em dojo, com a mesma semente e dificuldade hard. O controlador adversário tem o mesmo SHA-256 nos seis relatórios; 22 arquivos de Goku também permanecem idênticos à fonte 9.0.

| Métrica contra Goku | 9.0 / BOT antigo | 10.0 / BOT antigo | 10.0 / BOT atual |
|---|---:|---:|---:|
| Quadros ativos | 42507 | 50143 | 35632 |
| Tempo acionável | 23.6% | 17.8% | 23.4% |
| Hitstun | 13.2% | 14.2% | 13.1% |
| Blockstun | 0.3% | 0.2% | 0.3% |
| Sem munição | 22.0% | 12.6% | 34.1% |
| Preparação | 24.0% | 23.7% | 21.0% |
| Recuperação | 25.6% | 25.9% | 20.1% |
| Cobertura física de Gyro | 41.9% | 31.9% | 40.1% |
| Dano ordinário por oportunidade comprometida | 32.5 | 33.0 | 37.9 |
| Dano recebido por quadro ativo | 0.349 | 0.380 | 0.348 |
| Unhas gastas | 436 | 434 | 457 |
| Unhas recarregadas | 226 | 190 | 249 |
| Contatos antiaéreos | 30 | 14 | 32 |
| Recuperações de espaço observadas | 31 | 31 | 38 |

As taxas acima usam o tempo ativo de cada grupo. As oportunidades contam especiais ordinários efetivamente comprometidos, não toda tecla tentada. O dano da Super fica separado. Vitória não é usada como critério único de aprovação.

## Diagnóstico de pressão com entradas idênticas

144 ensaios por versão, 300 ticks por ensaio, sem alterar Goku. Esta política não utiliza os novos acordes de Guard Push/Cancel.

| Pressão | Recebido 9.0 → 10.0 | Causado 9.0 → 10.0 | Comandos aceitos 9.0 → 10.0 |
|---|---:|---:|---:|
| ki-pressure | 58 → 58 | 1364 → 1500 | 54 → 54 |
| beam-light | 1264 → 1212 | 624 → 732 | 44 → 44 |
| beam-medium | 2724 → 2552 | 704 → 1172 | 38 → 46 |
| beam-heavy | 4034 → 3868 | 484 → 620 | 36 → 38 |
| beam-corner | 3366 → 3634 | 404 → 624 | 28 → 28 |
| teleport-melee | 4424 → 4829 | 468 → 468 | 26 → 28 |
| air-pressure | 0 → 0 | 1272 → 968 | 54 → 54 |
| empty-ammo | 1140 → 600 | 48 → 284 | 16 → 14 |

O grupo que mantém a estratégia antiga sofre mais em parte dos confrontos, e o roteiro fixo ainda piora no canto e contra teletransporte. Esses resultados são limitações reais do diagnóstico; não autorizam afirmar melhora uniforme ou conforto humano comprovado. As novas respostas pagas foram verificadas separadamente por colisões reais, navegador e clientes LAN.

Os relatórios integrais preservam uso dos nove especiais, eficiência de munição, recuperação, presença útil de Gyro, pressão aérea, aproximações, dano por origem e oportunidades de resposta. Os detalhes por adversário estão no JSON agregado. Nenhum BOT adversário ou arquivo de Goku foi enfraquecido.
