// // removed unused possibleCover variable
// Script to copy client assets from extracted archives into the project source tree
// and generate a static inventory JS file.
// This implements Phase A asset preparation.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function copyFile(src, dest) {
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

function hashFile(filePath) {
  const data = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(data).digest('hex');
}

function getFilesRecursive(dir, filter) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(name => {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat && stat.isDirectory()) {
      results = results.concat(getFilesRecursive(full, filter));
    } else if (!filter || filter.test(full)) {
      results.push(full);
    }
  });
  return results;
}

// 1. Client logos
const logosPngDir = path.join(__dirname, 'scratch_extracted', 'شعارات عملاء', 'شعارات عملاء', 'png');
const logosSvgDir = path.join(__dirname, 'scratch_extracted', 'شعارات عملاء', 'شعارات عملاء', 'SVG');
const pngFiles = getFilesRecursive(logosPngDir, /\.png$/i).sort();
const svgFiles = getFilesRecursive(logosSvgDir, /\.svg$/i).sort();
if (pngFiles.length !== svgFiles.length) {
  console.warn('Logo PNG/SVG count mismatch', pngFiles.length, svgFiles.length);
}
const logoTargetDir = path.join(__dirname, 'src', 'dev', 'assets', 'clients');
ensureDir(logoTargetDir);
const clientLogosInventory = [];
for (let i = 0; i < Math.min(pngFiles.length, svgFiles.length); i++) {
  const id = `client-${String(i + 1).padStart(2, '0')}`;
  const destPng = path.join(logoTargetDir, `${id}.png`);
  const destSvg = path.join(logoTargetDir, `${id}.svg`);
  copyFile(pngFiles[i], destPng);
  copyFile(svgFiles[i], destSvg);
  clientLogosInventory.push({ id, png: `assets/clients/${id}.png`, svg: `assets/clients/${id}.svg` });
}

// 2. Mistika social media images
const mistikaSrcDir = path.join(__dirname, 'scratch_extracted', 'عملاء', 'عملاء', 'Mistika', 'Mistika Social media');
const mistikaFiles = getFilesRecursive(mistikaSrcDir, /\.png$/i).sort();
const mistikaTargetDir = path.join(__dirname, 'src', 'dev', 'assets', 'portfolio', 'images');
ensureDir(mistikaTargetDir);
const mistikaSocialImagesInventory = [];
mistikaFiles.forEach((srcPath, idx) => {
  const baseName = path.basename(srcPath);
  const destPath = path.join(mistikaTargetDir, baseName);
  copyFile(srcPath, destPath);
  // alias
  const alias = `mistika-social-${String(idx + 1).padStart(2, '0')}.png`;
  const aliasPath = path.join(mistikaTargetDir, alias);
  copyFile(srcPath, aliasPath);
  mistikaSocialImagesInventory.push({ original: `assets/portfolio/images/${baseName}`, alias: `assets/portfolio/images/${alias}` });
});

// 3. Results screenshots
const resultsSrcDir = path.join(__dirname, 'scratch_extracted', 'نتائج', 'نتائج');
const resultFiles = getFilesRecursive(resultsSrcDir, /\.png$/i).sort();
const resultsTargetDir = path.join(__dirname, 'src', 'dev', 'assets', 'portfolio', 'results');
ensureDir(resultsTargetDir);
const resultsImagesInventory = [];
resultFiles.forEach((srcPath, idx) => {
  const baseName = path.basename(srcPath);
  const destPath = path.join(resultsTargetDir, baseName);
  copyFile(srcPath, destPath);
  const alias = `result-metric-${String(idx + 1).padStart(2, '0')}.png`;
  const aliasPath = path.join(resultsTargetDir, alias);
  copyFile(srcPath, aliasPath);
  resultsImagesInventory.push({ original: `assets/portfolio/results/${baseName}`, alias: `assets/portfolio/results/${alias}` });
});

// 4. PDFs and cover images
const pdfSrcRoot = path.join(__dirname, 'scratch_extracted', 'عملاء', 'عملاء');
const pdfFilesAll = getFilesRecursive(pdfSrcRoot, /\.pdf$/i).sort();
const pdfTargetDir = path.join(__dirname, 'src', 'dev', 'assets', 'portfolio', 'pdfs');
ensureDir(pdfTargetDir);
const pdfCoversTargetDir = path.join(__dirname, 'src', 'dev', 'assets', 'portfolio', 'covers');
ensureDir(pdfCoversTargetDir);
const pdfHashes = new Map(); // hash -> {src, destName}
const portfolioProjectsInventory = [];
const duplicateFilesInventory = [];
pdfFilesAll.forEach(srcPath => {
  const hash = hashFile(srcPath);
  const fileName = path.basename(srcPath);
  if (pdfHashes.has(hash)) {
    duplicateFilesInventory.push({ original: fileName, duplicateOf: pdfHashes.get(hash).destName });
    return; // skip copying duplicate
  }
  const destName = fileName; // keep original name
  const destPath = path.join(pdfTargetDir, destName);
  copyFile(srcPath, destPath);
  pdfHashes.set(hash, { src: srcPath, destName });
  // try to locate a cover JPEG extracted earlier – they reside in scratch_extracted/.../extracted_covers maybe
  const coverBase = fileName.replace(/\.pdf$/i, '.jpg');
  // removed unused possibleCover variable
  // simpler: look for any jpg with same base name in any folder
  const coverFiles = getFilesRecursive(path.join(__dirname, 'scratch_extracted'), /\.jpe?g$/i).filter(p => path.basename(p).toLowerCase() === coverBase.toLowerCase());
  let coverPath = null;
  if (coverFiles.length > 0) {
    const coverDest = path.join(pdfCoversTargetDir, coverBase);
    copyFile(coverFiles[0], coverDest);
    coverPath = `assets/portfolio/covers/${coverBase}`;
  }
  portfolioProjectsInventory.push({
    id: fileName.replace(/\.pdf$/i, ''),
    file: `assets/portfolio/pdfs/${destName}`,
    cover: coverPath,
    size: fs.statSync(srcPath).size,
    hash,
  });
});

// 5. Generate inventory JS file
const inventoryJsPath = path.join(__dirname, 'src', 'js', 'data', 'portfolio-assets-data.js');
ensureDir(path.dirname(inventoryJsPath));
const inventoryContent = `// Auto-generated asset inventory (Phase A)
export const clientLogosInventory = ${JSON.stringify(clientLogosInventory, null, 2)};
export const mistikaSocialImagesInventory = ${JSON.stringify(mistikaSocialImagesInventory, null, 2)};
export const resultsImagesInventory = ${JSON.stringify(resultsImagesInventory, null, 2)};
export const portfolioProjectsInventory = ${JSON.stringify(portfolioProjectsInventory, null, 2)};
export const duplicateFilesInventory = ${JSON.stringify(duplicateFilesInventory, null, 2)};
`;
fs.writeFileSync(inventoryJsPath, inventoryContent, 'utf8');

console.log('Asset preparation completed.');
