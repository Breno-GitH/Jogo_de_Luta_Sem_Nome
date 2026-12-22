import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import {Match} from '../src/engine/combat';
import {characters} from '../src/engine/characters';
import {Bot} from '../src/engine/bot';
import {snapshot,restore,hashState} from '../src/engine/state';
const {Bot:FrozenBot}=await import(pathToFileURL(resolve('deployment/msfd-work/j9-baseline/src/engine/bot.ts')).href);
const results=[];
for(const character of ['goku','asta','yuta','luffy','dio','sasuke','samurai','xebec','ben'] as const){
 for(const difficulty of ['easy','normal','hard'] as const){
  const a=new Match(characters[character],{training:true,arenaId:'dojo',arenaMode:'classico'},characters.samurai);
  a.phase='fight';const b=restore(snapshot(a));
  const current=new Bot(difficulty,9341,0),old=new FrozenBot(difficulty,9341,0);
  let identical=true,firstDifference=-1;
  for(let tick=0;tick<900;tick++){
   const x=current.sample(a),y=old.sample(b);
   if(JSON.stringify(x)!==JSON.stringify(y)){identical=false;firstDifference=tick;break;}
   // The opponent controller is identical in the pair and has no private input access.
   const guard={direction:-1 as const,down:tick%90<18,pressed:[]};
   a.step([x,guard]);b.step([y,guard]);
  }
  const sameState=hashState(snapshot(a))===hashState(snapshot(b));
  results.push({character,difficulty,ticks:900,identical,sameState,firstDifference});
 }
}
const report={policy:'Frozen 8.1 controller and updated controller, both on current mechanics, same seeds, public opponent inputs and starting snapshot. Compares every input and final state; no Johnny in these isolation cases.',results};
writeFileSync('docs/characters/johnny/evidence/rework-v9/controller-isolation.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
if(results.some(r=>!r.identical||!r.sameState))process.exitCode=1;
