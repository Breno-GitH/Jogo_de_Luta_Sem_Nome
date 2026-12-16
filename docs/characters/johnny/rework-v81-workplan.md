# Johnny & Gyro 8.1 — plano de execução

Base conferida: `85f62db5aee77349d210d2eeeace27e1b92ecb41`, branch do PR #25 limpa e atualizada. A cópia de referência do código está em `deployment/msfd-work/j81-baseline/src`; o projeto ativo permanece na pasta existente.

## Escopo preservado

Super 8.0, seus atores/áudio/coreografia, ausência de closes faciais e escalas ficam preservados. Os 49 PNGs existentes são protegidos por hashes. Nenhum aumento de rastejamento, corrida, superpulo ou dash aéreo. Sem QTE, IA ofensiva de Gyro, recursos duplicados ou alterações globais para enfraquecer o elenco.

## Seis commits funcionais

1. **Três disparos:** Reactive Fire manual e ângulos fixos legíveis; Ambush com menos unhas básicas, Gyro independente e False Barrage; Second Chance após erro em superfície, com energia residual utilizável e curva física de Spin.
2. **Três espaciais:** Chain Hunt e Landing Trap escolhidos pelo jogador, persistentes; Remote Combat rápido com mão/torso vulneráveis e manifestações sucessivas; labirinto persistente aceitando unhas reais, saídas falsas e recursão manual finita.
3. **Chá, montaria e assistência:** primeira unha em aproximadamente 14 frames, retenção para até seis e cura somente longa; entrada física ofensiva em aproximadamente 42 frames; assistência básica sem barra e comandos adicionais sem cancelar o ataque atual de Johnny.
4. **Interações e apresentação:** Golden Resonance com preparação válida de energia de cavalaria, uma única instância breve de Ball Breaker e orçamento de impacto. Poses novas somente quando as bibliotecas aprovadas não representarem a ação. Manter modelo, escala e alpha.
5. **Comparação:** matriz 8.0 + BOT 8.0, 8.1 + BOT 8.0, 8.1 + BOT atualizado. Investigar resultados inferiores e ajustar o personagem antes de atribuir melhoria ao BOT. Separar dano direto de unhas, armadilhas, Gyro, cavalos, normais e Super.
6. **Testes, evidências e publicação:** vídeos individuais antes/depois em situações ativas, nove variantes montadas, estabilidade, TypeScript, suíte geral, navegador e LAN. Push sem força no PR #25; XAMPP somente com build validada e identificação do commit servido. Sem merge na main.

## Projeto das mecânicas a validar

- Identificadores públicos dos nove movimentos permanecem estáveis para comparar políticas e não quebrar os comandos. Nomes visíveis acompanham o prompt 8.1.
- Reactive Fire: primeira unha rápida e confiável; segundo toque autoriza outra emissão com mira escolhida no momento. Três inclinações superiores manuais, sem perseguição automática após o disparo.
- Ambush: versão básica eficiente com uma/duas unhas; Double Bank usa as duas bolas para o mesmo projétil. False Barrage libera Johnny mantendo a ordem já solicitada de Gyro. Custos avançados reservados a efeitos avançados.
- Second Chance: só erro terminal em superfície válida deixa crédito residual. Uma ativação manual consome esse crédito; nada de recriar unha já acertada. A curva altera gradualmente a velocidade de um projétil real e preserva ID/vida.
- Predator: no máximo três buracos, duração finita, sem previsão automática de aterrissagem. Chain Hunt agenda ativações espaçadas. Landing Trap ameaça verticalmente uma posição escolhida e pode ser defendida/evitada.
- Body Assault: eliminar o efeito colateral de interpretar o último ← do próprio comando como pedido automático de fuga. Self-Shot sem ferimento gráfico, primeira manifestação básica rápida, continuação manual e saída corporal previamente preparada. Partes ocultas perdem só a hurtbox correspondente; partes remotas continuam puníveis.
- Labirinto: até quatro saídas, aviso verdadeiro identificável, ameaças falsas sem dano, uma unha mantendo identidade em até três passagens. Rede persiste após recuperação, permitindo outros especiais e recarga; orçamento global de interações e vida nunca renovados por redirecionar.
- Chá: toque oferece recarga curta; retenção do próprio J já suportada pelo teclado/gamepad permite prolongar. Soltar/cancelar conserva só unidades concluídas. Proteção básica de Gyro independente, interrupção e teto de cura mantidos.
- Cavalo: aproximação física, um contato inicial defensável, embarque curto, golpes físicos sem unhas, montaria temporária e pânico após o segundo impacto aplicável. Preparação de Golden Spin deriva de deslocamento real de cavalaria, sem aumentar a locomoção rastejante.
- Checkmate: benefício básico imediato por input, sem exigir segunda seleção. Até três ordens explícitas por visita limitada; cada bola mantém sua disponibilidade/retorno. Golden Skin continua um único contato sem remover hitstun. Golden Resonance exige energia preparada e recurso avançado, sem envelhecimento permanente.

## Medição

Meta diagnóstica: aproximadamente 45–55% em políticas equivalentes, sem impor vencedores. Matriz planejada de 96 partidas por coorte: oito oponentes, dois lados, dois modos e três sementes/arenas correspondentes. Mesmos adversários, sementes, dificuldades, rounds e condições iniciais entre versões. BOT adversário preservado para isolar o efeito de alterar o controlador de Johnny.

Instrumentar contatos reais para separar dano direto de unhas por unidade consumida, dano territorial, Gyro, cavalos e Super. Registrar oportunidades/casts e acertos por movimento, tempo de recarga/preparação/recuperação, ameaças e contatos antiaéreos, aproximações e recuperação de espaço. Atribuições ambíguas devem ser explicitadas, não transformadas em precisão fictícia.

Os vídeos antes/depois usam os mesmos cenários e políticas de oponentes ativos. Vitória de BOT e testes de correção não substituem a revisão da utilidade de cada especial.
