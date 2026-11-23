import fs from 'fs';

function inspectFile(name, path) {
  const c = fs.readFileSync(path, 'utf8');
  console.log(name, 'length:', c.length);
  const vb = c.match(/viewBox=["']([^"']+)["']/);
  console.log(name, 'viewBox:', vb ? vb[1] : 'none');
}

inspectFile('poczta', 'public/carriers/poczta.svg');
inspectFile('gls', 'public/carriers/gls.svg');
inspectFile('orlen', 'public/carriers/orlen.svg');
inspectFile('inpost', 'public/carriers/inpost.svg');
