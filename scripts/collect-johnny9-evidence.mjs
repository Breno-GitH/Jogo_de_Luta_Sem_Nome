import {readFileSync,writeFileSync,readdirSync,mkdirSync,copyFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root='docs/characters/johnny/evidence/rework-v9/final',proof=[];
function copy(source,name,folder){
 const target=`${root}/${folder}/${name}`;mkdirSync(`${root}/${folder}`,{recursive:true});copyFileSync(`${source}/${name}`,target);
 const isText=/\.(json|log|md)$/.test(name),raw=readFileSync(target),data=isText?raw.toString('utf8').replace(/\r\n/g,'\n'):raw;
 proof.push({file:`${folder}/${name}`,bytes:isText?Buffer.byteLength(data):statSync(target).size,normalization:isText?'lf':'binary',sha256:createHash('sha256').update(data).digest('hex')});
}
const browser='deployment/msfd-work/j9-release-browser',superDir='deployment/msfd-work/j9-release-super',defense='deployment/msfd-work/j9-release-defense';
for(const [source,folder]of [[browser,'browser'],[superDir,'super'],[defense,'defense']])for(const name of readdirSync(source).filter(n=>/\.(json|webm)$/.test(n)))copy(source,name,folder);
const frames={johnnyNailBullet:[12,32],johnnyNailBarrage:[42,53],johnnyGoldenDrill:[32,42],mine:[44,115],shell:[32,44],omni:[32,60],haven:[32,54],deception:[10,22],puppeteer:[54,100],interception:[32,84]};
for(const name of ['johnnyNailBullet','johnnyNailBarrage','johnnyGoldenDrill','johnnyTrackingHole','johnnyWormhole','johnnyCrossfire','johnnyTea','johnnySlowDancer','johnnyGoldenTandem'])frames[`mounted-${name}`]=[112,145];
for(const name of ['match-goku-p1-classico','match-asta-p2-interativo','match-yuta-p1-classico','match-luffy-p2-interativo'])frames[name]=[1008,JSON.parse(readFileSync(`${browser}/${name}.json`)).frames];
for(const [name,ticks]of Object.entries(frames))for(const tick of ticks)copy(browser,`${name}-f${tick}.png`,'browser');
for(const name of readdirSync(browser).filter(n=>/^(keyboard|simulated-standard-usb)-.*\.png$/.test(n)||/-prepared\.png$/.test(n)))copy(browser,name,'browser');
for(const name of ['super-goku-battle','super-goku-reveal','super-goku-heavy','super-goku-rotation','super-yuta-heavy','super-asta-heavy','registered-narrative-atlases','johnny-body-scale-comparison'])copy(superDir,name+'.png','super');
for(const name of ['zero-ammo-response','corner-response'])for(const tick of [24,100])copy(defense,`${name}-f${tick}.png`,'defense');
for(const name of ['j9-general-final.log','j9-art-final.log','j9-final-johnny-tests.log','j9-version-and-lan-final.log','j9-browser-release.log','j9-browser-ground-final.log','j9-browser-defense-final.log','j9-typescript-release.log','j9-safety-before.log','j9-safety-after.log'])copy('deployment/msfd-work',name,'logs');
copy('deployment/msfd-work','j9-final-johnny-tests.json','logs');
writeFileSync(`${root}/manifest.json`,JSON.stringify({source:'Actual M.S.F.D. engine and renderer captures. Full BOT match videos are explicitly presented at 12x simulation speed. Other special/Super recordings advance one simulation step per displayed frame. Controlled initial positions/resources are stated in each report; contacts, health and winners are never imposed.',visualGameplayCommit:'fec29a4',publishedEngineVersion:readFileSync('src/net/version.ts','utf8').match(/ENGINE_VERSION = "([^"]+)"/)[1],files:proof},null,2)+'\n');
console.log({files:proof.length,videos:proof.filter(p=>p.file.endsWith('.webm')).length,totalMB:Math.round(proof.reduce((n,p)=>n+p.bytes,0)/1048576)});
