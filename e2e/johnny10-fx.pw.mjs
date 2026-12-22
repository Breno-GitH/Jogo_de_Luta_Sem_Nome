import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_J10_EVIDENCE_DIR??'deployment/msfd-work/j10-fx-browser';
test('physical nails and transparent ACT2/ACT3 openings run in the real renderer on both sides',async({page})=>{
 test.setTimeout(300000);mkdirSync(out,{recursive:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('./art/johnny-fx.html',{waitUntil:'domcontentloaded'});const fight=page.locator('#fight');
 await expect(fight).toHaveAttribute('data-ready','true',{timeout:120000});
 const gallery=page.locator('#gallery'),audit={};for(const key of ['nails','holes']){
  audit[key]=JSON.parse(await gallery.getAttribute('data-'+key));expect(audit[key].partial).toBe(0);expect(audit[key].matte).toBe(0);expect(audit[key].opaque).toBeGreaterThan(50);
  expect(audit[key].width).toBe(1536);expect(audit[key].height).toBe(512);
 }
 await gallery.screenshot({path:out+'/registered-sprites.png'});const rows=[];
 for(const side of ['1','-1'])for(const [scenario,ticks]of [['nail',25],['gold',45],['hole',65],['contact',150],['shell',18],['omni',55]]){
  await page.getByLabel('Lado',{exact:true}).selectOption(side);await page.getByLabel('Ação',{exact:true}).selectOption(scenario);await page.getByRole('button',{name:'Reiniciar',exact:true}).click();
  expect(await fight.getAttribute('data-accepted')).toBe('true');
  for(let n=0;n<Math.floor(ticks/5);n++)await page.getByRole('button',{name:'+5 quadros',exact:true}).click();
  for(let n=0;n<ticks%5;n++)await page.getByRole('button',{name:'+1 quadro',exact:true}).click();
  const state=await fight.evaluate(c=>({...c.dataset}));expect(+state.tick).toBe(ticks);
  if(scenario==='nail')expect(+state.nails).toBe(8);
  if(scenario==='gold'||scenario==='hole'||scenario==='contact')expect(+state.nails).toBe(9);
  if(scenario==='contact'){expect(+state.damage).toBeGreaterThan(0);expect(+state.contacts).toBe(1);}
  if(scenario==='hole'){expect(state.surface).toBe('active');expect(+state.damage).toBe(0);}
  await fight.screenshot({path:`${out}/${scenario}-${side}.png`});rows.push({side,scenario,...state});
 }
 writeFileSync(out+'/report.json',JSON.stringify({method:'Actual Match and Renderer, fixed initial resources/positions, actions requested through the visible fixture controls. No forced hits, health edits or conceptual artwork used as gameplay evidence.',audit,rows,errors},null,2));expect(errors).toEqual([]);
});
