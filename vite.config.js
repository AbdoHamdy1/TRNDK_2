import { defineConfig } from 'vite';
import { resolve, dirname, extname, join, relative, isAbsolute, sep } from 'path';
import { existsSync, statSync, realpathSync, createReadStream, readdirSync, copyFileSync, mkdirSync } from 'fs';
import { portfolioProjectsInventory } from './src/js/data/portfolio-assets-data.js';

const siteRoot = resolve(__dirname, 'src/dev');
const outDir = resolve(__dirname, 'dist');

function copyDirRecursive(source, target) {
  if (!existsSync(target)) {
    mkdirSync(target, { recursive: true });
  }
  const entries = readdirSync(source, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = join(source, entry.name);
    const destPath = join(target, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      copyFileSync(srcPath, destPath);
    }
  }
}

export default defineConfig({
  root: siteRoot,
  base: './',
  resolve: {
    alias: {
      '/src': resolve(__dirname, 'src'),
      '@': resolve(__dirname, 'src'),
      '/images': resolve(__dirname, 'images'),
    },
  },
  server: {
    fs: {
      allow: [resolve(__dirname)],
    },
  },
  plugins: [
    {
      name: 'serve-and-copy-images',
      configureServer(server) {
        const images = realpathSync(resolve(__dirname, 'images'));
        // Serve existing root images directory in development
        server.middlewares.use('/images', (req, res, next) => {
          let filePath;
          try {
            const cleanUrl = decodeURIComponent(req.url.split('?')[0].replace(/^\//, ''));
            filePath = realpathSync(resolve(images, cleanUrl));
          } catch {
            return next();
          }
          const imagePath = relative(images, filePath);
          if (!imagePath || imagePath === '..' || imagePath.startsWith('..' + sep) || isAbsolute(imagePath)) return next();

          if (statSync(filePath).isFile()) {
            const ext = extname(filePath).toLowerCase();
            const mimeTypes = {
              '.png': 'image/png',
              '.jpg': 'image/jpeg',
              '.jpeg': 'image/jpeg',
              '.svg': 'image/svg+xml',
              '.webp': 'image/webp',
              '.ico': 'image/x-icon',
            };
            res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
            res.setHeader('Cache-Control', 'no-cache');
            createReadStream(filePath).pipe(res);
            return;
          }
          next();
        });
      },
      closeBundle() {
        // Copy existing root images to dist/images for production Apache deployment & preview
        const srcImages = resolve(__dirname, 'images');
        const distImages = resolve(outDir, 'images');
        if (existsSync(srcImages)) {
          copyDirRecursive(srcImages, distImages);
        }
      },
    },
    {
      name: 'copy-portfolio-assets',
      apply: 'build',
      closeBundle() {
        for (const { file, cover } of portfolioProjectsInventory) {
          for (const asset of [file, cover]) {
            const destination = resolve(outDir, asset);
            mkdirSync(dirname(destination), { recursive: true });
            copyFileSync(resolve(siteRoot, asset), destination);
          }
        }

        const pdfjs = resolve(__dirname, 'node_modules/pdfjs-dist');
        const resources = resolve(outDir, 'assets/pdfjs');
        for (const directory of ['cmaps', 'iccs', 'standard_fonts']) {
          copyDirRecursive(resolve(pdfjs, directory), resolve(resources, directory));
        }
        const wasm = resolve(resources, 'wasm');
        mkdirSync(wasm, { recursive: true });
        for (const asset of readdirSync(resolve(pdfjs, 'wasm'))) {
          if (!asset.startsWith('quickjs-')) {
            copyFileSync(resolve(pdfjs, 'wasm', asset), resolve(wasm, asset));
          }
        }
        copyFileSync(resolve(pdfjs, 'LICENSE'), resolve(resources, 'LICENSE'));
      },
    },
  ],
  build: {
    outDir,
    emptyOutDir: true,
    assetsInlineLimit(filePath) {
      if (dirname(resolve(filePath)) === resolve(__dirname, 'src/dev/assets/clients') && extname(filePath) === '.svg') {
        return false;
      }
    },
  },
});
