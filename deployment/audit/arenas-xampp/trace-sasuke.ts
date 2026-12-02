import { Match } from '../../../src/engine/combat';
import { characters } from '../../../src/engine/characters';
import { neutral } from '../../../src/engine/types';
for(const side of [1,-1] as const) {
 const m=new Match(characters.sasuke,{},characters.asta);m.phase='fight'; const [a,b]=m.fighters;b.x=side===1?1240:40;a.x=b.x-side*63;a.facing=side;b.facing=-side;
 for(let n=0;n<15;n++){m.step([{...neutral(),pressed:n===0?['throw']:[]},{...neutral(),direction:side}]);if(n===6||n===7||n===9||m.capture) console.log(JSON.stringify({side,n,a:{x:a.x,y:a.y,facing:a.facing,state:a.state,frame:a.stateFrame,shape:a.attackShapes()},b:{x:b.x,y:b.y,state:b.state,boxes:b.hurtboxes()},capture:m.capture?.kind}));}
}
