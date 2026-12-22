import type {Fighter} from '../../src/engine/combat';
import type {JohnnyShot} from '../../src/engine/johnny-team';
import type {MineFunction} from '../../src/engine/johnny-spatial-arsenal';
/** Explicit old-snapshot fixture. Its seed is paid/emitted by the current ACT2 command.
 * The removed public Minefield command is never re-enabled for these regressions. */
export function legacyTerrain(f:Fighter,seed:JohnnyShot,type:MineFunction,targetX:number){
 const q=f.johnny!.arsenal.spatial;
 const h={id:++q.serial,seed,type,x:seed.x,y:seed.y,targetX,origin:targetX,direction:f.facing,
  phase:'flight' as const,age:0,life:420,activations:0,contacted:false,infused:false,relayUses:0,travel:0};
 q.mines.push(h);return h;
}
