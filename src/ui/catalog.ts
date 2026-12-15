import { assetBase } from "../asset-base";
import curseBalance from "../data/sasuke-curse.json";
import type { CharacterId } from "../engine/characters";
import type { Bindings } from "../game/preferences";
import { keyLabel } from "../game/preferences";
import { benId } from "../engine/ben-omnitrix";
import { xebecId } from "../engine/xebec";

export const roster: {
  id: CharacterId;
  name: string;
  style: string;
  status: string;
  prototype?: boolean;
}[] = [
  { id: 'johnny', name: 'Johnny Joestar & Gyro Zeppeli',
    style: 'Zoner/mix-up. Munição tática, rastejamento, portais e assistências temporárias de Gyro.',
      status: 'Recarga manual · Gyro contextual · Slow Dancer · Tusk ACT4' },
  {
    id: "yuta", name: "Yuta Okkotsu",
    style: "Espadachim de cooperação. Katana técnica e ataques coordenados com Rika.",
    status: "Katana · Colaboração · Rika · Amor Mútuo Autêntico",
  },
  {
    id: "samurai",
    name: "Samurai",
    style: "Espadachim técnico, com cortes rápidos e contra-ataques.",
    status: "Normais · especiais · Mil Cortes",
  },
  {
    id: "dio",
    name: "Dio Brando",
    style: "Controle de espaço utilizando The World e habilidades especiais.",
    status: "Normais do Stand · especiais · Road Roller. Sem agarrão próprio.",
  },
  {
    id: "goku",
    name: "Goku",
    style: "Combate rápido, combos aéreos, projéteis de Ki e teletransporte.",
    status: "Normais · especiais · Fúria Saiyajin",
  },
  {
    id: "luffy",
    name: "Luffy",
    style:
      "Zoner elástico, especializado em alcance e pressão de longa distância.",
    status:
      "Normais · três especiais terrestres · agarrão elástico",
  },
  {
    id: "sasuke",
    name: "Sasuke · Hebi",
    style: "Técnico híbrido. Use Kusanagi e Katon para controlar a distância e a Marca II para pressionar com Raiton e avanço aéreo.",
    status: "Nove normais · oito especiais · Marca II temporária · agarrão · Kirin",
  },
  {
    id: "kaneki",
    name: "Kaneki Ken",
    style: "Grappler de captura. Os Kagunes puxam, arremessam ou lançam o adversário.",
    status: "Normais · especiais · Chain Grabs · Centipede",
  },
  {
    id: benId,
    name: "Ben Tennyson",
    style: "Omniverse. Onze alienígenas selecionáveis pelo Omnitrix, cada um com seu estilo de combate.",
    status: "Onze formas cadastradas · transformação com L · especiais próprios · Alien X reservado",
  },
  {
    id: "asta", name: "Asta", style: "Rushdown técnico com quatro estilos de espada e perseguição aérea.",
    status: "Base jogável · 36 normais · quatro espadas · especiais e Super na próxima etapa",
  },
  {
    id: xebecId,
    name: "Rocks D. Xebec",
    style: "Capitão dos Piratas Rocks. Mistura socos e chutes rápidos com cortes de sabre de maior alcance.",
    status: "Nove especiais · Dominação do Conquistador · Pandemonium",
  },
];
export const completeRoster = roster.filter(fighter => !fighter.prototype);
export const isPrototype = (id: CharacterId) => Boolean(fighterInfo(id).prototype);
export const fighterInfo = (id: CharacterId) =>
  roster.find((c) => c.id === id)!;
export const fighterImage = (id: CharacterId) =>
  `${assetBase}sprites/${id}/base${id === "luffy" ? "-polished" : ""}.png`;
const curseDescription =
  `Marca II: ${curseBalance.durationTicks / 60} s de combate ativo, ${curseBalance.cooldownTicks / 60} s de recarga após a reversão. Amplia a mobilidade e muda os golpes.`;
function fighterPortrait(id: CharacterId, name: string, animate: boolean) {
  const still = `<img src="${fighterImage(id)}" alt="${name}" draggable="false">`;
  return (id === "sasuke" || id === benId) && animate
    ? `<picture><source media="(prefers-reduced-motion: no-preference)" srcset="${assetBase}sprites/${id}/menu-idle.webp">${still}</picture>`
    : still;
}

export function characterCards(
  name: string,
  selected: CharacterId | undefined,
  prefix = name,
  disabled = false,
  includePrototype = false,
) {
  return `<div class="character-grid" role="group" aria-label="Escolha de personagem">${(includePrototype ? roster : completeRoster).map((c) => `<label class="character-card ${selected === c.id ? "selected" : ""}" data-character="${c.id}"><input type="radio" id="${prefix}-${c.id}" name="${name}" value="${c.id}" aria-label="Selecionar ${c.name}" ${selected === c.id ? "checked" : ""} ${disabled ? "disabled" : ""}><span class="sprite-window">${fighterPortrait(c.id, c.name, selected === c.id)}</span><strong>${c.name}</strong><small>${c.prototype ? "PROTÓTIPO" : c.id === "luffy" ? "ZONER" : c.id === "dio" ? "STAND" : c.id === "goku" ? "MOBILIDADE" : c.id === "kaneki" ? "GRAPPLER" : "TÉCNICO"}</small></label>`).join("")}</div>`;
}
export function fighterHero(id: CharacterId) {
  const c = fighterInfo(id);
  return `<div class="hero-sprite">${fighterPortrait(id, c.name, true)}</div><div><span class="eyebrow">SEU LUTADOR</span><h2>${c.name}</h2><p>${c.style}</p><small class="availability">${c.status}</small>${id === "sasuke" ? `<p class="hint">${curseDescription}</p>` : ""}</div>`;
}
export function controlsContent(b: Bindings, id?: CharacterId) {
  return `<div class="controls-list">${Object.entries(b)
    .map(
      ([action, code]) =>
        `<span><kbd>${keyLabel(code)}</kbd> ${id === benId && action === "heavy" ? "Omnitrix" : id === benId && action === "ultimate" ? "Alien X (reservado)" : actionNames[action as keyof Bindings]}</span>`,
    )
    .join(
      "",
    )}<span><kbd>Esc</kbd> Pausa / voltar</span></div><p>Segure para trás para defender. Baixo + trás defende golpes baixos. Dash: segure a tecla de dash e pressione uma direção. Os comandos abaixo são relativos ao lado para o qual seu personagem olha.</p>`;
}
export const actionNames: Record<keyof Bindings, string> = {
  left: "Esquerda",
  right: "Direita",
  jump: "Pular",
  down: "Agachar",
  light: "Leve",
  medium: "Médio",
  heavy: "Forte",
  ultimate: "Super",
  dash: "Dash / Backdash",
  throw: "Agarrar",
  taunt: "Provocar",
};
export function movesContent(id: CharacterId, b: Bindings) {
  const [light, medium, heavy] = [b.light, b.medium, b.heavy].map(keyLabel);
  const atk = `${light} / ${medium} / ${heavy}`;
  const moves: Record<CharacterId, string[]> = {
    johnny: [
      `Identidade|Absolute Spin Network: dez unhas, três buracos ACT2, quatro saídas ACT3 e duas Steel Balls físicas. Johnny rasteja; Gyro é uma assistência intermitente sob suas ordens, sem QTE ou IA ofensiva.`,
      `Movimento|A/D rastejam; W dá salto curto; Shift é arrancada baixa. S+Shift: Nail Glide por 6 de Spin. ${light} nos quadros 8–18 dispara uma unha; ${medium} com uma saída preparada permite cancelar para Body Transfer. Corpos, piso e obstáculos continuam válidos.`,
      `Tusk ACT1: Nail Execution|↓→ + ${light}: disparo em 9 quadros. W mira para cima, S para baixo; neutro é horizontal. Segurar ${light} atrasa até 12 quadros. Um novo toque em ${light}, após o primeiro tiro, solicita um segundo disparo com nova mira e recuperação própria. Uma unha por emissão; segurar não repete.`,
      `Gyro’s Deadly Crossfire|↓→ + ${medium}: Johnny dispara enquanto Gyro cruza outra trajetória, quando disponível (8 de Spin). Na preparação, ${light} escolhe um tiro, ${medium} até dois ricochetes físicos/três tiros, ${heavy} dois tiros. W dispersa, trás escalona e retarda Gyro. Cada bola precisa alcançar a unha. Shift permite finta antes da soltura. Johnny recupera o controle enquanto a assistência continua.`,
      `Golden Rectangle: Eternal Pursuit|↓→ + ${heavy}: unha pesada de preparação visível, com prioridade limitada contra um projétil pequeno comum. Cria um buraco residual sem dano automático. ${light} chama Spin Transfer por 8 de Spin: W ângulo, trás perfuração elegível, S confirmação, neutro estabiliza o residual. Golden Return: uma bola com retorno manual armado pode redirecionar a mesma unha pesada ainda não acertada, se houver contato físico. Não recria munição nem vence feixes e Supers.`,
      `ACT2: Hunting Ground|↓← + ${light}: uma unha cria um buraco que percorre o piso, até três. Mantenha ${light} pressionado durante a preparação para criar outro buraco pago. Repetir sem retenção percorre os buracos existentes: frente acelera, trás recua, S estaciona, W prepara ACT3. Não renova vida nem contatos. ${medium} pede uma marca física de Gyro.`,
      `ACT3: Fragmented Existence|↓← + ${medium}: sem ponto preparado, Johnny lança uma unha contra o próprio corpo para abrir ACT3; depois a mão emerge em outra saída. O Self-Shot custa uma unha e o disparo remoto custa outra. Com buraco/marca preparado, só o tiro remoto é cobrado. W transporta parte superior para mira cruzada; toda carne exposta pode ser atingida. Após o primeiro disparo, um novo toque nos quadros 36–48 solicita outra manifestação por 6 de Spin e uma unha, com aviso de 8 quadros.`,
      `Body Transfer / Dimensional Feint|Durante ↓← + ${medium}, segure trás para escapar ou frente para usar ponto preparado. Não há uppercut ou contato automático. Shift nos quadros 10–26 finta a transferência sem reembolsar unha já disparada. Corpo principal continua vulnerável; entrada, saída e recuperação são obrigatórias.`,
      `ACT3: Dimensional Nightmare|↓← + ${heavy}: a unha entra fisicamente na rede de quatro saídas. ${light} frontal, ${medium} elevada, ${heavy} reversa quando válida, W+${heavy} rasteira. Aviso final de 12 quadros. A rede continua após a recuperação: W+${light}/${medium}/${heavy} solicita a segunda unha por 8 de Spin. W+Shift encaminha uma unha ainda viva para mais uma saída, uma vez, pelo mesmo ID e sem nova unha. S+${light}/${medium}/${heavy} solicita cobertura de Gyro.`,
      `Gyro: Absolute Territory|↓↓ + ${heavy}: 20 de Spin, zero unhas e recuperação curta de Johnny. ${light} Zeppeli Repulse físico em 8 quadros, ${medium} Whirling Fortress com três pulsos espaçados e duração finita, W+${medium} launcher antiaéreo, ${heavy} Double Steel Ball: Checkmate. Frente posiciona longe, trás perto. W+${heavy} prepara ricochete entre as bolas. Até duas ordens manuais por visita; S+${light}/${medium}/${heavy} pede a segunda por 8 de Spin. S+${medium} na preparação seleciona Golden Skin: reduz um contato elegível sem remover hitstun. Shift finta antes da soltura.`,
      `Cobertura e Golden Guard|Backdash próximo chama o recuo físico de Gyro, por 8 de Spin. ${medium} durante sua entrada troca o soco por uma defesa ativa: intercepta um único projétil pequeno elegível. Não protege de combos confirmados, feixes ou Supers.`,
      `Steel Ball Return|Só duas bolas físicas, com retorno individual. Trás+${light} durante a recuperação de Gyro arma um retorno ofensivo por 8 de Spin: aviso de 18 quadros, um contato próprio, defensável pela direção real. Sem essa ordem, o retorno não causa dano. Saltar, defender e sair da trajetória continuam válidos.`,
      `Tea Time: Last Refuge|↓↓ + ${light}: primeira unha no quadro 23; depois uma por intervalo completo de 11 quadros, até quatro. ${light}/${medium}/${heavy} durante a preparação pode pedir bola frontal/órbita/ricochete por 8 de Spin, respeitando disponibilidade. Movimento ou ataque encerra com recuperação sem conceder o intervalo incompleto. Ingestão completa cura até 4%, cooldown 18 s, teto 12% por round. Sem invulnerabilidade.`,
      `Slow Dancer|↓↓ + ${medium}: 20 de Spin, entrada por piso livre e até cinco segundos montado. Repita para desmontar. Recarga de 15 s. ${light} golpeia com a mão; ${medium} usa patas dianteiras; trás+${medium} coice traseiro; ${heavy} investe. S+${light} dispara para baixo (1 unha); S+${medium} patas baixas; S+${heavy} pisoteio. Golpes físicos gastam zero.`,
      `Especiais montados|↓→ J/K/L: Galloping Execution, Double Cavalry Crossfire com Valkyrie e Golden Gallop. ↓← J/K/L: Hunting Trail, Dimensional Evasion sem transportar o cavalo, Cavalry Nightmare. ↓↓ J/K/L: Dismount and Recovery, Controlled Dismount e Zeppeli Cavalry física. Apenas disparos reais consomem unhas.`,
      `Fuga instintiva|O segundo golpe confirmado de um combo derruba Johnny da sela, preservando dano e stun. O cavalo foge e pode atingir uma vez por colisão; é possível defender ou evitar. Agarrões e Supers encerram a montaria com segurança.`,
      `Corpo a corpo|Todos os normais no chão são físicos e gastam zero unhas. No ar: ${light} físico, ${medium} unha diagonal (1), ${heavy} Tusk descendente. S+${medium} após confirmação chama o launcher de Gyro. U agarra um alvo próximo.`,
      `Arigato Gyro: The Final Lesson|R: 100 de Spin. A unha sai no quadro 48; só contato legítimo não bloqueado confirma a cinematográfica. Sem unhas comuns, há uma única unha emergencial exclusiva da Super. A lembrança da última batalha, a queda de Gyro e a quinta lição não causam dano ao adversário. Slow Dancer transmite a rotação; ACT4 rompe a barreira e retorna ao alvo real para dez impactos limitados. Sem QTE. Erro, defesa e interrupção encerram com recuperação.`,
    ],
    yuta: [
      `Em pé|${light} Corte Curto · ${medium} Corte Diagonal · ${heavy} Corte Reforçado`,
      `Agachado|${light} Corte Baixo · ${medium} Varredura · ${heavy} Corte Ascendente`,
      `No ar|${light} Corte Aéreo Rápido · ${medium} Corte Diagonal Descendente · ${heavy} Corte Pesado Aéreo`,
      `Rika|↓ ↓ + ${light} Punho de Rika · ↓ ↓ + ${medium} Captura de Rika. Consomem energia e têm recuperação própria.`,
      `Katana|↓ → + ${light} Investida Amaldiçoada · ${medium} Corte Ascendente · ${heavy} Execução Amaldiçoada`,
        `Investida|Fecha distância. Após acertar: novo ${light} executa o Corte de Retorno; novo ${medium} confirma o arremate. Cada etapa exige comando, alcance e energia.`,
        `Ascendente|Avança, gira e lança. Após acertar, salte para perseguir com cortes aéreos ou use ↓↓ + ${light} para uma interceptação de Rika.`,
        `Execução|Sequência comprometida de três cortes: diagonal, retorno e finalização. Só o terceiro derruba. Preparação e recuperação podem ser punidas.`,
      `Técnicas|↓ ← + ${light} Fala Amaldiçoada · ${medium} Pure Love Beam · ${heavy} Shikigamis de Dhruv`,
      `Pure Love Beam|Rika concentra e dispara pela boca. 24 de energia, preparação longa, três pulsos com colisão e recuperação vulnerável. Na manifestação: 30 de energia, preparação menor e quatro pulsos. Não renova a forma nem cria outra Rika.`,
      `Memória|Uma técnica copiada bem-sucedida abre uma única cooperação com ↓↓ + ${light}, por +6 de energia. Shikigamis ativos também abrem essa oportunidade.`,
      `Fala Amaldiçoada|Preparação interrompível, alcance curto, recarga de 8 s e desgaste de vida crescente. A imobilização é breve e pode ser defendida.`,
      `Interceptação|Confirme Corte Ascendente e chame Rika enquanto o adversário estiver lançado. A posição fica definida na chamada: o soco pode errar.`,
      `Combo Relay QTE|Quando o anel aparecer, ${light} + ${medium} inicia a mini-cinemática confirmada. Neutro: dança/captura; cima: Rika Catapult; frente: cortes de retorno ou perseguição aérea; trás com 100%: revezamento total. Siga o botão temático.`,
      `Love Burst|Baixo + ${light} + ${medium} numa oportunidade confirmada, com 90% de Colaboração e 24 de energia: cortes, garras, Cyclone Sword e descarga curta. A energia fica reservada; errar antes do disparo devolve essa reserva. QTE errado não causa o impacto da etapa.`,
      `Colaboração|Uma mini-cinemática por combo, com até três trocas nas rotas avançadas. Limites globais de 13 hits e oito aéreos continuam valendo. GOOD e PERFECT garantem o impacto autorizado; MISS encerra e libera o alvo.`,
      `Rika → Yuta|Na Captura, mantenha cima para lançar ou trás para devolver. ${light} + ${medium} aceita o Relay. O QTE de cima + ${medium} pede o impulso; depois siga os cortes indicados. Frente ao iniciar oferece a rota aérea avançada.`,
      `Cortes direcionais no ar|Cima + ${medium} mantém o lançamento uma vez por combo; frente + ${heavy} avança; baixo + ${heavy} finaliza para o chão.`,
      `Manifestação Completa|↓↓ + ${heavy} com 100% de Colaboração. Por 12 segundos ativos, Rika acompanha Yuta e participa dos normais e especiais sem QTE. Cada golpe precisa alcançar o alvo e pode ser defendido. A captura combina dois cortes e arremesso. Ao terminar, há uma breve recuperação das técnicas.`,
      `Execução em Dupla|Durante a manifestação, ↓↓ + ${heavy} executa um ataque conjunto por 35% de Colaboração e 18 de Super. Não renova a duração da forma. O Combo Relay com QTE volta a ficar disponível no estado normal.`,
      `Amor Mútuo Autêntico|${keyLabel(b.ultimate)} começa o gesto do domínio. A expansão confirma após a preparação, em alcance limitado. O adversário pode sair, defender ou interromper. Yuta e Rika alternam cortes, capturas e perseguições aéreas; a Rainha das Maldições prepara a Escada de Jacó.`,
      `Combos|Leve → Médio → Forte. Corte Ascendente agachado permite cancelar em salto após acerto.`,
      `Agarrão|${keyLabel(b.throw)} em curta distância · defesa segurando para trás`,
    ],
    asta: [`Super R|Devil Union — Infinite Slash Equinox: Black Meteorite confirma a união com Liebe e uma ofensiva com quatro espadas. Asta recua para liberar o corte final remoto do céu ao chão. Exige barra cheia e acerto inicial; defesa ou erro encerram a investida.`, `Demon-Slayer|↓ → + ${light} Black Rush · ${medium} Meteor Break · ${heavy} Black Divider`, `Demon-Slasher|↓ ← + ${light} Iai Slash · ${medium} Black Flash Steps · ${heavy} Tempestade de Cortes`, `Antimagia|↓ ↓ + ${light} Black Slash (Dweller, preparação lenta) · ${medium} Causality Break (anulação e reversão limitada) · ${heavy} Anti-Magic Relay (espada atual)`, `Normais|${atk} em pé, agachado e no ar. A espada equipada determina alcance e ritmo.`, `Combos|Confirme J → K → L. Agachado + L permite perseguição com salto após acerto.`, `Relay|Após acerto, escolha uma das três espadas do grimório com novo J/K/L, conforme a HUD. Uma única escolha e finalização própria. Sem escolha, recupera com a espada inicial.`, `Mobilidade|Dash terrestre e um air dash por salto.`, `Espadas|Partidas começam com Demon-Slayer. No Treinamento, escolha as outras espadas no painel. Os especiais trocam a espada durante o ataque, inclusive ao errar. Interrompido antes do saque mantém a arma anterior.`],
    [xebecId]: [
      `Em pé|${light} Soco direto · ${medium} Golpe de Corpo · ${heavy} Corte horizontal`,
      `Agachado (${keyLabel(b.down)})|${light} Soco baixo · ${medium} Rasteira · ${heavy} Corte ascendente`,
      `No ar|${light} Soco aéreo · ${medium} Chute aéreo · ${heavy} Corte descendente`,
      `Cortes próximos de Eclipse|↓ → + ${light} Presas de Eclipse · ${medium} Dança do Conquistador · ${heavy} Carnificina Soberana`,
      `Cortes Gigantes de Eclipse|↓ ← + ${light} Fenda do Conquistador · ${medium} Dupla Fenda do Abismo · ${heavy} Três Rupturas do Abismo`,
      `Haki em área|↓ ↓ + ${light} Pulso do Conquistador · ${medium} Explosão Soberana · ${heavy} Vontade do Rei Supremo (100% Dominação)`,
      `Arremesso dos Rocks|${keyLabel(b.throw)} em curta distância`,
      `Pandemonium: A Maldição do Abismo|${keyLabel(b.ultimate)} com a barra de Super cheia. A sequência exige confirmação.`,
    ],
    ben: [
      `Normais das formas jogáveis|${keyLabel(b.light)} / ${keyLabel(b.medium)} em pé, com ${keyLabel(b.down)} ou no ar`,
      `XLR8|↓ → Turbo Rush · ↓ ← Ciclone · ↓ ↓ Deslocamento Relâmpago + ${keyLabel(b.light)} / ${keyLabel(b.medium)}`,
      `Quatro Braços|↓ → Investida · ↓ ← Agarrão Quádruplo · ↓ ↓ Palma Sísmica + ${keyLabel(b.light)} / ${keyLabel(b.medium)}`,
      `Chama|↓ → Bola de Fogo · ↓ ← Pilar de Chamas · ↓ ↓ Propulsão + ${keyLabel(b.light)} / ${keyLabel(b.medium)}`,
      `Diamante|↓ → Espinhos de Cristal · ↓ ← Muralha · ↓ ↓ Rajada de Fragmentos + ${keyLabel(b.light)} / ${keyLabel(b.medium)}`,
      `Enormossauro|↓ → Salto Colossal · ↓ ← Arma Improvisada (Carro) · ↓ ↓ Crescimento + ${keyLabel(b.light)} / ${keyLabel(b.medium)}`,
      `Feedback|↓ → Tempestade Elétrica · ↓ ← Captura Condutora · ↓ ↓ Esfera J / Feixe K + ${keyLabel(b.light)} / ${keyLabel(b.medium)}`,
      `Friagem|↓ → Sopro Congelante · ↓ ← Mergulho Glacial · ↓ ↓ Voo Fantasma + ${keyLabel(b.light)} / ${keyLabel(b.medium)}`,
      `Fantasmático|↓ → Emboscada Subterrânea · ↓ ← Caçada Espectral · ↓ ↓ Pesadelo Espectral + ${keyLabel(b.light)} / ${keyLabel(b.medium)}`,
      `NRG contido|↓ → Raio de Calor · ↓ ← Aríete ${keyLabel(b.light)} / Martelo ${keyLabel(b.medium)} · ↓ ↓ Liberação ${keyLabel(b.light)} / Contrapressão ${keyLabel(b.medium)}`,
      `NRG liberado|↓ → Raios de Calor · ↓ ← Ataques de Área · ↓ ↓ Impulso ${keyLabel(b.light)} / Recontenção ${keyLabel(b.medium)}`,
      `Gravattack|↓ → Atração / Elevação · ↓ ← Repulsão · ↓ ↓ Campo J / Planetoide K`,
      `Eco Eco|↓ → Grito Sônico · ↓ ← Duplicação (até duas cópias) · ↓ ↓ Harmonia Sônica`,
      `Omnitrix|Toque ${keyLabel(b.heavy)} para avançar. Segure por ¼ s para confirmar a forma selecionada.`,
      `Agarrão|${keyLabel(b.throw)} · adversário em solo e ao alcance`,
      "Controle USB|Y / △ · toque para avançar, segure para confirmar",
      `Alien X — Reescrita da Realidade|${keyLabel(b.ultimate)} · uma barra · cinematografia após acerto`,
    ],
    kaneki: [
      `Em pé|${atk} · soco, chute giratório e chicote Kagune`,
      `Agachado|${keyLabel(b.down)} + ${atk} · soco baixo, rasteira e lançador duplo`,
      `No ar|${atk} · soco, chute diagonal e Kagune com captura condicionada`,
      `Kagune Grab|↓ → + ${atk} · captura de alcance variável com escolha de continuação`,
      `Kagune: Four Swords|↓ ← + ${atk} · sequência de quatro Kagunes após acerto do golpe inicial`,
      `Rinkaku Rush|↓ ↓ + ${atk} · investida com impacto corporal ou captura pela ponta`,
      `Centipede · Frenesi da Kakuja|${keyLabel(b.ultimate)} · uma barra · acerte a ponta ou converta uma janela válida de U, Kagune Grab ou Rush`,
      `Captura Rinkaku|${keyLabel(b.throw)} · no chão · pode cancelar Médio em pé confirmado`,
      `Puxar|${keyLabel(b.light)} durante a captura · aproxima para continuar`,
      `Arremessar|${keyLabel(b.medium)} durante a captura · afasta e derruba`,
      `Lançar|${keyLabel(b.heavy)} durante a captura → ${keyLabel(b.jump)} no solo · combo aéreo`,
    ],
    samurai: [
      "Saque Relâmpago|↓ ↘ → + " + atk,
      "Postura de Contra-ataque|↓ ↙ ← + " + atk,
      "Corte Crescente|→ ↓ ↘ + " + atk,
      `Mil Cortes|${keyLabel(b.ultimate)} · 100 de energia`,
    ],
    dio: [
      "Lançamento de Facas|↓ → + " + atk,
      "Muda Muda Rush|↓ ← + " + atk,
      `Parada do Tempo|→ ↓ + ${keyLabel(b.heavy)} · recarga progressiva`,
      `Road Roller|${keyLabel(b.ultimate)} · 2 barras`,
    ],
    goku: [
      "Rajada de Ki|↓ → + " + atk,
      "Kamehameha|↓ ← + " + atk,
      "Teletransporte|↓ ↓ + " + atk,
      `Fúria Saiyajin|${keyLabel(b.ultimate)} · barra completa · SSJ1 apenas na cinematografia`,
    ],
    sasuke: [
      `Taijutsu em pé|Soco ${keyLabel(b.light)} · chute ${keyLabel(b.medium)}`,
      `Kusanagi em pé|${keyLabel(b.heavy)} · corte horizontal`,
      `Agachado|${keyLabel(b.down)} + ${atk} · soco baixo, rasteira e launcher`,
      `No ar|${atk} · soco, chute e corte descendente`,
      `Perseguir lançamento|${keyLabel(b.down)} + ${keyLabel(b.heavy)} → ${keyLabel(b.jump)}`,
      `Chidori Senbon|↓ → + ${keyLabel(b.light)}`,
      `Chidori Eisō|↓ → + ${keyLabel(b.medium)}`,
      `Chidori|↓ → + ${keyLabel(b.heavy)}`,
      `Katon: Gōkakyū|↓ ← + ${keyLabel(b.light)}`,
      `Katon: Hōsenka|↓ ← + ${keyLabel(b.medium)}`,
      `Katon: Gōryūka|↓ ← + ${keyLabel(b.heavy)}`,
      `Serpentes|↓ ↓ + ${keyLabel(b.light)}`,
      `Agarrão de pulso|${keyLabel(b.throw)} · adversário em solo e ao alcance`,
      `Provocação|${keyLabel(b.taunt)} · em solo`,
      `Chidori Nagashi|↓ ↓ + ${keyLabel(b.medium)}`,
      `Marca da Maldição nível 2|↓ ↓ + ${keyLabel(b.heavy)} · transformação temporária`,
      `Kirin|${keyLabel(b.ultimate)} · barra completa · confirme o golpe inicial`,
      `Avanço aéreo com asas|${keyLabel(b.dash)} no ar · um por salto na Marca`,
    ],
    luffy: [
      "Gomu Gomu no Pistol|↓ → + " + atk,
      "Gomu Gomu no Gatling|↓ ← + " + atk,
      "Gomu Gomu no Bazooka|↓ ↓ + " + atk,
      `Agarrão elástico|${keyLabel(b.throw)} · curto alcance em solo`,
      `Provocação|${keyLabel(b.taunt)}`,
      `Gomu Gomu no Jet Gigant|${keyLabel(b.ultimate)} · barra completa · confirme o Jet Pistol`,
    ],
  };
  return `<div class="move-list">${moves[id]
    .map((s) => {
      const [name, command] = s.split("|");
      return `<div><strong>${name}</strong><span>${command}</span></div>`;
    })
    .join(
      "",
    )}</div>${id === benId ? "<p>Onze alienígenas têm normais, agarrão e duas versões por especial. Friagem acumula frio e tem voo limitado. Fantasmático revela Zs’Skayr em acerto confirmado. NRG alterna entre armadura e forma energética. Diamante cria cristais, Enormossauro cresce temporariamente e Feedback absorve projéteis de energia compatíveis no início de uma guarda. Vida e energia são compartilhadas. A troca fica indisponível durante golpes sem janela de cancelamento e reações a dano.</p>" : id === "kaneki" ? "<p>Leve → Médio → Forte. Baixo + Forte → Pular → combo aéreo. Uma captura por combo. U oferece as rotas clássicas. Kagune Grab oferece nove finalizações e até cinco segundos no total. O defensor pode quebrar a captura completando os três comandos de resistência da HUD. Four Swords e a ponta do Rush oferecem finalizações próprias com J/K/L. Solte baixo entre os dois toques do Rush. Centipede assume a Kakuja durante a sequência confirmada e consome uma barra de Super.</p>" : id === xebecId ? "<p>Especiais conectados e normais fortes enchem a Dominação. A carga fica reservada para Vontade do Rei Supremo. O terceiro corte de Dança do Conquistador permite perseguir no ar após acerto. Solte baixo entre os dois toques para as explosões.</p>" : "<p>Leve → Médio → Forte. Baixo + Forte → Pular → combo aéreo. Normais podem cancelar em especiais nas janelas de confirmação. Os especiais comuns não gastam Super.</p>"}${id === "goku" ? "<p>Teletransporte no ar: leve avança, médio aparece atrás, forte persegue alvo em combo aéreo. Um uso por salto/combo. Solte baixo entre os dois toques.</p>" : id === "luffy" ? "<p>Os três especiais são terrestres. Normais aéreos continuam elásticos. Solte baixo entre os dois toques do Bazooka. Confirme Médio para Pistol ou Bazooka e Forte para Gatling. O agarrão vence a guarda, mas exige um adversário em solo e ao alcance.</p>" : id === "dio" ? "<p>The World executa todos os normais. Parada do Tempo preserva sua recarga entre rounds. Agarrão próprio indisponível.</p>" : id === "sasuke" ? `<p>${curseDescription} Solte baixo entre os dois toques. Kirin usa a barra de Super e muda de variante conforme a forma na ativação.</p>` : ""}`;
}
