import { chromium } from 'playwright';
import fs from 'fs';

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  const files = [
    { id: 'inpost', path: 'Logotypy-InPost-2024/svg/InPost_logotype_2024_yellow_bg.svg' },
    { id: 'dhl', path: 'dhl-svgrepo-com.svg' },
    { id: 'dpd', path: 'DPD_logo_(2015).svg' },
    { id: 'gls', path: 'GLS_Logo_2021.svg' },
    { id: 'orlen', path: 'Orlen_paczka_logo.svg' },
    { id: 'poczta', path: 'logotyp_PP_czerwony_bez_tla.svg' },
  ];

  for (const f of files) {
    const content = fs.readFileSync(f.path, 'utf8');
    // Wstaw SVG do DOM
    await page.setContent(`<div id="container">${content}</div>`);
    const bbox = await page.evaluate(() => {
      const svg = document.querySelector('svg');
      if (!svg) return null;
      // Usuń rect tła jeśli istnieje (np. transparentny rect w InPost)
      const rects = svg.querySelectorAll('rect');
      for (const r of rects) {
        if (r.getAttribute('fill') === 'none' || r.classList.contains('cls-2') || r.classList.contains('cls-3')) {
          r.remove();
        }
      }
      const b = svg.getBBox();
      return { x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10, width: Math.round(b.width * 10) / 10, height: Math.round(b.height * 10) / 10 };
    });
    console.log(f.id, 'BBOX:', bbox);
  }

  await browser.close();
}

main();
