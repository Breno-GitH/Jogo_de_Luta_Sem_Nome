import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_J9_EVIDENCE_DIR??'deployment/msfd-work/j9-final-controls';
const moves=['johnnyNailBullet','johnnyNailBarrage','johnnyGoldenDrill','johnnyTrackingHole','johnnyWormhole','johnnyCrossfire','johnnyTea','johnnySlowDancer','johnnyGoldenTandem'];
for(const scheme of ['keyboard','simulated-standard-usb'])test(`9.0 production Training accepts all nine ${scheme} commands`,async({page})=>{
 test.setTimeout(300000);mkdirSync(out,{recursive:true});const errors=[],rows=[];page.on('pageerror',e=>errors.push(e.message));
 if(scheme!=='keyboard')await page.addInitScript(()=>{
  window.j9Pad={held:[],connected:true};Object.defineProperty(navigator,'getGamepads',{value:()=>window.j9Pad.connected?[{id:'Simulated Standard USB',index:0,mapping:'standard',connected:true,axes:[0,0],buttons:Array.from({length:17},(_,i)=>({pressed:window.j9Pad.held.includes(i),value:window.j9Pad.held.includes(i)?1:0}))}]:[]});
 });
 await page.goto('./',{waitUntil:'domcontentloaded'});await page.locator('#training').click();await page.getByRole('radio',{name:/Selecionar Johnny/}).check();await page.locator('#confirm-character').click();await page.getByRole('radio',{name:'Selecionar Samurai',exact:true}).check();await page.locator('#confirm-character').click();await page.locator('#fight').click();
 for(let index=0;index<moves.length;index++){
  // The real Training reset starts a fresh match and retains the loaded atlases.
  if(index>0)await page.locator('#restart').click();
  const c=page.locator('canvas');await expect(c).toHaveAttribute('data-match-phase','fight',{timeout:60000});await c.focus();
  await page.evaluate(()=>{window.j9Seen=[];const until=performance.now()+2500;function watch(){const d=document.querySelector('canvas').dataset;if(d.physicsState==='attack'&&!window.j9Seen.includes(d.move))window.j9Seen.push(d.move);if(performance.now()<until)requestAnimationFrame(watch)}watch()});
  const family=Math.floor(index/3),button=index%3;
  if(scheme==='keyboard'){
   await page.keyboard.down('s');await page.waitForTimeout(45);
   if(family===2){await page.keyboard.up('s');await page.waitForTimeout(45);await page.keyboard.down('s');}
   else{await page.keyboard.down(family===0?'d':'a');await page.waitForTimeout(35);await page.keyboard.up('s');}
   await page.keyboard.press(['j','k','l'][button],{delay:25});for(const key of ['s','a','d'])await page.keyboard.up(key);
  }else{
   const pad=async keys=>{await page.evaluate(keys=>window.j9Pad.held=keys,keys);await page.waitForTimeout(45)};
   await pad([13]);if(family===2){await pad([]);await pad([13]);}else await pad([13,family===0?15:14]);
   await pad([...(family<2?[family===0?15:14]:[13]),[0,2,3][button]]);await pad([]);
  }
  await expect.poll(()=>page.evaluate(()=>window.j9Seen)).toContain(moves[index]);rows.push({move:moves[index],observed:await page.evaluate(()=>window.j9Seen)});
  if([0,4,8].includes(index))await c.screenshot({path:`${out}/${scheme}-${moves[index]}.png`});
 }
 writeFileSync(`${out}/${scheme}.json`,JSON.stringify({scheme,physicalGamepadOperated:false,rows,errors},null,2));expect(errors).toEqual([]);
});
