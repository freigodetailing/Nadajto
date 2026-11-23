import fs from 'fs';

function findPathBounds(svgContent) {
  const dMatches = svgContent.match(/d=["']([^"']+)["']/g);
  if (!dMatches) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  for (const dm of dMatches) {
    const d = dm.replace(/^d=["']|["']$/g, '');
    // Wyciągnij wszystkie liczby
    const nums = d.match(/[-+]?[0-9]*\.?[0-9]+(?:[eE][-+]?[0-9]+)?/g);
    if (!nums) continue;
    // Przybliżone współrzędne parzyste/nieparzyste dla ścieżek absolutnych
    // Ale w SVG są komendy względne i absolutne.
  }
}

// Sprawdźmy InPost paths:
const inpost = fs.readFileSync('Logotypy-InPost-2024/svg/InPost_logotype_2024_yellow_bg.svg', 'utf8');
const inpostPaths = inpost.match(/<path[^>]+>/g);
console.log('InPost paths count:', inpostPaths.length);
for (const p of inpostPaths) {
  const d = p.match(/d="([^"]+)"/)[1];
  const nums = d.match(/[-+]?[0-9]*\.?[0-9]+/g).map(Number);
  const xs = nums.filter((_, i) => i % 2 === 0);
  const ys = nums.filter((_, i) => i % 2 === 1);
  console.log('X range:', Math.min(...xs), 'to', Math.max(...xs));
  console.log('Y range:', Math.min(...ys), 'to', Math.max(...ys));
}
