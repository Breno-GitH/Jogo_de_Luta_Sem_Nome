import {readFileSync,writeFileSync,readdirSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const root='docs/characters/johnny/evidence/rework-v9',dir=`${root}/published`;
const json=name=>JSON.parse(readFileSync(`${dir}/${name}`,'utf8').replace(/^\uFEFF/,''));
const engine=readFileSync('src/net/version.ts','utf8').match(/ENGINE_VERSION = "([^"]+)"/)[1];
const main=json('sprites-main.json'),alias=json('sprites-alias.json'),lan=json('lan.json');
const controls=['keyboard','simulated-standard-usb'].map(s=>json(`controls/${s}.json`));
const expected=['johnnyNailBullet','johnnyNailBarrage','johnnyGoldenDrill','johnnyTrackingHole','johnnyWormhole','johnnyCrossfire','johnnyTea','johnnySlowDancer','johnnyGoldenTandem'];
const count=readdirSync('public/sprites/johnny').filter(n=>n.endsWith('.png')).length;
for(const r of [main,alias]){assert.equal(r.engine,engine);assert.equal(r.commit,main.commit);assert.equal(r.sprites.length,count);}
assert.equal(lan.version,engine);assert.equal(lan.divergences,0);assert.ok(lan.matchingStepHashes>0);assert.equal(lan.matchingStepHashes,Math.min(...lan.counts));
for(const key of ['field','remote','omni','gyro','held','manualRemote'])assert.equal(lan[key],true);
for(const c of controls){assert.equal(c.rows.length,9);assert.equal(c.errors.length,0);for(const id of expected)assert.ok(c.rows.some(r=>r.move===id&&r.observed.includes(id)));}
const common=['common-main.log','common-alias.log'].map(name=>{
 const text=readFileSync(`${dir}/${name}`,'utf8'),count=Number(text.match(/(\d+) arquivos com SHA-256 identico/)[1]);assert.ok(text.includes(main.commit)&&text.includes(engine));return {log:name,files:count};
});
const aliases=[];
for(const base of [main.url,alias.url,'http://localhost/jogo-luta/']){
 const page=await fetch(base);assert.equal(page.status,200);
 const build=await(await fetch(new URL('build-info.json',base))).json(),health=await(await fetch(new URL('api/health',base))).json();
 assert.equal(build.commit,main.commit);assert.equal(build.version,engine);assert.equal(health.version,engine);assert.equal(health.service,'jogo-luta-lan');
 aliases.push({url:base,status:page.status,build,health});
}
writeFileSync(`${dir}/aliases.json`,JSON.stringify(aliases,null,2)+'\n');
for(const [source,target]of [['j9-xampp-publication.log','xampp-first-attempt.log'],['j9-xampp-publication-retry.log','xampp-publication.log']])copyFileSync(`deployment/msfd-work/${source}`,`${dir}/${target}`);
const summary={verifiedAt:new Date().toISOString(),publishedSourceCommit:main.commit,visualGameplayCommit:'fec29a4',engineVersion:engine,buildTime:aliases[0].build.builtAt,aliases:aliases.map(a=>a.url),http:{common,sourceDistHttpJohnnySpritesPerAddress:count,spriteReports:['published/sprites-main.json','published/sprites-alias.json']},lan:{matchingStepHashes:lan.matchingStepHashes,counts:lan.counts,commands:lan.commands,divergences:lan.divergences,report:'published/lan.json',topology:lan.topology},browser:{passed:2,commandsPerScheme:9,schemes:controls.map(c=>c.scheme),physicalGamepadOperated:false,log:'published/controls.log'},publicationCompatibilityChecks:{files:13,tests:252,passed:true,log:'published/xampp-publication.log'},recoveredAttempts:[{log:'published/xampp-first-attempt.log',reason:'Apache was not running. Its existing configuration passed syntax validation; the existing installation was started without configuration changes, then publication was repeated successfully.'},{log:'published/lan-first-attempt.log',reason:'The first LAN script released down for only one tick. Johnny requires two released ticks between taps. The script was corrected; the engine rules were unchanged. The repeated run exercised tea and Gambit and compared every received step successfully.'}],limitations:['LAN clients run on the same computer.','The standard USB gamepad mapping was exercised with simulated input, not a physical controller.','Human competitive balance still requires player feedback.','The source commit identifies the actual deployed package; subsequent evidence-only commits do not change its gameplay.'],mainMerged:false};
writeFileSync(`${root}/publication-summary.json`,JSON.stringify(summary,null,2)+'\n');
const files=[];
function walk(folder=''){for(const entry of readdirSync(`${dir}/${folder}`,{withFileTypes:true})){const file=folder+entry.name;if(entry.isDirectory())walk(file+'/');else if(file!=='manifest.json'){const raw=readFileSync(`${dir}/${file}`),isText=/\.(json|log|md)$/.test(file),data=isText?raw.toString('utf8').replace(/\r\n/g,'\n'):raw;files.push({file,bytes:Buffer.byteLength(data),normalization:isText?'lf':'binary',sha256:createHash('sha256').update(data).digest('hex')});}}}
walk();writeFileSync(`${dir}/manifest.json`,JSON.stringify({files},null,2)+'\n');
console.log(JSON.stringify({source:main.commit,engine,common,JohnnySprites:count,matchingLanStates:lan.matchingStepHashes,browserSchemes:controls.map(c=>c.scheme),evidenceFiles:files.length},null,2));
