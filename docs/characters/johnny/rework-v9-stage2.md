# Etapa 2 — disparos e artilharia

Esta etapa implementa **três dos nove especiais**. Minefield, Shell, Omnidirectional Execution, Safe Haven, Gambit e a adaptação completa da montaria ainda dependem das etapas seguintes. Não é a entrega final do rework.

## Funcionamento implementado

- **Dead Eye — ↓→J:** emissão em seis ticks, velocidade 34, mira fixa escolhida e segunda unha por novo toque entre 9–22. Variante próxima usa velocidade 26, vida curta, dano 34 e afastamento maior. Segurar J não repete tiros. Cada emissão passa pelo débito central.
- **Rotation Mortar — ↓→K:** uma unha paga viaja como semente física a uma posição selecionada. Após formação/aviso, produz uma coluna limitada de Spin. S durante preparação ou novo K curto escolhe espera; W+K ativa uma concentração esperando, W+←+K seleciona a mais recente. Novo K depois da primeira semente permite uma segunda concentração paga. Até duas, com vida finita. Sky requer uma saída elevada válida, caso contrário mantém a versão terrestre útil. Bola real pode antecipar a preparação por contato.
- **Dimensional Cannon — ↓→L:** unha perfurante de área maior, com distorção própria. S entre os ticks 4–12 escolhe carga: 12 de barra, preparação 34 em vez de 18, resistência 10 em vez de 6. A disputa recorta o comprimento físico e visual do Kamehameha; cada pulso custa resistência uma vez, com duração máxima. Esgotada a resistência, o beam volta a passar. Supers não são apagadas nem refletidas.

O Cannon normal tem preparação 18, atividade 1 e recuperação 21; o tiro gera o projétil no tick 18. O carregado conserva sua própria preparação e reinicia apenas a recuperação visível após a emissão. Contatos de projéteis comuns também consomem resistência e potência. Tudo ocorre na simulação.

## Arte e registro

Dois arquivos novos, sem sobrescrever os 49 PNGs aprovados:

- `public/sprites/johnny/arsenal-shooting-v9.png`: 12 poses, seis colunas, duas linhas, células 256×256 e pivô 128/224. Johnny permanece sentado, com o mesmo rosto, capuz, estrelas, roupas e escala anatômica de 74 px.
- `public/sprites/johnny/arsenal-fx-v9.png`: 24 cels para Mortar, perfuração dimensional, Shell e minas. Quatro linhas, seis colunas, células 256×256. As duas últimas famílias serão integradas nas etapas seguintes.

Produção pelo gerador integrado, usando diretamente `johnny-techniques-v3.png` e `spin-fx-v5.png` como referências. Os originais gerados ficaram no diretório padrão do gerador; os PNGs publicados são os atlases registrados pelo próprio pipeline do jogo, com pivôs estáveis e alpha binário. O carregador reconhece esses arquivos como já empacotados e não aplica novamente recorte/redimensionamento.

Validação dos atlases efetivamente desenhados: **zero pixels de alpha intermediário, zero pixels vermelhos visíveis**, 38.044 pixels opacos no corpo e 70.976 nos efeitos. O corpo final tem 1536×512, os efeitos 1536×1024. Nenhuma pose é um retrato facial ou um personagem em pé.

## Verificações desta etapa

- TypeScript aprovado.
- 13 testes específicos aprovados: emissão/ângulos, curto alcance, semente física, atraso manual, segunda concentração paga, condição do Sky Mortar, carga, orçamento por pulso, colisão ausente, interrupção/KO e replay.
- O teste com o loop real de Kamehameha confirma recorte temporário do beam e dano retomado após a resistência acabar; não cria invulnerabilidade.
- Build de cliente aprovado, mantendo o aviso existente de chunks acima de 500 kB.
- Primeiro teste visual no servidor de desenvolvimento falhou no carregamento da página, antes dos golpes. Repetido no build estático: **um caso passou**, gravando os três golpes contra Goku ativo. Mortar causou 72 por contato distante após sua preparação; Dead Eye interceptou salto; Cannon disputou o beam e depois cedeu à pressão restante.

Após empacotar definitivamente os PNGs, o teste visual foi repetido: um caso aprovado em 41,5 segundos. Três gravações, três capturas de contato, dados por tick e os logs estão em `evidence/rework-v9/stage2/`. Os 54 arquivos protegidos foram conferidos por SHA-256, sem alterações. A versão estável do Apache não foi substituída por esta etapa parcial.
