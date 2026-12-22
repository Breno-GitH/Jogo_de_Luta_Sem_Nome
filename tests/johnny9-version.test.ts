import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
const script=readFileSync('scripts/net_version.mjs','utf8').replace(/^import[^\n]+\n/gm,'');
function version(changed='',crlf=false){
 let output='';
 runInNewContext(script,{createHash,existsSync:()=>false,readFileSync:(file:string)=>{
  let text=readFileSync(file,'utf8');if(file===changed)text+='\n// simulated gameplay revision\n';return crlf?text.replace(/\r?\n/g,'\r\n'):text;
 },writeFileSync:(_file:string,text:string)=>{output=text},process:{argv:[]}});
 return output.match(/ENGINE_VERSION = "([^"]+)"/)![1];
}
describe('Johnny 9.0 LAN compatibility fingerprint',()=>{
 it.each(['src/engine/johnny-arsenal.ts','src/engine/johnny-act1.ts','src/engine/johnny-act3.ts','src/engine/johnny-spatial-arsenal.ts','src/engine/johnny-gyro-arsenal.ts','src/engine/johnny-spin-orders.ts','src/engine/johnny-spin-ball.ts','src/engine/johnny-spin-poses.ts'])(
  'a gameplay change in %s changes the advertised engine version',file=>{
   const before=version();expect(version(file)).not.toBe(before);expect(before).toHaveLength(24);
  });
 it('identical simulation text has the same version on LF and CRLF checkouts',()=>{
  expect(version('',true)).toBe(version());
 });
});
