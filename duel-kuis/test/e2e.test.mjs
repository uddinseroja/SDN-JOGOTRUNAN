// Uji end-to-end multipemain dengan beberapa browser sekaligus + Firebase Emulator.
// Persiapan: npm install && npm i -D playwright && npx playwright install chromium
// Jalankan:  npm run emulators   (terminal 1)
//            npm run build && npm run test:e2e   (terminal 2)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';
import { BANK } from '../src/soal.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const FB_DIR = fileURLToPath(new URL('../node_modules/firebase/', import.meta.url));
const NS = 'demo-duel-default-rtdb';
const PORT = 5055;
const URL_APP = `http://127.0.0.1:${PORT}/main?emu=1`;
const CFG = { apiKey: 'demo-key', authDomain: 'demo-duel.firebaseapp.com', databaseURL: `https://${NS}.firebaseio.com`, projectId: 'demo-duel', appId: 'demo' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const t0 = Date.now();
const log = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0).padStart(3)}s] ${m}`);

async function admin(method, path, body) {
  const res = await fetch(`http://127.0.0.1:9000/${path}.json?ns=${NS}`, {
    method, headers: { Authorization: 'Bearer owner' }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  return res.json();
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

async function player(name, school = 'SDN 1 Sukamaju', prov = 'Jawa Timur') {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript((cfg) => { window.FIREBASE_CONFIG = cfg; }, CFG);
  await ctx.route('https://www.gstatic.com/firebasejs/**', (r) => r.fulfill({ path: join(FB_DIR, basename(new URL(r.request().url()).pathname)), contentType: 'text/javascript' }));
  const page = await ctx.newPage();
  const net = { rx: 0, answers: 0 };
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
  page.on('dialog', (d) => d.accept());
  page.on('websocket', (ws) => ws.on('framereceived', (f) => {
    const s = String(f.payload);
    net.rx += s.length;
    if (s.includes('/answers')) net.answers++;
  }));
  await page.goto(URL_APP);
  await page.fill('#pName', name);
  await page.fill('#pSchool', school);
  await page.selectOption('#pProv', prov);
  await page.click('[data-act=saveProf]');
  await page.waitForFunction(() => /🟢 \d+\/90 online/.test(document.querySelector('#cnt')?.textContent || ''));
  const uid = await page.evaluate(() => window.__dk.uid);
  return { name, ctx, page, net, uid };
}
const txt = (p, sel) => p.page.textContent(sel);
const mus = (p) => p.page.evaluate(() => window.__mus());
async function joinByCode(p, code) {
  await p.page.fill('#code', code);
  await p.page.click('[data-act=join]');
}
async function waitQuestion(players, q) {
  await Promise.all(players.map((p) => p.page.waitForFunction((n) => !!document.querySelector('button.opt') && document.querySelector('.pill')?.textContent === `Soal ${n}/5`, q + 1, { timeout: 30000 })));
}
async function answerKey(code, q) {
  const st = await admin('GET', `rooms/${code}/state`);
  const ok = BANK[st.qids[q]][3];
  return { ok, wrong: (ok + 1) % 4 };
}
const shot = (p, n) => p.page.screenshot({ path: fileURLToPath(new URL(`../test-shots/${n}.png`, import.meta.url)) });

let passed = 0;
async function scenario(name, fn) {
  log('▶ ' + name);
  await fn();
  passed++;
  log('✓ ' + name);
}

try {
  await admin('DELETE', '');
  const { mkdir } = await import('node:fs/promises');
  await mkdir(fileURLToPath(new URL('../test-shots/', import.meta.url)), { recursive: true });

  // ------------------------------------------------------------------
  await scenario('Halaman landing: tombol Main → /main; tautan ?room= dan form kode diteruskan ke game', async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => errors.push(`landing: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`landing: ${m.text()}`); });
    // Halaman game diganti tiruan: di sini cukup dicek alamat tujuannya.
    await page.route(/\/main(\?|$)/, (r) => r.fulfill({ contentType: 'text/html', body: '<p>game</p>' }));
    const home = `http://127.0.0.1:${PORT}/`;
    await page.goto(home);
    assert.match(await page.textContent('h1'), /duel kuis/);
    assert.equal(await page.textContent('.stat:nth-child(2) b'), String(BANK.length));
    assert.equal(await page.locator('.subj span').count(), 5);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'tidak boleh ada gulir ke samping');
    // Menu atas: tombol Main Game 1 (Duel Kuis) dan Main Game 2 (Kartu Cerita)
    assert.ok(await page.isVisible('#navG1') && await page.isVisible('#navG2'), 'tombol Game 1 & Game 2 tampil di HP');
    assert.equal(await page.getAttribute('#navG1', 'href'), 'main');
    assert.equal(await page.getAttribute('#navG2', 'href'), 'cerita');
    // Ajak teman via WhatsApp: pesan berisi alamat situs
    const wa = await page.getAttribute('.cta .js-wa', 'href');
    assert.ok(wa.startsWith('https://wa.me/?text='), 'tautan WhatsApp');
    const waText = decodeURIComponent(wa.slice('https://wa.me/?text='.length));
    assert.ok(waText.includes(home) && /Game 1: Duel Kuis/.test(waText) && /Game 2: Kartu Cerita/.test(waText), 'pesan ajakan: ' + waText);
    for (const vp of [{ width: 360, height: 740 }, { width: 1280, height: 800 }]) {
      await page.setViewportSize(vp);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `tidak melebar di lebar ${vp.width}`);
      const r1 = await page.locator('#navG1').boundingBox(), r2 = await page.locator('#navG2').boundingBox();
      assert.ok(r1.x + r1.width <= vp.width && r2.x + r2.width <= vp.width, `tombol menu muat di lebar ${vp.width}`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('#navG1');
    await page.waitForURL(/\/main$/);
    await page.goto(home);
    await page.click('.cta a.btn.pri');
    await page.waitForURL(/\/main$/);
    await page.goto(home + '?room=abcde');
    await page.waitForURL(/\/main\?room=abcde$/);
    await page.goto(home + '#mode');
    await page.fill('.join input', ' k7q2m ');
    await page.click('.join button');
    await page.waitForURL(/\/main\?room=K7Q2M$/);
    // Kartu Cerita: form PIN → /cerita?pin=…, tautan panel guru → /guru
    await page.route(/\/(cerita|guru)(\?|$)/, (r) => r.fulfill({ contentType: 'text/html', body: '<p>kc</p>' }));
    await page.goto(home + '#cerita');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'bagian Kartu Cerita tidak melebar');
    await page.fill('.kjoin input', ' 12a3456 ');
    await page.click('.kjoin button');
    await page.waitForURL(/\/cerita\?pin=123456$/);
    await page.goto(home + '#cerita');
    await page.click('.kbtns a[href=guru]');
    await page.waitForURL(/\/guru$/);
    await page.goto(home);
    await page.click('#navG2');
    await page.waitForURL(/\/cerita$/);
    await page.close();
  });

  // ------------------------------------------------------------------
  let room1, A, B, C, finishedAt;
  await scenario('Room kelas 3 pemain: host Mulai manual, skor, bonus tercepat, peringkat sementara, hasil akhir', async () => {
    A = await player('Ani', 'SDN 1 Sukamaju', 'Jawa Timur');
    B = await player('Budi', 'SDN 2 Lumajang', 'Jawa Timur');
    C = await player('Cici', 'SDN Menteng 01', 'Jakarta');
    await A.page.click('[data-act=create]');
    await A.page.waitForSelector('.code');
    room1 = (await txt(A, '.code')).trim();
    await joinByCode(B, room1);
    await joinByCode(C, room1);
    await A.page.waitForFunction(() => document.querySelectorAll('.plist li').length === 3);
    const list = await txt(A, '.plist');
    assert.ok(list.includes('SDN Menteng 01') && list.includes('Jakarta'), 'ruang tunggu menampilkan sekolah & provinsi');
    assert.equal(await B.page.$('[data-act=start]'), null, 'pemain biasa tidak punya tombol Mulai');
    // Undang teman ke room via WhatsApp: tautan langsung masuk room
    const inv = decodeURIComponent((await A.page.getAttribute('.btn.wa', 'href')).replace('https://wa.me/?text=', ''));
    assert.ok(inv.includes(`/main?room=${room1}`) && inv.includes('Ani') && inv.includes(room1), 'pesan undangan room: ' + inv);
    assert.ok(await A.page.isVisible('.hd .home'), 'tombol beranda di ruang tunggu');
    await shot(A, '1-ruang-tunggu');
    // Musik: "mulai" di ruang tunggu, menyala setelah pemain menyentuh layar
    assert.deepEqual(await mus(A), { on: true, ready: true, want: 'mulai', cur: 'mulai', ctx: 'running' }, 'musik mulai di ruang tunggu');
    assert.ok(await A.page.isVisible('#mus'), 'tombol musik tampil');
    const meta = await admin('GET', `rooms/${room1}/meta`);
    assert.equal(meta.count, 3);
    assert.equal(meta.maxPlayers, 6, 'batas default 6');
    await A.page.click('[data-act=start]');
    for (let q = 0; q < 5; q++) {
      await waitQuestion([A, B, C], q);
      const k = await answerKey(room1, q);
      if (q === 0) {
        await shot(B, '2-soal');
        const m = await mus(B);
        assert.ok(m.want === 'tanding' && m.cur === 'tanding', 'musik tanding saat soal: ' + JSON.stringify(m));
      }
      await A.page.click(`button.opt[data-i="${k.ok}"]`);
      await B.page.waitForFunction(() => /⚡ 1\/3 sudah menjawab/.test(document.querySelector('#ansd').textContent));
      await sleep(600);
      await B.page.click(`button.opt[data-i="${k.ok}"]`);
      if (q < 4) await C.page.click(`button.opt[data-i="${k.wrong}"]`); // soal 5: C tidak menjawab (uji batas waktu)
      const t = Date.now();
      await Promise.all([A, B, C].map((p) => p.page.waitForSelector('.res:not(:has-text("Menghitung"))', { timeout: 25000 })));
      const waited = Date.now() - t;
      if (q < 4) assert.ok(waited < 5000, `soal ditutup segera saat semua menjawab (${waited} ms)`);
      else assert.ok(waited > 9000, `soal 5 menunggu batas waktu karena C tidak menjawab (${waited} ms)`);
      assert.match(await txt(A, '.res'), /Benar! \+\d+ poin ⚡ Tercepat \+20/);
      assert.match(await txt(B, '.res'), /Benar! \+\d+ poin$/);
      assert.match(await txt(C, '.res'), q < 4 ? /Belum tepat/ : /tidak menjawab/);
      assert.ok((await txt(B, '.rank')).includes('Ani'), 'peringkat sementara tampil');
      if (q === 0) await shot(A, '3-reveal');
    }
    await Promise.all([A, B, C].map((p) => p.page.waitForSelector('.podium', { timeout: 20000 })));
    finishedAt = Date.now();
    const board = await admin('GET', `rooms/${room1}/board`);
    assert.ok(board[A.uid] > board[B.uid] && board[B.uid] > board[C.uid], 'urutan skor A > B > C');
    assert.equal(board[C.uid], 0);
    assert.ok(board[A.uid] >= 5 * (50 + 20) && board[A.uid] <= 5 * 120, 'rentang skor A masuk akal: ' + board[A.uid]);
    const res0 = await admin('GET', `rooms/${room1}/result/q0`);
    assert.equal(res0[A.uid].f, 1, 'A tercepat');
    assert.match(await txt(A, '.you'), /peringkat 1 dari 3/);
    assert.equal(await A.page.locator('.rc').count(), 5, 'rekap 5 soal');
    assert.ok((await txt(C, '.rc')).includes('Kunci:'), 'kunci jawaban tampil');
    await A.page.waitForFunction(() => document.querySelector('#lbn').textContent.includes('tersimpan'));
    await C.page.waitForFunction(() => document.querySelector('#lbn').textContent.includes('tersimpan'));
    const lb = await admin('GET', 'leaderboard');
    assert.equal(lb[A.uid].points, board[A.uid], 'leaderboard = board');
    assert.equal(lb[A.uid].wins, 1);
    assert.equal(lb[B.uid].games, 1);
    const hasil = decodeURIComponent((await A.page.getAttribute('.btn.wa', 'href')).replace('https://wa.me/?text=', ''));
    assert.match(hasil, new RegExp(`peringkat \\*1\\* dari 3 pemain dengan \\*${board[A.uid]} poin\\*`), 'bagikan hasil: ' + hasil);
    assert.ok(await A.page.isVisible('a.btn[data-act=goHome]'), 'tombol kembali ke beranda di hasil akhir');
    await shot(A, '4-hasil-akhir');
    // Musik selesai (setelah fanfare juara) + tombol musik mati/nyala, pilihan tersimpan
    await A.page.waitForFunction(() => window.__mus().cur === 'selesai');
    await A.page.click('#mus');
    assert.deepEqual(await mus(A), { on: false, ready: true, want: 'selesai', cur: null, ctx: 'running' }, 'musik mati');
    assert.equal(await A.page.textContent('#mus'), '🔇');
    assert.equal(await A.page.evaluate(() => localStorage.getItem('dk_music')), 'false', 'pilihan musik disimpan');
    await A.page.click('#mus');
    assert.equal((await mus(A)).cur, 'selesai', 'musik nyala lagi');
    for (const p of [B, C]) assert.equal(p.net.answers, 0, `${p.name} (bukan host) tidak pernah mengunduh node answers`);
    assert.ok(A.net.answers > 0, 'host mengunduh answers');
    log(`  unduhan websocket per pemain: host ${A.net.rx} B, pemain ${B.net.rx} B / ${C.net.rx} B`);
  });

  // ------------------------------------------------------------------
  await scenario('Pemain yang masuk setelah duel dimulai ditolak; muat ulang halaman → tersambung kembali', async () => {
    const H = await player('Hana'), I = await player('Iwan'), D = await player('Dodi');
    await H.page.click('[data-act=create]');
    await H.page.waitForSelector('.code');
    const code = (await txt(H, '.code')).trim();
    await joinByCode(I, code);
    await H.page.waitForFunction(() => document.querySelectorAll('.plist li').length === 2);
    await H.page.click('[data-act=start]');
    await waitQuestion([H, I], 0);
    await joinByCode(D, code);
    await D.page.waitForFunction(() => document.querySelector('#toast').textContent === 'Duel sudah berjalan');
    assert.ok(await D.page.$('[data-act=quick]'), 'D tetap di lobi');
    await I.page.reload(); // muat ulang di tengah duel → tersambung kembali ke room yang sama
    await I.page.waitForSelector('button.opt', { timeout: 20000 });
    assert.equal(await I.page.evaluate(() => window.__dk.room), code, 'kembali ke room yang sama');
    assert.equal(await admin('GET', `rooms/${code}/players/${I.uid}/online`), true, 'status online kembali true');
    // D di lobi: tombol ajak teman (WhatsApp) + 🏠 Beranda langsung ke halaman depan
    const ajak = decodeURIComponent((await D.page.getAttribute('.invite .btn.wa', 'href')).replace('https://wa.me/?text=', ''));
    assert.ok(ajak.includes(`127.0.0.1:${PORT}/main`), 'ajakan berisi alamat game: ' + ajak);
    await D.page.click('.hd .home');
    await D.page.waitForURL(`http://127.0.0.1:${PORT}/`);
    // Di ruang tunggu: 🏠 Beranda → konfirmasi → keluar room dengan rapi
    await Promise.all([H, I, D].map((p) => p.ctx.close()));
    const P = await player('Pino');
    await P.page.click('[data-act=create]');
    await P.page.waitForSelector('.code');
    const pc = (await txt(P, '.code')).trim();
    await P.page.click('.hd .home');
    await P.page.waitForURL(`http://127.0.0.1:${PORT}/`);
    await until(async () => !(await admin('GET', `rooms/${pc}/players/${P.uid}`)), 10000, 'Pino keluar dari room');
    await P.ctx.close();
  });

  // ------------------------------------------------------------------
  await scenario('Host terputus di tengah duel → pemain online dengan uid terkecil jadi host, duel lanjut', async () => {
    const H = await player('Host'), X = await player('Xena'), Y = await player('Yogi');
    await H.page.click('[data-act=create]');
    await H.page.waitForSelector('.code');
    const code = (await txt(H, '.code')).trim();
    await joinByCode(X, code);
    await joinByCode(Y, code);
    await H.page.waitForFunction(() => document.querySelectorAll('.plist li').length === 3);
    await H.page.click('[data-act=start]');
    await waitQuestion([H, X, Y], 0);
    let k = await answerKey(code, 0);
    const [first, second] = [X, Y].sort((a, b) => (a.uid < b.uid ? -1 : 1));
    await second.page.click(`button.opt[data-i="${k.ok}"]`); // satu jawaban masuk sebelum host putus
    await sleep(500);
    await H.ctx.close(); // host menutup aplikasi
    await until(async () => (await admin('GET', `rooms/${code}/meta/host`)) === first.uid, 15000, 'host baru');
    await first.page.waitForFunction(() => document.querySelector('#toast').textContent.includes('host'));
    await first.page.click(`button.opt[data-i="${k.wrong}"]`);
    await Promise.all([X, Y].map((p) => p.page.waitForSelector('.res:not(:has-text("Menghitung"))', { timeout: 25000 })));
    assert.match(await txt(second, '.res'), /Benar!/, 'jawaban sebelum host putus tetap dihitung');
    for (let q = 1; q < 5; q++) {
      await waitQuestion([X, Y], q);
      k = await answerKey(code, q);
      await X.page.click(`button.opt[data-i="${k.ok}"]`);
      await Y.page.click(`button.opt[data-i="${k.ok}"]`);
      await Promise.all([X, Y].map((p) => p.page.waitForSelector('.res:not(:has-text("Menghitung"))', { timeout: 25000 })));
    }
    await Promise.all([X, Y].map((p) => p.page.waitForSelector('.podium', { timeout: 20000 })));
    const rank = await txt(X, '.rank');
    assert.ok(/Host.*offline/.test(rank), 'host lama tetap di papan skor dengan tanda offline');
    await shot(X, '5-host-offline');
    await Promise.all([X, Y].map((p) => p.ctx.close()));
  });

  // ------------------------------------------------------------------
  await scenario('Cari Lawan Acak: digabung ke room publik, mulai otomatis 20 dtk setelah 2 pemain', async () => {
    const P = await player('Putri', 'SDN 1 Malang'), Q = await player('Qori', 'SDN 3 Bandung', 'Jawa Barat');
    await P.page.click('[data-act=quick]');
    await P.page.waitForSelector('.code');
    const code = (await txt(P, '.code')).trim();
    const lob = await admin('GET', `lobby/waiting/${code}`);
    assert.equal(lob.h, P.uid, 'room publik terdaftar di lobby/waiting');
    await Q.page.click('[data-act=quick]');
    await Q.page.waitForSelector('.code');
    assert.equal((await txt(Q, '.code')).trim(), code, 'Q digabung ke room publik yang sama');
    await P.page.waitForSelector('#cd');
    await shot(Q, '6-mulai-otomatis');
    const t = Date.now();
    await waitQuestion([P, Q], 0);
    const dt = Date.now() - t;
    assert.ok(dt > 15000 && dt < 26000, `mulai otomatis ±20 dtk (${dt} ms)`);
    assert.equal(await admin('GET', `lobby/waiting/${code}`), null, 'entri lobby dihapus saat mulai');
    await Q.page.click('[data-act=quit]');
    await Q.page.waitForSelector('[data-act=quick]');
    await until(async () => (await admin('GET', `rooms/${code}/players/${Q.uid}/online`)) === false, 5000, 'Q offline');
    await Promise.all([P, Q].map((p) => p.ctx.close()));
  });

  // ------------------------------------------------------------------
  await scenario('Dua pemain menekan Cari Lawan Acak bersamaan (masing-masing membuat room) → digabung otomatis', async () => {
    await admin('DELETE', 'lobby/waiting');
    const P = await player('Sari'), Q = await player('Tono');
    await P.page.click('[data-act=quick]');
    await P.page.waitForSelector('.code');
    const x = (await txt(P, '.code')).trim();
    await admin('DELETE', `lobby/waiting/${x}`); // simulasikan balapan: Q tidak melihat room P
    await Q.page.click('[data-act=quick]');
    await Q.page.waitForSelector('.code');
    const y = (await txt(Q, '.code')).trim();
    assert.notEqual(x, y, 'awalnya dua room publik terpisah');
    const room = await until(async () => {
      const [a, b] = await Promise.all([P, Q].map((p) => p.page.evaluate(() => window.__dk.room)));
      return a && a === b && (await P.page.locator('.plist li').count()) === 2 && a;
    }, 45000, 'kedua pemain di room yang sama');
    assert.equal(room, x < y ? x : y, 'pindah ke room dengan kode lebih kecil');
    assert.equal(await admin('GET', `rooms/${x < y ? y : x}`), null, 'room yang ditinggalkan dihapus');
    await Promise.all([P, Q].map((p) => p.ctx.close()));
  });

  // ------------------------------------------------------------------
  await scenario('Room penuh langsung mulai; lobby/waiting basi (> 60 dtk) dibersihkan', async () => {
    await admin('DELETE', 'lobby/waiting');
    await admin('PUT', 'lobby/waiting/BASI1', { h: 'x', t: Date.now() - 120000, m: 6 });
    const P = await player('Pia');
    // buat room publik 2 pemain lewat UI biasa lalu ubah batasnya agar uji "penuh" cepat
    await P.page.click('[data-act=quick]');
    await P.page.waitForSelector('.code');
    const code = (await txt(P, '.code')).trim();
    assert.equal(await admin('GET', 'lobby/waiting/BASI1'), null, 'entri basi dihapus');
    await admin('PATCH', `rooms/${code}/meta`, { maxPlayers: 2 });
    const Q = await player('Qila');
    const t = Date.now();
    await Q.page.click('[data-act=quick]');
    await waitQuestion([P, Q], 0);
    assert.ok(Date.now() - t < 8000, 'room penuh → mulai tanpa menunggu 20 dtk');
    await Promise.all([P, Q].map((p) => p.ctx.close()));
  });

  // ------------------------------------------------------------------
  await scenario('Pembatas koneksi: ≥ 90 presence → "Server sedang penuh" lalu goOffline()', async () => {
    const fake = {};
    for (let i = 0; i < 90; i++) fake['palsu' + i] = true;
    await admin('PATCH', 'presence', fake);
    const ctx = await browser.newContext();
    await ctx.addInitScript((cfg) => { window.FIREBASE_CONFIG = cfg; }, CFG);
    await ctx.route('https://www.gstatic.com/firebasejs/**', (r) => r.fulfill({ path: join(FB_DIR, basename(new URL(r.request().url()).pathname)), contentType: 'text/javascript' }));
    const page = await ctx.newPage();
    await page.goto(URL_APP);
    await page.fill('#pName', 'Zaki');
    await page.fill('#pSchool', 'SDN Penuh');
    await page.selectOption('#pProv', 'Bali');
    await page.click('[data-act=saveProf]');
    await page.waitForSelector('#ov.on:has-text("Server sedang penuh, coba lagi sebentar")');
    const uid = await page.evaluate(() => window.__dk.uid);
    assert.equal(await page.evaluate(() => window.__dk.offline), true, 'goOffline dipanggil');
    assert.equal(await admin('GET', `presence/${uid}`), null, 'tidak menambah presence');
    await page.screenshot({ path: fileURLToPath(new URL('../test-shots/7-server-penuh.png', import.meta.url)) });
    const del = {};
    for (const k in fake) del[k] = null;
    await admin('PATCH', 'presence', del);
    await page.click('[data-act=retry]');
    await page.waitForFunction(() => /🟢 \d+\/90/.test(document.querySelector('#cnt')?.textContent || ''));
    await until(async () => (await admin('GET', `presence/${uid}`)) === true, 10000, 'presence terdaftar setelah server lega');
    await ctx.close();
  });

  // ------------------------------------------------------------------
  await scenario('Diam di lobi > 3 menit → diputus otomatis', async () => {
    const P = await player('Diam');
    assert.equal(await admin('GET', `presence/${P.uid}`), true);
    await P.page.evaluate(() => { window.__dk.lastAct = Date.now() - 181000; });
    await P.page.waitForSelector('#ov.on:has-text("tidak aktif di lobi lebih dari 3 menit")');
    await until(async () => (await admin('GET', `presence/${P.uid}`)) === null, 5000, 'presence dihapus');
    await P.page.click('[data-act=retry]');
    await until(async () => (await admin('GET', `presence/${P.uid}`)) === true, 10000, 'presence kembali');
    await P.ctx.close();
  });

  // ------------------------------------------------------------------
  await scenario('Latar belakang > 60 dtk → goOffline(); kembali → goOnline()', async () => {
    const P = await player('Latar');
    await P.page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await sleep(30000);
    assert.equal(await admin('GET', `presence/${P.uid}`), true, 'masih online sebelum 60 dtk');
    await until(async () => (await admin('GET', `presence/${P.uid}`)) === null, 40000, 'presence hilang setelah 60 dtk');
    await P.page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await until(async () => (await admin('GET', `presence/${P.uid}`)) === true, 10000, 'presence kembali');
    await P.ctx.close();
  });

  // ------------------------------------------------------------------
  await scenario('Room selesai dihapus host setelah 60 dtk', async () => {
    const left = finishedAt + 63000 - Date.now();
    if (left > 0) await sleep(left);
    await until(async () => (await admin('GET', `rooms/${room1}/meta`)) === null, 10000, 'room terhapus');
    assert.ok(await A.page.$('.podium'), 'hasil akhir tetap tampil setelah room dihapus');
    await Promise.all([A, B, C].map((p) => p.ctx.close()));
  });

  // ------------------------------------------------------------------
  await scenario('Saat dibuka lagi, room milik sendiri yang tertinggal dihapus', async () => {
    const P = await player('Lupa');
    await P.page.click('[data-act=create]');
    await P.page.waitForSelector('.code');
    const code = (await txt(P, '.code')).trim();
    const page2 = await P.ctx.newPage(); // tab baru, perangkat sama (localStorage & uid sama)
    await P.page.close();
    await page2.goto(URL_APP);
    await until(async () => (await admin('GET', `rooms/${code}`)) === null, 15000, 'room tertinggal dihapus');
    await P.ctx.close();
  });

  // ------------------------------------------------------------------
  await scenario('Room yang ditinggalkan semua pemain di tengah duel dihapus saat mantan pemain membuka aplikasi', async () => {
    const J = await player('Joko'), K = await player('Kiki');
    await J.page.click('[data-act=create]');
    await J.page.waitForSelector('.code');
    const code = (await txt(J, '.code')).trim();
    await joinByCode(K, code);
    await J.page.waitForFunction(() => document.querySelectorAll('.plist li').length === 2);
    await J.page.click('[data-act=start]');
    await waitQuestion([J, K], 0);
    await J.ctx.close(); // host menutup aplikasi
    await until(async () => (await admin('GET', `rooms/${code}/meta/host`)) === K.uid, 15000, 'K jadi host');
    await K.page.close(); // pemain terakhir juga menutup aplikasi
    await until(async () => (await admin('GET', `rooms/${code}/players/${K.uid}/online`)) === false, 10000, 'K offline');
    await admin('PATCH', `rooms/${code}/state`, { qStart: Date.now() - 70000 }); // percepat: sudah macet > 60 dtk
    const page2 = await K.ctx.newPage();
    await page2.goto(URL_APP);
    await until(async () => (await admin('GET', `rooms/${code}`)) === null, 15000, 'room ditinggalkan dihapus');
    await K.ctx.close();
  });

  const rest = await admin('GET', 'rooms');
  log('Sisa rooms di database: ' + JSON.stringify(rest && Object.keys(rest)));
  const real = errors.filter((e) => !/permission_denied|PERMISSION_DENIED/.test(e));
  if (real.length) { console.log('Error halaman:\n' + real.join('\n')); }
  assert.equal(real.length, 0, 'tidak ada error JavaScript di halaman');
  log(`SEMUA ${passed} SKENARIO LULUS`);
} finally {
  await browser.close();
  server.close();
}
process.exit(0);
