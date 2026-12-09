// Membuat dua halaman terminifikasi:
//   public/index.html — halaman landing (src/index.html)
//   public/main.html  — aplikasi game, satu file (src/main.html + app.js + style.css + bank soal)
// Pakai: npm run build
import { build, transform } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

const LIMIT_KB = 80; // game
const LANDING_KB = 40;
const kb = (n) => (n / 1024).toFixed(1) + ' KB';
let tooBig = false;
async function save(file, html, limit) {
  await writeFile(file, html);
  const size = Buffer.byteLength(html);
  console.log(`${file.padEnd(18)} ${kb(size).padStart(8)}  (gzip ${kb(gzipSync(html).length)})  — target < ${limit} KB`);
  if (size > limit * 1024) { console.error(`${file}: ukuran melebihi target!`); tooBig = true; }
}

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

const src = await readFile('src/main.html', 'utf8');
// Blok konfigurasi Firebase dibiarkan rapi agar mudah diedit langsung di public/main.html.
const [head, rest] = src.split('<!--CONFIG-->');
const [config, tail] = rest.split('<!--/CONFIG-->');
const squeeze = (s) => s.replace(/\n\s*/g, '').replace(/>\s+</g, '><');
const html = (squeeze(head) + '\n' + config.trim() + '\n' + squeeze(tail))
  .replace('/*__CSS__*/', () => css)
  .replace('/*__JS__*/', () => code);

await save('public/main.html', html, LIMIT_KB);

// Halaman landing: CSS & JS di dalamnya diminifikasi, angka soal/mapel diambil dari bank soal.
const { BANK, KAT } = await import('./src/soal.js');
const blocks = [];
let landing = (await readFile('src/index.html', 'utf8'))
  .replace(/<(style|script)>([\s\S]*?)<\/\1>/g, (_, tag, body) => {
    blocks.push([tag, body]);
    return `<!--B${blocks.length - 1}-->`;
  });
landing = squeeze(landing)
  .replace('__NSOAL__', String(BANK.length))
  .replace('__NKAT__', String(Object.keys(KAT).length))
  .replace('<!--KAT-->', Object.values(KAT).map((k) => `<span>${k}</span>`).join(''));
for (const [i, [tag, body]] of blocks.entries()) {
  const out = (await transform(body, { loader: tag === 'style' ? 'css' : 'js', minify: true, target: 'es2017' })).code.trim();
  landing = landing.replace(`<!--B${i}-->`, () => `<${tag}>${out.replace(/<\/(script|style)/gi, '<\\/$1')}</${tag}>`);
}
await save('public/index.html', landing, LANDING_KB);
if (tooBig) process.exit(1);
