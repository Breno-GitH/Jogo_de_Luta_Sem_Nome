import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const out='deployment/audit/arenas-xampp/intervention-references';await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:1440,height:1000}});const results=[];
for(const[name,url]of [['stages','https://jojoasbr.bn-ent.net/stage/'],['jackie','https://en.dragon-ball-official.com/news/01_1504.html'],['giran','https://en.dragon-ball-official.com/news/01_1789.html'],['characters','https://jojoasbr.bn-ent.net/character/']]){
try{await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});await page.waitForTimeout(1200);const images=await page.locator('img').evaluateAll(xs=>xs.map(x=>({src:x.currentSrc||x.src,alt:x.alt,width:x.naturalWidth,height:x.naturalHeight})));results.push({name,url,images});if(name==='stages'){for(const suffix of ['img_3_1.jpg','img_3_2.jpg','img_3_3.jpg']){const image=page.locator(`img[src*="${suffix}"]`).first();await image.scrollIntoViewIfNeeded();await image.screenshot({path:`${out}/${suffix}.png`});}}}catch(error){results.push({name,url,error:String(error)});}}
await writeFile(`${out}/sources.json`,JSON.stringify(results,null,2));await browser.close();
