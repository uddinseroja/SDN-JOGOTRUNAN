// Uji end-to-end Kartu Cerita 5W1H: panel guru (/guru) + beberapa HP siswa (/cerita) + Firebase Emulator
// (Auth, Realtime Database, Firestore). Jalankan: npm run emulators, lalu npm run build && npm run test:kc
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { basename, join as pjoin } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';
import { CONTOH } from '../src/cerita/contoh.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const FB_DIR = fileURLToPath(new URL('../node_modules/firebase/', import.meta.url));
const SHOTS = fileURLToPath(new URL('../test-shots/', import.meta.url));
const NS = 'demo-duel-default-rtdb';
const PORT = 5056;
const BASE = `http://127.0.0.1:${PORT}`;
const CFG = { apiKey: 'demo-key', authDomain: 'demo-duel.firebaseapp.com', databaseURL: `https://${NS}.firebaseio.com`, projectId: 'demo-duel', appId: 'demo' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const t0 = Date.now();
const log = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0).padStart(3)}s] ${m}`);

async function rtdb(method, path, body) {
  const res = await fetch(`http://127.0.0.1:9000/${path}.json?ns=${NS}`, {
    method, headers: { Authorization: 'Bearer owner' }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  return res.json();
}
const FS_URL = 'http://127.0.0.1:8080/v1/projects/demo-duel/databases/(default)/documents';
async function fsList(col) {
  const res = await fetch(`${FS_URL}/${col}?pageSize=300`, { headers: { Authorization: 'Bearer owner' } });
  return (await res.json()).documents || [];
}
async function until(fn, ms = 20000, what = 'kondisi') {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) throw new Error('Timeout menunggu ' + what);
    await sleep(250);
  }
}

const browser = await chromium.launch();
const server = await serve(PORT);

async function ctxPage(name, viewport) {
  const ctx = await browser.newContext({ viewport, acceptDownloads: true });
  await ctx.addInitScript((cfg) => { window.FIREBASE_CONFIG = cfg; }, CFG);
  await ctx.route('https://www.gstatic.com/firebasejs/**', (r) => r.fulfill({ path: pjoin(FB_DIR, basename(new URL(r.request().url()).pathname)), contentType: 'text/javascript' }));
  const page = await ctx.newPage();
  const net = { rx: '' };
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
  page.on('dialog', (d) => d.accept());
  page.on('websocket', (ws) => ws.on('framereceived', (f) => { net.rx += String(f.payload); }));
  return { name, ctx, page, net };
}
async function guru(id = 'guru1') {
  const g = await ctxPage('Guru', { width: 1280, height: 900 });
  await g.page.goto(`${BASE}/guru?emu=1`);
  await g.page.fill('#emuId', id);
  await g.page.click('[data-act=loginEmu]');
  await g.page.waitForSelector('#gForm', { timeout: 30000 });
  g.uid = await g.page.evaluate(() => window.__kg.user.uid);
  return g;
}
const mus = (s) => s.page.evaluate(() => window.__mus());
async function siswa(name, kelas, pin) {
  const s = await ctxPage(name, { width: 390, height: 844 });
  await s.page.goto(`${BASE}/cerita?emu=1`);
  await s.page.waitForSelector('#joinForm');
  s.uid = await s.page.evaluate(() => window.__kc.uid);
  if (pin) await join(s, name, kelas, pin);
  return s;
}
// Siswa membuka tautan undangan WhatsApp dari guru.
async function siswaUndangan(name, kelas, link) {
  const s = await ctxPage(name, { width: 390, height: 844 });
  await s.page.goto(link);
  await s.page.waitForSelector('.invcard');
  s.uid = await s.page.evaluate(() => window.__kc.uid);
  if (kelas) await join(s, name, kelas);
  return s;
}
async function join(s, name, kelas, pin) {
  if (pin) await s.page.fill('#pin', ` PIN ${pin.slice(0, 3)} ${pin.slice(3)}`);
  await s.page.fill('#nm', name);
  await s.page.fill('#kl', kelas);
  await s.page.click('#joinForm button[type=submit]');
}
const joined = (s) => s.page.waitForSelector('.wait-deck', { timeout: 15000 });
// Membuat permainan dari form guru. picks: daftar kode cerita (mode pilih) atau null (acak).
async function createGame(g, { title = 'Uji Kelas 5', n = 1, read = '30', ans = '60', picks = null, masuk = 'pin' } = {}) {
  const p = g.page;
  await p.fill('#gForm [name=title]', title);
  await p.check(`#gForm [name=masuk][value=${masuk}]`);
  await p.selectOption('#gForm [name=kelas]', '');
  await p.selectOption('#gForm [name=kat]', '');
  await p.selectOption('#gForm [name=tkt]', '');
  await p.selectOption('#gForm [name=read]', read);
  await p.selectOption('#gForm [name=ans]', ans);
  if (picks) {
    await p.check('#gForm [name=mode][value=pilih]');
    for (const kode of picks) await p.locator('.pick', { hasText: kode }).locator('input').check();
    assert.deepEqual(await p.evaluate(() => window.__kg.pick.map((id) => window.__kg.stories.find((s) => s.id === id).kode)), picks, 'urutan = urutan centang');
  } else {
    await p.check('#gForm [name=mode][value=acak]');
    await p.selectOption('#gForm [name=n]', String(n));
  }
  await p.click('#gForm button[type=submit]');
  if (masuk === 'wa') {
    await p.waitForSelector('#invLink');
    const link = await p.inputValue('#invLink');
    return { pin: new URL(link).searchParams.get('pin'), link };
  }
  await p.waitForSelector('.bigpin');
  return (await p.textContent('.bigpin')).replace(/\D/g, '');
}
async function noOverflow(p, who) {
  const w = await p.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(w <= 0, `${who}: halaman melebar ${w}px (scroll ke samping)`);
}
// Jawab satu kartu di HP siswa (pilihan ganda). benar=true → pilih kunci; false → pilihan lain.
async function answerCard(s, q, benar) {
  const p = s.page;
  const j = { siapa: 'SIAPA', apa: 'APA', dimana: 'DI MANA', mengapa: 'MENGAPA', bagaimana: 'BAGAIMANA' }[q.j];
  await p.click(`.kcard.closed[aria-label="Buka kartu ${j}"]`);
  await p.waitForSelector('.kcard.open');
  const target = benar ? q.o[q.k] : q.o[(q.k + 1) % 4];
  await p.locator('.kcard.open .kopt', { hasText: target }).click();
  await p.waitForSelector(`.kcard.done:has-text("${j}")`);
}
const shot = async (x, n) => (await sleep(1300), x.page.screenshot({ path: pjoin(SHOTS, `kc-${n}.png`) }));

let passed = 0;
async function scenario(name, fn) {
  log('▶ ' + name);
  await fn();
  passed++;
  log('✓ ' + name);
}

const all = [];
try {
  await rtdb('DELETE', '');
  await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-duel/databases/(default)/documents', { method: 'DELETE', headers: { Authorization: 'Bearer owner' } });
  await mkdir(SHOTS, { recursive: true });

  let G;
  await scenario('Guru masuk (Google) → bank cerita otomatis berisi contoh, termasuk "Kerja Bakti di Sekolah"', async () => {
    G = await guru();
    all.push(G);
    await G.page.click('[data-act=tab][data-t=bank]');
    await G.page.waitForSelector('.scard');
    assert.equal(await G.page.locator('.scard').count(), CONTOH.length);
    assert.ok(await G.page.locator('.scard', { hasText: 'Kerja Bakti di Sekolah' }).count());
    const docs = await fsList('stories');
    assert.equal(docs.length, CONTOH.length, 'cerita tersimpan di Firestore');
    await shot(G, 'guru-bank');
    // Filter kelas 5
    await G.page.selectOption('#bankFilt [data-f=kelas]', '5');
    assert.equal(await G.page.locator('.scard').count(), CONTOH.filter((s) => s.kelas === 5).length);
    await G.page.selectOption('#bankFilt [data-f=kelas]', '');
    // Login ulang tidak menggandakan contoh
    await G.page.reload();
    await G.page.waitForSelector('#gForm', { timeout: 20000 });
    await sleep(800);
    assert.equal((await fsList('stories')).length, CONTOH.length, 'contoh tidak digandakan');
    // Pilih cerita sendiri: tanpa centang → pesan jelas; nomor urut ikut urutan centang; maks. 5; filter kosong → tombol tampilkan semua
    const pk = (kode) => G.page.locator('.pick', { hasText: kode });
    await G.page.check('#gForm [name=mode][value=pilih]');
    await G.page.click('#gForm button[type=submit]');
    assert.match(await G.page.textContent('#gErr'), /Centang kotak/);
    await pk('C003').locator('input').check();
    await pk('C001').locator('input').check();
    assert.deepEqual([await pk('C003').locator('.pno').textContent(), await pk('C001').locator('.pno').textContent()], ['1', '2']);
    assert.equal(await G.page.textContent('#gErr'), '', 'pesan hilang setelah mencentang');
    for (const k of ['C005', 'C007', 'C009']) await pk(k).locator('input').check();
    assert.ok(await pk('C010').locator('input').isDisabled(), 'maks. 5 cerita');
    await G.page.selectOption('#gForm [name=kelas]', '1');
    assert.match(await G.page.textContent('#gPick'), /Tidak ada cerita untuk Kelas 1/);
    await G.page.click('#gPick [data-act=pickAll]');
    assert.equal(await G.page.locator('#pickList .pick').count(), CONTOH.length);
    assert.match(await G.page.textContent('#pickCount'), /^0 dari/);
  });

  const kb = CONTOH[0];
  let A, B, C;
  await scenario('Mode kode PIN — permainan lengkap: 3 siswa mengetik PIN, nama ganda ditolak, baca → kartu, kunci tidak bocor, skor, podium, arsip', async () => {
    await G.page.click('[data-act=tab][data-t=game]');
    const pin = await createGame(G, { picks: ['C001'] });
    assert.match(pin, /^\d{6}$/);
    const wa1 = decodeURIComponent((await G.page.getAttribute('#waBtn', 'href')).replace('https://wa.me/?text=', ''));
    assert.match(wa1, new RegExp(`Masukkan kode: \\*${pin}\\*`), 'pesan WhatsApp berisi kode');
    assert.ok(!wa1.includes('&u='), 'mode kode tanpa tautan undangan');
    await shot(G, 'guru-lobby');
    A = await siswa('Budi', '5a', pin);
    B = await siswa('Sari', '5A', pin);
    C = await siswa('Tono', '5A', pin);
    all.push(A, B, C);
    await Promise.all([A, B, C].map(joined));
    assert.equal(await A.page.evaluate(() => window.__kc.pl[window.__kc.uid].kelas), '5A', 'kelas dibuat huruf besar');
    // Nama + kelas yang sama ditolak
    const D = await siswa('budi', '5A', pin);
    all.push(D);
    await D.page.waitForFunction(() => /sudah dipakai/.test(document.querySelector('#jerr')?.textContent || ''));
    await G.page.waitForFunction(() => document.querySelectorAll('#plist .chip').length === 3);
    await shot(A, 'siswa-lobby');
    assert.deepEqual(await mus(A), { on: true, ready: true, want: 'mulai', cur: 'mulai', ctx: 'running' }, 'musik mulai di ruang tunggu');
    await noOverflow(A, 'siswa lobby');
    // Ajak teman via WhatsApp (mode kode): tautan berisi PIN, tanpa kode undangan
    const ajak = decodeURIComponent((await A.page.getAttribute('.invite .btn.wa', 'href')).replace('https://wa.me/?text=', ''));
    assert.ok(ajak.includes(`/cerita?pin=${pin}`) && !ajak.includes('&u=') && ajak.includes(`*${pin}*`), 'ajakan siswa: ' + ajak);
    // 🏠 di halaman masuk (belum bergabung) langsung ke beranda
    await D.page.click('.hd .home');
    await D.page.waitForURL(`${BASE}/`);

    await G.page.click('[data-act=start]');
    await Promise.all([A, B, C].map((s) => s.page.waitForSelector('.story-card h2')));
    assert.equal((await A.page.textContent('.story-card h2')).trim(), kb.judul);
    assert.equal(await A.page.locator('.kcard').count(), 0, 'belum ada pertanyaan saat membaca');
    await shot(A, 'siswa-baca');
    assert.equal((await mus(A)).cur, 'baca', 'musik tenang saat membaca');
    await noOverflow(A, 'siswa baca');
    const stRead = await rtdb('GET', `kc/${pin}/state`);
    assert.equal(stRead.ph, 'read');
    assert.ok(!stRead.cards, 'pertanyaan belum dikirim saat membaca');

    await G.page.click('[data-act=skipRead]');
    await Promise.all([A, B, C].map((s) => s.page.waitForSelector('.kcard.closed', { timeout: 10000 })));
    await shot(A, 'siswa-kartu');
    assert.equal((await mus(A)).cur, 'misteri', 'musik misteri saat membuka kartu');
    // Tombol 🔊 mematikan suara efek sekaligus musik
    await B.page.click('.hd [data-act=mute]');
    assert.equal(await B.page.textContent('.hd [data-act=mute]'), '🔇');
    assert.deepEqual(await mus(B), { on: false, ready: true, want: 'misteri', cur: null, ctx: 'running' }, 'musik mati bersama suara');
    // Kunci jawaban tidak ada di data yang diterima HP siswa sebelum diperiksa
    const stCards = await rtdb('GET', `kc/${pin}/state`);
    assert.equal(stCards.cards.length, 5);
    for (const c of stCards.cards) assert.ok(!('k' in c) && !('e' in c) && !('alt' in c), 'kartu tanpa kunci/pembahasan');
    for (const c of stCards.cards) assert.equal(c.tp, 'pg', 'semua kartu pilihan ganda');
    for (const s of [A, B]) assert.ok(!s.net.rx.includes(kb.qs[0].e), 'pembahasan tidak terkirim sebelum diperiksa');
    assert.equal(await A.page.evaluate(() => JSON.stringify(window.__kc.rv)), '{}', 'reveal masih kosong');

    // Budi: semua benar. Sari: 2 benar, 3 salah. Tono: hanya 1 kartu lalu menutup HP.
    await A.page.click('.kcard.closed[aria-label="Buka kartu SIAPA"]');
    await A.page.waitForSelector('.kcard.open');
    await shot(A, 'siswa-kartu-buka');
    assert.equal(await A.page.locator('.kcard.open .kopt').count(), 4, 'kartu berisi 4 pilihan A–D');
    assert.equal(await A.page.locator('.kcard.open input, .kcard.open textarea').count(), 0, 'tidak ada isian');
    await A.page.locator('.kcard.open .kopt', { hasText: kb.qs[0].o[kb.qs[0].k] }).click();
    await A.page.waitForSelector('.kcard.done:has-text("SIAPA")');
    for (const q of kb.qs.slice(1)) await answerCard(A, q, true);
    for (const [i, q] of kb.qs.entries()) await answerCard(B, q, i < 2);
    await answerCard(C, kb.qs[1], true);
    // Jawaban tidak bisa dikirim dua kali (aturan database)
    const dup = await A.page.evaluate(async (p) => {
      const { getDatabase, ref, set } = await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js');
      try { await set(ref(getDatabase(), `kc/${p}/answers/r0/${window.__kc.uid}/0`), { v: 1, t: 1 }); return 'boleh'; } catch (e) { return e.message; }
    }, pin);
    assert.match(dup, /permission/i, 'jawaban kedua ditolak');
    await C.ctx.close();
    await G.page.waitForSelector('[data-act=next]', { timeout: 20000 }); // diperiksa otomatis saat semua siswa online selesai

    await A.page.waitForFunction(() => /5\/5 jawaban benar/.test(document.querySelector('.res-head h2')?.textContent || ''), null, { timeout: 15000 });
    await B.page.waitForFunction(() => /2\/5 jawaban benar/.test(document.querySelector('.res-head h2')?.textContent || ''), null, { timeout: 15000 });
    assert.ok((await A.page.textContent('.rv')).includes('Bu Rina'), 'kunci tampil setelah diperiksa');
    await shot(A, 'siswa-hasil-cerita');
    await shot(G, 'guru-review');
    const bd = await rtdb('GET', `kc/${pin}/board`);
    assert.equal(bd[A.uid].b, 5);
    assert.equal(bd[B.uid].b, 2);
    assert.ok(bd[A.uid].s > 5 * 100 && bd[A.uid].s <= 5 * 200, 'skor = benar + bonus kecepatan');
    assert.equal(bd[B.uid].x, 3);
    assert.equal(bd[C.uid].b, 1);

    await G.page.click('[data-act=next]');
    await Promise.all([A, B].map((s) => s.page.waitForSelector('.podium')));
    await A.page.waitForFunction(() => /#1/.test(document.querySelector('.you')?.textContent || ''));
    await A.page.waitForFunction(() => document.querySelectorAll('details .rv').length === 5);
    await shot(A, 'siswa-final');
    await A.page.waitForFunction(() => window.__mus().cur === 'selesai', null, { timeout: 8000 });
    assert.deepEqual(await mus(B), { on: false, ready: true, want: 'selesai', cur: null, ctx: 'running' }, 'B tetap senyap');
    await noOverflow(A, 'siswa final');
    const hasil = decodeURIComponent((await A.page.getAttribute('.btn.wa', 'href')).replace('https://wa.me/?text=', ''));
    assert.match(hasil, /peringkat \*#1\* dari 3 pemain/, 'bagikan hasil: ' + hasil);
    // 🏠 di hasil akhir: tanpa konfirmasi, langsung ke beranda
    await B.page.click('a.btn[data-act=home]');
    await B.page.waitForURL(`${BASE}/`);
    await G.page.waitForSelector('.tbl tr.click', { timeout: 15000 });
    await shot(G, 'guru-final');
    const res = await until(async () => (await fsList('results'))[0], 10000, 'arsip hasil di Firestore');
    const players = res.fields.players.arrayValue.values.map((v) => v.mapValue.fields);
    assert.equal(players.length, 3);
    assert.equal(players[0].name.stringValue, 'Budi');
    assert.equal(players[0].nilai.integerValue, '100');
    assert.equal(players.find((p) => p.name.stringValue === 'Sari').nilai.integerValue, '40');

    // Unduh Excel & CSV
    const [xl] = await Promise.all([G.page.waitForEvent('download'), G.page.click('.card [data-act=xls]')]);
    const xbuf = await readFile(await xl.path());
    assert.ok(xl.suggestedFilename().endsWith('.xlsx') && xbuf.subarray(0, 2).toString() === 'PK', 'file Excel (zip)');
    const [cv] = await Promise.all([G.page.waitForEvent('download'), G.page.click('.card [data-act=csv]')]);
    const csv = await readFile(await cv.path(), 'utf8');
    assert.match(csv, /Budi/);
    assert.match(csv, /Cerita 1 - SIAPA/);
    // Detail jawaban siswa
    await G.page.click('.tbl tr.click:has-text("Sari")');
    await G.page.waitForSelector('#ov.on .rv.no');
    assert.equal(await G.page.locator('#ov .rv.ok').count(), 2);
    await G.page.click('#ov [data-act=closeOv]');
  });

  await scenario('Mode undangan WhatsApp: hanya pemegang tautan bisa masuk; masuk setelah mulai ditolak; muat ulang HP → tersambung lagi; guru muat ulang → lanjut; guru mengakhiri lebih awal', async () => {
    await G.page.click('[data-act=newGame]');
    await G.page.waitForSelector('#gForm');
    const { pin, link } = await createGame(G, { title: 'Uji 2', n: 2, read: '30', ans: '60', masuk: 'wa' });
    await shot(G, 'guru-undangan');
    const wa2 = decodeURIComponent((await G.page.getAttribute('#waBtn', 'href')).replace('https://wa.me/?text=', ''));
    assert.ok(wa2.includes(link), 'pesan WhatsApp berisi tautan undangan');
    assert.match(link, /\/cerita\?pin=\d{6}&u=[A-Za-z0-9]{16}/);
    // Hanya tahu PIN → ditolak; tautan dengan kode palsu → ditolak
    const O = await siswa('Oki', '4B', pin);
    all.push(O);
    await O.page.waitForFunction(() => /khusus undangan/.test(document.querySelector('#jerr')?.textContent || ''));
    const fake = await siswaUndangan('Oki', '4B', link.replace(/u=[A-Za-z0-9]+/, 'u=PalsuPalsuPalsu123'));
    all.push(fake);
    await fake.page.waitForFunction(() => /tidak berlaku/.test(document.querySelector('#jerr')?.textContent || ''));
    // Pemegang tautan: PIN terisi otomatis, cukup nama dan kelas
    const E = await siswaUndangan('Eka', null, link);
    all.push(E);
    assert.equal(await E.page.getAttribute('#pin', 'type'), 'hidden');
    assert.match(await E.page.textContent('.invcard'), /Uji 2/);
    await shot(E, 'siswa-undangan');
    await noOverflow(E, 'undangan siswa');
    await join(E, 'Eka', '4B');
    await joined(E);
    // Siswa mengajak teman: tautan sama dengan undangan guru (kode undangan ikut), teman bisa masuk
    const ajakE = decodeURIComponent((await E.page.getAttribute('.invite .btn.wa', 'href')).replace('https://wa.me/?text=', ''));
    const linkE = ajakE.match(/https?:\/\/\S+/)[0];
    assert.equal(linkE, link.replace('&emu=1', ''), 'ajakan siswa = tautan undangan');
    const X = await siswaUndangan('Xena', '4B', linkE + '&emu=1');
    all.push(X);
    await joined(X);
    await G.page.waitForFunction(() => document.querySelectorAll('#plist .chip').length === 2);
    // 🏠 di ruang tunggu → konfirmasi → nama dihapus dari daftar pemain
    await X.page.click('.hd .home');
    await X.page.waitForURL(`${BASE}/`);
    await G.page.waitForFunction(() => document.querySelectorAll('#plist .chip').length === 1);
    const Y = await siswaUndangan('Yuda', '4B', linkE + '&emu=1');
    all.push(Y);
    await joined(Y);
    await G.page.waitForFunction(() => document.querySelectorAll('#plist .chip').length === 2);
    await G.page.click('[data-act=start]');
    await Promise.all([E, Y].map((s) => s.page.waitForSelector('.story-card h2')));
    // 🏠 di tengah permainan → konfirmasi → ke beranda; tercatat offline, bisa kembali dengan PIN yang sama
    await Y.page.click('.hd .home');
    await Y.page.waitForURL(`${BASE}/`);
    await until(async () => (await rtdb('GET', `kc/${pin}/players/${Y.uid}/online`)) === false, 10000, 'Yuda tercatat offline');
    assert.ok(await rtdb('GET', `kc/${pin}/players/${Y.uid}/name`), 'nama Yuda tetap di daftar pemain');
    await Y.page.goto(`${BASE}/cerita?emu=1`);
    await Y.page.waitForSelector('.story-card h2', { timeout: 15000 });
    await Y.ctx.close();
    const F = await siswaUndangan('Fajar', '4B', link);
    all.push(F);
    await F.page.waitForFunction(() => /sudah dimulai/.test(document.querySelector('#jerr')?.textContent || ''));
    // HP siswa dimuat ulang → kembali ke cerita tanpa mengisi form
    await E.page.reload();
    await E.page.waitForSelector('.story-card h2', { timeout: 15000 });
    // Halaman guru dimuat ulang → permainan dilanjutkan
    await G.page.reload();
    await G.page.waitForSelector('[data-act=skipRead]', { timeout: 20000 });
    await G.page.click('[data-act=skipRead]');
    await E.page.waitForSelector('.kcard.closed', { timeout: 10000 });
    // Muat ulang saat babak kartu: jawaban yang sudah terkirim tetap tercatat
    await E.page.click('.kcard.closed[aria-label="Buka kartu APA"]');
    await E.page.locator('.kcard.open .kopt').first().click();
    await E.page.waitForSelector('.kcard.done');
    await E.page.reload();
    await E.page.waitForSelector('.kcard.done:has-text("APA")', { timeout: 15000 });
    assert.equal(await E.page.locator('.kcard.closed').count(), 4);
    // Guru menutup kartu lebih awal → hasil cerita 1 → cerita 2 → diakhiri saat babak membaca
    await G.page.click('[data-act=closeCards]');
    await E.page.waitForSelector('.res-head', { timeout: 15000 });
    await G.page.click('[data-act=next]');
    await E.page.waitForFunction(() => /Cerita 2\/2/.test(document.querySelector('.pill')?.textContent || ''), null, { timeout: 15000 });
    await E.page.waitForSelector('.story-card h2');
    await G.page.click('[data-act=endGame]');
    await E.page.waitForSelector('.podium', { timeout: 15000 });
    const st = await rtdb('GET', `kc/${pin}/meta/status`);
    assert.equal(st, 'done');
    await until(async () => (await fsList('results')).length === 2, 10000, 'arsip kedua');
    await G.page.waitForSelector('.tbl tr.click', { timeout: 15000 });
    await sleep(1500);
    assert.equal((await fsList('results')).length, 2, 'arsip hanya disimpan sekali');
    const arsip = (await fsList('results')).find((d) => d.fields.pin.stringValue === pin);
    assert.equal(arsip.fields.stories.arrayValue.values.length, 1, 'arsip berisi cerita yang sudah dimainkan');
  });

  await scenario('Bank cerita: impor CSV (baru + perbarui), edit, hapus, ekspor', async () => {
    await G.page.click('[data-act=tab][data-t=bank]');
    const [tp] = await Promise.all([G.page.waitForEvent('download'), G.page.click('[data-act=template]')]);
    const tpl = await readFile(await tp.path(), 'utf8');
    assert.ok(tpl.startsWith('﻿id,judul,kategori'), 'template CSV dengan BOM');
    // CSV titik koma (format Excel Indonesia): 1 cerita baru + 1 memperbarui C002 + 1 baris rusak
    const head = tpl.slice(1).split(/\r?\n/)[0].split(',');
    const row = (o) => head.map((h) => o[h] ?? '').map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';');
    const base = { kategori: 'Persahabatan', kelas: 3, tingkat: 'mudah', durasi_baca: 45, ilustrasi: '🎈', isi: 'Rani dan Tika bermain layang-layang di lapangan desa karena angin bertiup kencang. Mereka bergantian memegang benang.' };
    for (const [j, q] of [['siapa', 'Siapa teman Rani?'], ['apa', 'Apa yang dimainkan?'], ['dimana', 'Di mana mereka bermain?'], ['mengapa', 'Mengapa mereka bermain layang-layang?'], ['bagaimana', 'Bagaimana cara mereka bermain?']]) {
      Object.assign(base, { [`${j}_pertanyaan`]: q, [`${j}_tipe`]: 'pg', [`${j}_a`]: 'Pilihan 1 ' + j, [`${j}_b`]: 'Pilihan 2', [`${j}_c`]: 'Pilihan 3', [`${j}_d`]: 'Pilihan 4', [`${j}_kunci`]: 'a', [`${j}_pembahasan`]: 'Lihat cerita.' });
    }
    const csv = [head.join(';'), row({ ...base, id: 'C100', judul: 'Layang-layang' }), row({ ...base, id: 'C002', judul: 'Pasar Pagi (revisi)' }), row({ ...base, id: 'C101', judul: '', kelas: 9 }), row({ ...base, id: 'C102', judul: 'Isian', siapa_kunci: 'Tika' })].join('\r\n');
    await G.page.setInputFiles('#csvIn', { name: 'impor.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    await G.page.waitForSelector('#ov.on [data-act=doImport]');
    const ovTxt = await G.page.textContent('#ov');
    assert.match(ovTxt, /2 cerita siap diimpor/);
    assert.match(ovTxt, /1 memperbarui/);
    assert.match(ovTxt, /Baris 4: judul kosong/);
    assert.match(ovTxt, /Baris 5: kunci SIAPA harus A, B, C, atau D/);
    await G.page.click('[data-act=doImport]');
    await G.page.waitForFunction((n) => document.querySelectorAll('.scard').length === n, CONTOH.length + 1);
    assert.ok(await G.page.locator('.scard', { hasText: 'Pasar Pagi (revisi)' }).count());
    assert.equal((await fsList('stories')).length, CONTOH.length + 1);
    // Edit lewat formulir
    await G.page.locator('.scard', { hasText: 'Layang-layang' }).locator('[data-act=editStory]').click();
    await G.page.waitForSelector('#edForm');
    await G.page.fill('#edForm [name=judul]', 'Layang-layang Rani');
    assert.equal(await G.page.locator('#edForm [name^=tp], #edForm [name^=ks], #edForm [name^=alt]').count(), 0, 'editor tanpa jawaban isian');
    await G.page.fill('#edForm [name=o1_2]', 'Layang-layang');
    await G.page.check('#edForm [name=k1][value="2"]');
    await shot(G, 'guru-editor');
    await G.page.click('#edForm button[type=submit]');
    await G.page.waitForSelector('.scard:has-text("Layang-layang Rani")');
    const ed = (await fsList('stories')).find((d) => d.fields.judul.stringValue === 'Layang-layang Rani').fields.qs.arrayValue.values[1].mapValue.fields;
    assert.equal(ed.k.integerValue, '2');
    assert.equal(ed.o.arrayValue.values[2].stringValue, 'Layang-layang');
    assert.equal(ed.tp.stringValue, 'pg');
    // Validasi: pilihan kosong ditolak
    await G.page.click('[data-act=newStory]');
    await G.page.fill('#edForm [name=judul]', 'Tes');
    await G.page.fill('#edForm [name=isi]', 'Isi');
    await G.page.click('#edForm button[type=submit]');
    assert.match(await G.page.textContent('#edErr'), /Pertanyaan kartu SIAPA wajib diisi/);
    await G.page.click('#edForm [data-act=closeEd]');
    // Hapus
    await G.page.locator('.scard', { hasText: 'Layang-layang Rani' }).locator('[data-act=delStory]').click();
    await G.page.waitForFunction((n) => document.querySelectorAll('.scard').length === n, CONTOH.length);
    // Ekspor
    const [ex] = await Promise.all([G.page.waitForEvent('download'), G.page.click('[data-act=exportCSV]')]);
    const out = await readFile(await ex.path(), 'utf8');
    assert.equal(out.trim().split(/\r?\n(?=C\d{3},)/).length, CONTOH.length + 1, 'semua cerita diekspor');
    // Guru lain tidak melihat bank cerita guru1
    const H = await guru('guru2');
    all.push(H);
    await H.page.click('[data-act=tab][data-t=bank]');
    await H.page.waitForSelector('.scard');
    assert.ok(!(await H.page.locator('.scard', { hasText: 'Pasar Pagi (revisi)' }).count()), 'bank cerita terpisah per guru');
  });

  await scenario('Tampilan HP: panel guru dan halaman siswa tidak melebar ke samping', async () => {
    const g = await ctxPage('GuruHP', { width: 390, height: 844 });
    all.push(g);
    await g.page.goto(`${BASE}/guru?emu=1`);
    await g.page.waitForSelector('#emuId');
    await noOverflow(g, 'login guru HP');
    await g.page.fill('#emuId', 'guru1');
    await g.page.click('[data-act=loginEmu]');
    await g.page.waitForSelector('#gForm');
    await noOverflow(g, 'form permainan HP');
    await g.page.click('[data-act=tab][data-t=bank]');
    await g.page.waitForSelector('.scard');
    await noOverflow(g, 'bank cerita HP');
    await g.page.click('[data-act=tab][data-t=hasil]');
    await g.page.waitForSelector('.rescard');
    await noOverflow(g, 'hasil HP');
    await shot(g, 'guru-hp-hasil');
    const s = await siswa('Zaki', '6C');
    all.push(s);
    await noOverflow(s, 'form masuk siswa');
    await shot(s, 'siswa-masuk');
    await join(s, 'Zaki', '6C', '123456');
    await s.page.waitForFunction(() => /PIN tidak ditemukan/.test(document.querySelector('#jerr')?.textContent || ''));
  });

  const real = errors.filter((e) => !/permission_denied|PERMISSION_DENIED|Missing or insufficient permissions/.test(e));
  if (real.length) console.log('Error halaman:\n' + real.join('\n'));
  assert.equal(real.length, 0, 'tidak ada error JavaScript di halaman');
  log(`SEMUA ${passed} SKENARIO KARTU CERITA LULUS`);
} finally {
  await browser.close();
  server.close();
}
process.exit(0);
