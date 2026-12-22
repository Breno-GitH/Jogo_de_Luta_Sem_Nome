import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const frozen=JSON.parse(readFileSync('art/goku/rebuild/physics-freeze.json','utf8'));
const previous=JSON.parse(readFileSync('deployment/audit/johnny81-shared-engine-revisions.json','utf8'));
const reasons={
 'src/engine/bot.ts':'User requested a Johnny-only Spin Arsenal controller. It uses delayed public observations and own resources. Input-by-input isolation of nine other characters at three difficulties is recorded in docs/characters/johnny/evidence/rework-v9/controller-isolation.json; opponent profiles are unchanged.',
 'src/engine/combat.ts':'User requested finite Cannon/Steel Ball interactions with actual persistent beams. Johnny-only screen hooks clip the existing physical and drawn beam by an intersecting paid entity. Golden Skin is one eligible finite contact; there is no universal Super deletion or altered Goku move data.',
 'src/engine/state.ts':'User requested deterministic serialized arsenal state, snapshots and LAN. Restore supplies missing Johnny arsenal/spatial/Gyro defaults for older snapshots; other characters keep their existing restore paths. Current two-socket and replay tests cover the new state.'
};
const files=Object.fromEntries(Object.entries(reasons).map(([file,reason])=>[file,{baseline:frozen.files[file],previous:previous.files[file].current,current:createHash('sha256').update(readFileSync(file,'utf8').replaceAll('\r\n','\n')).digest('hex'),normalization:'lf',startingCommit:'16d7df2f0efccde1e305cfaae36e2da91f3ec2d2',reason}]));
writeFileSync('deployment/audit/johnny9-shared-engine-revisions.json',JSON.stringify({scope:'Exact three-file authorized Johnny 9.0 integration, additive to the immutable original Goku physics/art freeze and the historical 8.1 ledger. No blanket exemption.',originalFreeze:'art/goku/rebuild/physics-freeze.json',files},null,2)+'\n');
console.log('Recorded exact Johnny 9.0 revisions:',Object.keys(files));
