import {readFileSync,writeFileSync} from 'node:fs';
const root='docs/characters/johnny/evidence/rework-v9/',read=name=>JSON.parse(readFileSync(root+name+'.json','utf8'));
const cohorts=['baseline','mechanics-only','updated-controller'].map(read),names=['8.1 + BOT 8.1','9.0 + BOT 8.1','9.0 + BOT 9.0'];
const sum=(a,k)=>a.reduce((n,x)=>n+(x[k]??0),0),pct=(n,d)=>(100*n/Math.max(1,d)).toFixed(2)+'%',num=n=>Number(n).toFixed(2);
const summarize=c=>{
 const r=c.results,active=sum(r,'activeFrames'),nails=sum(r,'nailsSpent'),direct=r.reduce((n,x)=>n+x.damage.directNails,0),terrain=r.reduce((n,x)=>n+x.damage.traps,0);
 return{matches:r.length,wins:r.filter(x=>x.johnnyRounds>x.opponentRounds).length,active,actionable:sum(r,'actionableFrames'),hitstun:sum(r,'hitstunFrames'),blockstun:sum(r,'blockstunFrames'),empty:sum(r,'emptyAmmoFrames'),recovery:sum(r,'recoveryFrames'),gyroReady:sum(r,'gyroReadyFrames'),coverage:sum(r,'gyroCoverageFrames'),nails,direct,terrain,gyro:r.reduce((n,x)=>n+x.damage.gyro,0),damage:sum(r,'ordinaryDamage'),taken:sum(r,'damageTaken'),space:sum(r,'spaceRecoveredEpisodes'),antiAir:sum(r,'antiAirContacts'),directPerNail:direct/Math.max(1,nails),territorialPerNail:(direct+terrain)/Math.max(1,nails)};
};
const stats=cohorts.map(summarize);
const pressure=['pressure-baseline','pressure-current'].map(read);
const pressureStats=pressure.map(c=>[...new Set(c.results.map(x=>x.name))].map(name=>{
 const r=c.results.filter(x=>x.name===name);return{name,requests:r.reduce((n,x)=>n+x.requests.length,0),accepted:sum(r,'accepted'),taken:sum(r,'damageTaken'),dealt:sum(r,'damageDealt'),frames:Object.fromEntries(['actionable','hitstun','blockstun','recovery','empty','gyroReady'].map(k=>[k,r.reduce((n,x)=>n+x.frames[k],0)])),rejectedByState:r.flatMap(x=>x.requests.filter(q=>!x.starts.some(s=>s.move===x.requested&&s.t>=q.t&&s.t<=q.t+9))).reduce((n,q)=>(n[q.state]=(n[q.state]??0)+1,n),{})};
}));
const rows=[
 ['Partidas/vitórias',...stats.map(s=>`${s.wins}/${s.matches}`)],
 ['Apto a agir / quadros ativos',...stats.map(s=>pct(s.actionable,s.active))],
 ['Hitstun / quadros ativos',...stats.map(s=>pct(s.hitstun,s.active))],
 ['Blockstun / quadros ativos',...stats.map(s=>pct(s.blockstun,s.active))],
 ['Recuperação / quadros ativos',...stats.map(s=>pct(s.recovery,s.active))],
 ['Sem unhas / quadros ativos',...stats.map(s=>pct(s.empty,s.active))],
 ['Gyro disponível / quadros ativos',...stats.map(s=>pct(s.gyroReady,s.active))],
 ['Cobertura física / quadros ativos',...stats.map(s=>pct(s.coverage,s.active))],
 ['Unhas debitadas',...stats.map(s=>s.nails)],
 ['Dano direto das unhas / débito total',...stats.map(s=>num(s.directPerNail))],
 ['Dano de unhas + terreno / débito total',...stats.map(s=>num(s.territorialPerNail))],
 ['Dano de Gyro, separado das unhas',...stats.map(s=>s.gyro)],
 ['Dano comum total, sem Super',...stats.map(s=>s.damage)],
 ['Dano recebido, total',...stats.map(s=>s.taken)],
 ['Recuperações geométricas de espaço',...stats.map(s=>s.space)],
 ['Contatos antiaéreos confirmados',...stats.map(s=>s.antiAir)]
];
const table=rows.map(row=>'| '+row.join(' | ')+' |').join('\n');
const perOpponent=cohorts[0].setup.opponents.map(id=>'| '+id+' | '+cohorts.map(c=>{const r=c.results.filter(x=>x.opponent===id);return `${r.filter(x=>x.johnnyRounds>x.opponentRounds).length}/${r.length}`}).join(' | ')+' |').join('\n');
const pressureTable=pressureStats[0].map((x,i)=>{const y=pressureStats[1][i];return `| ${x.name} | ${x.accepted}/${x.requests} | ${y.accepted}/${y.requests} | ${x.frames.hitstun} → ${y.frames.hitstun} | ${x.frames.blockstun} → ${y.frames.blockstun} | ${x.dealt} → ${y.dealt} | ${x.taken} → ${y.taken} |`}).join('\n');
writeFileSync(root+'comparison-summary.json',JSON.stringify({cohorts:stats,conditions:cohorts[0].setup,pressure:pressureStats,protected:read('protected-final'),limitations:['BOT results do not establish human competitive balance or satisfaction.','The frozen 8.1 Johnny policy retains obsolete commands; mechanics-only is deliberately separated from a controller adapted to the new manual arsenal.','Actionable means idle/walk/crouch/air/landing/dash outside hitstop/capture/cinematic/temporal freeze, not every possible attack cancel.','Space recovery is a geometric episode, not causal proof of an escape.','Delayed contact attribution to a particular cast is diagnostic; total recorded contact damage is exact.']},null,2)+'\n');
writeFileSync('docs/characters/johnny/rework-v9-comparison.md',`# Johnny & Gyro 9.0 — comparação controlada

Foram executadas 288 partidas completas: três coortes de 96, com oito adversários, ambas as posições, três sementes/arenas e modos Clássico/Caótico. O controlador adversário permanece congelado na 8.1 em todas as coortes. Vida, dano, colisão, resultados e relógio seguem a simulação normal. A referência de gameplay é 16d7df2; o código do motor medido consta de cada JSON.

| Métrica | ${names.join(' | ')} |
|---|---:|---:|---:|
${table}

## Interpretação

A política antiga não foi ensinada a ativar Mortar retardado, ordenar o novo Gyro ou distinguir as saídas manuais. A coorte intermediária mede justamente essa diferença: ${stats[1].wins}/96 vitórias, contra ${stats[0].wins}/96 da referência. O controlador atualizado chega a ${stats[2].wins}/96. Esses números não são apresentados como melhora uniforme das mecânicas ou comprovação de satisfação humana. A taxa do BOT atualizado continua acima da faixa diagnóstica de paridade 45–55%.

As porcentagens usam quadros ativos do confronto, excluindo hitstop, captura, cinematográfica e congelamento temporal. “Apto a agir” conta idle, caminhada rastejante, agachado, ar, aterrissagem e dash; não contabiliza todas as janelas possíveis de cancelamento. Dano recebido é total e os confrontos têm durações diferentes. Recuperação de espaço significa passar de distância menor que 130 para maior que 300 em até 120 ticks; é geometria observada, sem atribuição causal automática. Atribuição de um contato atrasado ao cast original é diagnóstica; a soma do dano real é exata.

## Adversários, mesma política congelada

| Adversário | ${names.join(' | ')} |
|---|---:|---:|---:|
${perOpponent}

## Pressão fixa de Goku, com as mesmas entradas

144 cenários por versão, 300 ticks cada: oito políticas × nove comandos × duas orientações. O oponente ataca quando está livre; Johnny usa o buffer normal. Solicitações durante stun, recuperação, falta de munição ou cooldown continuam podendo ser rejeitadas. As políticas são congeladas: não adaptam a direção de preparação ou as continuações aos comandos novos. Por exemplo, voltar a defender para trás durante a preparação pode escolher a região próxima do Mortar. Esse limite é preservado na comparação.

| Política | Aceitos 8.1 | Aceitos 9.0 | Hitstun 8.1 → 9.0 | Blockstun | Dano causado | Dano recebido |
|---|---:|---:|---:|---:|---:|---:|
${pressureTable}

O diagnóstico de ki/aéreo nesta distância tem limitações e pode registrar zero dano recebido; não comprova imunidade. O caso de teletransporte e o canto continuam exigindo leitura e defesa. Não foi introduzido combo breaker. A aceitação de Shell na primeira janela legal após blockstun, a disputa física finita de Kamehameha e a punição da mão remota também têm testes de contato específicos.

[Referência](evidence/rework-v9/baseline.json) · [Mecânicas com BOT congelado](evidence/rework-v9/mechanics-only.json) · [Novo controlador](evidence/rework-v9/updated-controller.json) · [Pressão atual, entradas e estados](evidence/rework-v9/pressure-current.json) · [Resumo legível por máquina](evidence/rework-v9/comparison-summary.json).
`);
console.log('Comparison written:',stats.map(s=>({matches:s.matches,wins:s.wins,gyro:s.gyro})));
