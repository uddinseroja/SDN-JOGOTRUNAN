// Uji database.rules.json terhadap Firebase Emulator.
// Jalankan: npm run emulators (terminal 1), lalu npm run test:rules (terminal 2).
import assert from 'node:assert/strict';
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, signInAnonymously } from 'firebase/auth';
import {
  getDatabase, connectDatabaseEmulator, ref, set, update, get, remove,
  serverTimestamp, increment, goOffline,
} from 'firebase/database';

const NS = 'demo-duel-default-rtdb';
const DB_URL = `http://127.0.0.1:9000?ns=${NS}`;
let n = 0;

async function user() {
  const app = initializeApp({ apiKey: 'demo', projectId: 'demo-duel', databaseURL: DB_URL }, 'u' + n++);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = getDatabase(app);
  connectDatabaseEmulator(db, '127.0.0.1', 9000);
  const { user: u } = await signInAnonymously(auth);
  return { uid: u.uid, db, r: (p) => (p ? ref(db, p) : ref(db)) };
}

// Tulis langsung dengan hak admin (melewati rules) untuk menyiapkan data uji.
async function admin(method, path, body) {
  const res = await fetch(`http://127.0.0.1:9000/${path}.json?ns=${NS}`, {
    method, headers: { Authorization: 'Bearer owner' }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  return res.json();
}

const ok = async (p, msg) => { try { await p; } catch (e) { throw new Error(`SEHARUSNYA BOLEH: ${msg}\n  ${e.message}`); } };
const no = async (p, msg) => {
  try { await p; } catch (e) { if (/permission/i.test(e.message)) return; throw e; }
  throw new Error(`SEHARUSNYA DITOLAK: ${msg}`);
};

const prof = (name = 'Budi') => ({ name, school: 'SDN Jogotrunan', prov: 'Jawa Timur', online: true });
let passed = 0;
async function t(name, fn) {
  await fn();
  passed++;
  console.log('  ✓ ' + name);
}

await admin('DELETE', '');
const A = await user(), B = await user(), C = await user(), D = await user();
const K = 'TES01';

console.log('Rules Duel Kuis');

await t('presence: hanya pemilik', async () => {
  await ok(set(A.r('presence/' + A.uid), true), 'A tulis presence sendiri');
  await no(set(A.r('presence/' + B.uid), true), 'A tulis presence B');
  await ok(get(B.r('presence')), 'B baca presence');
});

await t('membuat room: host = pembuat, maxPlayers 2–10', async () => {
  const meta = (o = {}) => ({ host: A.uid, status: 'waiting', maxPlayers: 3, isPublic: true, createdAt: serverTimestamp(), count: 1, v: 1, ...o });
  await no(update(A.r(''), { [`rooms/${K}/meta`]: meta({ maxPlayers: 11 }), [`rooms/${K}/players/${A.uid}`]: prof() }), 'maxPlayers 11');
  await no(update(A.r(''), { [`rooms/${K}/meta`]: meta({ maxPlayers: 1 }), [`rooms/${K}/players/${A.uid}`]: prof() }), 'maxPlayers 1');
  await no(update(A.r(''), { [`rooms/${K}/meta`]: meta({ host: B.uid }), [`rooms/${K}/players/${A.uid}`]: prof() }), 'host orang lain');
  await no(update(A.r(''), { [`rooms/${K}/meta`]: meta(), [`rooms/${K}/players/${A.uid}`]: prof('NamaYangPanjangSekaliLebih20') }), 'nama > 20');
  await ok(update(A.r(''), {
    [`rooms/${K}/meta`]: meta(), [`rooms/${K}/players/${A.uid}`]: prof('Ani'),
    [`lobby/waiting/${K}`]: { h: A.uid, t: serverTimestamp(), m: 3 },
  }), 'A membuat room + lobby');
  await no(update(B.r(''), { [`rooms/${K}/meta`]: meta({ host: B.uid }) }), 'B menimpa room yang sudah ada');
});

await t('bergabung: hanya dengan count+1, tidak melebihi maxPlayers', async () => {
  await no(set(B.r(`rooms/${K}/players/${B.uid}`), prof()), 'join tanpa menaikkan count');
  await no(update(B.r(`rooms/${K}`), { [`players/${B.uid}`]: prof(), 'meta/count': 3 }), 'count lompat');
  await no(update(B.r(`rooms/${K}`), { [`players/${C.uid}`]: prof(), 'meta/count': 2 }), 'B mendaftarkan C');
  await ok(update(B.r(`rooms/${K}`), { [`players/${B.uid}`]: prof('Budi'), 'meta/count': 2 }), 'B join');
  await no(update(B.r(`rooms/${K}`), { [`players/${B.uid}`]: prof('Budi2'), 'meta/count': 3 }), 'B join ulang (sudah ada)');
  // C dengan count basi (1→2) harus gagal karena count sekarang 2
  await no(update(C.r(`rooms/${K}`), { [`players/${C.uid}`]: prof('Cici'), 'meta/count': 2 }), 'C dengan count basi');
  await ok(update(C.r(`rooms/${K}`), { [`players/${C.uid}`]: prof('Cici'), 'meta/count': 3 }), 'C join');
  await no(update(D.r(`rooms/${K}`), { [`players/${D.uid}`]: prof('Dodi'), 'meta/count': 4 }), 'D melebihi maxPlayers');
});

await t('players: online hanya oleh pemilik; field asing ditolak', async () => {
  await ok(set(B.r(`rooms/${K}/players/${B.uid}/online`), false), 'B set online false');
  await ok(set(B.r(`rooms/${K}/players/${B.uid}/online`), true), 'B set online true');
  await no(set(C.r(`rooms/${K}/players/${B.uid}/online`), false), 'C ubah online B');
  await no(set(B.r(`rooms/${K}/players/${B.uid}/name`), 'Ganti'), 'B ganti nama setelah join');
  await no(set(B.r(`rooms/${K}/players/${B.uid}/skor`), 999), 'field asing');
});

await t('keluar dari ruang tunggu: count-1, host boleh membuang pemain', async () => {
  await no(remove(C.r(`rooms/${K}/players/${C.uid}`)), 'C keluar tanpa menurunkan count');
  await ok(update(C.r(`rooms/${K}`), { [`players/${C.uid}`]: null, 'meta/count': 2 }), 'C keluar');
  await ok(update(C.r(`rooms/${K}`), { [`players/${C.uid}`]: prof('Cici'), 'meta/count': 3 }), 'C join lagi');
  await no(update(B.r(`rooms/${K}`), { [`players/${C.uid}`]: null, 'meta/count': 2 }), 'B (bukan host) membuang C');
  await ok(update(A.r(`rooms/${K}`), { [`players/${C.uid}`]: null, 'meta/count': 2 }), 'host membuang C');
  await ok(update(C.r(`rooms/${K}`), { [`players/${C.uid}`]: prof('Cici'), 'meta/count': 3 }), 'C join lagi (2)');
});

await t('state/board/result: hanya host', async () => {
  await no(set(B.r(`rooms/${K}/state/q`), 0), 'B tulis state');
  await no(set(B.r(`rooms/${K}/board`), { [B.uid]: 999 }), 'B tulis board');
  await no(set(B.r(`rooms/${K}/meta/status`), 'playing'), 'B ubah status');
  await no(set(B.r(`rooms/${K}/meta/host`), B.uid), 'B rebut host saat host online');
});

await t('mulai game: pemain baru ditolak ("Duel sudah berjalan")', async () => {
  await ok(update(A.r(`rooms/${K}`), {
    'meta/status': 'playing',
    state: { q: 0, qStart: serverTimestamp(), revealUntil: 0, answered: 0, qids: [1, 2, 3, 4, 5], orders: [[0, 1, 2, 3]] },
    board: { [A.uid]: 0, [B.uid]: 0, [C.uid]: 0 },
  }), 'host mulai');
  await ok(remove(A.r(`lobby/waiting/${K}`)), 'host hapus lobby');
  await no(update(D.r(`rooms/${K}`), { [`players/${D.uid}`]: prof('Dodi'), 'meta/count': 4 }), 'D join saat playing');
  await no(update(C.r(`rooms/${K}`), { [`players/${C.uid}`]: null, 'meta/count': 2 }), 'keluar (hapus) saat playing');
});

await t('answers: pemilik, sekali, soal aktif, waktu wajar; hanya host yang bisa membaca', async () => {
  await no(set(B.r(`rooms/${K}/answers/q1/${B.uid}`), { c: 1, t: 500 }), 'jawab soal yang bukan aktif');
  await no(set(B.r(`rooms/${K}/answers/q0/${C.uid}`), { c: 1, t: 500 }), 'jawab atas nama C');
  await no(set(D.r(`rooms/${K}/answers/q0/${D.uid}`), { c: 1, t: 500 }), 'bukan pemain');
  await no(set(B.r(`rooms/${K}/answers/q0/${B.uid}`), { c: 5, t: 500 }), 'pilihan > 3');
  await no(set(B.r(`rooms/${K}/answers/q0/${B.uid}`), { c: 1, t: 20000 }), 't > 15000');
  await ok(set(B.r(`rooms/${K}/answers/q0/${B.uid}`), { c: 1, t: 300 }), 'B menjawab');
  await no(set(B.r(`rooms/${K}/answers/q0/${B.uid}`), { c: 2, t: 400 }), 'B mengubah jawaban');
  await no(get(B.r(`rooms/${K}/answers`)), 'B membaca answers');
  await ok(get(A.r(`rooms/${K}/answers`)), 'host membaca answers');
  await ok(update(A.r(`rooms/${K}/state`), { answered: increment(1) }), 'host increment answered');
  // klaim waktu terlalu cepat dibanding jam server
  await admin('PATCH', `rooms/${K}/state`, { qStart: Date.now() - 9000 });
  await no(set(C.r(`rooms/${K}/answers/q0/${C.uid}`), { c: 0, t: 100 }), 'C mengaku menjawab 0,1 dtk padahal sudah 9 dtk');
  await ok(set(C.r(`rooms/${K}/answers/q0/${C.uid}`), { c: 0, t: 8800 }), 'C menjawab jujur');
  await admin('PATCH', `rooms/${K}/state`, { qStart: Date.now() - 18000 });
  await no(set(A.r(`rooms/${K}/answers/q0/${A.uid}`), { c: 0, t: 15000 }), 'jawaban setelah 17 dtk');
  await admin('PATCH', `rooms/${K}/state`, { qStart: Date.now(), revealUntil: Date.now() + 5000 });
  await no(set(A.r(`rooms/${K}/answers/q0/${A.uid}`), { c: 0, t: 100 }), 'jawaban saat reveal');
  await ok(update(A.r(`rooms/${K}`), { [`board/${B.uid}`]: 120, [`result/q0`]: { [B.uid]: { ok: true, pts: 120 } } }), 'host tulis board+result');
});

await t('pindah host: hanya bila host offline / macet, oleh pemain online', async () => {
  await admin('PATCH', `rooms/${K}/state`, { revealUntil: 0, qStart: Date.now() });
  await no(set(C.r(`rooms/${K}/meta/host`), C.uid), 'C rebut host saat host online & tidak macet');
  await admin('PATCH', `rooms/${K}/state`, { qStart: Date.now() - 30000 });
  await ok(set(C.r(`rooms/${K}/meta/host`), C.uid), 'C ambil alih host yang macet');
  await ok(set(C.r(`rooms/${K}/meta/host`), A.uid), 'host C menyerahkan kembali ke A');
  await admin('PATCH', `rooms/${K}/state`, { qStart: Date.now() });
  await ok(set(A.r(`rooms/${K}/players/${A.uid}/online`), false), 'A offline');
  await ok(set(B.r(`rooms/${K}/players/${B.uid}/online`), false), 'B offline');
  await no(set(B.r(`rooms/${K}/meta/host`), B.uid), 'B (offline) jadi host');
  await no(set(C.r(`rooms/${K}/meta/host`), D.uid), 'C menunjuk D (bukan dirinya)');
  await ok(set(C.r(`rooms/${K}/meta/host`), C.uid), 'C (online) jadi host');
  await ok(set(C.r(`rooms/${K}/state/q`), 1), 'host baru menulis state');
  await no(set(A.r(`rooms/${K}/state/q`), 2), 'host lama ditolak');
  await ok(set(B.r(`rooms/${K}/players/${B.uid}/online`), true), 'B online lagi');
});

await t('leaderboard: baca publik, poin harus sama dengan board room yang selesai', async () => {
  const lb = (o = {}) => ({ name: 'Budi', school: 'SDN Jogotrunan', prov: 'Jawa Timur', points: 120, games: 1, wins: 1, room: K, t: serverTimestamp(), ...o });
  await no(set(B.r('leaderboard/' + B.uid), lb()), 'room belum finished');
  await ok(update(C.r(`rooms/${K}/meta`), { status: 'finished', endedAt: serverTimestamp() }), 'host selesai');
  await no(set(B.r('leaderboard/' + B.uid), lb({ points: 500 })), 'poin palsu');
  await no(set(B.r('leaderboard/' + C.uid), lb()), 'tulis milik orang lain');
  await no(set(B.r('leaderboard/' + B.uid), lb({ wins: 2 })), 'wins lompat 2');
  await ok(set(B.r('leaderboard/' + B.uid), lb()), 'B catat skor');
  await no(set(B.r('leaderboard/' + B.uid), lb({ points: 240, games: 2 })), 'catat room yang sama 2x');
  const anon = await fetch(`http://127.0.0.1:9000/leaderboard.json?ns=${NS}&orderBy="points"&limitToLast=20`);
  assert.equal(anon.status, 200, 'baca publik tanpa login + index points');
  const body = await anon.json();
  assert.equal(body[B.uid].points, 120);
});

await t('hapus room: host kapan saja; orang lain hanya jika > 1 jam atau selesai > 60 dtk', async () => {
  await no(remove(B.r(`rooms/${K}`)), 'B hapus room yang baru selesai');
  await admin('PATCH', `rooms/${K}/meta`, { endedAt: Date.now() - 61000 });
  await ok(remove(B.r(`rooms/${K}`)), 'B hapus room selesai > 60 dtk');
  await admin('PUT', `rooms/OLD01`, { meta: { host: A.uid, status: 'playing', maxPlayers: 4, isPublic: false, createdAt: Date.now() - 3700000, count: 2, v: 1 } });
  await ok(remove(D.r('rooms/OLD01')), 'D hapus room > 1 jam');
  await admin('PUT', `rooms/NEW01`, { meta: { host: A.uid, status: 'playing', maxPlayers: 4, isPublic: false, createdAt: Date.now() - 60000, count: 2, v: 1 } });
  await no(remove(D.r('rooms/NEW01')), 'D hapus room aktif milik A');
  await ok(remove(A.r('rooms/NEW01')), 'A (host) hapus room sendiri');
  const ditinggal = (qAgo) => ({
    meta: { host: A.uid, status: 'playing', maxPlayers: 4, isPublic: false, createdAt: Date.now() - 120000, count: 2, v: 1 },
    players: { [A.uid]: { ...prof('Ani'), online: false }, [B.uid]: { ...prof('Budi'), online: false } },
    state: { q: 1, qStart: Date.now() - qAgo, revealUntil: 0, answered: 0 },
  });
  await admin('PUT', 'rooms/ABN01', ditinggal(30000));
  await no(remove(B.r('rooms/ABN01')), 'B hapus room yang baru 30 dtk macet');
  await admin('PUT', 'rooms/ABN01', ditinggal(70000));
  await no(remove(D.r('rooms/ABN01')), 'D (bukan pemain) hapus room yang ditinggalkan');
  await ok(remove(B.r('rooms/ABN01')), 'B (mantan pemain) hapus room yang ditinggalkan');
});

await t('lobby/waiting: entri basi (> 60 dtk) boleh dihapus siapa saja', async () => {
  await admin('PUT', `rooms/LOB01`, { meta: { host: A.uid, status: 'waiting', maxPlayers: 4, isPublic: true, createdAt: Date.now(), count: 1, v: 1 }, players: { [A.uid]: prof() } });
  await admin('PUT', `lobby/waiting/LOB01`, { h: A.uid, t: Date.now() - 1000, m: 4 });
  await no(remove(B.r('lobby/waiting/LOB01')), 'B hapus entri yang masih segar');
  await no(set(B.r('lobby/waiting/LOB01'), { h: B.uid, t: serverTimestamp(), m: 4 }), 'B menimpa entri');
  await ok(set(A.r('lobby/waiting/LOB01'), { h: A.uid, t: serverTimestamp(), m: 4 }), 'host heartbeat');
  await admin('PATCH', `lobby/waiting/LOB01`, { t: Date.now() - 61000 });
  await ok(remove(B.r('lobby/waiting/LOB01')), 'B hapus entri basi');
  await no(get(B.r('lobby')), 'baca seluruh node lobby');
  await no(get(B.r('rooms')), 'baca seluruh node rooms');
  await no(get(B.r('')), 'baca root');
});

console.log(`\n${passed} kelompok uji lulus.`);
for (const u of [A, B, C, D]) goOffline(u.db);
process.exit(0);
