// compute hash for Catalog_Cover.pdf in assets
const fs=require('fs');
const crypto=require('crypto');
const path=require('path');
const file=path.join(__dirname,'src','dev','assets','portfolio','pdfs','Catalog_Cover.pdf');
const data=fs.readFileSync(file);
const hash=crypto.createHash('sha256').update(data).digest('hex');
console.log('hash',hash);
