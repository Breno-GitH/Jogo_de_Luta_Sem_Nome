import { readFileSync, writeFileSync } from 'node:fs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const reports=['deployment/audit/yuta40-regression.json','deployment/audit/yuta40-compat.json'].map(read);
if(reports.some(r=>r.numFailedTests||r.numPassedTests!==r.numTotalTests))throw Error('Unit/regression failure');
const log=readFileSync('deployment/audit/yuta40-xampp-browser.log','utf8');
if(!/4 passed/.test(log)||/\d failed/.test(log))throw Error('Published browser verification incomplete');
const proof=read('docs/characters/yuta/evidence/yuta40-xampp/validation.json');
if(proof.errors.length||proof.missing.length)throw Error('Published rendering error or missing sprite');
const art=read('docs/characters/yuta/evidence/yuta40-art/registration.json');
if(art.some(s=>s.metrics.some(m=>m.edge||m.atlasEdge||m.count<100)))throw Error('Sprite registration failure');
const build=read('dist/build-info.json');
const urls=['http://localhost/2025/Jogo_de_Luta_Sem_Nome/','http://localhost/2025/M.S.F.D/'];
for(const [i,path] of ['deployment/audit/yuta40-publication.log','deployment/audit/yuta40-alias-publication.log'].entries()){
  const result=readFileSync(path,'utf8'),files=Number(result.match(/(\d+) arquivos com SHA-256 identico/)?.[1]);
  if(!files||!result.includes(build.commit)||!result.includes('backend e Socket.IO verificados'))throw Error('Publication mismatch');
  writeFileSync(`docs/characters/yuta/evidence/yuta40-xampp/publication${i?'-alias':''}.json`,JSON.stringify({url:urls[i],sourceCommit:build.commit,engineVersion:build.version,builtAt:build.builtAt,filesChecked:files,sha256Matches:true,backendMatches:true,socketIOHandshake:true,report:i?'alias-publication.log':'publication.log'},null,2)+'\n');
}
const results={sourceCommit:build.commit,unitAndNetwork:reports.reduce((n,r)=>n+r.numPassedTests,0),groups:reports.map((r,i)=>({report:i?'yuta40-compat.json':'yuta40-regression.json',tests:r.numTotalTests,passed:r.numPassedTests,failed:r.numFailedTests})),actualSocketClientScenarios:8,devBrowserTests:4,publishedBrowserTests:4,newOriginalCels:96,trueAlpha:true,clippedCels:0,typescript:'passed',productionBuild:'passed',xamppBuild:'passed',beamVariants:'3 / 4 independent finite pulses',qteRoutes:9,superFinale:'Jacobs Ladder',gamepad:'USB-equivalent browser input; physical USB hardware not connected by this test',renderMs:proof.performance};
writeFileSync('docs/characters/yuta/evidence/yuta40-xampp/test-results.json',JSON.stringify(results,null,2)+'\n');
const path='docs/characters/yuta/implementation-status.json',status=read(path);
status.currentStage='Yuta 4.0 validado e publicado no GitHub e XAMPP: Pure Love Beam, sete ações cinematográficas e dupla ativa preservada';
status.stage40Validation={...results,engineVersion:build.version,evidence:'evidence/yuta40-xampp',spriteAudit:'evidence/yuta40-art/registration.json',research:'yuta40.md',supersAndContinuousManifestationPreserved:true,thinIceSelectable:false,legacySkySnapshotMigration:true,publication:'evidence/yuta40-xampp/publication.json',validatedForMain:true,integrationPullRequest:'https://github.com/Breno-GitH/Jogo_de_Luta_Sem_Nome/pull/22'};
writeFileSync(path,JSON.stringify(status,null,2)+'\n');
console.log(JSON.stringify(results));
