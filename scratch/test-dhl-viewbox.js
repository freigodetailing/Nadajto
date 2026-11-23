import fs from 'fs';

const dhl = fs.readFileSync('dhl-svgrepo-com.svg', 'utf8');
console.log('Original DHL:', dhl);

// With viewBox="0 10 24 4":
const dhlTight = dhl.replace('viewBox="0 0 24 24"', 'viewBox="0 10 24 4"');
fs.writeFileSync('public/carriers/dhl.svg', dhlTight.replace(/fill="#000000"/g, 'fill="#D40511"'));
fs.writeFileSync('public/carriers/dhl-black.svg', dhlTight);
console.log('DHL updated with tight viewBox="0 10 24 4"');
