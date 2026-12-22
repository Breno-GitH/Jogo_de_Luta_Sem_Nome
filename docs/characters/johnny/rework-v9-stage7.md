# Etapa 7 — pausa temporal, contrajogo e partidas completas

Uma regressão específica reproduziu um problema da cadeia de minas: a ativação seguinte usava `combatFrame`, que continua avançando durante Time Stop. Ao retomar, a segunda mina podia ignorar parte do intervalo. O agendamento agora conserva ticks ativos restantes na simulação do dono, com leitura compatível do deadline de snapshots anteriores. Hitstop e Time Stop preservam o intervalo, em vez de consumir o aviso durante a pausa.

As novas verificações cobrem os nove especiais congelados, retomada por snapshot, encerramento repetido em KO/fim de round/entrada, roteamento pago com duas ordens recursivas e recusa de um quarto transporte. O Relay conserva o projétil em circulação; seu retorno booleano distingue alteração de trajetória de armazenamento num portal. A cobertura antiga foi ajustada para conferir essa diferença explicitamente.

Após a correção passaram 71 testes dos arquivos de segurança, espaço e contratos migrados; uma execução adicional passou 58 testes de relógios/Relay. TypeScript passou. As gravações finais incluem os controles no Training de produção e quatro partidas completas com adversários ativos. O relatório final registra seus resultados efetivos, sem antecipar aprovação.

As comparações mantêm adversários, sementes, arenas e dificuldades. O relatório separa o motor 8.1 com BOT 8.1, o motor 9.0 com BOT 8.1 e o motor 9.0 com controlador atualizado. A taxa de vitórias, sozinha, não estabelece satisfação humana ou balanceamento competitivo.
