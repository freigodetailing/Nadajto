import { chromium } from 'playwright';
import fs from 'fs';

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  // Poczta: sprawdźmy ścieżki
  const pp = fs.readFileSync('logotyp_PP_czerwony_bez_tla.svg', 'utf8');
  await page.setContent(`<div id="c">${pp}</div>`);
  const ppInfo = await page.evaluate(() => {
    const paths = Array.from(document.querySelectorAll('path'));
    return paths.map((p, i) => {
      const b = p.getBBox();
      return { i, x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
    });
  });
  console.log('Poczta paths:', ppInfo);

  // Orlen: sprawdźmy ścieżki
  const orlen = fs.readFileSync('Orlen_paczka_logo.svg', 'utf8');
  await page.setContent(`<div id="c">${orlen}</div>`);
  const orlenInfo = await page.evaluate(() => {
    const paths = Array.from(document.querySelectorAll('path'));
    return paths.map((p, i) => {
      const b = p.getBBox();
      return { i, id: p.id, x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
    });
  });
  console.log('Orlen paths:', orlenInfo);

  await browser.close();
}

main();
