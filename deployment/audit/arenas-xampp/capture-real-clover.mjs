import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
const base = process.argv[2] ?? 'http://127.0.0.1:5173/', out = process.argv[3] ?? 'docs/arenas/evidencias/renderizado';
await mkdir(out, { recursive: true }); const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.click('#training'); await page.check('#character-samurai'); await page.click('#confirm-character');
  await page.check('#opponent-goku'); await page.click('#confirm-character');
  await page.selectOption('#arena-select', 'clover'); await page.selectOption('#arena-mode', 'interativo'); await page.click('#fight');
  const canvas = page.locator('canvas'); await page.waitForFunction(() => document.querySelector('canvas')?.dataset.matchPhase === 'fight', null, { timeout: 120000 });
  await canvas.screenshot({ path: `${out}/clover-inicio.png` });
  const bytes = await canvas.evaluate(async element => {
    const stream = element.captureStream(24), chunks = [], r = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8' }); r.ondataavailable = e => { if(e.data.size) chunks.push(e.data); };
    const done = new Promise(resolve => r.onstop = () => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.readAsDataURL(new Blob(chunks, { type: 'video/webm' })); stream.getTracks().forEach(t => t.stop()); });
    r.start(); await new Promise(resolve => setTimeout(resolve, 1200)); r.stop(); return done;
  });
  await writeFile(`${out}/clover-vivo.webm`, Buffer.from(bytes, 'base64')); await canvas.screenshot({ path: `${out}/clover-vivo.png` });
  if (errors.length) throw new Error(errors.join('; ')); console.log(JSON.stringify({ base, arena: await canvas.getAttribute('data-arena'), mode: await canvas.getAttribute('data-arena-mode'), errors }));
} finally { await browser.close(); }
