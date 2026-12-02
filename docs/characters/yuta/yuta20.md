# Yuta 2.0 — cooperação manual e Amor Mútuo Autêntico

O repertório de katana V4 foi preservado. Colaboração substitui o nome Sincronia e financia as continuações do parceiro. O jogador pode ignorar qualquer oferta e manter seu jogo solo.

## Comandos e recursos

- Normais J/K/L em pé, agachado e no ar continuam distintos. No ar: cima+K levanta uma vez por sequência, frente+L avança, baixo+L encerra para o chão.
- ↓→ J/K/L: Investida, Ascendente, Execução. A Investida mantém seus dois cortes opcionais por novos J e K confirmados.
- ↓← J/K/L: Fala Amaldiçoada, Thin Ice Breaker, Shikigamis de Dhruv. Fala permite corte manual após acertar e cria resistência a outra Fala durante a mesma sequência, mesmo após a passagem para Rika.
- ↓↓J: Punho. ↓↓K: Captura. Durante a captura, mantenha cima para lançamento aéreo, trás em relação à orientação de Rika para devolver a Yuta ou frente/neutro para afastar.
- Quando a HUD realmente oferecer Rika: J+K intercepta (30 de Colaboração; 25 na finalização terrestre), K+L captura (35), J+L finaliza com impacto pesado (45). A oferta dura até 36 ticks ativos e exige alvo vulnerável, altura e distância válidas, parceiro livre e recurso.
- Depois do lançamento para cima, Rika oferece Yuta por 27 ticks. J+L consome 35, faz Yuta se aproximar das mãos e o lança. Os cortes seguintes continuam manuais; não há dano só por aceitar o impulso.
- A assistência por ↓↓J durante um combo também custa 25 e conta como revezamento. Esperar o ataque de Yuta terminar não elimina esse custo.
- ↓↓L exige Colaboração 100, consome-a e manifesta Rika por 720 ticks ativos. Oferece preparação mais curta, alcance e dano moderadamente maiores, com recarga e comandos independentes. Ao terminar há 240 ticks de recuperação da Manifestação. Não restaura a Super nem zera cooldowns.
- R usa 100 de Super. A abertura é um corte de alcance limitado, defendível e com recuperação ao errar. Somente a colisão confirmada inicia a cinematográfica.

Colaboração aumenta por variedade confirmada. Cada execução recebe crédito uma vez; repetir o mesmo golpe reduz o ganho. Um contato de Rika devolve no máximo cinco pontos, abaixo de qualquer custo. No máximo dois revezamentos por sequência. A contagem só reinicia após o adversário recuperar controle por 12 ticks consecutivos. Os limites globais de lançadores e juggle continuam ativos: 13 contatos, oito aéreos e 255 ticks no máximo.

O Treinamento possui **Encher Colaboração**, separado de Encher Super. Chords usam os mesmos três botões no controle padrão; duas bordas separadas por até dois ticks são aceitas, os três botões juntos não executam uma continuação.

## Super

A sequência tem abertura com Rika, gesto do domínio, campo de katanas com ruínas e cordas mizuhiki, saque de uma katana do chão, três técnicas copiadas, golpes coordenados de Rika, Escada de Jacó e dissolução. Usa 480 ticks de cinema, oito contatos com registro único e dano reduzido conforme o combo de entrada. O último contato pode vencer o round; a apresentação termina antes da entrega do resultado. Defesa ou erro da abertura não reproduzem a sequência.

O cenário cinematográfico não altera a arena física. A saída restaura as posições de origem, limpa comandos acumulados e devolve o controle. Colaboração, tempo de Manifestação, vida e barras não são reiniciados. A Manifestação pausa o golpe do adversário e o retoma do mesmo frame, em vez de cancelar sua ofensiva gratuitamente.

## Implementação

`combo-relay.ts` contém as ofertas e custos genéricos serializáveis. `yuta-relay.ts` valida geometria, entradas, créditos e movimento do impulso; `yuta-rika.ts` controla o parceiro. `yuta-super.ts` compartilha um relógio de simulação com `yuta-super-fx.ts`. Os estados estão nos snapshots e no hash LAN, e todos os módulos de gameplay participam da versão do motor.

As barras e relógios seguem o combate ativo: hitstop, Time Stop e cinematográficas suspendem o que já era suspenso pelo motor. Colisões e dano das assistências reutilizam defesa, scaling, juggle e registro de impactos existentes. Nenhum personagem de evento das arenas foi alterado.

## Pesquisa e arte

Foram comparados os trechos já documentados de [SoulFire](https://www.youtube.com/watch?v=nSNTOM_U_f0) e [Dr Animation](https://www.youtube.com/watch?v=yy5LfZZXZdc), os quadros de Sendai e os recortes públicos de [249](https://manga-games.com/jujutsukaisen-jump-249/) e [251](https://manga-games.com/jujutsukaisen-jump-251/). A [apresentação oficial de Cursed Clash](https://en.bandainamcoent.eu/jujutsu-kaisen/news/suguru-geto-and-yuta-okkotsu-join-the-jujutsu-kaisen-cursed-clash-roster) foi consultada como outra interpretação de luta próxima e parceria. Os capítulos integrais da VIZ exigem assinatura; não se afirma leitura integral nem exibição completa dos showcases.

As novas artes são originais, com o modelo aprovado como referência: 24 cels de cortes/gesto, 24 de Rika, 18 de saque/cortes/gesto final, cenário do domínio e 12 cels da Escada de Jacó. Os efeitos principais são sprites independentes, com câmera, paralaxe e distorção complementares por código. As durações, custos, arremessos e limite de dois revezamentos são adaptações de gameplay, não regras canônicas do mangá. Não há promessa de identidade pixel a pixel com sprites de outros autores.

Prompts: `yuta20-art-prompts.json` e `yuta20-domain-body-prompt.json`. As referências de estudo não integram os assets distribuídos do jogo.
