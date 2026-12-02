import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  page.on('requestfailed', r => console.log('FAILED', r.url(), r.failure()?.errorText));
  page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await page.goto('http://127.0.0.1:5173/art/arenas.html', { waitUntil: 'domcontentloaded', timeout: 30000 });
  console.log('LOADED', await page.locator('#status').textContent());
  await page.waitForTimeout(25000);
  console.log('STATE', await page.locator('#status').textContent(), await page.locator('canvas').first().getAttribute('data-ready'));
  await page.screenshot({ path: 'deployment/audit/arenas-xampp/preview-diagnostic.png' });
} finally { await browser.close(); }
