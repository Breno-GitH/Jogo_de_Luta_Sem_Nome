# Johnny 5.0 — execução e critérios

Base sincronizada em 12/12/2026: `9e5ce9a`, branch `codex/johnny-gyro-dupla-v1`, PR #25. Sem mudanças locais ao iniciar, sem divergência da branch remota. Projeto correto: `C:/xampp/htdocs/2025/Jogo_de_Luta_Sem_Nome`.

1. **Munição por lançamento e normais físicos.** Não cobrar ao iniciar. Uma unidade por unha realmente criada; Golden Rectangle usa uma. Normais físicos, assistência, montaria, evasão, coices e cavalaria funcionam com zero. Barrage pode começar com munição parcial e não reembolsa o que efetivamente disparou.
2. **Montaria com moveset próprio.** J físico; K coice frontal; L investida; S+J tiro baixo; S+K patas baixas; S+L pisoteio. Nove comandos montados, incluindo evasão física, portais montados, Valkyrie, chá após desmontar e cavalaria sem unhas. Manter queda/pânico, terreno, ring-out e duração finita.
3. **Gyro em cooperação limitada.** Uma instância, até três ações solicitadas manualmente numa janela curta, pagando recursos e respeitando duas bolas e confirmação. Crossfire ocupa uma região; Tandem oferece escolhas, sem captura/QTE. Golden Skin continua defesa manual; Muscle Control é reação física curta, sem retirar indefinidamente os controles. Scan e Ball Breaker são estudados como opções; não tornar habilidades temporárias canônicas em passivas permanentes.
4. **Arte original em uso.** Novas poses físicas, cavalos com articulação e peso, mudança de direção, coices, pisoteio, Valkyrie própria, Gyro e efeitos de Spin separados. Preservar ACT4 e seu beatdown, escala e orçamento de dano.
5. **Validação.** Testes de gastos por emissão, zero munição, interrupção, bolas, combos, terreno, snapshots, teclado/gamepad, BOT e dois sockets; Clássico/Caótico e espelhamento. Investigar expectativas antigas de entradas sem apagar cobertura. Inspecionar imagens e vídeos reais antes de concluir.
6. **Publicação por etapas.** Commits e push na branch existente, sem força ou merge. Publicar XAMPP somente com verificação dos arquivos servidos e backend.

## Pesquisa e distinções

O catálogo VIZ e páginas oficiais de ASBR fornecem contexto editorial e de adaptação de montaria. Índices JoJoWiki são fontes secundárias para localizar episódios do mangá, não são chamados de páginas oficiais. As primeiras tentativas de acesso direto a algumas páginas foram recusadas; seus textos indexados foram consultados.

Estudados: Golden Rectangle no desenvolvimento de ACT2 contra Sandman; diagnóstico e controle muscular de Gyro; aplicações defensivas e de tratamento; referências de Wekapipo e Ringo; Golden Spin de cavalo/cavaleiro; Ball Breaker e a diferença para ACT4; energia do coice de Slow Dancer e Rotação Infinita contra Valentine/Diego. Fontes e trechos observados serão registrados na matriz final.

Showcase de Spin observado no navegador: `https://www.youtube.com/watch?v=XFTQOqfJcNA`, trechos 0:45 (Golden Skin), 1:05 (Whirling), 1:25–1:31 (golpe/recuo e lançamento). Não importar modelos, sprites ou áudio. Janelas, custos, sequência de assistências, consumo de munição e golpes físicos montados são adaptações originais 2D do M.S.F.D.
