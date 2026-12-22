import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_J10_GYRO_EVIDENCE??'deployment/msfd-work/j10-gyro-browser';
test.use({video:'on',launchOptions:{args:['--no-proxy-server','--disable-gpu']}});
test('physical Gyro orders use native poses, exactly two balls and finite independent actions',async({page})=>{
 test.setTimeout(600000);mkdirSync(out,{recursive:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('./art/johnny-fx.html',{waitUntil:'domcontentloaded'});const c=page.locator('#fight');await expect(c).toHaveAttribute('data-ready','true',{timeout:120000});
 const audit=JSON.parse(await page.locator('#gyro-gallery').getAttribute('data-audit'));expect(audit).toMatchObject({partial:0,matte:0,width:1536,height:768});
 await page.locator('#gyro-gallery').screenshot({path:out+'/native-poses.png'});
 const rows=[];
 for(const side of ['1','-1'])for(const scenario of ['gyroSpin','gyroLow','gyroUp','gyroPunch','gyroRolling','gyroScan','gyroSkin','gyroFake','gyroDelay']){
  await page.getByLabel('Lado',{exact:true}).selectOption(side);await page.getByLabel('Ação',{exact:true}).selectOption(scenario);await page.getByRole('button',{name:'Reiniciar',exact:true}).click();expect(await c.getAttribute('data-accepted')).toBe('true');
  const poses=new Set(),modes=new Set();let banked=false,skin=false,fake=false;
  for(let step=1;step<=24;step++){
   await page.getByRole('button',{name:'+5 quadros',exact:true}).click();const d=await c.evaluate(c=>({...c.dataset})),g=JSON.parse(d.gyro);expect(g.balls).toHaveLength(2);expect(d.spent).toBe('0');
   if(g.pose)poses.add(g.pose.clip);g.balls.forEach(b=>{if(b.arsenal)modes.add(b.arsenal.mode)});banked ||=g.banks>0;skin ||=!!g.skin?.bodyContact;fake ||=g.fakes>0;
   if([1,2,3,5,8,10].includes(step)){await c.screenshot({path:`${out}/${scenario}-${side}-f${step*5}.png`});rows.push({side,scenario,tick:step*5,...d});}
  }
  expect(poses.size).toBeGreaterThanOrEqual(scenario==='gyroFake'?1:3);
  if(scenario==='gyroRolling')expect([...modes]).toEqual(expect.arrayContaining(['rolling','rollingLift']));
  if(scenario==='gyroScan')expect(banked).toBe(true);if(scenario==='gyroSkin')expect(skin).toBe(true);if(scenario==='gyroFake'){expect(fake).toBe(true);expect(await c.getAttribute('data-damage')).toBe('0');}
  expect(errors).toEqual([]);
 }
 writeFileSync(out+'/report.json',JSON.stringify({method:'Actual Match and Renderer, visible review controls drive ordinary simulation inputs; physical collision and damage remain authoritative.',audit,rows,errors},null,2));
});
