import fs from 'fs';

// Obliczmy dokładny bounding box dla każdego z plików
const files = {
  inpostYellow: 'Logotypy-InPost-2024/svg/InPost_logotype_2024_yellow_bg.svg',
  inpostWhite: 'Logotypy-InPost-2024/svg/InPost_logotype_2024_white_bg.svg',
  dhl: 'dhl-svgrepo-com.svg',
  dpd: 'DPD_logo_(2015).svg',
  gls: 'GLS_Logo_2021.svg',
  orlen: 'Orlen_paczka_logo.svg',
  poczta: 'logotyp_PP_czerwony_bez_tla.svg',
};

for (const [k, v] of Object.entries(files)) {
  console.log('---', k, '---');
  const content = fs.readFileSync(v, 'utf8');
  const vb = content.match(/viewBox=["']([^"']+)["']/);
  console.log('viewBox:', vb ? vb[1] : 'none');
}
