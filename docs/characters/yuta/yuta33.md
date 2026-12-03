# Yuta 3.3 — dupla ativa, Rainha das Maldições e permanência em Undertown

## Manifestação: combate contínuo, separado do Relay

↓↓L exige 100 de Colaboração e manifesta Rika por 720 ticks de combate ativo. Ela acompanha movimento e dash e recebe ações finitas dos comandos de Yuta. J, K e L, agachados e aéreos têm contatos próprios da parceira; os especiais de katana, Thin Ice Breaker e Dhruv também a movimentam. O impacto comum de Rika continua sujeito a alcance, defesa e colisão. Uma chamada de assistência em recuperação não bloqueia todos os ataques combinados dos normais.

Uma única ação pode aguardar a recarga curta da parceira. Ela expira se o golpe mudar, se o comando ficar antigo ou se Yuta for interrompido. Não existe uma IA atacando sozinha. Durante a forma não há oferta de QTE: o Relay cinematográfico pertence ao estado base. Na captura manifestada, o starter físico válido autoriza dois cortes de Yuta e um arremesso, com alvo registrado e liberação centralizada.

↓↓L durante a forma é Execução em Dupla: 35 de Colaboração, 18 de Super e recarga própria. Não renova a manifestação. O encerramento deixa 36 ticks de recuperação das técnicas e uma recarga de manifestação; defesa e normais continuam disponíveis. Os relógios respeitam hitstop, Time Stop, capturas, Supers e transições.

## Super: Yuta e Rika no centro da coreografia

A abertura mantém preparação de 42 ticks, alcance finito e possibilidade de defesa, esquiva ou interrupção. A cinematográfica só começa após contato válido. Foram retiradas Fala Amaldiçoada, Thin Ice Breaker e Dhruv **da Super**; essas técnicas continuam nos especiais normais.

Os oito atos usam cortes, passagem de lado, lançamento, perseguição aérea, captura, pancada descendente e contenção para Jacob's Ladder. Rika chega a 350 px na parte de maior intensidade, com 18 quadros originais de avanço, punho, captura e martelo. O raio final ganhou degraus e iluminação complementares por código. A forma já manifestada mantém Rika presente desde a abertura e usa o mesmo registro de impactos: 386 de dano antes da redução por combo. O tempo ativo gasto na preparação conta normalmente; a duração fica pausada dentro da cinematográfica.

## Undertown como área principal

A primeira subida exige 45 segundos ativos na área e dois impactos fortes separados por pelo menos quatro segundos junto ao elevador, com os dois lutadores próximos. O primeiro destravamento expira em 15 segundos. Golpes leves, impactos distantes e um lutador isolado no acesso não levam a dupla para a superfície.

Mr. Smoothy permite retorno por impacto após oito segundos. Ao voltar, outra subida fica bloqueada por 60 segundos ativos. Nenhuma rota exige segurar baixo ou apertar T. O piso horizontal foi preservado; o veículo de carga ocupa menos espaço, avisa por mais tempo e tem intervalo maior. Os destroços são menores e desaparecem mais cedo.

## Verificações

Os resultados desta revisão ficam em `evidence/yuta33/`. As evidências são do motor e do renderizador reais, incluindo o teste de teclado na tela normal de treino. `yuta33-art-provenance.json` registra a origem da nova arte e a prancha de recorte.

Foram aprovados 372 testes distintos de Yuta, combate compartilhado, Kaneki, rede, acessos e Undertown. Setenta deles foram repetidos após a revisão final dos módulos. A rede foi exercitada com servidor e dois clientes Socket.IO locais, incluindo seis cenários de Yuta e a regressão das nove arenas. Isso não equivale a um teste em dois computadores físicos.

As ideias de investida, interceptação e perseguição aérea estudadas em SoulFire e Dr Animation continuam documentadas em [yuta32-references.md](yuta32-references.md). A coreografia e os novos quadros são próprios; não foram importados sprites desses autores.

Build e publicação concluídos no commit de código `229f4f8c3ca13c0ce655199d2d0e6d8f4282b70a`, motor `33520e4ce7d832bab89b0dda`. Os dois endereços do Apache passaram na comparação de 267 arquivos com SHA-256 idêntico à build, saúde do backend e handshake Socket.IO. O Apache estava desligado e foi iniciado após checagem da configuração.

Os quatro testes de navegador da publicação passaram: os três cenários desta revisão e o Relay do estado base por teclado e gamepad standard emulado. Não havia controle USB físico conectado. Capturas, vídeos e relatórios finais estão em `evidence/yuta33-xampp/` e `evidence/yuta33-compat/`. A PR 22 permanece em rascunho para revisão visual; a publicação não inclui merge na main.
