# ACT3 — corpo, evasão e aberturas móveis

Este checkpoint substitui os três comandos espaciais públicos. Não conclui todo o 10.0: ordens canônicas de Gyro, Golden Skin por contato, revisão da cavalaria e comparação final 9.0/10.0 continuam na sequência de trabalho.

## Ações executadas pelo motor

- **↓←J — Where's My Upper Half?!**: Self-Shot de uma unha no quarto tick, dispensada por uma abertura preparada válida. Seis poses desenhadas de absorção, pernas expostas e até três tiros manuais. J/K pedem braço frontal; L pede torso traseiro. S seleciona saída baixa; W exige origem preparada para a variação elevada. Cada emissão ofensiva paga outra unha e apresenta antecipação. Shift pede retorno antecipado.
- **↓←K — Send Me Down the Hole!**: absorção, janela curta de ausência corporal completa e retorno em poses próprias. Pode cortar um único projétil pequeno elegível em contato com a abertura; não remove beams persistentes ou Supers. Retorno ao mesmo ponto por padrão; tiro manual, S+K para saída previamente preparada ou S+L para adiar quatro ticks uma única vez. Nenhuma fuga de hitstun ou uppercut.
- **↓←L — You Cannot Escape the Spin**: três origens móveis, apoiadas no piso, com direção, distância, vida e parada por terreno. Não há primeiro tiro automático. A manifestação prende a origem até se recolher; até três ordens manuais espaçadas. A mão pode ser recolhida em finta. Reencaminhar uma unha existente mantém ID, vida e orçamento, custa Spin e exige contato com a entrada.

Uma tentativa de recursão autoriza uma passagem, não todas as passagens posteriores pelo mesmo local. O teste encontrou e corrigiu essa reentrada indevida. Acertos usam colisão normal; nenhum QTE, captura ou dano garantido foi adicionado.

Entradas recursivas fora do campo, abaixo do piso ou dentro de sólidos são rejeitadas antes do custo de Spin. Manifestações sucessivas não exibem braço e torso ao mesmo tempo; a cabeça da origem fica recolhida enquanto o torso remoto existe. O retorno usa a sequência desenhada após a retração, com relógio serializado.

Os comandos ACT3 descem da sela antes de absorver o corpo. A revisão das apresentações exclusivas de cavalaria permanece uma etapa separada. O cancelamento defensivo pago após bloqueio real ainda não foi adicionado.

## Arte efetivamente usada

As quatro linhas do atlas original `spatial-body-v10.png` agora são registradas: Spinning Claw, absorção, braço e torso. A escala anatômica é compartilhada com o Johnny de 74px, sem ampliar a cabeça como um retrato. Braços têm pivô na manga, torsos na cintura e pés no piso. O corpo parcialmente oculto usa poses desenhadas, sem recorte retangular de um corpo inteiro. A ausência completa é controlada pela simulação e não mantém hurtboxes fantasmas.

O atlas preparado no navegador contém 60.111 pixels opacos, zero pixels semitransparentes e zero matte colorido detectado, em 1536×1024. A verificação numérica não substitui a revisão visual. O PNG fonte e os 57 arquivos protegidos permanecem intactos.

## Verificação

- 22 testes específicos de ACT3 aprovados; 36 testes de ACT3 e segurança aprovados após a correção da recursão. Incluem duas orientações, interrupção, KO, memória de estado, Time Stop, munição, corpos expostos, retorno e limite de ordens.
- TypeScript e build de revisão aprovados; permanece o aviso já existente de bundles acima de 500kB.
- `e2e/johnny10-act3.pw.mjs`: oito situações (quatro ações × dois lados), 88 capturas, zero erros de página. O teste encontrou uma falha de legenda da HUD, corrigida antes desta execução aprovada.
- `e2e/johnny9-spatial.pw.mjs`: três situações com oposição ativa aprovadas. Goku caminha, ataca e utiliza projéteis/Kamehameha; contato do ACT2 e contra-ataque manual do ACT3 foram observados no motor real. Gravações são capturas reais do canvas, sem arte conceitual ou imposição de dano.
- Suíte geral: **2.611/2.611 testes** aprovados antes das últimas guardas de origem e continuidade anatômica. Após essas mudanças delimitadas: **542/542 testes de Johnny, em 26 arquivos**, aprovados, incluindo 27 casos específicos de ACT3. Relatórios integrais comprimidos em `evidence/rework-v10/act3/general-before-final-guards.json.gz` e `johnny-release.json.gz`.
- Fonte publicada no Apache: `a01874d251efdaa875ba42f8f854845ea9ba2e49`, motor `66333086f71b1a686865685d`. O publicador repetiu **252 testes de compatibilidade**, compilou cliente/servidor e conferiu **296 arquivos**. Os **55 PNGs** de Johnny coincidem entre fonte, dist e HTTP.
- Os dois testes visuais foram repetidos na publicação: **88 capturas e três situações com oposição ativa**, sem erro de página. Os novos retornos de fragmentos estão nessa execução final, não somente na build de revisão.
- **937 estados correspondentes, zero divergências** entre dois clientes Socket.IO reais, através do proxy Apache no mesmo computador. O roteiro observou braço e torso disparando, corpo totalmente oculto, origens móveis, ACT2, unha compacta, Gyro e duas bolas físicas. Limite máximo observado de três saídas. Não se trata de dois computadores físicos ou de comprovação de equilíbrio competitivo humano.

## Evidências da versão publicada

![Braço e corpo parcialmente absorvido](evidence/rework-v10/act3/upper-1-f17.png)

![Torso traseiro e contato confirmado](evidence/rework-v10/act3/upperRear-1-f22.png)

![Evasão com corpo oculto](evidence/rework-v10/act3/evade-1-f17.png)

![Origem móvel e torso na escala do personagem](evidence/rework-v10/act3/omni-1-f62.png)

[ACT2 contra aproximação](evidence/rework-v10/act3/opposition-mine.webm) · [ACT3 contra Kamehameha](evidence/rework-v10/act3/opposition-shell.webm) · [Origens móveis contra oposição](evidence/rework-v10/act3/opposition-omni.webm).

Relatórios, logs e hashes estão em `evidence/rework-v10/act3/`. A gravação completa do teste de oito situações permanece local em `test-results`, com aproximadamente 20MB; os vídeos de canvas acima acompanham o repositório. O checkpoint foi publicado sem mesclar na main.

Os fixtures controlam situação inicial e entradas; não representam uso de um controle USB físico. Os testes antigos de minas continuam exercitando leitura de estado legado com sementes efetivamente pagas pelo ACT2 atual. O comando público de Minefield não foi reativado.
