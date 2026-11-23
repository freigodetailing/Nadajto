import fs from 'fs';
import { chromium } from 'playwright';

async function test() {
  const inpostSvg = fs.readFileSync('public/carriers/inpost.svg', 'utf8');
  const dhlSvg = fs.readFileSync('public/carriers/dhl.svg', 'utf8');
  const orlenPillSvg = fs.readFileSync('public/carriers/orlen-pill.svg', 'utf8');
  const orlenSvg = fs.readFileSync('public/carriers/orlen.svg', 'utf8');
  const dpdSvg = fs.readFileSync('public/carriers/dpd.svg', 'utf8');
  const glsWhiteSvg = fs.readFileSync('public/carriers/gls-white.svg', 'utf8');
  const pocztaWhiteSvg = fs.readFileSync('public/carriers/poczta-white.svg', 'utf8');
  const pocztaHornSvg = fs.readFileSync('public/carriers/poczta-horn.svg', 'utf8');

  const html = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <style>
      body { font-family: system-ui, sans-serif; background: #f4f4f5; padding: 24px; }
      h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; color: #71717a; margin-top: 24px; margin-bottom: 12px; }
      .row { display: flex; gap: 10px; align-items: center; }
      .pill { width: 62px; height: 42px; border-radius: 12px; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; box-shadow: 0 1px 2px rgba(0,0,0,0.06); }
      .pill svg { display: block; }
      .sq { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; overflow: hidden; box-shadow: 0 1px 2px rgba(0,0,0,0.06); }
      .sq svg { display: block; }
    </style>
  </head>
  <body>
    <h2>Top Filter Pills (62x42)</h2>
    <div class="row">
      <!-- InPost -->
      <div class="pill" style="background:#FFCB00; border:1px solid #E5B700;">
        <div style="width: 80%; height: 50%; display: flex; align-items: center; justify-content: center;">
          ${inpostSvg.replace('<svg ', '<svg style="width:100%; height:100%; max-height:100%;" ')}
        </div>
      </div>
      <!-- DHL -->
      <div class="pill" style="background:#FFCC00; border:1px solid #E6B800;">
        <div style="width: 82%; height: 38%; display: flex; align-items: center; justify-content: center;">
          ${dhlSvg.replace('<svg ', '<svg style="width:100%; height:100%;" ')}
        </div>
      </div>
      <!-- ORLEN Paczka -->
      <div class="pill" style="background:#EB001B; border:1px solid #C70017;">
        <div style="width: 82%; height: 60%; display: flex; align-items: center; justify-content: center;">
          ${orlenPillSvg.replace('<svg ', '<svg style="width:100%; height:100%;" ')}
        </div>
      </div>
      <!-- DPD -->
      <div class="pill" style="background:#FFFFFF; border:1px solid #e4e4e7;">
        <div style="width: 80%; height: 55%; display: flex; align-items: center; justify-content: center;">
          ${dpdSvg.replace('<svg ', '<svg style="width:100%; height:100%;" ')}
        </div>
      </div>
      <!-- GLS -->
      <div class="pill" style="background:#002B7F; border:1px solid #001F5C;">
        <div style="width: 82%; height: 55%; display: flex; align-items: center; justify-content: center;">
          ${glsWhiteSvg.replace('<svg ', '<svg style="width:100%; height:100%;" ')}
        </div>
      </div>
      <!-- Poczta Polska -->
      <div class="pill" style="background:#D0021B; border:1px solid #A80015;">
        <div style="width: 88%; height: 42%; display: flex; align-items: center; justify-content: center;">
          ${pocztaWhiteSvg.replace('<svg ', '<svg style="width:100%; height:100%;" ')}
        </div>
      </div>
    </div>

    <h2>List Item Badges (48x48)</h2>
    <div class="row">
      <!-- InPost -->
      <div class="sq" style="background:#FFCB00; border:1px solid #E5B700;">
        <div style="width: 80%; height: 50%; display: flex; align-items: center; justify-content: center;">
          ${inpostSvg.replace('<svg ', '<svg style="width:100%; height:100%;" ')}
        </div>
      </div>
      <!-- DHL -->
      <div class="sq" style="background:#FFCC00; border:1px solid #E6B800;">
        <div style="width: 85%; height: 35%; display: flex; align-items: center; justify-content: center;">
          ${dhlSvg.replace('<svg ', '<svg style="width:100%; height:100%;" ')}
        </div>
      </div>
      <!-- ORLEN Paczka (Badge with tilted logo) -->
      <div class="sq" style="background:#EB001B; border:1px solid #C70017;">
        <div style="width: 82%; height: 82%; display: flex; align-items: center; justify-content: center;">
          ${orlenSvg.replace('<svg ', '<svg style="width:100%; height:100%;" ')}
        </div>
      </div>
      <!-- DPD -->
      <div class="sq" style="background:#FFFFFF; border:1px solid #e4e4e7;">
        <div style="width: 80%; height: 55%; display: flex; align-items: center; justify-content: center;">
          ${dpdSvg.replace('<svg ', '<svg style="width:100%; height:100%;" ')}
        </div>
      </div>
      <!-- GLS -->
      <div class="sq" style="background:#002B7F; border:1px solid #001F5C;">
        <div style="width: 82%; height: 55%; display: flex; align-items: center; justify-content: center;">
          ${glsWhiteSvg.replace('<svg ', '<svg style="width:100%; height:100%;" ')}
        </div>
      </div>
      <!-- Poczta Polska (Full Logotype) -->
      <div class="sq" style="background:#D0021B; border:1px solid #A80015;">
        <div style="width: 90%; height: 40%; display: flex; align-items: center; justify-content: center;">
          ${pocztaWhiteSvg.replace('<svg ', '<svg style="width:100%; height:100%;" ')}
        </div>
      </div>
      <!-- Poczta Polska (Icon Horn) -->
      <div class="sq" style="background:#D0021B; border:1px solid #A80015;">
        <div style="width: 80%; height: 60%; display: flex; align-items: center; justify-content: center;">
          ${pocztaHornSvg.replace('<svg ', '<svg style="width:100%; height:100%;" ')}
        </div>
      </div>
    </div>
  </body>
  </html>
  `;

  fs.writeFileSync('scratch/test.html', html);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await page.goto('file:///' + process.cwd().replace(/\\/g, '/') + '/scratch/test.html');
  await page.screenshot({ path: 'scratch/test-render.png' });
  await browser.close();
  console.log('Saved scratch/test-render.png');
}

test();
