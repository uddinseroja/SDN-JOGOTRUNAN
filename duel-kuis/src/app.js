// Go Pintar — duel kuis SD multipemain (2–10 pemain per room) untuk paket gratis Firebase Spark.
// Semua logika permainan dihitung oleh HOST; pemain biasa hanya menulis jawabannya sendiri.
import { BANK, BANK_V, KAT } from './soal.js';
import { waBtn, siteRoot, copyText } from './share.js';
import * as M from './music.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/firebase-';
const CFG = window.FIREBASE_CONFIG || {};
const QS = new URLSearchParams(location.search);
const EMU = QS.has('emu'); // ?emu=1 → pakai Firebase Emulator (untuk uji lokal)

// ---------- Aturan permainan & batas paket gratis ----------
const Q_N = 5;              // jumlah soal per duel
const Q_MS = 15000;         // waktu per soal
const GRACE = 1200;         // toleransi jaringan sebelum soal ditutup host
const REVEAL_MS = 6000;     // lama tampilan kunci + peringkat sementara
const AUTO_MS = 20000;      // room publik mulai otomatis 20 dtk setelah ada 2 pemain
const DEF_MAX = 6;          // batas pemain bawaan
const LIMIT = 90;           // batas koneksi aman (Spark = 100)
const BG_MS = 60000;        // di latar belakang > 60 dtk → goOffline()
const IDLE_MS = 180000;     // diam di lobi > 3 menit → diputus
const LOBBY_TTL = 60000;    // entri lobby/waiting kedaluwarsa
const ROOM_TTL = 3600000;   // room > 1 jam diabaikan & boleh dihapus
const DEL_MS = 60000;       // room selesai dihapus host setelah 60 dtk
const HB_MS = 25000;        // detak lobby/waiting oleh host room publik

const PROV = ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Jambi', 'Sumatera Selatan',
  'Kepulauan Bangka Belitung', 'Bengkulu', 'Lampung', 'Jakarta', 'Banten', 'Jawa Barat', 'Jawa Tengah',
  'DI Yogyakarta', 'Jawa Timur', 'Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur', 'Kalimantan Barat',
  'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara', 'Sulawesi Utara', 'Gorontalo',
  'Sulawesi Tengah', 'Sulawesi Barat', 'Sulawesi Selatan', 'Sulawesi Tenggara', 'Maluku', 'Maluku Utara', 'Papua',
  'Papua Barat', 'Papua Barat Daya', 'Papua Tengah', 'Papua Pegunungan', 'Papua Selatan'];

// ---------- Status aplikasi ----------
const S = {
  uid: null, prof: load('prof'), scr: '', key: '', off: 0, conn: false,
  offline: false, presence: false, count: 0, cntAt: 0, idleOff: false, bgOff: false, bgT: 0, lastAct: Date.now(),
  room: null, meta: null, st: null, pl: {}, bd: {}, rs: {}, my: {}, un: [], seenMe: false, metaSeen: false,
  isHost: false, h: { q: -1 }, hb: false, hbT: 0, claimAt: 0, fin: null, lbMsg: '', lbAt: 0,
  maxSel: load('max') || DEF_MAX, booted: false,
};
let F, db, auth;

// ---------- Utilitas ----------
const $ = (s) => document.querySelector(s);
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
function load(k) { try { return JSON.parse(localStorage.getItem('dk_' + k)); } catch { return null; } }
function save(k, v) { try { localStorage.setItem('dk_' + k, JSON.stringify(v)); } catch { /* penuh */ } }
const now = () => Date.now() + S.off;
const R = (p) => (p ? F.ref(db, p) : F.ref(db));
const RR = (p) => R('rooms/' + S.room + (p ? '/' + p : ''));
const configured = () => !!CFG.apiKey && !/^ISI/.test(CFG.apiKey) && !!CFG.databaseURL;
const onlineIds = () => Object.keys(S.pl).filter((u) => S.pl[u] && S.pl[u].online);
const me = () => ({ name: S.prof.name, school: S.prof.school, prov: S.prof.prov, online: true });
const nop = () => {};
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode = () => Array.from({ length: 5 }, () => CODE_CH[(Math.random() * CODE_CH.length) | 0]).join('');
const withTimeout = (p, ms = 12000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
const medal = (r) => ['🥇', '🥈', '🥉'][r - 1] || r;

let toastT;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), 3200);
}
function overlay(icon, title, text, btn, act) {
  const o = $('#ov');
  o.innerHTML = `<div class="card center"><div class="big">${icon}</div><h2>${title}</h2><p>${text}</p>${btn ? `<button class="btn pri" data-act="${act}">${btn}</button>` : ''}</div>`;
  o.classList.add('on');
}
const hideOv = () => $('#ov').classList.remove('on');
const ovOpen = () => $('#ov').classList.contains('on');
function busy(msg) {
  const b = $('#busy');
  if (msg) { b.innerHTML = `<div class="spin"></div><p>${msg}</p>`; b.classList.add('on'); } else b.classList.remove('on');
}

// ---------- Tampilan ----------
function show(name) {
  const v = V[name];
  const key = name + '|' + (v.key ? v.key() : '');
  if (key !== S.key) {
    if (name !== S.scr) window.scrollTo(0, 0);
    S.scr = name;
    S.key = key;
    app.innerHTML = v.html();
  }
  if (v.upd) v.upd();
  bgm(name);
}

// ---------- Musik: Mulai (lobi & ruang tunggu) → Tanding (soal) → Selesai (hasil) ----------
const TRACK = { quiz: 'tanding', reveal: 'tanding', final: 'selesai' };
function bgm(scr) {
  const t = TRACK[scr] || 'mulai';
  if (t === S.trk) return;
  const prev = S.trk;
  S.trk = t;
  if (t === 'tanding' && prev) M.sting('go', 'tanding');            // jingle "Mulai!" lalu musik tanding
  else if (t === 'selesai' && prev === 'tanding') M.sting('menang', 'selesai'); // fanfare juara
  else M.play(t);
}
function musBtn() {
  const b = $('#mus');
  if (!b) return;
  const on = M.isOn();
  b.textContent = on ? '🎵' : '🔇';
  b.classList.toggle('off', !on);
  b.setAttribute('aria-pressed', String(on));
  b.setAttribute('aria-label', on ? 'Matikan musik' : 'Nyalakan musik');
}
M.setOn(load('music') !== false);
musBtn();
$('#mus')?.addEventListener('click', () => {
  M.unlock();
  M.setOn(!M.isOn());
  save('music', M.isOn());
  musBtn();
  toast(M.isOn() ? '🎵 Musik nyala' : '🔇 Musik mati');
});
// Browser baru mengizinkan suara setelah pemain menyentuh layar.
['pointerdown', 'keydown', 'touchend'].forEach((ev) => addEventListener(ev, () => M.unlock(), { passive: true }));

function ranking() {
  const arr = Object.keys(S.pl).map((uid) => ({ uid, ...S.pl[uid], score: S.bd[uid] || 0 }));
  arr.sort((a, b) => b.score - a.score || String(a.name).localeCompare(String(b.name)));
  arr.forEach((r, i) => { r.rank = i && r.score === arr[i - 1].score ? arr[i - 1].rank : i + 1; });
  return arr;
}
const rankRow = (r) => `<li class="${r.uid === S.uid ? 'me' : ''}"><span class="rk">${medal(r.rank)}</span><span class="nm">${esc(r.name)}${r.uid === S.uid ? ' (kamu)' : ''}${r.online ? '' : ' <em class="offl">offline</em>'}<small>🏫 ${esc(r.school)} · 📍 ${esc(r.prov)}</small></span><b>${r.score}</b></li>`;
function rankList(limit) {
  const rk = ranking();
  const idx = rk.findIndex((r) => r.uid === S.uid);
  let html = rk.slice(0, limit || rk.length).map(rankRow).join('');
  if (limit && idx >= limit) html += `<li class="sep">⋯</li>${rankRow(rk[idx])}`;
  return `<ol class="rank">${html}</ol>`;
}
// ---------- Ajak teman (WhatsApp) & kembali ke beranda ----------
const HOME = `<a class="home" href="./" data-act="goHome" aria-label="Kembali ke beranda Go Pintar">🏠<span>Beranda</span></a>`;
const gameUrl = () => siteRoot() + 'main';
const roomUrl = () => `${gameUrl()}?room=${S.room}`;
const inviteApp = () => `⚔️ Ayo duel kuis bareng aku di *Go Pintar*!\nJawab 5 soal, 15 detik per soal, makin cepat makin banyak poinnya. Siapa juaranya? 🏆\n\n👉 Main di sini: ${gameUrl()}`;
const inviteRoom = () => `⚔️ *${S.prof.name}* mengajakmu duel kuis di *Go Pintar*!\n🔑 Kode room: *${S.room}*\n\n👉 Ketuk untuk langsung masuk ke room:\n${roomUrl()}\n\nCepat ya, sebelum duelnya dimulai! 🏃`;
const shareResult = (r, n) => `🏆 Aku peringkat *${r.rank}* dari ${n} pemain dengan *${r.score} poin* di Duel Kuis *Go Pintar*!\nBerani tanding sama aku? ⚔️\n\n👉 ${gameUrl()}`;
const item = (q) => BANK[S.st.qids[q]];
const myScore = () => S.bd[S.uid] || 0;
const myChoice = (q) => (S.my[q] != null ? S.my[q] : (S.rs['q' + q] && S.rs['q' + q][S.uid] && S.rs['q' + q][S.uid].c));

const V = {
  setup: { html: () => `<div class="card center"><div class="big">⚙️</div><h2>Firebase belum diatur</h2><p>Buka <b>main.html</b>, cari bagian <code>FIREBASE_CONFIG</code> di paling atas, lalu isi dengan konfigurasi proyek Firebase Anda. Langkah lengkapnya ada di README bagian <b>Pemasangan</b>.</p></div>` },

  loading: { html: () => `<div class="card center"><div class="spin dark"></div><p>Memuat…</p></div>` },

  profile: {
    html: () => {
      const p = S.prof || {};
      return `<div class="hd">${HOME}<div class="logo">⚔️ Go Pintar</div></div>
<div class="card"><h2>👋 Kenalan dulu, yuk!</h2><p class="mut">Nama, sekolah, dan provinsimu akan tampil di room dan papan peringkat.</p>
<label>Nama panggilan<input id="pName" maxlength="20" autocomplete="nickname" value="${esc(p.name)}" placeholder="Contoh: Budi"></label>
<label>Sekolah<input id="pSchool" maxlength="40" value="${esc(p.school)}" placeholder="Contoh: SDN 1 Sukamaju"></label>
<label>Provinsi<select id="pProv"><option value="">— Pilih provinsi —</option>${PROV.map((x) => `<option${x === p.prov ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
<button class="btn pri" data-act="saveProf">Simpan &amp; Lanjut ➜</button></div>`;
    },
  },

  lobby: {
    html: () => `<div class="hd">${HOME}<div class="logo">⚔️ Go Pintar</div><div class="online" id="cnt">🟢 …/${LIMIT} online</div></div>
<div class="card meCard"><div class="av">🧒</div><div class="grow"><b>${esc(S.prof.name)}</b><small>🏫 ${esc(S.prof.school)} · 📍 ${esc(S.prof.prov)}</small></div><button class="btn sm ghost" data-act="editProf">✏️ Ubah</button></div>
<button class="btn big pri" data-act="quick">⚔️ Cari Lawan Acak<small>Gabung room publik · mulai otomatis</small></button>
<div class="card"><h3>🏫 Buat Room (Guru/Kelas)</h3><div class="row"><span>Batas pemain</span><div class="stepper"><button data-act="maxDn" aria-label="Kurangi">−</button><b id="maxv">${S.maxSel}</b><button data-act="maxUp" aria-label="Tambah">+</button></div></div>
<button class="btn sec" data-act="create">➕ Buat Room</button><p class="mut sm">Host menekan tombol <b>Mulai</b> sendiri setelah murid masuk.</p></div>
<div class="card"><h3>🔑 Gabung dengan Kode</h3><div class="row"><input id="code" maxlength="8" placeholder="KODE" autocapitalize="characters" autocomplete="off"><button class="btn sec auto" data-act="join">Gabung</button></div></div>
<div class="card center invite"><h3>💬 Main bareng teman</h3><p class="mut sm">Kirim ajakan ke teman atau grup kelas lewat WhatsApp.</p>${waBtn(inviteApp())}</div>
<button class="btn ghost" data-act="lb">🏆 Papan Peringkat</button>
<p class="foot">${Q_N} soal · ${Q_MS / 1000} detik per soal · 2–10 pemain</p>`,
    upd: () => { const c = $('#cnt'); if (c) c.textContent = `🟢 ${S.count || '…'}/${LIMIT} online`; },
  },

  lb: {
    html: () => `<div class="hd"><button class="btn sm ghost" data-act="home">← Lobi</button><div class="logo">🏆 Papan Peringkat</div>${HOME}</div>
<div class="card"><ol class="rank" id="lbl"><li class="empty">Memuat…</li></ol></div>
<button class="btn ghost" data-act="lbRefresh">🔄 Muat Ulang</button>`,
  },

  wait: {
    key: () => JSON.stringify([S.meta, S.pl]),
    html: () => {
      const m = S.meta, ids = Object.keys(S.pl), n = ids.length;
      let status;
      if (m.isPublic) status = m.autoAt ? `🚀 Duel mulai otomatis dalam <b id="cd">${Math.max(0, Math.ceil((m.autoAt - now()) / 1000))}</b> detik` : '⏳ Menunggu pemain lain bergabung…';
      else if (S.isHost) status = n < 2 ? '📣 Bagikan kode room ke murid. Tombol <b>Mulai</b> aktif jika sudah ada minimal 2 pemain.' : '✅ Tekan <b>▶ Mulai</b> jika semua murid sudah masuk.';
      else status = '⏳ Menunggu host menekan <b>Mulai</b>…';
      const list = ids.sort((a, b) => (a === m.host ? -1 : b === m.host ? 1 : 0)).map((u) => {
        const p = S.pl[u];
        return `<li><span class="dot ${p.online ? 'on' : ''}"></span><div><b>${esc(p.name)}</b>${u === m.host ? ' 👑' : ''}${u === S.uid ? ' <em>(kamu)</em>' : ''}<small>🏫 ${esc(p.school)} · 📍 ${esc(p.prov)}</small></div></li>`;
      }).join('');
      const full = n >= m.maxPlayers;
      return `<div class="hd">${HOME}<div class="logo">⚔️ Go Pintar</div></div>
<div class="card center"><small class="mut">Kode Room</small><div class="code">${S.room}</div><div class="row center"><button class="btn sm sec" data-act="copy">📋 Salin Kode</button><button class="btn sm ghost" data-act="copyLink">🔗 Salin Tautan</button></div>
<div class="tag">${m.isPublic ? '🌐 Room publik' : '🏫 Room kelas'} · ${n}/${m.maxPlayers} pemain</div>
${full ? '' : waBtn(inviteRoom(), 'Undang Teman via WhatsApp')}</div>
<div class="card"><h3>👥 Ruang Tunggu</h3><ul class="plist">${list}</ul></div>
<div class="card center status">${status}</div>
${!m.isPublic && S.isHost ? `<button class="btn pri big" data-act="start"${n < 2 ? ' disabled' : ''}>▶ Mulai</button>` : ''}
<button class="btn ghost" data-act="leave">🚪 Keluar</button>`;
    },
  },

  quiz: {
    key: () => 'q' + S.st.q,
    html: () => {
      const q = S.st.q, it = item(q), ord = S.st.orders[q];
      return `<div class="top"><span class="pill">Soal ${q + 1}/${Q_N}</span><span class="pill">${KAT[it[0]]}</span><span class="pill">⭐ ${myScore()}</span></div>
<div class="timer"><i id="bar"></i></div><div class="secs" id="sec">${Q_MS / 1000}</div>
<div class="card qtext">${esc(it[1])}</div>
<div class="opts">${ord.map((oi, k) => `<button class="opt o${k}" data-act="ans" data-i="${oi}"><b>${'ABCD'[k]}</b><span>${esc(it[2][oi])}</span></button>`).join('')}</div>
<div class="answered" id="ansd"></div><div class="hint" id="hint"></div>
<button class="link" data-act="quit">🚪 Keluar dari duel</button>`;
    },
    upd: () => {
      const st = S.st, q = st.q, my = S.my[q], left = st.qStart + Q_MS - now(), lock = my != null || left <= 0;
      document.querySelectorAll('.opt').forEach((b) => { b.disabled = lock; b.classList.toggle('sel', my === +b.dataset.i); });
      const on = onlineIds().length, a = st.answered || 0;
      $('#ansd').textContent = `⚡ ${a}/${Math.max(on, a)} sudah menjawab`;
      $('#hint').textContent = my != null ? '✅ Jawaban terkirim! Menunggu yang lain…' : left <= 0 ? '⏰ Waktu habis!' : '';
      S.qLock = lock;
    },
  },

  reveal: {
    key: () => 'r' + S.st.q + (S.rs['q' + S.st.q] ? 1 : 0) + JSON.stringify(S.bd),
    html: () => {
      const q = S.st.q, it = item(q), ord = S.st.orders[q], res = S.rs['q' + q], mine = res && res[S.uid], pick = myChoice(q);
      let msg = '⏳ Menghitung skor…', cls = '';
      if (res) {
        if (mine && mine.ok) { msg = `✅ Benar! <b>+${mine.pts}</b> poin${mine.f ? ' <span class="fast">⚡ Tercepat +20</span>' : ''}`; cls = 'good'; }
        else if (pick != null && pick >= 0) { msg = '❌ Belum tepat. Tetap semangat!'; cls = 'bad'; }
        else { msg = '⏰ Kamu tidak menjawab.'; cls = 'bad'; }
      }
      const last = q + 1 >= Q_N;
      return `<div class="top"><span class="pill">Soal ${q + 1}/${Q_N}</span><span class="pill">⭐ ${myScore()}</span><span class="pill nx">${last ? '🏁 Hasil' : '⏭ Berikutnya'} <b id="nx">${Math.max(0, Math.ceil((S.st.revealUntil - now()) / 1000))}</b> dtk</span></div>
<div class="card qtext">${esc(it[1])}</div>
<div class="opts rev">${ord.map((oi, k) => `<div class="opt o${k} ${oi === it[3] ? 'ok' : oi === pick ? 'bad' : ''}"><b>${'ABCD'[k]}</b><span>${esc(it[2][oi])}</span>${oi === it[3] ? '<i>✔</i>' : ''}</div>`).join('')}</div>
<div class="card res ${cls}">${msg}</div>
<div class="card"><h3>📊 Peringkat Sementara</h3>${rankList(5)}</div>`;
    },
  },

  final: {
    key: () => JSON.stringify([S.bd, Object.keys(S.pl).map((u) => S.pl[u].online)]),
    html: () => {
      const rk = ranking(), pod = [rk[1], rk[0], rk[2]];
      const podium = pod.map((r, i) => (r ? `<div class="pd p${[2, 1, 3][i]}"><div class="pav">${medal(r.rank)}</div><b>${esc(r.name)}</b><small>${esc(r.school)}</small><div class="bar">${r.score}</div></div>` : '<div class="pd"></div>')).join('');
      const recap = S.st && S.st.qids ? S.st.qids.map((id, q) => {
        const it = BANK[id], r = S.rs['q' + q] && S.rs['q' + q][S.uid], pick = myChoice(q), ok = r && r.ok;
        return `<div class="rc ${ok ? 'ok' : 'no'}"><div class="rq">${q + 1}. ${esc(it[1])}</div><div>🔑 Kunci: <b>${esc(it[2][it[3]])}</b></div><div>${pick != null && pick >= 0 ? `Jawabanmu: ${esc(it[2][pick])}` : 'Tidak menjawab'} ${ok ? '✅' : '❌'} <b>+${r ? r.pts : 0}</b></div></div>`;
      }).join('') : '';
      const mine = rk.find((r) => r.uid === S.uid);
      return `<h2 class="title">🏁 Hasil Akhir</h2>
${mine ? `<div class="card center you">Kamu peringkat <b>${mine.rank}</b> dari ${rk.length} dengan <b>${mine.score}</b> poin</div>` : ''}
<div class="podium">${podium}</div>
<div class="card"><h3>📋 Peringkat Lengkap</h3>${rankList(0)}</div>
<div class="card"><h3>📝 Rekap Soal &amp; Kunci Jawaban</h3>${recap}</div>
<div class="lbnote" id="lbn"></div>
${mine ? waBtn(shareResult(mine, rk.length), 'Bagikan Hasil ke WhatsApp') : ''}
<button class="btn pri big" data-act="again">🔁 Main Lagi</button>
<button class="btn ghost" data-act="home">⚔️ Kembali ke Lobi</button>
<a class="btn ghost" href="./" data-act="goHome">🏠 Kembali ke Beranda</a>`;
    },
    upd: () => { const e = $('#lbn'); if (e) e.textContent = S.lbMsg; },
  },
};

function renderRoom() {
  if (!S.room || !S.meta || S.inLobby) return;
  const m = S.meta;
  if (m.status === 'waiting') show('wait');
  else if (m.status === 'playing') { if (S.st && S.st.qids) show(S.st.revealUntil ? 'reveal' : 'quiz'); }
  else show('final');
}

// ---------- Firebase & koneksi ----------
async function boot() {
  if (!configured()) return show('setup');
  show('loading');
  try {
    const [A, U, D] = await Promise.all(['app', 'auth', 'database'].map((m) => import(SDK + m + '.js')));
    F = { ...A, ...U, ...D };
    const fa = F.initializeApp(CFG);
    auth = F.getAuth(fa);
    db = F.getDatabase(fa);
    if (EMU) {
      F.connectAuthEmulator(auth, `http://${location.hostname}:9099`, { disableWarnings: true });
      F.connectDatabaseEmulator(db, location.hostname, 9000);
    }
    await auth.authStateReady();
    if (!auth.currentUser) await F.signInAnonymously(auth);
    S.uid = auth.currentUser.uid;
  } catch (e) {
    console.error(e);
    return overlay('📡', 'Gagal memuat', 'Aplikasi tidak bisa terhubung ke Firebase. Periksa koneksi internet, lalu muat ulang.', '🔄 Muat Ulang', 'reload');
  }
  F.onValue(R('.info/serverTimeOffset'), (s) => { S.off = s.val() || 0; });
  F.onValue(R('.info/connected'), (s) => {
    S.conn = !!s.val();
    $('#net').classList.toggle('on', !S.conn && !S.offline && !!S.room);
    if (S.conn) { if (S.presence) armPresence(); if (S.room && S.armRoom) armRoom(); }
  });
  S.booted = true;
  if (!S.prof) return show('profile');
  afterProfile();
}

async function afterProfile() {
  const saved = sessionStorage.getItem('dk_room');
  if (saved && (await resume(saved))) return;
  enterLobby();
}

function armPresence() {
  const r = R('presence/' + S.uid);
  F.onDisconnect(r).remove().then(() => S.presence && F.set(r, true)).catch(nop);
}
function armRoom() {
  const r = RR('players/' + S.uid + '/online');
  F.onDisconnect(r).set(false).then(() => F.set(r, true)).catch(nop);
}
function goOff() { S.offline = true; S.conn = false; F.goOffline(db); }
function goOn() { if (S.offline) { S.offline = false; F.goOnline(db); } }

// Hitung presence sebelum masuk lobi; tolak jika server hampir penuh.
async function gate(quiet) {
  try {
    const snap = await withTimeout(F.get(R('presence')));
    let n = snap.size;
    const mine = snap.hasChild(S.uid);
    if (!S.presence && !mine && n >= LIMIT) {
      goOff();
      overlay('🚦', 'Server sedang penuh', 'Server sedang penuh, coba lagi sebentar.', '🔄 Coba Lagi', 'retry');
      return false;
    }
    if (!S.presence) { S.presence = true; armPresence(); if (!mine) n++; }
    S.count = n;
    S.cntAt = Date.now();
    if (S.scr === 'lobby') V.lobby.upd();
    return true;
  } catch (e) {
    if (!quiet) overlay('📡', 'Tidak bisa terhubung', 'Periksa koneksi internet, lalu coba lagi.', '🔄 Coba Lagi', 'retry');
    return false;
  }
}

async function enterLobby() {
  hideOv();
  if (S.room) leaveRoomLocal();
  S.inLobby = true;
  S.idleOff = false;
  S.lastAct = Date.now();
  goOn();
  show(S.presence ? 'lobby' : 'loading'); // lobi baru tampil setelah lolos cek kapasitas
  if (!(await gate())) return;
  if (S.inLobby) show('lobby');
  if (!S.cleaned) { S.cleaned = true; cleanupMine(); }
  const qr = QS.get('room');
  if (qr && !S.qrUsed) { S.qrUsed = true; joinCode(qr); }
}

// Saat aplikasi dibuka: hapus room milik sendiri yang tertinggal (daftar room yang pernah dimasuki
// disimpan di perangkat ini). Room > 1 jam, room selesai > 60 dtk, dan room yang ditinggalkan
// (host offline & tidak ada kemajuan ≥ 60 dtk) dianggap sampah dan ikut dihapus.
async function cleanupMine() {
  const list = load('mine') || [];
  const done = [];
  const val = async (p) => (await F.get(R(p))).val();
  for (const code of list) {
    if (code === S.room) continue;
    try {
      const m = await val(`rooms/${code}/meta`);
      const t = now();
      let del = !!m && (t - m.createdAt > ROOM_TTL || (m.status === 'finished' && t - m.endedAt > DEL_MS));
      if (m && !del && m.status !== 'finished') {
        const hostOn = await val(`rooms/${code}/players/${m.host}/online`);
        if (m.host === S.uid) del = !hostOn; // room saya; jangan hapus bila saya masih aktif (mis. tab lain)
        else if (hostOn === false) {
          const st = m.status === 'playing' ? (await val(`rooms/${code}/state`)) || {} : null;
          del = st ? (st.revealUntil ? t > st.revealUntil + 61000 : t > st.qStart + 61000) : t > m.createdAt + 301000;
        }
      }
      if (del) {
        await F.remove(R('rooms/' + code));
        F.remove(R('lobby/waiting/' + code)).catch(nop);
      }
      if (del || !m || m.status === 'finished') done.push(code); // sisanya dicek lagi lain kali
    } catch { done.push(code); }
  }
  save('mine', (load('mine') || []).filter((c) => !done.includes(c)));
}
function remember(code) { save('mine', (load('mine') || []).filter((c) => c !== code).concat(code).slice(-10)); }

// ---------- Masuk / keluar room ----------
async function quick() {
  busy('🔎 Mencari lawan…');
  try {
    const snap = await withTimeout(F.get(R('lobby/waiting')));
    const t = now(), list = [];
    snap.forEach((c) => {
      const v = c.val() || {};
      if (t - v.t <= LOBBY_TTL) list.push(c.key);
      else F.remove(c.ref).catch(nop); // hapus lobby/waiting yang umurnya > 60 dtk
    });
    for (const code of shuffle(list)) {
      if (await tryJoin(code, true)) return busy(false);
    }
    await createRoom(true, DEF_MAX);
  } catch (e) {
    toast('Gagal mencari lawan. Coba lagi.');
  }
  busy(false);
}

async function createRoom(isPublic, max) {
  busy('🏗️ Membuat room…');
  for (let i = 0; i < 6; i++) {
    const code = genCode(), base = `rooms/${code}/`;
    const u = {
      [base + 'meta']: { host: S.uid, status: 'waiting', maxPlayers: max, isPublic, createdAt: F.serverTimestamp(), count: 1, v: BANK_V },
      [base + 'players/' + S.uid]: me(),
    };
    if (isPublic) u['lobby/waiting/' + code] = { h: S.uid, t: F.serverTimestamp(), m: max };
    try {
      await withTimeout(F.update(R(), u));
      remember(code);
      busy(false);
      enterRoom(code);
      return true;
    } catch (e) {
      if (!/permission/i.test(e.message)) break; // kode bentrok → coba kode lain
    }
  }
  busy(false);
  toast('Gagal membuat room. Coba lagi.');
  return false;
}

async function tryJoin(code, quiet) {
  const fail = (msg) => { if (!quiet) toast(msg); return false; };
  let mine = null;
  for (let i = 0; i < 16; i++) {
    // Banyak siswa memasukkan kode bersamaan → berebut meta/count. Coba lagi dengan jeda acak.
    if (i) await new Promise((r) => setTimeout(r, 60 + Math.random() * 150 * Math.min(i, 6)));
    let m;
    try {
      m = (await withTimeout(F.get(R(`rooms/${code}/meta`)))).val();
      if (m && mine === null) mine = (await withTimeout(F.get(R(`rooms/${code}/players/${S.uid}`)))).exists();
    } catch { return fail('Gagal terhubung. Coba lagi.'); }
    if (!m) {
      F.remove(R('lobby/waiting/' + code)).catch(nop);
      return fail('Room tidak ditemukan. Periksa kodenya.');
    }
    if (now() - m.createdAt > ROOM_TTL) { // room > 1 jam diabaikan
      F.remove(R('rooms/' + code)).catch(nop);
      return fail('Room sudah kedaluwarsa.');
    }
    if (mine && m.status !== 'finished') { enterRoom(code); return true; } // kembali ke room yang sama
    if (m.status !== 'waiting') {
      F.remove(R('lobby/waiting/' + code)).catch(nop);
      return fail(m.status === 'playing' ? 'Duel sudah berjalan' : 'Duel ini sudah selesai');
    }
    if (m.v !== BANK_V) return fail('Versi aplikasi berbeda dengan host. Muat ulang halaman.');
    if (m.count >= m.maxPlayers) return fail('Room sudah penuh.');
    try {
      await withTimeout(F.update(R('rooms/' + code), { ['players/' + S.uid]: me(), 'meta/count': m.count + 1 }));
      enterRoom(code);
      return true;
    } catch { /* kalah cepat merebut slot → baca ulang lalu coba lagi */ }
  }
  return fail('Gagal bergabung. Coba lagi.');
}

async function joinCode(raw) {
  const code = String(raw || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{4,8}$/.test(code)) return toast('Kode room tidak valid.');
  busy('🔑 Masuk room…');
  await tryJoin(code, false);
  busy(false);
}

async function resume(code) {
  try {
    const m = (await withTimeout(F.get(R(`rooms/${code}/meta`)))).val();
    const p = m && (await withTimeout(F.get(R(`rooms/${code}/players/${S.uid}`)))).val();
    if (m && p && m.status !== 'finished' && now() - m.createdAt < ROOM_TTL) {
      S.presence = true; // sudah memegang slot sebelum dimuat ulang
      armPresence();
      enterRoom(code);
      toast('🔄 Tersambung kembali ke room ' + code);
      return true;
    }
  } catch { /* abaikan */ }
  sessionStorage.removeItem('dk_room');
  return false;
}

function enterRoom(code) {
  hideOv();
  S.inLobby = false;
  S.room = code;
  sessionStorage.setItem('dk_room', code);
  remember(code);
  Object.assign(S, { meta: null, st: null, pl: {}, bd: {}, rs: {}, seenMe: false, metaSeen: false, isHost: false, h: { q: -1 }, hbT: 0, lbMsg: '' });
  try { S.my = JSON.parse(sessionStorage.getItem('dk_my_' + code)) || {}; } catch { S.my = {}; }
  const sub = (p, fn) => S.un.push(F.onValue(RR(p), (s) => fn(s.val()), nop));
  sub('meta', onMeta);
  sub('state', (v) => { S.st = v; renderRoom(); });
  sub('players', onPlayers);
  sub('board', (v) => { S.bd = v || {}; renderRoom(); });
  S.un.push(F.onChildAdded(RR('result'), (s) => { S.rs[s.key] = s.val(); renderRoom(); }, nop));
  S.armRoom = true;
  armRoom();
  show('loading');
}

function onMeta(v) {
  if (!v) return roomGone();
  const wasHost = S.isHost;
  S.meta = v;
  S.isHost = v.host === S.uid;
  if (wasHost && !S.isHost) dropHost();
  if (S.metaSeen && !wasHost && S.isHost && v.status !== 'finished') toast('👑 Kamu sekarang menjadi host');
  S.metaSeen = true;
  if (v.status === 'finished') onFinished();
  renderRoom();
}

function onPlayers(v) {
  S.pl = v || {};
  if (S.pl[S.uid]) S.seenMe = true;
  else if (S.seenMe && S.meta && S.meta.status === 'waiting') {
    leaveRoomLocal();
    toast('Kamu keluar dari ruang tunggu karena koneksi terputus.');
    return enterLobby();
  }
  renderRoom();
}

function roomGone() {
  if (S.meta && S.meta.status === 'finished') { stopRoom(); return; } // tetap tampilkan hasil
  leaveRoomLocal();
  toast('Room sudah ditutup.');
  enterLobby();
}

function stopRoom() {
  S.un.forEach((u) => u());
  S.un = [];
  dropHost();
  S.armRoom = false;
}
function dropHost() { if (S.h.un) S.h.un(); S.h = { q: -1 }; }

function leaveRoomLocal() {
  if (S.room && F) F.onDisconnect(RR('players/' + S.uid + '/online')).cancel().catch(nop);
  stopRoom();
  sessionStorage.removeItem('dk_room');
  Object.assign(S, { room: null, meta: null, st: null, pl: {}, bd: {}, rs: {}, my: {}, isHost: false });
  $('#net').classList.remove('on');
}

async function leaveRoom() {
  const m = S.meta, code = S.room;
  if (code && m && S.pl[S.uid] && S.conn) {
    try {
      const others = Object.keys(S.pl).filter((u) => u !== S.uid);
      const next = others.filter((u) => S.pl[u].online).sort()[0];
      if (m.status === 'waiting') {
        if (!others.length) {
          await withTimeout(F.remove(RR()), 5000);
          if (m.isPublic) F.remove(R('lobby/waiting/' + code)).catch(nop);
        } else {
          const u = { ['players/' + S.uid]: null, 'meta/count': m.count - 1 };
          if (m.host === S.uid) u['meta/host'] = next || others.sort()[0];
          await withTimeout(F.update(RR(), u), 5000);
        }
      } else if (m.status === 'playing') {
        if (m.host === S.uid && !next) { await withTimeout(F.remove(RR()), 5000); return leaveRoomLocal(); } // tidak ada yang tersisa
        if (m.host === S.uid) await withTimeout(F.set(RR('meta/host'), next), 5000);
        await withTimeout(F.set(RR('players/' + S.uid + '/online'), false), 5000);
      }
    } catch { /* koneksi buruk: onDisconnect yang akan membereskan */ }
  }
  leaveRoomLocal();
}

// ---------- Logika HOST ----------
function hostOp(fn) {
  S.hb = true;
  Promise.resolve().then(fn).catch((e) => console.warn('host', e.message)).finally(() => { S.hb = false; });
}

function hostTick() {
  if (!S.isHost || !S.meta || S.hb || !S.conn || !S.pl[S.uid]) return;
  const m = S.meta, t = now();
  if (m.status === 'waiting') return hostWaiting(m, t);
  if (m.status !== 'playing' || !S.st || !S.st.qids) return;
  const st = S.st;
  listenAnswers(st.q);
  if (!st.revealUntil) {
    const on = onlineIds();
    const all = on.length > 0 && on.every((u) => S.h.a[u]);
    if (all || t >= st.qStart + Q_MS + GRACE) hostOp(doReveal);
  } else if (t >= st.revealUntil) {
    hostOp(st.q + 1 < Q_N ? nextQ : finish);
  }
}

function hostWaiting(m, t) {
  const ids = Object.keys(S.pl), off = (S.offSince = S.offSince || {});
  // Pemain yang terputus > 8 dtk di ruang tunggu dikeluarkan agar slotnya bisa dipakai.
  for (const u of ids) if (S.pl[u].online) delete off[u]; else off[u] = off[u] || Date.now();
  const gone = ids.find((u) => u !== S.uid && !S.pl[u].online && Date.now() - off[u] > 8000);
  if (gone) return hostOp(() => F.update(RR(), { ['players/' + gone]: null, 'meta/count': m.count - 1 }));
  if (!m.isPublic) return;
  const n = ids.length;
  if (n >= m.maxPlayers || (m.autoAt && t >= m.autoAt && n >= 2)) return hostOp(startGame);
  if (n >= 2 && !m.autoAt) return hostOp(() => F.update(RR('meta'), { autoAt: Math.round(t + AUTO_MS) }));
  if (n < 2 && m.autoAt) return hostOp(() => F.update(RR('meta'), { autoAt: null }));
  if (n === 1 && t - (S.mergeT || 0) > 8000) { S.mergeT = t; return hostOp(mergeLone); }
  if (t - S.hbT > HB_MS) {
    S.hbT = t;
    const lr = R('lobby/waiting/' + S.room);
    hostOp(async () => {
      await F.set(lr, { h: S.uid, t: F.serverTimestamp(), m: m.maxPlayers });
      if (S.hbArmed !== S.room) { S.hbArmed = S.room; F.onDisconnect(lr).remove().catch(nop); }
    });
  }
}

// Dua pemain menekan "Cari Lawan Acak" bersamaan → masing-masing membuat room publik.
// Host yang masih sendirian pindah ke room publik lain yang kodenya lebih kecil (aturan tetap → tidak bolak-balik).
async function mergeLone() {
  const old = S.room, snap = await F.get(R('lobby/waiting')), t = now();
  let target = null;
  snap.forEach((c) => {
    const v = c.val() || {};
    if (c.key < old && t - v.t <= LOBBY_TTL && v.h !== S.uid && (!target || c.key < target)) target = c.key;
  });
  if (!target || S.room !== old || Object.keys(S.pl).length !== 1 || S.meta.status !== 'waiting') return;
  await F.remove(RR());
  F.remove(R('lobby/waiting/' + old)).catch(nop);
  leaveRoomLocal();
  S.inLobby = true;
  toast('🔄 Pindah ke room yang sudah ada pemainnya…');
  if (!(await tryJoin(target, true))) await quick();
}

function pickQuestions() {
  const idx = shuffle(BANK.map((_, i) => i)), out = [], used = new Set();
  for (const i of idx) { if (!used.has(BANK[i][0])) { used.add(BANK[i][0]); out.push(i); } if (out.length === Q_N) return out; }
  for (const i of idx) { if (!out.includes(i)) out.push(i); if (out.length === Q_N) break; }
  return shuffle(out);
}

async function startGame() {
  const m = S.meta, ids = Object.keys(S.pl);
  if (m.status !== 'waiting' || ids.length < 2) return;
  const qids = pickQuestions(), board = {};
  ids.forEach((u) => { board[u] = 0; });
  await F.update(RR(), {
    'meta/status': 'playing',
    'meta/autoAt': null,
    state: { q: 0, qStart: F.serverTimestamp(), revealUntil: 0, answered: 0, qids, orders: qids.map(() => shuffle([0, 1, 2, 3])) },
    board,
  });
  if (m.isPublic) F.remove(R('lobby/waiting/' + S.room)).catch(nop);
}

// Host saja yang mendengarkan answers/q{n}; pemain lain cukup membaca state/answered.
function listenAnswers(q) {
  if (S.h.q === q && S.h.room === S.room) return;
  dropHost();
  const h = (S.h = { q, room: S.room, a: {} });
  const open = () => S.st && S.st.q === q && !S.st.revealUntil;
  if (open()) F.set(RR('state/answered'), 0).catch(nop); // dihitung ulang dari jawaban yang ada
  h.un = F.onChildAdded(RR('answers/q' + q), (s) => {
    if (h.a[s.key]) return;
    h.a[s.key] = s.val();
    if (open()) F.update(RR('state'), { answered: F.increment(1) }).catch(nop);
  }, nop);
}

async function doReveal() {
  const st = S.st, q = st.q, it = BANK[st.qids[q]], res = {}, board = { ...S.bd };
  let fast = null, fastT = Infinity;
  for (const u of Object.keys(S.pl)) {
    const a = S.h.a[u];
    const ok = !!a && a.c === it[3];
    const t = a ? Math.min(Q_MS, Math.max(0, a.t)) : Q_MS;
    res[u] = { ok, pts: ok ? Math.round(50 + (50 * (Q_MS - t)) / Q_MS) : 0, c: a ? a.c : -1 };
    if (ok && t < fastT) { fastT = t; fast = u; }
  }
  if (fast) { res[fast].pts += 20; res[fast].f = 1; } // bonus penjawab benar tercepat
  for (const u in res) board[u] = (board[u] || 0) + res[u].pts;
  // board + result + revealUntil ditulis sekaligus dalam satu update()
  await F.update(RR(), { board, ['result/q' + q]: res, 'state/revealUntil': Math.round(now() + REVEAL_MS) });
}

const nextQ = () => F.update(RR('state'), { q: S.st.q + 1, qStart: F.serverTimestamp(), revealUntil: 0, answered: 0 });
const finish = () => F.update(RR('meta'), { status: 'finished', endedAt: F.serverTimestamp() });

// Host terputus atau macet → pemain ONLINE dengan uid terkecil (alfabetis) mengambil alih.
function checkHost() {
  const m = S.meta;
  if (!m || m.status === 'finished' || !S.conn || m.host === S.uid || !S.pl[S.uid] || !S.pl[S.uid].online) return;
  const hp = S.pl[m.host], t = now(), st = S.st;
  const alive = hp && hp.online;
  const stalled = alive && (
    (m.status === 'playing' && st && st.qids && ((!st.revealUntil && t > st.qStart + 26000) || (st.revealUntil && t > st.revealUntil + 11000)))
    || (m.status === 'waiting' && m.autoAt && t > m.autoAt + 11000));
  if (alive && !stalled) return;
  const cand = onlineIds().filter((u) => u !== m.host).sort()[0];
  if (cand !== S.uid || Date.now() - S.claimAt < 3000) return;
  S.claimAt = Date.now();
  F.set(RR('meta/host'), S.uid).catch(nop);
}

// ---------- Selesai ----------
function onFinished() {
  if (S.fin === S.room) return;
  const code = (S.fin = S.room);
  F.onDisconnect(RR('players/' + S.uid + '/online')).cancel().catch(nop);
  S.armRoom = false;
  sessionStorage.removeItem('dk_room');
  if (S.isHost) F.onDisconnect(RR()).remove().catch(nop); // cadangan bila host menutup aplikasi < 60 dtk
  S.lbMsg = '⏳ Menyimpan skor ke papan peringkat…';
  const rk = ranking(), mine = rk.find((x) => x.uid === S.uid);
  if (mine) recordLB(code, mine.score, mine.rank === 1 && rk.length > 1 && mine.score > 0 ? 1 : 0);
  // Hapus room 60 dtk setelah selesai (host). Pemain lain menjadi cadangan setelah ±70 dtk.
  const end = S.meta.endedAt || now();
  const wait = (S.isHost ? DEL_MS + 1000 : DEL_MS + 10000 + Math.random() * 5000) - (now() - end);
  setTimeout(() => F.remove(R('rooms/' + code)).catch(nop), Math.max(1000, wait));
}

async function recordLB(code, pts, win) {
  const r = R('leaderboard/' + S.uid);
  try {
    const old = (await withTimeout(F.get(r))).val() || {};
    if (old.room !== code) {
      await withTimeout(F.set(r, {
        name: S.prof.name, school: S.prof.school, prov: S.prof.prov,
        points: (old.points || 0) + pts, games: (old.games || 0) + 1, wins: (old.wins || 0) + win,
        room: code, t: F.serverTimestamp(),
      }));
    }
    S.lbMsg = '✅ Skor tersimpan di papan peringkat.';
  } catch (e) {
    S.lbMsg = '⚠️ Skor belum tersimpan (koneksi terputus).';
  }
  if (S.scr === 'final') V.final.upd();
}

// ---------- Papan peringkat (get sekali, bukan onValue) ----------
async function openLB() {
  show('lb');
  S.lbAt = Date.now();
  const el = $('#lbl');
  try {
    const snap = await withTimeout(F.get(F.query(R('leaderboard'), F.orderByChild('points'), F.limitToLast(20))));
    const a = [];
    snap.forEach((c) => { a.push({ uid: c.key, ...c.val() }); });
    a.reverse();
    if (S.scr !== 'lb') return;
    el.innerHTML = a.length
      ? a.map((r, i) => `<li class="${r.uid === S.uid ? 'me' : ''}"><span class="rk">${medal(i + 1)}</span><span class="nm">${esc(r.name)}<small>🏫 ${esc(r.school)} · 📍 ${esc(r.prov)}</small></span><b>${r.points}<small>${r.games}× main · ${r.wins || 0}🏆</small></b></li>`).join('')
      : '<li class="empty">Belum ada skor. Ayo main!</li>';
  } catch {
    if (S.scr === 'lb') el.innerHTML = '<li class="empty">Gagal memuat. Coba lagi.</li>';
  }
}

// ---------- Aksi tombol ----------
function answer(oi) {
  const st = S.st;
  if (!st || st.revealUntil || S.scr !== 'quiz') return;
  const q = st.q;
  if (S.my[q] != null) return;
  const t = Math.round(now() - st.qStart);
  if (t > Q_MS) return;
  S.my[q] = oi;
  try { sessionStorage.setItem('dk_my_' + S.room, JSON.stringify(S.my)); } catch { /* abaikan */ }
  F.set(RR(`answers/q${q}/${S.uid}`), { c: oi, t: Math.max(0, t) }).catch(() => toast('⏰ Jawaban tidak terkirim (waktu habis).'));
  V.quiz.upd();
}

async function copyCode() {
  const code = S.room;
  await copyText(code);
  toast('📋 Kode ' + code + ' disalin');
}
async function copyLink() {
  if (await copyText(roomUrl())) toast('🔗 Tautan room disalin. Tempel di chat temanmu.');
  else prompt('Salin tautan ini:', roomUrl());
}
// 🏠 Beranda: di tengah room/duel minta konfirmasi dulu, lalu keluar room dengan rapi.
async function goHome(e) {
  e.preventDefault();
  const playing = S.room && S.meta && S.meta.status === 'playing';
  if (S.room && S.meta && S.meta.status !== 'finished') {
    if (!confirm(playing ? 'Keluar dari duel dan kembali ke beranda? Namamu tetap ada di papan skor dengan tanda offline.' : 'Keluar dari room dan kembali ke beranda?')) return;
    busy('🚪 Keluar…');
    await leaveRoom().catch(() => {});
  }
  location.href = './';
}

const ACT = {
  saveProf() {
    const name = $('#pName').value.trim().replace(/\s+/g, ' ').slice(0, 20);
    const school = $('#pSchool').value.trim().replace(/\s+/g, ' ').slice(0, 40);
    const prov = $('#pProv').value;
    if (!name) return toast('Isi nama panggilanmu dulu.');
    if (school.length < 3) return toast('Isi nama sekolahmu.');
    if (!prov) return toast('Pilih provinsimu.');
    const first = !S.prof;
    S.prof = { name, school, prov };
    save('prof', S.prof);
    if (!S.booted) return show('loading');
    if (first || !S.presence) afterProfile();
    else show('lobby');
  },
  editProf: () => show('profile'),
  quick,
  create: () => createRoom(false, S.maxSel),
  join: () => joinCode($('#code').value),
  maxUp: () => { S.maxSel = Math.min(10, S.maxSel + 1); save('max', S.maxSel); $('#maxv').textContent = S.maxSel; },
  maxDn: () => { S.maxSel = Math.max(2, S.maxSel - 1); save('max', S.maxSel); $('#maxv').textContent = S.maxSel; },
  lb: openLB,
  lbRefresh: () => { if (Date.now() - S.lbAt > 10000) openLB(); else toast('Tunggu sebentar sebelum memuat ulang.'); },
  home: () => enterLobby(),
  copy: copyCode,
  copyLink,
  start: () => { if (S.isHost && !S.hb) hostOp(startGame); },
  leave: async () => { busy('🚪 Keluar…'); await leaveRoom(); busy(false); enterLobby(); },
  quit: async () => {
    if (!confirm('Keluar dari duel? Namamu tetap ada di papan skor dengan tanda offline.')) return;
    busy('🚪 Keluar…');
    await leaveRoom();
    busy(false);
    enterLobby();
  },
  ans: (b) => answer(+b.dataset.i),
  again: async () => { await enterLobby(); if (S.scr === 'lobby' && !ovOpen()) quick(); },
  retry: () => { S.idleOff = false; enterLobby(); },
  reload: () => location.reload(),
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  if (b.dataset.act === 'goHome') return goHome(e);
  const f = ACT[b.dataset.act];
  if (f) f(b);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'code') ACT.join();
});
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => addEventListener(ev, () => { S.lastAct = Date.now(); }, { passive: true }));

// Aplikasi di latar belakang > 60 dtk → goOffline(); kembali → goOnline().
document.addEventListener('visibilitychange', () => {
  if (!F) return;
  clearTimeout(S.bgT);
  if (document.hidden) {
    S.bgT = setTimeout(() => { if (!S.offline) { S.bgOff = true; goOff(); } }, BG_MS);
  } else if (S.bgOff) {
    S.bgOff = false;
    S.lastAct = Date.now();
    if (S.idleOff) return;
    if (S.room) goOn(); // .info/connected akan mendaftarkan ulang presence & status online
    else { S.presence = false; enterLobby(); }
  }
});

async function idleKick() {
  S.idleOff = true;
  if (S.room) await leaveRoom();
  S.presence = false;
  try { await withTimeout(F.remove(R('presence/' + S.uid)), 3000); } catch { /* onDisconnect akan menghapus */ }
  goOff();
  overlay('😴', 'Koneksi diputus', 'Kamu tidak aktif di lobi lebih dari 3 menit, jadi koneksi diputus agar server tidak penuh.', '🔌 Sambung Lagi', 'retry');
}

// ---------- Detak utama (UI timer + host) ----------
function tick() {
  if (!F || !S.uid) return;
  const t = now();
  if (S.scr === 'quiz' && S.st) {
    const left = Math.max(0, S.st.qStart + Q_MS - t);
    const bar = $('#bar'), sec = $('#sec');
    if (bar) { bar.style.width = (left / Q_MS) * 100 + '%'; bar.classList.toggle('low', left < 5000); }
    if (sec) sec.textContent = Math.ceil(left / 1000);
    if (left <= 0 && !S.qLock) V.quiz.upd();
  } else if (S.scr === 'reveal' && S.st) {
    const e = $('#nx');
    if (e) e.textContent = Math.max(0, Math.ceil((S.st.revealUntil - t) / 1000));
  } else if (S.scr === 'wait' && S.meta && S.meta.autoAt) {
    const e = $('#cd');
    if (e) e.textContent = Math.max(0, Math.ceil((S.meta.autoAt - t) / 1000));
  }
  if (S.room && S.un.length) { checkHost(); hostTick(); }
  const idleScr = S.scr === 'lobby' || S.scr === 'lb' || S.scr === 'profile' || (S.scr === 'wait' && S.meta && S.meta.isPublic);
  if (idleScr && S.presence && !S.offline && !ovOpen() && Date.now() - S.lastAct > IDLE_MS) idleKick();
  if (S.scr === 'lobby' && S.presence && !S.offline && !document.hidden && Date.now() - S.cntAt > 30000) { S.cntAt = Date.now(); gate(true); }
}
setInterval(tick, 250);
if (EMU) { window.__dk = S; window.__mus = M.state; } // hanya untuk uji otomatis dengan emulator

boot();
