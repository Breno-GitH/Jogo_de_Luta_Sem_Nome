# Rika 5.0 — reconstrução aprovada

O modelo mestre foi aprovado pelo usuário antes da produção das animações.
As referências de rosto e escala orientaram um novo desenho com olho integrado às dobras verticais, boca alongada, caixa torácica irregular, braços completos e região inferior espectral.

## Biblioteca integrada

- Normal: oito atlases de 12 quadros, altura de referência de 210 px.
- Manifestação: cinco atlases de 12 quadros, altura de referência de 270 px.
- Pure Love Beam: dois atlases próprios de 12 quadros, um para cada forma.
- Super colossal: oito atlases próprios de seis quadros, apresentação de 520–620 px.
- Yuta: atlas de 24 quadros; as seis poses com manopla foram substituídas por mãos descobertas e katana.

Total: 228 quadros novos da Rika e um atlas corrigido de Yuta.
As sheets da Rika usam três colunas, com quatro linhas para gameplay e duas para a Super.
Os sprites antigos permanecem no histórico de assets, mas não são carregados nem desenhados pelo renderer atual.

## Integração

O estado serializado de Rika seleciona animações de preparação, contato, recuperação e retorno.
O modo manifestado utiliza suas próprias poses de acompanhamento, garras, cobertura, captura e lançamento.
O Pure Love Beam utiliza a mesma instância de Rika e mantém a colisão determinística existente; as coordenadas da boca são específicas dos novos quadros.
Os QTEs mantêm as regras de confirmação e os contatos garantidos depois de uma entrada válida.
Na Super, as novas poses colossais acompanham os impactos e a trajetória controlada da vítima. Jacob's Ladder continua como finalização; o dano total permanece em 386 sem scaling.
Os cortes de retorno de Yuta substituem visualmente a antiga manopla; o identificador interno da rota é preservado para compatibilidade.

## Produção e inspeção

As artes foram produzidas com a ferramenta de geração de imagens integrada.
O conjunto de prompts, fontes e correções está em production.json; model-master.png registra o modelo aprovado.
O importador conserva os pixels opacos e suas coordenadas, remove alpha residual inferior a 128 e pixels opacos isolados, sem redimensionar ou redesenhar a anatomia.
O relatório imports.report.json registra cada arquivo final.

O inspetor executa o mesmo recorte do jogo e verifica os 228 quadros: alpha binário, ausência de pixels magenta opacos, bordas externas livres, quadros presentes e distintos.
As provas de recorte e espelhamento estão em ../evidence/rika50-art.
As capturas e gravações de execução real estão em ../evidence/rika50-final e ../evidence/rika50-game.
Essas verificações técnicas não substituem o julgamento artístico do usuário.

## Verificação reproduzível

1. Executar deployment/audit/yuta/import-rika50.mjs para importar as fontes geradas, quando disponíveis no computador original.
2. Executar deployment/audit/yuta/inspect-rika50.mjs.
3. Executar os testes unitários Yuta, o teste yuta-network e o teste compartilhado combat.
4. Executar e2e/rika50.pw.mjs, e2e/rika-selection-polish.pw.mjs, e2e/yuta40.pw.mjs e e2e/yuta-manifest.pw.mjs.
5. Gerar build:lan e verificar os dois endereços Apache com scripts/check-msfd-publication.mjs.

O gamepad foi testado por entradas equivalentes no navegador. Não foi conectado um controle USB físico nesta validação.

Uma execução adicional da prova de captura foi invalidada por um conflito entre os nomes dos relatórios dos inspetores de Yuta e Rika. O relatório de Yuta passou a usar yuta-body-registration.json, o registro dos 23 atlases de Rika foi restaurado e a prova foi reexecutada. O teste agora recusa explicitamente um relatório com esquema incorreto.
