import fs from 'fs';
import path from 'path';

async function generatePolishStyle() {
  console.log('Pobieram styl bazowy OpenFreeMap Positron...');
  const res = await fetch('https://tiles.openfreemap.org/styles/positron');
  if (!res.ok) {
    throw new Error(`Błąd pobierania stylu: ${res.status}`);
  }
  const style = await res.json();

  console.log('Modyfikuję warstwy tekstowe na 100% język polski...');

  let modifiedCount = 0;
  for (const layer of style.layers) {
    if (layer.type === 'symbol' && layer.layout && layer.layout['text-field']) {
      const originalField = layer.layout['text-field'];
      const originalStr = JSON.stringify(originalField);

      if (originalStr.includes('name')) {
        // Zastąp angielskie lub wielojęzyczne etykiety hierarchią preferującą wyłącznie język polski
        layer.layout['text-field'] = [
          'coalesce',
          ['get', 'name:pl'],
          ['get', 'name_pl'],
          ['get', 'name'],
          ['get', 'name:latin'],
          ['get', 'name_en']
        ];
        modifiedCount++;
      }
    }
  }

  console.log(`Zmodyfikowano ${modifiedCount} warstw napisów.`);

  // Czysta, profesjonalna polska stopka praw autorskich
  if (style.sources && style.sources.openmaptiles) {
    style.sources.openmaptiles.attribution = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a> | <a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a>';
  }

  const styleDir = path.resolve('public/style');
  if (!fs.existsSync(styleDir)) {
    fs.mkdirSync(styleDir, { recursive: true });
  }

  const outPath = path.join(styleDir, 'positron-pl.json');
  fs.writeFileSync(outPath, JSON.stringify(style, null, 2), 'utf-8');
  console.log(`Zapisano styl w pełni po polsku: ${outPath}`);
}

generatePolishStyle().catch(err => {
  console.error(err);
  process.exit(1);
});
