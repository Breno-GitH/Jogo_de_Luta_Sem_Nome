# Johnny 10.0 — cavalaria e ACT3 montado

A montaria recebeu 42 poses complementares no modelo aprovado, disparos com origem na mão e variantes espaciais próprias. A cavalaria de Gyro usa a mesma instância do parceiro e duas Steel Balls físicas. Fonte publicada: `ddf645ac730b65248db4bd5826502a6326cc690a`; motor `b265af8989595d9588c02d43`. Branch do PR #25, sem merge na main.

## Comportamento publicado

| Comando | Variante e regra |
|---|---|
| ↓→J | Galloping Nail Shots: frente, trás, alto e baixo; segundo disparo manual pago. Mirar para trás não gira o cavalo. |
| ↓→K | Pursuing Spin Trail: a unha descreve um arco físico e só forma o buraco quando encontra o piso. Uma unha e seu resíduo compartilham um contato. Segundo disparo tem preparação própria. |
| ↓→L | Golden Gallop Nail: orientação escolhida, núcleo compacto e bônus limitado pela rotação acumulada do cavalo. |
| ↓←J | Mounted Remote Shot: Johnny permanece vulnerável na sela e pode deslocar o cavalo; até duas ordens de braço, sem torso ou cabeça duplicados. |
| ↓←K | Dimensional Dismount: preparação montada, descida completa em oito ticks e só então absorção/retorno terrestres. |
| ↓←L | Moving Hole Pursuit: entrada acompanha a mão do cavaleiro; três origens móveis apoiadas no terreno e braços manuais. Perder a montaria encerra essa formação. |
| ↓↓J | Protected Dismount & Tea: descida e recarga parcial existentes, com cobertura física disponível. Nome terrestre atualizado para Lesson Two. |
| ↓↓K | Controlled Dismount: descida sem consumo de unha, retorno ao rastejo; preserva entrada física e duração temporária do cavalo. |
| ↓↓L | Go! Go! Valkyrie!: J Cross Riders, K Winds from Mexico, L Mounted Double Spin. Novas ordens usam o modificador de parceiro configurado, no limite de três por visita. |

Cross Riders abre uma passagem de cobertura enquanto Johnny pode escolher o próprio tiro. Winds from Mexico prepara uma investida física, com antecipação, deslocamento, contato único, bloqueio e possibilidade de erro. Mounted Double Spin reserva as duas bolas existentes e lança uma por gesto; Johnny escolhe e paga separadamente o disparo de Golden Spin. A interrupção impede a segunda emissão, preservando apenas o projétil já lançado legitimamente. Nenhuma dessas ações captura o inimigo ou pede QTE.

A saída montada de Gyro respeita piso e obstáculos, com limite de segurança. As bolas guardadas acompanham a cintura do cavaleiro. Pânico após dois impactos, golpes físicos gratuitos do cavalo e mobilidade rastejante de Johnny foram preservados.

## Arte e continuidade

`mounted-aim-v10.png` fornece 24 poses de preparação, extensão, recuo e recuperação em quatro direções. `mounted-act3-v10.png` fornece 18 poses de transferência do braço, preparação da descida e perseguição. Ambos usam escala anatômica compartilhada, células 384×320 e pivô 192/288. Não se iguala artificialmente a altura de cada pose. Prompts, referências dos modelos existentes e procedência estão em `art/johnny10/mounted-*-provenance.json`.

As 52 PNGs recebidas e cinco fontes protegidas da Super/áudio continuam idênticas ao baseline. A renderização também deixou de desenhar uma mão residual depois do encerramento da manifestação remota. As aberturas e unhas continuam usando os atlases canônicos da etapa anterior.

![Tiro traseiro na mão correta](evidence/rework-v10/mounted/mountedRear-1-f6.png)

![Braço remoto sem duplicar Johnny](evidence/rework-v10/mounted/mountedRemote-1-f30.png)

![Descida antes da absorção](evidence/rework-v10/mounted/mountedDismount-1-f15.png)

![Winds from Mexico](evidence/rework-v10/mounted/opposition-winds.png)

## Verificação

- TypeScript e builds de cliente/servidor aprovados. Permanece o aviso já existente de blocos de JavaScript acima de 500kB.
- **625 testes de Johnny/controles em 31 arquivos** aprovados na fonte final, incluindo novas verificações de direção, origem do tiro, braços, descida, interrupção, bloqueio, disponibilidade das duas bolas e snapshots.
- Regressão geral concluída nessa mesma fonte: **2.699/2.699 testes, 124 arquivos**, aprovados. Relatórios integrais comprimidos acompanham o manifesto de evidências.
- Na publicação XAMPP, o atualizador executou **252 verificações de compatibilidade**, conferiu **296 arquivos** e alinhou cliente, backend e Socket.IO. **58 PNGs** coincidem entre fonte, dist e HTTP por SHA-256.
- Revisão publicada: **20 situações nos dois lados, 140 capturas**, mais os dois painéis de poses. Alpha preparado binário, sem matte vermelho detectado, e nenhuma exceção de página.
- **Seis situações de cavalaria com oposição ativa**, três ações em cada lado: Goku ataca com Ki e avança; o motor resolve dano e pânico. Os vídeos abaixo são gravações reais do canvas. Não são imagens conceituais ou imposição de dano.
- **2.047 estados correspondentes, zero divergências**, entre dois clientes Socket.IO neste computador, pelo proxy Apache. O roteiro conquista a energia da montaria em combate e respeita o cooldown da assistência de entrada; observou tiros traseiros/altos, ACT2, braços remotos, descida, Double Spin e Winds. Máximo de duas bolas.

[Cross Riders](evidence/rework-v10/mounted/opposition-crossRide.webm) · [Winds from Mexico](evidence/rework-v10/mounted/opposition-winds.webm) · [Mounted Double Spin](evidence/rework-v10/mounted/opposition-doubleSpin.webm).

Relatórios, capturas selecionadas, hashes e gravações estão em `evidence/rework-v10/mounted/`. As verificações de gamepad usam o mapeador lógico existente; não houve teste com controle USB físico ou dois computadores distintos. Ainda restam as sinergias finais, respostas defensivas pagas e comparação completa 9.0/10.0; este checkpoint não declara concluído todo o prompt 10.0.
