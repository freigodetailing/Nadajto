import fs from 'fs';

// Sprawdźmy jak wyglądają proporcje
const svgs = [
  { name: 'inpost', file: 'public/carriers/inpost.svg' },
  { name: 'dhl', file: 'public/carriers/dhl.svg' },
  { name: 'dpd', file: 'public/carriers/dpd.svg' },
  { name: 'gls', file: 'public/carriers/gls-white.svg' },
  { name: 'orlen', file: 'public/carriers/orlen.svg' },
  { name: 'poczta', file: 'public/carriers/poczta-white.svg' },
];

for (const s of svgs) {
  const content = fs.readFileSync(s.file, 'utf8');
  const vb = content.match(/viewBox=["']([^"']+)["']/);
  console.log(s.name, vb ? vb[1] : 'brak viewBox');
}
