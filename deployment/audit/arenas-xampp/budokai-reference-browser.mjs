import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const out='deployment/audit/arenas-xampp/budokai-references';await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:1440,height:1100}});
const rows=[];
try{
 for(const [name,url,needle] of [
  ['torneio','https://en.dragon-ball-official.com/news/01_833.html','01_08851611_185'],
  ['apresentador','https://en.dragon-ball-official.com/news/01_833.html','05_08851609_028'],
  ['caminho','https://en.dragon-ball-official.com/news/01_3336.html','chara202_3'],
  ['shenlong','https://en.dragon-ball-official.com/news/01_4584.html','s261120203_2']]){
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});const img=page.locator(`img[src*="${needle}"]`).first();await img.scrollIntoViewIfNeeded();await img.evaluate(image=>image.decode());
  await img.screenshot({path:`${out}/${name}.png`});rows.push({name,page:url,image:await img.getAttribute('src')});
 }
 await writeFile(`${out}/sources.json`,JSON.stringify(rows,null,2));
}finally{await browser.close();}
