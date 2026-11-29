# Continuidade de Clover e figurantes — 29/11/2026

Esta revisão continua o trabalho local da branch `arenas-pr19`. A imagem de Clover aprovada no anexo `codex-clipboard-c5602f31-99fa-4275-9647-bd5d70ff9d70.png` está em `public/arenas/clover-world.png`, com pixels idênticos ao anexo. A vista da luta, as laterais e a queda usam esse mesmo arquivo. O renderer deixou de sobrepor o campo pequeno a outra paisagem com ruínas, florestas e abismos diferentes.

O quadro principal é um recorte do mundo desenhado, registrado ao piso físico de 580 unidades. O palanque fica no fundo, com Julius adulto, Augustus, Marx e seis participantes em duas fileiras. Os observadores têm 32–44 unidades de altura, os participantes da outra disputa 51–60 e os lutadores mantêm seus próprios sprites. Os dois cristais são azuis. Yuno/Rill se aproximam, lançam magia, avançam, saltam e recuam; os quatro colegas defendem os objetivos. Não há dano dessa disputa cosmética sobre os jogadores.

Após a última correção do usuário, **Clover possui somente a arena grande central**. Foram retiradas as plataformas laterais, saliências opcionais, apoios visuais do Clássico e a plataforma temporária de cristal. Os estilhaços de mana ficam no chão e não sustentam os jogadores. As laterais permanecem abertas para queda em ambos os modos, com três vitórias para encerrar a partida. O Clássico desativa eventos perigosos; o abismo pertence à estrutura do mapa. Queda interna continua sem retirar vida.

## NPCs

Oito novos atlas contêm 240 desenhos distribuídos por 30 atores/grupos, com oito quadros por ator. Quatro poses de caminhada só se repetem enquanto o figurante percorre uma rota limitada. Ao chegar, ele para. Aviso, reação e proteção são sequências finitas; o retorno também termina. Julius, o rei, Marx, a plateia e o narrador usam gestos próprios em vez de caminhar parados. Os pés têm registro por quadro e a escala de cada ator permanece constante quando ele se abaixa ou levanta os braços. As divisões dos atlas seguem as margens transparentes reais, evitando cortar cabeças e pés.

- Dojo: alunos nos pisos de cada cômodo e jardim, com deslocamentos limitados e proteção durante os eventos de madeira.
- Budokai: público e narrador animados; a plateia pintada fixa foi retirada para não duplicar pessoas.
- Cairo: pedestres maiores na calçada, com caminhada e reação aos perigos.
- Enies Lobby: marinheiros com proporções humanas na passarela, sem bandeiras gigantes nem buracos colados sobre a arte.
- Undertown/Mr. Smoothy: Pakmar, Argit, Blukic, Driba e clientes têm sequências próprias, mantendo espécies, roupas e pés no piso de cada área.
- God Valley: piratas caminham, se protegem e voltam à postura normal.
- Clover: equipes da disputa, juízes e participantes em espera usam quadros e ações distintos.
- Anteiku: os funcionários do interior aprovados pelo usuário foram preservados; apenas os pedestres externos entram na revisão comum de caminhada.

Os quadros derivam do relógio da arena. A parada de tempo de Dio congela as rotinas e sua liberação retoma os movimentos. O desenho não altera estado de combate nem o hash LAN. Não foram modificados sprites, proporções ou atributos dos lutadores.

## Outras correções preservadas nesta entrega

Anteiku tem rua e café conectados dentro da partida, preservando HP, barras, formas e round. O café fica no segundo andar: a janela direita mostra os andares superiores dos prédios; a parede não possui a porta direta para a rua nem a escada inventada que foram rejeitadas. A passagem é pelo acesso fora do enquadramento, com subida pela escada da fachada. O interior tem reações dos funcionários, louça e intervenção breve da ukaku de Touka, com origem na escápula esquerda e paleta vermelho/laranja. A CCG e a tempestade ficam na rua.

Cada uma das três balas da salva de Enies Lobby produz dano estrutural persistente com certeza. A descida aguarda o fim da salva; as fraturas ficam no piso sem o antigo retângulo azul ou sprite de cratera. God Valley conserva sua descida. Budokai recebeu fachada e organização de torneio mais coerentes; Uchiha usa o painel e trono estudados nas referências, inclusive na versão em ruínas. Undertown tradicional, elevador de ida e volta, veículos que avançam/lançam carga/voltam de ré e dojo por arremesso continuam funcionando.

## Verificação e evidências

- `npx tsc --noEmit` e `git diff --check`.
- 71 arquivos / **1.641 testes Vitest aprovados** na execução completa. Inclui dois clientes Socket.IO com comparação do estado por tick, eventos das nove arenas, viagens de Ben/Dojo/Anteiku, reinício, quedas e regras de vitória.
- `e2e/arena-npcs.pw.mjs`: os 30 atores têm oito imagens distintas renderizadas; registro dos quadros, estado somente de leitura, congelamento/retomada nas oito arenas com NPCs e oito gravações reais.
- `e2e/arena-fidelity.pw.mjs` e `e2e/arena-structures.pw.mjs`: seis verificações aprovadas, incluindo as três camadas de Clover, queda interna, três vitórias, café/rua, três impactos de canhão, áreas inferiores, câmera e 81 combinações de Super/arena mais 18 no café/rua.
- Os JSONs ao lado das capturas registram os resultados; o tempo de desenho P95 de Clover foi 2,1 ms neste computador, sem ser uma promessa de desempenho em outros aparelhos.

Comparações: [Clover aplicado](evidencias/fidelidade/clover/depois.png), [Anteiku final](evidencias/fidelidade/anteiku-interior-final.png), [sequências de NPCs](evidencias/npcs/), [eventos e viagens](evidencias/fidelidade/), [dois ambientes de Ben e quatro do dojo](evidencias/ben-dojo/), [Supers e câmera](evidencias/estruturas/). Prompts e arquivos de origem: [fidelity-art.json](fidelity-art.json), `*-prompt.json` e `npc-*-prompts.json` nesta pasta. Os recursos foram criados com a ferramenta integrada de imagens e copiados ao projeto.

## Limites que permanecem

A extensão autoral de Clover cobre a vista usual e a queda. Enquadramentos além da pintura recebem distância atmosférica; outras arenas ainda conservam extensões modulares em zooms extremos. A revisão não declara concluído o redesenho autoral de todas essas margens.

Dois verificadores históricos de arte de Goku ainda divergem do registro antigo de hashes do motor compartilhado (`test_goku_art.py` e `test_goku_walk_clean_art.py`, incluindo `src/engine/bot.ts`). Esse arquivo e a arte dos lutadores não foram alterados nesta revisão. Os registros não foram reescritos para forçar aprovação. Testes LAN com dois clientes neste computador não substituem uma partida em dois aparelhos físicos.

O jogo local é servido pelo Apache em `/2025/M.S.F.D/` e `/2025/Jogo_de_Luta_Sem_Nome/`; ambos apontam à mesma build da pasta física `Jogo_de_Luta_Sem_Nome`. A publicação fica na branch/PR, sem merge na `main`.
