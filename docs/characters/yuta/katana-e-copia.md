# Katana e técnicas copiadas de Yuta

Esta revisão entrega a etapa 3. Sincronia, Manifestação Completa e a Super de Domínio continuam pendentes. Não representar esta entrega como personagem completo.

- **↓→J — Investida:** avanço com alcance suficiente para fechar uma distância de 300 px. Após acertar, novo J confirma o Corte de Retorno; após esse corte acertar, novo K confirma o arremate. Sem comando, a sequência termina. Erro, defesa, falta de energia ou janela encerrada impedem a continuação. Não há retorno do arremate à primeira etapa.
- **↓→K — Ascendente:** avanço, pequeno salto e corte em espiral que cobre adversários elevados. Após acertar, salto permite perseguir com normais aéreos; ↓↓J permite optar pela interceptação de Rika. Ambas as opções dependem de comando e usam os limites de lançamento/juggle existentes.
- **↓→L — Execução:** três cortes comprometidos, cada um com pose, volume e janela de contato próprios. Só o terceiro derruba. Sem teleporte ou perseguição automática. Defesa e distância continuam válidas.
- **↓←J — Fala Amaldiçoada:** abrir a gola, revelar os selos de olhos de cobra e presas na boca/língua e pronunciar a ordem. Custo 28, recarga de 480 ticks ativos, desgaste de vida crescente e imobilização curta. Defesa, interrupção e erro de alcance são respeitados. Um retrato animado torna os selos legíveis na escala de jogo.
- **↓←K — Thin Ice Breaker:** agarrar e tensionar a superfície do céu antes de rompê-la. Sprites de dobras/fraturas prismáticas e deformação do próprio cenário; sem grade provisória. Dano e deslocamento em alcance limitado.
- **↓←L — Dhruv:** retirar fios do cabelo e soltar pequenos shikigamis. Cabeças alongadas e sulcadas, bocas pequenas e asas negras estreitas seguem o recorte do capítulo 178. Duas rotas curvas, trilhas breves, contato limitado e expiração explícita.
- **Memória:** uma técnica copiada bem-sucedida abre uma cooperação manual com Rika, com custo adicional de 6. Shikigamis ativos também oferecem a oportunidade. Uma utilização por oportunidade, sem renovação por uma rota antiga.

As poses e formas estudam Sendai, enquanto comandos, custos, recargas, duração e rotas são adaptações de gameplay do M.S.F.D. As animações de katana estudam trechos de [SoulFire](https://www.youtube.com/watch?v=nSNTOM_U_f0) e [Dr Animation](https://www.youtube.com/watch?v=yy5LfZZXZdc), sem importar sprites de terceiros.

Referências visuais: [episódio oficial 59](https://jujutsukaisen.jp/episodes/59.php), recortes do [capítulo 178](https://manga-games.com/jujutsukaisen-jump-178/) e quadros da [adaptação de Sendai](https://manga-games.com/jujutsukaisen-anime-3rd-epi59/). O capítulo completo da VIZ não foi acessado. Comparação seletiva de quadros não equivale a assistir os vídeos completos.

Validação desta revisão: 77 testes próprios de combate; 42 de combate compartilhado/rede, incluindo 420 ticks com dois clientes Socket.IO reais e comparação de hash; quatro testes de navegador com comandos de teclado, capturas e vídeos; 180 células de corpo/retrato registradas sem corte nas bordas.

Prompts e método de criação estão em `katana-v4-prompts.json` e `copy-v4-prompts.json`. Efeitos principais usam sprites originais; a deformação de fundo, posicionamento e trilhas complementares são calculados pelo renderizador.
