import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const srcSvg = path.join(root, 'public', 'brand', 'logo-icon.svg');
const outDir = path.join(root, 'public', 'icons');

await fs.mkdir(outDir, { recursive: true });
const svgBuf = await fs.readFile(srcSvg);

await sharp(svgBuf).resize(192, 192).png().toFile(path.join(outDir, 'icon-192.png'));
await sharp(svgBuf).resize(512, 512).png().toFile(path.join(outDir, 'icon-512.png'));
await sharp(svgBuf).resize(180, 180).png().toFile(path.join(outDir, 'apple-touch-icon.png'));

// Maskable icon: logo-icon.svg centered with safe-zone padding on #142536 background
const inner = await sharp(svgBuf).resize(384, 384).png().toBuffer();
await sharp({
  create: {
    width: 512,
    height: 512,
    channels: 4,
    background: { r: 20, g: 37, b: 54, alpha: 1 },
  },
})
  .composite([{ input: inner, gravity: 'center' }])
  .png()
  .toFile(path.join(outDir, 'icon-maskable-512.png'));

console.log('Generated PWA icons in public/icons/ from public/brand/logo-icon.svg');
