import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({channel:'chrome', headless:true});
try {
  const page = await browser.newPage({viewport:{width:1440,height:1100}});
  await page.goto('http://127.0.0.1:5173/art/arenas.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.ready==='true',null,{timeout:120000});
  await page.evaluate(()=>{window.arenaLab.pause();window.arenaLab.reset('clover','samurai');window.arenaLab.advance(12);});
  await writeFile('docs/arenas/evidencias/fidelidade/clover/depois.png',await page.locator('canvas').first().screenshot());
  await page.evaluate(()=>{const lab=window.arenaLab;lab.match.arena.mode='classico';lab.match.fighters[0].x=400;lab.match.fighters[1].x=880;lab.renderer.draw(lab.match);});
  await writeFile('docs/arenas/evidencias/fidelidade/clover-classico.png',await page.locator('canvas').first().screenshot());
  await page.evaluate(()=>{window.arenaLab.reset('anteiku','kaneki');window.arenaLab.anteikuArea('cafe');window.arenaLab.advance(12);});
  await writeFile('docs/arenas/evidencias/fidelidade/anteiku-interior-final.png',await page.locator('canvas').first().screenshot());
  console.log('Final Clover camera and second-floor Anteiku captured.');
}finally{await browser.close();}
