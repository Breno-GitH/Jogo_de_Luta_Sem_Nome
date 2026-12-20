import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_J10_ACT3_EVIDENCE??'deployment/msfd-work/j10-act3-browser';
test.use({video:'on'});
test('ACT3 draws absorption, vulnerable body manifestations and supported moving openings in the real renderer',async({page})=>{
 test.setTimeout(300000);mkdirSync(out,{recursive:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('./art/johnny-fx.html',{waitUntil:'domcontentloaded'});const c=page.locator('#fight');await expect(c).toHaveAttribute('data-ready','true',{timeout:120000});
 const audit=JSON.parse(await page.locator('#gallery').getAttribute('data-body'));expect(audit.partial).toBe(0);expect(audit.matte).toBe(0);expect(audit.height).toBe(1024);
 const rows=[];
 for(const side of ['1','-1'])for(const scenario of ['upper','upperRear','evade','omni']){
  await page.getByLabel('Lado',{exact:true}).selectOption(side);await page.getByLabel('Ação',{exact:true}).selectOption(scenario);await page.getByRole('button',{name:'Reiniciar',exact:true}).click();expect(await c.getAttribute('data-accepted')).toBe('true');
  const cels=new Set(),parts=new Set(),positions=[];let hidden=false;
  for(let tick=1;tick<=77;tick+=tick<12?1:5){
   await page.getByRole('button',{name:tick<=12?'+1 quadro':'+5 quadros',exact:true}).click();const d=await c.evaluate(c=>({...c.dataset}));expect(errors).toEqual([]);
   cels.add(d.bodyCel);const remotes=JSON.parse(d.remotes);remotes.forEach(r=>parts.add(r.part));
   if(d.bodyCel==='-1'){hidden=true;expect(d.flesh).toBe('0');}
   if(scenario==='omni'&&tick<30)positions.push(JSON.parse(d.exits).map(e=>({x:e.x,surface:e.motion?.surface})));
   if([2,4,8,10,12,17,22,27,42,62,77].includes(tick)){await c.screenshot({path:`${out}/${scenario}-${side}-f${tick}.png`});rows.push({side,scenario,tick,...d});}
  }
  if(scenario.startsWith('upper')){expect(cels.size).toBeGreaterThanOrEqual(6);expect(parts.has(scenario==='upperRear'?'torso':'hand')).toBe(true);expect(await c.getAttribute('data-spent')).toBe('2');expect(await c.getAttribute('data-state')).toBe('idle');}
  if(scenario==='evade'){expect(hidden).toBe(true);expect(await c.getAttribute('data-body-cel')).toBe('normal');expect(await c.getAttribute('data-spent')).toBe('1');}
  if(scenario==='omni'){const supported=positions.filter(p=>p.length===3);expect(supported.length).toBeGreaterThan(1);expect(supported.every(p=>p.every(e=>e.surface==='ground'))).toBe(true);expect(supported.at(-1)[0].x).not.toBe(supported[0][0].x);expect(parts.size).toBeGreaterThan(0);}
 }
 writeFileSync(out+'/report.json',JSON.stringify({method:'Actual Match/Renderer; scripted input frames from visible review controls. Real contact, vulnerability and resource updates, two facings, no renderer-side damage.',audit,rows,errors},null,2));expect(errors).toEqual([]);
});
