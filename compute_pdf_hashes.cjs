// Compute SHA-256 hashes for all PDFs in source archive (CommonJS)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = path.join(__dirname, 'scratch_extracted', 'عملاء', 'عملاء');
function collectPdfFiles(dir) {
  let list = [];
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      list = list.concat(collectPdfFiles(full));
    } else if (full.toLowerCase().endsWith('.pdf')) {
      list.push(full);
    }
  }
  return list;
}
const files = collectPdfFiles(root);
const hashMap = {};
files.forEach(f => {
  const data = fs.readFileSync(f);
  const hash = crypto.createHash('sha256').update(data).digest('hex');
  if (!hashMap[hash]) hashMap[hash] = [];
  hashMap[hash].push(f);
});
console.log('Unique PDFs:', Object.keys(hashMap).length);
Object.entries(hashMap).forEach(([hash, paths]) => {
  console.log('\nHash:', hash);
  paths.forEach(p => console.log(' -', p));
});
