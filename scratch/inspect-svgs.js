import fs from 'fs';

const svgs = {
  dhl: fs.readFileSync('dhl-svgrepo-com.svg', 'utf8'),
  gls: fs.readFileSync('GLS_Logo_2021.svg', 'utf8'),
  dpd: fs.readFileSync('DPD_logo_(2015).svg', 'utf8'),
  orlen: fs.readFileSync('Orlen_paczka_logo.svg', 'utf8'),
  poczta: fs.readFileSync('logotyp_PP_czerwony_bez_tla.svg', 'utf8'),
  inpostYellow: fs.readFileSync('Logotypy-InPost-2024/svg/InPost_logotype_2024_yellow_bg.svg', 'utf8'),
  inpostWhite: fs.readFileSync('Logotypy-InPost-2024/svg/InPost_logotype_2024_white_bg.svg', 'utf8'),
};

for (const [key, content] of Object.entries(svgs)) {
  const vb = content.match(/viewBox=["']([^"']+)["']/);
  console.log(key, 'viewBox:', vb ? vb[1] : 'none');
}
