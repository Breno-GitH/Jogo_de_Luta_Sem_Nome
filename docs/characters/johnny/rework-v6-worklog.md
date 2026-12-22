# Johnny & Gyro 6.0 — registro de etapas

Base preservada: d917ccb, branch codex/johnny-gyro-dupla-v1, PR #25. Implementação registrada em 96cc3f9. Build 6.0 servido pelo XAMPP e backend reiniciado, motor 7cd50a4b49e6c8ca17c73283. Sem integração à main.

## Direção visual corrigida pelo usuário

Os sprites novos gerados para 6.0 foram rejeitados. As duas PNGs que haviam sido copiadas para public/sprites/johnny foram removidas. Nenhuma imagem nova deve ser integrada. Manter a biblioteca existente de Johnny, Gyro, portais, unhas, ACT1–4, Slow Dancer, Valkyrie e Spin. Não redesenhar anatomia, roupas ou paleta. Usar quadros e efeitos já aprovados, com pivôs, escala e transições consistentes. Os resultados de geração ainda presentes fora do repositório não são entregáveis e não devem voltar ao jogo.

## Implementação e revisão

Spin Field autoritativo e serializado: dois buracos ACT2, duas saídas ACT3, escolhas de cadência e direção, precisão com retenção de J limitada, manipulação espacial no lugar do uppercut comum, território de Gyro e preparação de Super com projétil real de longo alcance. Não há QTE de Johnny.

Apresentação integrada com arte existente, emissão sincronizada aos quadros, mão remota derivada do atlas aprovado, ruptura progressiva e limpeza dos estados antigos. Os testes antigos foram adaptados à substituição de comportamento, com novas verificações de alcance, defesa, recursos e encerramento.

Primeira regressão geral 2.314/2.320; após corrigir expectativas antigas, 183/183 nos arquivos afetados. Rodada final geral 2.320/2.320. Navegador no XAMPP: 6/6 mais 2/2 regressões extras; LAN publicada: 877 hashes iguais, zero divergências. Evidências e limites constam em [rework-v6-validation.md](rework-v6-validation.md).

Pesquisa: VIZ oficial acessível como catálogo, com capítulos restritos por região/assinatura; não houve leitura integral de capítulos. JoJoWiki/Tusk indexado descreve buracos ACT2 e partes do corpo em ACT3. Vídeo de Jioufen WiCgAdt2kl0 observado novamente em trechos 2:23, 2:25, 2:45 e 2:47, sem ouvir áudio. Mantidas as referências observadas no rework 5.0. A adaptação 2D e seus custos não são regras literais do mangá/YBA.
