# Yuta 4.0 — Pure Love Beam e coreografias

O comando ↓←K passa a executar `yutaPureLoveBeam`. Thin Ice Breaker saiu da lista de nove especiais, da memória de cópia, dos efeitos ativos e das rotas selecionáveis. A leitura de snapshots antigos limpa `sky`, o ataque antigo e a antiga rota espacial sem deixar capturas presas. Fala Amaldiçoada e Dhruv continuam disponíveis.

## Feixe e balanceamento

Normal: 34/18/38 ticks de preparação/atividade/recuperação; custo 24; alcance 480; três pulsos de 22+22+46 de dano bruto. Manifestada: 25/24/42; custo 30; alcance 540; quatro pulsos de 23+23+23+47. Scaling, defesa e limites globais continuam aplicados. O custo é pago ao começar e o cooldown é de 150/180 ticks ativos a partir da entrada.

A comparação foi feita com os dados reais do elenco: Ki leve de Goku tem startup 7 e dano 35; facas leves de Dio têm 11 e 38; as variantes de Asta começam em 9/15/19 com 62/85/130; as ondas de Xebec incluem 55 ou a dupla 42+48. Yuta ganha dano concentrado com preparação mais lenta, custo de energia, alcance finito e recuperação sem cancelamento gratuito. Os valores são um primeiro ajuste, sem alegar equilíbrio definitivo entre todos os confrontos.

Uma única instância de Rika assume o estado `beam`. A simulação fixa orientação, fase e âncora da boca; o desenho e a colisão usam essa mesma âncora. Cada pulso fica registrado mesmo quando erra. Só o último aplica lançamento e empurrão. A forma manifestada não é renovada pelo disparo. Interrupção, KO, fim do round e limpeza de captura removem o feixe; Time Stop pausa sua progressão.

## QTEs

Sete ações têm trajetórias, quadros e contatos próprios: Cyclone Sword, Claw Frenzy, Catapult, Double Predator, Falling Execution, Manopla de Sendai e Love Burst. As famílias existentes aproveitam essas ações com combinações diferentes. As opções finais são ataque cruzado (J), queda com katana (K) e manopla (L), filtradas antes do prompt conforme o orçamento restante.

Love Burst exige uma oportunidade confirmada, 90 de Colaboração e 24 de energia. A energia fica reservada na entrada, é consumida quando o QTE final é aprovado e é devolvida se a rota termina antes disso. O feixe curto tem dois impactos de 28+34, sujeitos ao scaling da rota; não soma os pulsos do especial normal. Distância e colisão convencional deixam de decidir o resultado após a captura cinematográfica legítima. Erro de input libera o alvo sem dano da etapa falhada.

Yuta se orienta para o adversário ao cruzar de lado; o prompt guarda sua orientação para interpretar a direção. Permanecem o limite de 13 hits/8 aéreos e uma cinemática por combo. A Manifestação Completa continua sendo combate contínuo em dupla, sem trocar os ataques normais por QTEs.

A Super R continua sendo o domínio com combate físico da dupla e finalização em Jacob’s Ladder. Nenhuma técnica copiada foi recolocada dentro da Super, e o feixe horizontal não substitui a luz descendente.

## Arte e referências

Foram criados quatro atlas próprios de 24 quadros cada: Yuta preparando/sustentando/recuando do feixe, Rika abrindo a boca e disparando, acrobacias de Yuta com a katana/manopla e movimentos completos de garras, impulso e captura de Rika. Os efeitos do feixe são desenhados por código. As rotações da katana usam poses redesenhadas, sem girar uma única imagem. A auditoria de registro usa o mesmo recorte do jogo, com espelhamento e transparência real; as pontas de duas poses largas foram protegidas contra o limite do quadro.

Estudo visual realizado nesta revisão:

- [SoulFire — showcase indicado pelo usuário](https://www.youtube.com/watch?v=nSNTOM_U_f0): quadros em 0:36 e 0:49; presença física, abertura das garras e perseguição aérea. Nenhum sprite foi extraído.
- [Bandai Namco — Yuta em Cursed Clash](https://www.youtube.com/watch?v=clhjnpN9CnA): quadros em 0:09, 0:18 e 0:21; aproximação, captura e ataque cruzado. Não foi observado o feixe nesses trechos.
- [Vergil — vignette de gameplay TGS 2011, republicação](https://www.youtube.com/watch?v=wXsc_AI4bcc): quadros aproximadamente em 0:45 e 0:54; eixo corporal durante perseguição aérea. Inspiração de movimento, sem importar arquivos.
- [Recorte do mangá — braço equipado de Yuta](https://jujutsu-kaisen.fandom.com/wiki/File:Yuta%27s_cursed_arm.png): referência visual inspecionada para o braço direito segmentado de Sendai. “Manopla de Sendai” é uma descrição usada no jogo, não um nome canônico atribuído à ferramenta.
- [Zato-1 — página oficial](https://www.guiltygear.com/ggst/en/character/zat/) e [Developer’s Backyard, vol. 8](https://www.guiltygear.com/ggst/en/news/post-1374/): inspiração de coordenação entre dois corpos, sem uma segunda IA autônoma.
- [Jujutsu Kaisen 0 — site oficial](https://jujutsukaisen-movie.jp/character/) e [referências anteriores do projeto](yuta32-references.md): identidade de Yuta e Rika. O novo conjunto adapta sua cooperação para o sistema do M.S.F.D.
- [Capítulo 178 na VIZ](https://www.viz.com/shonenjump/jujutsu-kaisen-chapter-178/chapter/24140): a página oficial exige assinatura para leitura completa. Não se declara leitura integral dos capítulos de Sendai/Shinjuku nesta revisão.

Kaneki foi estudado diretamente no motor do projeto para captura, trajetórias e liberação segura. As sete coreografias novas são adaptações originais de gameplay, sem apresentá-las como reprodução de uma sequência canônica específica. O feixe normal é uma adaptação balanceada da descarga cooperativa de Yuta/Rika; Jacob’s Ladder mantém sua identidade própria. Não há promessa de reprodução idêntica de cada pixel do anime ou de sprites de terceiros.

Os prompts e os atlas escolhidos estão em [yuta40-art-prompts.json](yuta40-art-prompts.json). As evidências do registro estão em [evidence/yuta40-art](evidence/yuta40-art).

## Validação executada

O código `2da666b1611413ed90e0a0e0b6866f7d92e15043`, motor `7d99654f26dc59cb40481c0f`, passou por TypeScript, build de produção e build LAN/XAMPP. Foram aprovados 1.033 testes automatizados em dois grupos independentes (483 + 550), incluindo oito cenários com servidor e dois clientes Socket.IO reais. Os cenários cobrem feixe normal e manifestado, Love Burst, cópias preservadas, domínio/Jacob’s Ladder, capturas, desconexão, dupla contínua e hashes de estado por tick.

Passaram quatro testes de navegador no desenvolvimento e quatro contra a publicação Apache. Os testes em jogo confirmaram os nove especiais na manifestação, as nove rotas de QTE verificadas, falha sem dano final, liberação do alvo, comandos reais de teclado, gamepad equivalente, domínio normal e manifestado com os mesmos 386 de dano e Undertown preservado. Não foi conectado hardware USB físico; o teste de controle usa a API de gamepad do navegador com o mesmo mapeamento.

Na medição local durante as gravações, o tempo de simulação/desenho do feixe teve mediana de 3,2/3,5 ms e percentil 95 de 5,2/5,1 ms, respectivamente normal/manifestado. Esses números descrevem este computador e não são uma garantia universal de FPS.

Ambos os endereços `http://localhost/2025/Jogo_de_Luta_Sem_Nome/` e `http://localhost/2025/M.S.F.D/` passaram pela comparação SHA-256 de 271 arquivos com o build, além de backend e handshake Socket.IO. Os resultados, imagens e vídeos reais estão em [evidence/yuta40-xampp](evidence/yuta40-xampp); as regressões de manifestação, Super e Undertown estão em [evidence/yuta40-xampp-compat](evidence/yuta40-xampp-compat). A integração é rastreada pelo [PR #22](https://github.com/Breno-GitH/Jogo_de_Luta_Sem_Nome/pull/22).
