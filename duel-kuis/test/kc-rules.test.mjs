// Uji aturan keamanan Kartu Cerita 5W1H: Realtime Database (kc/) dan Cloud Firestore.
// Jalankan: npm run emulators (terminal 1), lalu npm run test:kc-rules (terminal 2).
import assert from 'node:assert/strict';
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, signInAnonymously, signInWithCredential, GoogleAuthProvider } from 'firebase/auth';
import { getDatabase, connectDatabaseEmulator, ref, set, update, get, remove, serverTimestamp } from 'firebase/database';
import {
  getFirestore, connectFirestoreEmulator, doc, setDoc, getDoc, addDoc, deleteDoc, collection, query, where, getDocs,
} from 'firebase/firestore';
import { CONTOH } from '../src/cerita/contoh.js';

const NS = 'demo-duel-default-rtdb';
let n = 0;
async function user(google) {
  const app = initializeApp({ apiKey: 'demo', projectId: 'demo-duel', databaseURL: `http://127.0.0.1:9000?ns=${NS}` }, 'k' + n++);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = getDatabase(app);
  connectDatabaseEmulator(db, '127.0.0.1', 9000);
  const fs = getFirestore(app);
  connectFirestoreEmulator(fs, '127.0.0.1', 8080);
  const { user: u } = google
    ? await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: google, email: google + '@contoh.sch.id', email_verified: true })))
    : await signInAnonymously(auth);
  return { uid: u.uid, db, fs, r: (p) => ref(db, p) };
}
async function admin(method, path, body) {
  const res = await fetch(`http://127.0.0.1:9000/${path}.json?ns=${NS}`, {
    method, headers: { Authorization: 'Bearer owner' }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  return res.json();
}
const ok = async (p, msg) => { try { return await p; } catch (e) { throw new Error(`SEHARUSNYA BOLEH: ${msg}\n  ${e.message}`); } };
const no = async (p, msg) => {
  try { await p; } catch (e) { if (/permission|PERMISSION_DENIED|insufficient/i.test(e.message + ' ' + e.code)) return; throw e; }
  throw new Error(`SEHARUSNYA DITOLAK: ${msg}`);
};
let passed = 0;
async function t(name, fn) { await fn(); passed++; console.log('  ✓ ' + name); }

await admin('DELETE', 'kc');
await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-duel/databases/(default)/documents', { method: 'DELETE' });
const G = await user('guruA'); const G2 = await user('guruB');
const A = await user(); const B = await user(); const C = await user();
const PIN = '123456';
const meta = (o = {}) => ({ host: G.uid, status: 'lobby', createdAt: serverTimestamp(), title: 'Tes', rounds: 2, readSec: 30, ansSec: 90, ids: ['x1', 'x2'], ...o });
const key = (name, kelas) => (name + '|' + kelas).toLowerCase().replace(/[ .]/g, '');
const joinUpd = (u, name, kelas = '5A', k = key(name, kelas)) => update(u.r(`kc/${PIN}`), { [`players/${u.uid}`]: { name, kelas, key: k, online: true, at: serverTimestamp() }, [`names/${k}`]: u.uid });

console.log('Rules Kartu Cerita — Realtime Database');

await t('membuat permainan: hanya guru (Google), PIN 6 angka, createdAt waktu server', async () => {
  await no(set(A.r(`kc/${PIN}/meta`), { ...meta(), host: A.uid }), 'siswa anonim membuat permainan');
  await no(set(G.r('kc/12345/meta'), meta()), 'PIN 5 angka');
  await no(set(G.r(`kc/${PIN}/meta`), meta({ createdAt: Date.now() - 99999 })), 'createdAt palsu');
  await no(set(G.r(`kc/${PIN}/meta`), meta({ rounds: 6 })), 'lebih dari 5 cerita');
  await no(set(G.r(`kc/${PIN}/meta`), meta({ extra: 1 })), 'field asing');
  await ok(set(G.r(`kc/${PIN}/meta`), meta()), 'guru membuat permainan');
  await no(set(G2.r(`kc/${PIN}/meta`), { ...meta(), host: G2.uid }), 'guru lain menimpa PIN yang sama');
  await ok(set(G.r(`kc/${PIN}/state`), { ph: 'lobby', r: 0 }), 'host menulis state');
  await no(set(G2.r(`kc/${PIN}/state`), { ph: 'read', r: 0 }), 'guru lain menulis state');
});

await t('siswa masuk: nama+kelas unik, format nama, hanya saat lobi', async () => {
  await ok(joinUpd(A, 'Budi S'), 'A masuk');
  await no(joinUpd(B, 'budi s'), 'B memakai nama+kelas yang sama');
  await no(joinUpd(B, 'Budi<script>'), 'nama dengan karakter aneh');
  await no(joinUpd(B, 'Sari', '5A', 'palsu'), 'kunci nama tidak cocok');
  await no(update(B.r(`kc/${PIN}`), { [`players/${B.uid}`]: { name: 'Sari', kelas: '5A', key: key('Sari', '5A'), online: true, at: serverTimestamp() } }), 'tanpa klaim nama');
  await ok(joinUpd(B, 'Budi S', '5B'), 'nama sama di kelas lain boleh');
  await no(set(A.r(`kc/${PIN}/players/${A.uid}/name`), 'Ganti'), 'nama tidak bisa diubah');
  await no(set(A.r(`kc/${PIN}/players/${B.uid}/online`), false), 'mengubah data siswa lain');
  await ok(set(A.r(`kc/${PIN}/players/${A.uid}/online`), false), 'mengubah status online sendiri');
});

await t('siswa tidak bisa mengatur permainan atau melihat jawaban/hasil orang lain', async () => {
  await no(set(A.r(`kc/${PIN}/state`), { ph: 'final', r: 0 }), 'siswa menulis state');
  await no(set(A.r(`kc/${PIN}/board/${A.uid}`), { s: 9999 }), 'siswa menulis skor');
  await no(set(A.r(`kc/${PIN}/reveal/r0`), { judul: 'x' }), 'siswa menulis kunci');
  await no(set(A.r(`kc/${PIN}/res/r0/${A.uid}`), { p: 999 }), 'siswa menulis hasil');
  await no(set(A.r(`kc/${PIN}/meta/status`), 'done'), 'siswa mengakhiri permainan');
  await ok(set(G.r(`kc/${PIN}/res/r0`), { [A.uid]: { p: 10 }, [B.uid]: { p: 20 } }), 'host menulis hasil');
  await ok(get(A.r(`kc/${PIN}/res/r0/${A.uid}`)), 'siswa membaca hasil sendiri');
  await no(get(A.r(`kc/${PIN}/res/r0/${B.uid}`)), 'siswa membaca hasil siswa lain');
  await no(get(A.r(`kc/${PIN}/res`)), 'siswa membaca semua hasil');
  await no(get(A.r(`kc/${PIN}/answers`)), 'siswa membaca jawaban');
  await ok(get(G.r(`kc/${PIN}/answers`)), 'host membaca jawaban');
});

await t('jawaban: hanya saat kartu dibuka, babak yang aktif, sekali saja, waktu wajar', async () => {
  const ans = (u, i, v, t = 1000, r = 'r0') => set(u.r(`kc/${PIN}/answers/${r}/${u.uid}/${i}`), { v, t });
  await no(ans(A, 0, 1), 'menjawab saat lobi');
  const now = Date.now();
  await ok(update(G.r(`kc/${PIN}`), { state: { ph: 'cards', r: 0, start: now - 2000, end: now + 60000 }, 'meta/status': 'play' }), 'host membuka kartu');
  await no(joinUpd(C, 'Telat'), 'masuk setelah permainan dimulai');
  await no(ans(C, 0, 1), 'bukan pemain');
  await ok(ans(A, 0, 2), 'A menjawab kartu 0');
  await no(ans(A, 0, 1), 'A mengubah jawaban');
  await no(ans(A, 1, 1, 1000, 'r1'), 'babak yang belum aktif');
  await no(ans(A, 5, 1), 'kartu ke-6');
  await no(ans(A, 1, 7), 'pilihan di luar A–D');
  await no(ans(A, 1, 'Bu Rina'), 'jawaban isian (teks) — hanya pilihan A–D');
  await no(ans(A, 1, 1.5), 'pilihan bukan bilangan bulat');
  await no(ans(A, 1, 1, 999999), 'waktu jawab melebihi batas');
  await no(set(A.r(`kc/${PIN}/answers/r0/${B.uid}/0`), { v: 1, t: 1000 }), 'menjawab atas nama siswa lain');
  await ok(ans(A, 1, 3, 2500), 'jawaban pilihan D');
  await ok(update(G.r(`kc/${PIN}`), { state: { ph: 'cards', r: 0, start: now - 70000, end: now - 5000 } }), 'waktu habis');
  await no(ans(B, 0, 1, 60000), 'menjawab setelah waktu habis');
  await ok(set(A.r(`kc/${PIN}/players/${A.uid}/online`), true), 'pemain lama boleh tersambung lagi');
});

await t('mengeluarkan siswa dan menghapus permainan', async () => {
  await no(update(A.r(`kc/${PIN}`), { [`players/${B.uid}`]: null }), 'siswa mengeluarkan siswa lain');
  await ok(update(G.r(`kc/${PIN}`), { [`players/${B.uid}`]: null, [`names/${key('Budi S', '5B')}`]: null }), 'host mengeluarkan siswa');
  await no(remove(A.r(`kc/${PIN}`)), 'siswa menghapus permainan');
  await no(remove(G2.r(`kc/${PIN}`)), 'guru lain menghapus permainan');
  await ok(remove(G.r(`kc/${PIN}`)), 'host menghapus permainan');
  await admin('PUT', 'kc/654321/meta', { ...meta(), createdAt: Date.now() - 7 * 3600 * 1000 });
  await ok(remove(A.r('kc/654321')), 'permainan basi (> 6 jam) boleh dibersihkan siapa saja');
});

await t('mode undangan WhatsApp: hanya pemegang tautan (kode rahasia) yang bisa masuk', async () => {
  const P2 = '222333';
  const TOK = 'AbCdEfGhJk23456789xy';
  const W = await user(); const X = await user(); const Y = await user();
  await no(set(G.r(`kc/${P2}/meta`), { ...meta(), masuk: 'undangan' }), 'nilai masuk tidak dikenal');
  await ok(set(G.r(`kc/${P2}/meta`), { ...meta(), masuk: 'wa', by: 'Bu Rina' }), 'guru membuat permainan undangan');
  await no(set(A.r(`kc/${P2}/inv/${TOK}`), true), 'siswa membuat kode undangan');
  await no(set(G.r(`kc/${P2}/inv/pendek`), true), 'kode undangan terlalu pendek');
  await ok(set(G.r(`kc/${P2}/inv/${TOK}`), true), 'host membuat kode undangan');
  await no(get(W.r(`kc/${P2}/inv`)), 'siswa membaca kode undangan');
  await ok(get(G.r(`kc/${P2}/inv`)), 'host membaca kode undangan');
  const join2 = (u, name) => update(u.r(`kc/${P2}`), { [`players/${u.uid}`]: { name, kelas: '5A', key: key(name, '5A'), online: true, at: serverTimestamp() }, [`names/${key(name, '5A')}`]: u.uid });
  await no(join2(W, 'Wati'), 'masuk hanya dengan PIN (tanpa tautan)');
  await no(set(X.r(`kc/${P2}/tick/${X.uid}`), 'SalahSalahSalah123'), 'kode undangan palsu');
  await no(set(X.r(`kc/${P2}/tick/${W.uid}`), TOK), 'menulis tiket atas nama siswa lain');
  await ok(set(W.r(`kc/${P2}/tick/${W.uid}`), TOK), 'tiket dengan kode undangan yang benar');
  await ok(set(W.r(`kc/${P2}/tick/${W.uid}`), TOK), 'menulis ulang tiket yang sama (coba lagi)');
  await no(get(X.r(`kc/${P2}/tick`)), 'siswa membaca tiket orang lain');
  await ok(join2(W, 'Wati'), 'pemegang tautan masuk');
  await ok(update(Y.r(`kc/${P2}`), { [`tick/${Y.uid}`]: TOK, [`players/${Y.uid}`]: { name: 'Yuni', kelas: '5A', key: key('Yuni', '5A'), online: true, at: serverTimestamp() }, [`names/${key('Yuni', '5A')}`]: Y.uid }), 'tiket + masuk sekaligus');
  await ok(set(W.r(`kc/${P2}/players/${W.uid}/online`), false), 'status online tetap bisa diubah');
  await ok(remove(G.r(`kc/${P2}`)), 'host menghapus permainan undangan');
});

console.log('Rules Kartu Cerita — Cloud Firestore');
const story = (owner, o = {}) => ({ ...CONTOH[0], owner, updatedAt: Date.now(), ...o });

await t('bank cerita: hanya guru pemiliknya, data harus valid', async () => {
  await no(addDoc(collection(A.fs, 'stories'), story(A.uid)), 'siswa anonim menambah cerita');
  const ref1 = await ok(addDoc(collection(G.fs, 'stories'), story(G.uid)), 'guru menambah cerita');
  await no(addDoc(collection(G.fs, 'stories'), story(G2.uid)), 'menambah cerita atas nama guru lain');
  await no(addDoc(collection(G.fs, 'stories'), story(G.uid, { kategori: 11 })), 'kategori 11');
  await no(addDoc(collection(G.fs, 'stories'), story(G.uid, { qs: [{ j: 'siapa', q: 'Siapa?', tp: 's', k: 'Bu Rina', alt: '', e: '' }, ...CONTOH[0].qs.slice(1)] })), 'soal isian (bukan pilihan ganda)');
  await no(addDoc(collection(G.fs, 'stories'), story(G.uid, { qs: [{ ...CONTOH[0].qs[0], o: ['A', 'B', '', 'D'] }, ...CONTOH[0].qs.slice(1)] })), 'pilihan kosong');
  await no(addDoc(collection(G.fs, 'stories'), story(G.uid, { qs: CONTOH[0].qs.slice(0, 4) })), 'hanya 4 kartu');
  await no(addDoc(collection(G.fs, 'stories'), story(G.uid, { qs: [CONTOH[0].qs[1], CONTOH[0].qs[0], ...CONTOH[0].qs.slice(2)] })), 'urutan kartu salah');
  await no(addDoc(collection(G.fs, 'stories'), story(G.uid, { img: 'x'.repeat(300001) })), 'gambar terlalu besar');
  await ok(getDoc(doc(G.fs, 'stories', ref1.id)), 'pemilik membaca');
  await no(getDoc(doc(A.fs, 'stories', ref1.id)), 'siswa membaca kunci jawaban');
  await no(getDoc(doc(G2.fs, 'stories', ref1.id)), 'guru lain membaca');
  await no(getDocs(collection(G2.fs, 'stories')), 'guru lain membaca semua cerita');
  const mine = await ok(getDocs(query(collection(G.fs, 'stories'), where('owner', '==', G.uid))), 'kueri cerita milik sendiri');
  assert.equal(mine.size, 1);
  await no(setDoc(doc(G2.fs, 'stories', ref1.id), story(G2.uid)), 'guru lain mengambil alih cerita');
  await ok(setDoc(doc(G.fs, 'stories', ref1.id), story(G.uid, { judul: 'Revisi' })), 'pemilik mengedit');
  await no(deleteDoc(doc(G2.fs, 'stories', ref1.id)), 'guru lain menghapus');
  await ok(deleteDoc(doc(G.fs, 'stories', ref1.id)), 'pemilik menghapus');
});

await t('arsip hasil & profil guru: hanya pemiliknya', async () => {
  const res = (owner) => ({ owner, pin: PIN, title: 'Tes', startedAt: 1, endedAt: 2, stories: [], players: [] });
  await no(addDoc(collection(A.fs, 'results'), res(A.uid)), 'siswa menyimpan hasil');
  await no(addDoc(collection(G.fs, 'results'), { owner: G.uid, pin: PIN }), 'hasil tanpa field wajib');
  const r1 = await ok(addDoc(collection(G.fs, 'results'), res(G.uid)), 'guru menyimpan hasil');
  await no(setDoc(doc(G.fs, 'results', r1.id), res(G.uid)), 'arsip tidak bisa diubah');
  await no(getDoc(doc(G2.fs, 'results', r1.id)), 'guru lain membaca hasil');
  await ok(setDoc(doc(G.fs, 'teachers', G.uid), { seeded: true }), 'guru menulis profil sendiri');
  await no(getDoc(doc(G2.fs, 'teachers', G.uid)), 'guru lain membaca profil');
  await no(setDoc(doc(A.fs, 'teachers', A.uid), { seeded: true }), 'siswa anonim membuat profil guru');
});

console.log(`SEMUA ${passed} UJI ATURAN KARTU CERITA LULUS`);
process.exit(0);
