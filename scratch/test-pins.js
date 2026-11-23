import fs from 'fs';

export function generatePinSvg(carrier, isSelected = false) {
  const w = isSelected ? 68 : 54;
  const h = isSelected ? 82 : 66;
  const cx = w / 2;
  const cy = isSelected ? 29 : 23;
  const outerR = isSelected ? 26 : 21;
  const tipY = isSelected ? 76 : 60;
  const innerR = isSelected ? 22 : 17.5;

  let badgeContent = '';

  if (carrier === 'inpost') {
    if (isSelected) {
      badgeContent = `
        <circle cx="${cx}" cy="${cy}" r="${innerR}" fill="#FFCB00" stroke="#E5B700" stroke-width="1.5"/>
        <rect x="${cx - 9}" y="${cy - 15}" width="18" height="16" rx="4.5" fill="#111111" />
        <rect x="${cx - 7}" y="${cy - 13}" width="14" height="12" rx="3.5" fill="#FFCB00" />
        <path d="M${cx} ${cy - 11} v9 M${cx - 4} ${cy - 7} l4 -4 l4 4" stroke="#111111" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
        <text x="${cx}" y="${cy + 13}" fill="#111111" font-family="'Inter', system-ui, -apple-system, sans-serif" font-weight="900" font-size="11.5" text-anchor="middle" letter-spacing="-0.4px">InPost</text>
      `;
    } else {
      badgeContent = `
        <circle cx="${cx}" cy="${cy}" r="${innerR}" fill="#FFCB00" stroke="#E5B700" stroke-width="1.2"/>
        <rect x="${cx - 7}" y="${cy - 12}" width="14" height="13" rx="3.5" fill="#111111" />
        <rect x="${cx - 5.5}" y="${cy - 10.5}" width="11" height="10" rx="2.5" fill="#FFCB00" />
        <path d="M${cx} ${cy - 9} v7 M${cx - 3} ${cy - 6} l3 -3 l3 3" stroke="#111111" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        <text x="${cx}" y="${cy + 9.5}" fill="#111111" font-family="'Inter', system-ui, -apple-system, sans-serif" font-weight="900" font-size="9" text-anchor="middle" letter-spacing="-0.3px">InPost</text>
      `;
    }
  } else if (carrier === 'dhl') {
    const s = isSelected ? 0.54 : 0.42;
    const ox = isSelected ? 18 : 14;
    const oy = isSelected ? 9 : 7;
    badgeContent = `
      <circle cx="${cx}" cy="${cy}" r="${innerR}" fill="#FFCC00" stroke="#E6B800" stroke-width="${isSelected ? 1.5 : 1.2}"/>
      <g transform="translate(${cx - ox}, ${cy - oy}) skewX(-13) scale(${s})">
        <path d="M4 2h14c5 0 8.5 2.5 8.5 7s-3.5 8-8.5 8H4V2zm6 4v7h6c2.5 0 3.5-1 3.5-3.5S18.5 6 16 6h-6z" fill="#D40511" />
        <path d="M28 2h6v6h8V2h6v17h-6v-6h-8v6h-6V2z" fill="#D40511" />
        <path d="M50 2h6v12h10v5H50V2z" fill="#D40511" />
        <line x1="-2" y1="5.5" x2="68" y2="5.5" stroke="#FFCC00" stroke-width="2.2" />
        <line x1="-2" y1="10.5" x2="68" y2="10.5" stroke="#FFCC00" stroke-width="2.2" />
        <line x1="-2" y1="15.5" x2="68" y2="15.5" stroke="#FFCC00" stroke-width="2.2" />
      </g>
    `;
  } else if (carrier === 'orlen') {
    const s = isSelected ? 0.9 : 0.72;
    const ox = isSelected ? 10 : 8;
    const oy = isSelected ? 17 : 13.5;
    const fs1 = isSelected ? 9.5 : 7.8;
    const fs2 = isSelected ? 6.5 : 5.2;
    badgeContent = `
      <circle cx="${cx}" cy="${cy}" r="${innerR}" fill="#EB001B" stroke="#C70017" stroke-width="${isSelected ? 1.5 : 1.2}"/>
      <g transform="translate(${cx - ox}, ${cy - oy}) scale(${s})">
        <path d="M2 19 L7 12 L4 8 L9.5 4 L14 7.5 L19.5 4.5 L17 12 L19.5 19 H2 Z" fill="#FFFFFF" />
        <path d="M8.5 11 L11 8.5 L13.5 10 L11 12.5 Z" fill="#EB001B" />
      </g>
      <text x="${cx}" y="${cy + (isSelected ? 8.5 : 6.8)}" fill="#FFFFFF" font-family="'Inter', system-ui, -apple-system, sans-serif" font-weight="900" font-size="${fs1}" text-anchor="middle" letter-spacing="0.4px">ORLEN</text>
      <text x="${cx}" y="${cy + (isSelected ? 16 : 12.8)}" fill="#FFFFFF" font-family="'Inter', system-ui, -apple-system, sans-serif" font-weight="700" font-size="${fs2}" text-anchor="middle" opacity="0.95" letter-spacing="0.2px">paczka</text>
    `;
  } else if (carrier === 'dpd') {
    const s = isSelected ? 1.1 : 0.85;
    const ox = isSelected ? 11 : 8.5;
    const oy = isSelected ? 17 : 13.5;
    const fs = isSelected ? 12 : 9.5;
    badgeContent = `
      <circle cx="${cx}" cy="${cy}" r="${innerR}" fill="#FFFFFF" stroke="#E4E4E7" stroke-width="${isSelected ? 1.5 : 1.2}"/>
      <g transform="translate(${cx - ox}, ${cy - oy}) scale(${s})">
        <path d="M10 2 L19 6.8 V16.2 L10 21 L1 16.2 V6.8 L10 2 Z" fill="#DC0032" />
        <path d="M10 2 L19 6.8 L10 11.5 L1 6.8 L10 2 Z" fill="#E82548" />
        <path d="M10 11.5 V21 L1 16.2 V6.8 L10 11.5 Z" fill="#C50024" />
        <path d="M10 11.5 V21 L19 16.2 V6.8 L10 11.5 Z" fill="#DC0032" />
        <path d="M10 4.5 L13.5 6.4 L10 8.2 L6.5 6.4 L10 4.5 Z" fill="#FFFFFF" opacity="0.9" />
      </g>
      <text x="${cx}" y="${cy + (isSelected ? 15.5 : 12)}" fill="#18181b" font-family="'Inter', system-ui, -apple-system, sans-serif" font-weight="900" font-size="${fs}" text-anchor="middle" letter-spacing="-0.3px">dpd</text>
    `;
  } else if (carrier === 'gls') {
    const fs = isSelected ? 15 : 12;
    badgeContent = `
      <circle cx="${cx}" cy="${cy}" r="${innerR}" fill="#002B7F" stroke="#001F5C" stroke-width="${isSelected ? 1.5 : 1.2}"/>
      <text x="${cx - (isSelected ? 3 : 2.5)}" y="${cy + (isSelected ? 5.5 : 4)}" fill="#FFFFFF" font-family="'Inter', system-ui, -apple-system, sans-serif" font-weight="900" font-style="italic" font-size="${fs}" text-anchor="middle" letter-spacing="0.2px">GLS</text>
      <circle cx="${cx + (isSelected ? 13 : 10)}" cy="${cy + (isSelected ? 4 : 3)}" r="${isSelected ? 2.3 : 1.8}" fill="#FFCB00" />
      <path d="M${cx + (isSelected ? 9 : 7)} ${cy - (isSelected ? 6 : 4.5)} C${cx + (isSelected ? 15 : 11.5)} ${cy - (isSelected ? 3.5 : 2.5)} ${cx + (isSelected ? 16 : 12.5)} ${cy} ${cx + (isSelected ? 15 : 11.5)} ${cy + (isSelected ? 4 : 3)}" stroke="#FFCB00" stroke-width="${isSelected ? 2 : 1.6}" fill="none" stroke-linecap="round" />
    `;
  } else if (carrier === 'poczta') {
    const s = isSelected ? 1.1 : 0.85;
    const ox = isSelected ? 11 : 8.5;
    const oy = isSelected ? 16.5 : 13;
    const fs1 = isSelected ? 7.8 : 6.2;
    const fs2 = isSelected ? 6 : 4.8;
    badgeContent = `
      <circle cx="${cx}" cy="${cy}" r="${innerR}" fill="#D0021B" stroke="#A80015" stroke-width="${isSelected ? 1.5 : 1.2}"/>
      <g transform="translate(${cx - ox}, ${cy - oy}) scale(${s})">
        <path d="M10 3 C6 3 3 6 3 10 C3 13 5 15.5 8 16.2 L8.6 14.5 C6.5 14 5 12.2 5 10 C5 7.2 7.2 5 10 5 C12.8 5 15 7.2 15 10 H17 C17 6 14 3 10 3 Z M9.2 8 H10.8 V12 H9.2 V8 Z" fill="#FFD100" />
      </g>
      <text x="${cx}" y="${cy + (isSelected ? 9 : 7)}" fill="#FFD100" font-family="'Inter', system-ui, -apple-system, sans-serif" font-weight="900" font-size="${fs1}" text-anchor="middle" letter-spacing="0.4px">POCZTA</text>
      <text x="${cx}" y="${cy + (isSelected ? 16 : 12.8)}" fill="#FFFFFF" font-family="'Inter', system-ui, -apple-system, sans-serif" font-weight="700" font-size="${fs2}" text-anchor="middle" letter-spacing="0.4px">POLSKA</text>
    `;
  }

  const lx = isSelected ? 11.5 : 8.8;
  const rx = isSelected ? 56.5 : 45.2;
  const ty = isSelected ? 41.5 : 33.2;
  const pinPath = `M ${cx} ${tipY} L ${lx} ${ty} A ${outerR} ${outerR} 0 1 1 ${rx} ${ty} Z`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <filter id="pdrop_${carrier}_${isSelected ? 1 : 0}" x="-35%" y="-25%" width="170%" height="160%">
        <feDropShadow dx="0" dy="${isSelected ? 3.5 : 2.5}" stdDeviation="${isSelected ? 3 : 2}" flood-color="rgba(0,0,0,0.3)"/>
      </filter>
    </defs>
    <!-- Contact shadow below tip -->
    <ellipse cx="${cx}" cy="${tipY + 2}" rx="${isSelected ? 8 : 6}" ry="${isSelected ? 3 : 2.2}" fill="rgba(0,0,0,0.28)"/>
    <!-- Teardrop Pin Body -->
    <path d="${pinPath}" fill="#FFFFFF" stroke="${isSelected ? '#007AFF' : '#E4E4E7'}" stroke-width="${isSelected ? 3.5 : 1.5}" stroke-linejoin="round" filter="url(#pdrop_${carrier}_${isSelected ? 1 : 0})" />
    ${isSelected ? `<circle cx="${cx}" cy="${cy}" r="${outerR + 2}" fill="none" stroke="#007AFF" stroke-width="2" stroke-opacity="0.4"/>` : ''}
    ${badgeContent}
  </svg>`;
}

const carriers = ['inpost', 'dhl', 'orlen', 'dpd', 'gls', 'poczta'];
for (const c of carriers) {
  const norm = generatePinSvg(c, false);
  const sel = generatePinSvg(c, true);
  fs.writeFileSync(`./scratch/pin-${c}.svg`, norm);
  fs.writeFileSync(`./scratch/pin-${c}-sel.svg`, sel);
}
console.log('Saved all 12 SVG pins to ./scratch/ !');
