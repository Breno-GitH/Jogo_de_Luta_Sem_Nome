import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_J10_ACT1_EVIDENCE??'deployment/msfd-work/j10-act1-browser';
test('Spinning Claw uses distinct registered poses, hits physically at zero nails and whiffs at range',async({page})=>{
 test.setTimeout(180000);mkdirSync(out,{recursive:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('./art/johnny-fx.html',{waitUntil:'domcontentloaded'});const c=page.locator('#fight');await expect(c).toHaveAttribute('data-ready','true',{timeout:120000});
 const audit=JSON.parse(await page.locator('#gallery').getAttribute('data-body'));expect(audit.partial).toBe(0);expect(audit.matte).toBe(0);expect(audit.opaque).toBeGreaterThan(300);expect(audit.height).toBe(1024);
 const rows=[];
 for(const side of ['1','-1'])for(const scenario of ['claw','clawWhiff']){
  await page.getByLabel('Lado',{exact:true}).selectOption(side);await page.getByLabel('Ação',{exact:true}).selectOption(scenario);await page.getByRole('button',{name:'Reiniciar',exact:true}).click();expect(await c.getAttribute('data-accepted')).toBe('true');
  const frames=new Set(),sheets=new Set();
  for(let tick=1;tick<=38;tick++){
   await page.getByRole('button',{name:'+1 quadro',exact:true}).click();const d=await c.evaluate(c=>({...c.dataset}));if(tick<30){frames.add(d.frame);sheets.add(d.sheet);}
   if([4,8,11,22,38].includes(tick)){await c.screenshot({path:`${out}/${scenario}-${side}-f${tick}.png`});rows.push({side,scenario,tick,...d});}
  }
  expect(sheets.has('johnny/spatial-body-v10.png')).toBe(true);expect(frames.size).toBeGreaterThanOrEqual(4);expect(await c.getAttribute('data-nails')).toBe('0');
  expect(await c.getAttribute('data-contacts')).toBe(scenario==='claw'?'1':'0');if(scenario==='claw')expect(+(await c.getAttribute('data-damage'))).toBeGreaterThan(0);else expect(await c.getAttribute('data-damage')).toBe('0');
 }
 writeFileSync(out+'/report.json',JSON.stringify({method:'Actual Match/Renderer and visible fixture controls. Zero-nail starting resource and opponent distance are controlled. Hit results and damage are computed normally.',audit,rows,errors},null,2));expect(errors).toEqual([]);
});
