// Membuat public/index.html: satu file terminifikasi (CSS + JS + bank soal disatukan).
// Pakai: npm run build
import { build, transform } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

const LIMIT_KB = 80;

const js = await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  format: 'esm',
  minify: true,
  write: false,
  target: ['es2020'],
  legalComments: 'none',
  logOverride: { 'unsupported-dynamic-import': 'silent' },
});
const code = js.outputFiles[0].text.trim().replace(/<\/script/gi, '<\\/script');
const css = (await transform(await readFile('src/style.css', 'utf8'), { loader: 'css', minify: true })).code.trim();

const src = await readFile('src/index.html', 'utf8');
// Blok konfigurasi Firebase dibiarkan rapi agar mudah diedit langsung di public/index.html.
const [head, rest] = src.split('<!--CONFIG-->');
const [config, tail] = rest.split('<!--/CONFIG-->');
const squeeze = (s) => s.replace(/\n\s*/g, '').replace(/>\s+</g, '><');
const html = (squeeze(head) + '\n' + config.trim() + '\n' + squeeze(tail))
  .replace('/*__CSS__*/', () => css)
  .replace('/*__JS__*/', () => code);

await writeFile('public/index.html', html);
const kb = (n) => (n / 1024).toFixed(1) + ' KB';
const size = Buffer.byteLength(html);
console.log(`public/index.html  ${kb(size)}  (gzip ${kb(gzipSync(html).length)})  — target < ${LIMIT_KB} KB`);
if (size > LIMIT_KB * 1024) {
  console.error('Ukuran melebihi target!');
  process.exit(1);
}
