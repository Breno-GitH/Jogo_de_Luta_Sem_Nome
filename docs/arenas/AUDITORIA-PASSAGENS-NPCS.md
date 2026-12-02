# Auditoria das ligações e dos NPCs

Revisão de 30/11/2026, posterior à entrega das intervenções. Atende à troca dos comandos de passagem por arremessos de combate e à revisão dos recortes do Budokai. Giran continua descartado.

## Passagens por impacto

No modo Caótico, um golpe não defendido que leve o adversário em direção a uma passagem pode iniciar a troca de área. O sistema acompanha o recuo durante alguns quadros: o personagem não precisa estar exatamente na entrada no instante em que o ataque acerta. Andar até a porta, agachar ou pressionar baixo + provocação não troca mais a área.

As 20 ligações dirigidas são: seis entre as quatro salas do Dojo; quatro entre mansão, rua e viaduto do Cairo; seis entre ilha, porto, convés e interior de God Valley; duas entre rua e café do Anteiku; duas entre Undertown e Mr. Smoothy. O elevador pode ser acionado pelo primeiro arremesso adequado e funciona na volta, sem quatro golpes de preparação. As indicações da arena descrevem o arremesso, sem solicitar comandos simultâneos.

O lutador atingido usa a animação de reação e o outro o acompanha pela rota existente. A viagem aguarda hitstop, captura, Time Stop e cinematográficas; não interrompe uma Super. Vida e barras após o golpe, formas, placar, round, relógio e destruição por região são preservados. Ataques pendentes e comandos da viagem são encerrados; o controle volta na chegada. Um golpe defendido, um golpe para longe da passagem, KO ou recuo expirado não inicia uma viagem.

Fragmentos baixos de objetos quebrados podem ser transpostos sem salto. A auditoria pelos controles normais encontrou destroços de carga bloqueando o avanço antes da prancha de God Valley; o mesmo critério foi corrigido para os fragmentos pequenos das demais arenas. Estruturas altas preservam a colisão e a destruição próprias.

As quedas autorais de Enies Lobby/God Valley e o evento do Budokai continuam automáticos nas suas condições próprias. A viagem do Budokai continua ligada à primeira derrota e ao empate em 1–1; não depende de interação. O Clássico preserva suas regras sem transições forçadas por dano.

## Recortes e posição dos personagens

As folhas de NPCs não têm fileiras perfeitamente iguais. O recorte antigo podia cortar botas, mãos e chapéus, ou incluir fragmentos de uma pose vizinha. O registro agora encontra o intervalo transparente entre fileiras, considera a extensão lateral dos braços e isola a silhueta conectada. As poses conservam a escala de referência e um apoio na base do corpo. A preparação dos recortes acontece antes do combate.

Foram examinadas 216 poses usadas em 13 folhas: participantes e Stands, 32 grupos/reações da plateia, 16 poses do apresentador e 24 dos personagens da cena da Terra. As fileiras descartadas de Giran e de efeitos não entram na auditoria visual nem no desenho da partida.

O enquadramento normal mostra a composição inteira do anexo aprovado, sem o recorte ampliado do templo. A câmera ajusta a apresentação sem mudar controles, colisões ou o espaço de combate. A plateia ocupa três níveis de cada arquibancada lateral; os 12 grupos têm escala por profundidade e os degraus encobrem sua base. Os muros atrás do ringue ficam livres. Yamcha e Chiaotzu assistem a partir do piso lateral, sem ficar sobrepostos às cabeças do público. As entradas ofensivas continuam no ringue. Tenshinhan entra em voo; Nam salta e mergulha; Jackie Chun, Yamcha e Piccolo usam o piso. Os Stands acompanham seus usuários nas posições elevadas apropriadas do Cairo. Iggy e Polnareff entram pelas laterais da mansão. As sombras de personagens no ar são projetadas no piso.

## Poderes

Os efeitos continuam feitos por código. Horus forma três estacas junto aos braços, com preparação, vapor frio e rotação coerente com o deslocamento até a área avisada. Hierophant Green prepara as esmeraldas junto às mãos e lança duas rajadas em leque; sua armadilha mantém linhas legíveis e espaço para escapar. Cream mantém a pose de autoengolimento, o percurso limitado e a saída por recuo ou subida. Técnicas elétricas, telecinese, mergulho, investida e Kikōhō conservam aviso, contato único e origem nos respectivos participantes.

## Validação

Os testes de ligações executam golpes reais em todos os 20 sentidos, preservam recursos durante a viagem, comparam snapshots a cada quadro e verificam a devolução dos controles. Há casos negativos para comandos antigos e arremessos na direção errada, além de recuo que só alcança a entrada depois do impacto. A verificação Socket.IO usa os novos arremessos nos roteiros de rede.

As capturas de cada conjunto de poses e das ligações, os ataques dos seis participantes do Budokai e a plateia dentro do jogo ficam em [evidências da auditoria](evidencias/auditoria-passagens-npcs). O registro de entrega dessa pasta informa a versão efetivamente publicada e os resultados finais. Os testes com duas instâncias locais não equivalem a uma sessão em dois computadores físicos.

## Publicação final

Código publicado: `45a0e3ad7ff2ddc5a350d93edcd060b846d9a0b6`; motor `f3242d7112b43b11a43d3378`. Passaram 1.789 testes em 82 arquivos, TypeScript, build e 11 fluxos Playwright diretamente no XAMPP. As 20 ligações foram verificadas no navegador e com qualquer um dos dois jogadores nos testes de combate. O percurso de God Valley pelo menu e pelos controles normais passou após a correção dos fragmentos baixos.

Foram conferidas 16 intervenções, 216 poses, 27 combinações de Super no Cairo e 18 no Budokai/Serpente. A sequência de primeira derrota, viagem, empate, Shenlong, retorno e ring-out também passou com o novo enquadramento. Os testes de transporte com dois clientes Socket.IO comparam hashes de eventos e passagens, incluindo parada de tempo, desconexão/retomada e revanche.

Os dois endereços locais, `/2025/Jogo_de_Luta_Sem_Nome/` e `/2025/M.S.F.D/`, servem 244 arquivos idênticos à build por SHA-256, com backend e Socket.IO conferidos. O [registro de entrega](evidencias/auditoria-passagens-npcs/entrega.json) reúne os logs. As [capturas finais](evidencias/auditoria-passagens-npcs/final) e os [vídeos de intervenções e passagens](evidencias/auditoria-passagens-npcs/final/intervencoes/personagens-e-passagens.webm) pertencem à versão publicada. As capturas de trabalho anteriores foram preservadas; esta pasta `final` é a referência atual.
