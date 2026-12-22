import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_J10_MOUNTED_EVIDENCE??'deployment/msfd-work/j10-mounted-browser';
test.use({launchOptions:{args:['--no-proxy-server','--disable-gpu']}});
test('mounted shots use matching authored fingers, scale and physical trajectories in both facings',async({page})=>{
 test.setTimeout(600000);mkdirSync(out,{recursive:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('./art/johnny-fx.html',{waitUntil:'domcontentloaded'});const c=page.locator('#fight');await expect(c).toHaveAttribute('data-ready','true',{timeout:120000});
 const audit=JSON.parse(await page.locator('#mounted-gallery').getAttribute('data-audit'));expect(audit).toMatchObject({partial:0,matte:0,width:2304,height:1280});
 const act3Audit=JSON.parse(await page.locator('#mounted-act3-gallery').getAttribute('data-audit'));expect(act3Audit).toMatchObject({partial:0,matte:0,width:2304,height:960});
 await page.locator('#mounted-act3-gallery').screenshot({path:out+'/native-act3-poses.png'});
 await page.locator('#mounted-gallery').screenshot({path:out+'/native-poses.png'});const rows=[];
 for(const side of ['1','-1'])for(const scenario of ['mountedFront','mountedRear','mountedUp','mountedDown','mountedGold','mountedEntry','mountedTrail','mountedRemote','mountedDismount','mountedPursuit']){
  await page.getByLabel('Lado',{exact:true}).selectOption(side);await page.getByLabel('Ação',{exact:true}).selectOption(scenario);await page.getByRole('button',{name:'Reiniciar',exact:true}).click();expect(await c.getAttribute('data-accepted')).toBe('true');
  let fired=false,mounted=false;const poses=new Set(),phases=new Set();
  for(let call=1;call<=18;call++){
   await page.getByRole('button',{name:call<=10?'+1 quadro':'+5 quadros',exact:true}).click();const d=await c.evaluate(c=>({...c.dataset})),q=JSON.parse(d.mounted);if(q.pose)poses.add(q.pose.clip);phases.add(q.horse.phase);mounted ||=q.horse.phase==='mounted';
   if(q.shots.some(p=>p.kind!=='self')){fired=true;const p=q.shots.find(p=>p.kind!=='self');if(!['mountedPursuit','mountedRemote'].includes(scenario))expect(p.direction).toBe((scenario==='mountedRear'?-1:1)*Number(side));if(scenario==='mountedUp')expect(p.vy).toBeLessThan(0);if(scenario==='mountedDown')expect(p.vy).toBeGreaterThan(0);}
   if(scenario==='mountedTrail'&&q.mortars.some(p=>p.phase==='flight'))fired=true;
   if([2,4,6,8,11,14,18].includes(call)){const tick=call<=10?call:10+(call-10)*5;await c.screenshot({path:`${out}/${scenario}-${side}-f${tick}.png`});rows.push({side,scenario,tick,...d});}
  }
  if(scenario==='mountedEntry'){expect(phases.has('approach')).toBe(true);expect(phases.has('mounting')).toBe(true);expect(mounted).toBe(true);expect(await c.getAttribute('data-spent')).toBe('0');}
  else if(scenario==='mountedDismount'){expect(phases.has('mounted')).toBe(true);expect(phases.has('leaving')).toBe(true);expect(await c.getAttribute('data-spent')).toBe('1');}
  else if(['mountedRemote','mountedPursuit'].includes(scenario)){expect(fired).toBe(true);expect(mounted).toBe(true);expect(Number(await c.getAttribute('data-spent'))).toBeGreaterThan(0);}
  else{expect(fired).toBe(true);expect(poses.size).toBeGreaterThanOrEqual(5);expect(await c.getAttribute('data-spent')).toBe('1');}
  expect(errors).toEqual([]);
 }
 writeFileSync(out+'/report.json',JSON.stringify({method:'Actual Match and Renderer. Shot fixtures start mounted; entry cases activate the actual Slow Dancer move and complete physical approach/mount. Inputs do not impose hits or damage.',audit,act3Audit,rows,errors},null,2));
});
