import fs from 'fs';

// 1. InPost
const inpostYellow = fs.readFileSync('Logotypy-InPost-2024/svg/InPost_logotype_2024_yellow_bg.svg', 'utf8');
const inpostWhite = fs.readFileSync('Logotypy-InPost-2024/svg/InPost_logotype_2024_white_bg.svg', 'utf8');
fs.writeFileSync('public/carriers/inpost.svg', inpostYellow);
fs.writeFileSync('public/carriers/inpost-white.svg', inpostWhite);

// 2. DHL
const dhlRaw = fs.readFileSync('dhl-svgrepo-com.svg', 'utf8');
// Czerwony DHL (#D40511)
const dhlRed = dhlRaw.replace(/fill="#000000"/g, 'fill="#D40511"');
fs.writeFileSync('public/carriers/dhl.svg', dhlRed);
// Czarny DHL
fs.writeFileSync('public/carriers/dhl-black.svg', dhlRaw);

// 3. DPD
const dpdRaw = fs.readFileSync('DPD_logo_(2015).svg', 'utf8');
fs.writeFileSync('public/carriers/dpd.svg', dpdRaw);

// 4. GLS
const glsRaw = fs.readFileSync('GLS_Logo_2021.svg', 'utf8');
fs.writeFileSync('public/carriers/gls.svg', glsRaw);
// Wersja biała GLS (do umieszczenia na granatowym tle)
const glsWhite = glsRaw.replace(/\.st3\{fill:#061AB1;\}/g, '.st3{fill:#FFFFFF;}');
fs.writeFileSync('public/carriers/gls-white.svg', glsWhite);

// 5. Orlen
const orlenRaw = fs.readFileSync('Orlen_paczka_logo.svg', 'utf8');
fs.writeFileSync('public/carriers/orlen.svg', orlenRaw);

// 6. Poczta Polska
const pocztaRaw = fs.readFileSync('logotyp_PP_czerwony_bez_tla.svg', 'utf8');
fs.writeFileSync('public/carriers/poczta.svg', pocztaRaw);
// Wersja biała Poczty Polskiej (do umieszczenia na czerwonym tle)
const pocztaWhite = pocztaRaw.replace(/\.st0\{fill-rule:evenodd;clip-rule:evenodd;fill:#E41F13;\}/g, '.st0{fill-rule:evenodd;clip-rule:evenodd;fill:#FFFFFF;}');
fs.writeFileSync('public/carriers/poczta-white.svg', pocztaWhite);

console.log('Wszystkie oficjalne logotypy wektorowe SVG przygotowane pomyślnie w public/carriers/!');
