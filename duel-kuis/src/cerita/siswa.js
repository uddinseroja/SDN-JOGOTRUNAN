// Kartu Cerita 5W1H — halaman siswa (/cerita).
// Alur: PIN + nama + kelas → ruang tunggu → membaca cerita (hitung mundur) → 5 kartu pertanyaan
// → hasil per cerita → podium & pembahasan. Semua pergantian babak diatur guru lewat node state.
import {
  QS, EMU, LIMIT, JENIS, $, esc, load, save, medal, fmtSec, nameKey, cleanName, NAME_RE, KELAS_RE,
  fb, configured, now, boot, R, sfx, unlockAudio, toggleMute, isMuted, confetti, ringHtml, setRing, illo, katName, katEmo, toast, busy,
} from './common.js';
import { waBtn, siteRoot } from '../share.js';
import * as M from '../music.js';

// Tautan undangan WhatsApp: /cerita?pin=123456&u=KODERAHASIA
const INV = /^[A-Za-z0-9]{12,40}$/.test(QS.get('u') || '') ? QS.get('u') : '';
const S = {
  invMeta: null,
  uid: null, pin: null, joined: false, booted: false,
  meta: null, st: null, pl: {}, bd: {}, rv: {}, rs: {}, my: {}, sending: {},
  open: -1, dealt: -1, scr: '', key: '', un: [], subR: {}, lastPh: '', vanish: 0, cheered: {}, finalLoaded: false, lastTick: -1,
};
const app = $('#app');
const P = (p) => R(`kc/${S.pin}/${p}`);
const me = () => S.pl[S.uid] || load('me') || {};

// ---------------------------------------------------------------- tampilan
function show(scr) {
  const v = V[scr];
  const key = scr + '|' + (v.key ? v.key() : '');
  if (key !== S.key) {
    if (scr !== S.scr) scrollTo(0, 0);
    S.scr = scr; S.key = key;
    app.innerHTML = v.html();
    v.mount?.();
  }
  v.upd?.();
  bgm(scr);
}
// Musik latar per babak: Mulai (masuk & ruang tunggu) → Baca (cerita) → Misteri (kartu) → Selesai (podium).
const TRACK = { read: 'baca', vanish: 'misteri', cards: 'misteri', final: 'selesai', ended: null, kicked: null, err: null, setup: null };
function bgm(scr) {
  const t = scr in TRACK ? TRACK[scr] : 'mulai';
  if (t === S.trk) return;
  const prev = S.trk;
  S.trk = t;
  if (t === 'selesai' && prev) M.sting('menang', 'selesai'); // fanfare juara, lalu musik penutup
  else M.play(t);
}
M.setOn(!isMuted());
// Browser baru mengizinkan suara setelah siswa menyentuh layar.
['pointerdown', 'keydown', 'touchend'].forEach((ev) => addEventListener(ev, () => M.unlock(), { passive: true }));
const top = (extra = '') => `<header class="hd"><a class="icon home" href="./" data-act="home" aria-label="Kembali ke beranda Go Pintar" title="Beranda">🏠</a><div class="logo">🃏 Kartu Cerita <small>5W1H</small></div>${extra}<button class="icon" data-act="mute" aria-label="Suara dan musik" title="Suara & musik">${isMuted() ? '🔇' : '🔊'}</button></header>`;
const homeBtn = '<a class="btn ghost" href="./" data-act="home">🏠 Kembali ke Beranda</a>';
// Ajak teman lewat WhatsApp. Mode kode PIN: tautan berisi PIN. Mode undangan: tautan undangan yang sama
// dengan milik siswa ini (kode rahasianya disimpan di HP saat menerima undangan).
const invTok = () => (S.meta?.masuk === 'wa' ? (S.pin === QS.get('pin') && INV) || load('inv_' + S.pin) || '' : '');
function friendText() {
  const m = S.meta || {};
  const base = siteRoot() + 'cerita';
  const tok = invTok();
  const link = tok ? `${base}?pin=${S.pin}&u=${tok}` : `${base}?pin=${S.pin}`;
  return `🃏 Ayo ikut main *Kartu Cerita 5W1H* bareng aku!\n📚 ${m.title || 'Misteri Cerita'}\n\n👉 Ketuk untuk masuk:\n${link}\n${tok ? '' : `(atau buka ${base} lalu ketik PIN *${S.pin}*)\n`}\nIsi nama dan kelas, lalu tunggu guru memulai. Jangan sampai ketinggalan! 📖`;
}
const resultText = (r, nilai, n) => `🏆 Aku dapat *${r.s} poin* (nilai ${nilai}) dan peringkat *#${r.rank}* dari ${n} pemain di Kartu Cerita 5W1H *Go Pintar*!\n📖 Yuk latihan membaca dan main bareng juga:\n${siteRoot()}`;
const hostBanner = () => (S.meta && S.meta.hostOn === false ? '<div class="banner">⏳ Guru terputus. Tunggu sebentar, permainan akan berlanjut saat guru tersambung lagi.</div>' : '');
const round = () => (S.st ? `<span class="pill">📖 Cerita ${S.st.r + 1}/${S.meta?.rounds || 1}</span>` : '');
const myAns = (r) => (S.my[r] ||= load(`a_${S.pin}_${r}`) || {});
const answeredCount = (r) => Object.keys(myAns(r)).length;

function ranking() {
  const rows = Object.keys(S.pl).map((uid) => ({ uid, ...S.pl[uid], ...(S.bd[uid] || { s: 0, b: 0, x: 0, w: 0, n: 0 }) }));
  rows.sort((a, b) => b.s - a.s || a.w - b.w || String(a.name).localeCompare(String(b.name)));
  rows.forEach((r, i) => { r.rank = i && r.s === rows[i - 1].s && r.w === rows[i - 1].w ? rows[i - 1].rank : i + 1; });
  return rows;
}
const rankRow = (r) => `<li class="${r.uid === S.uid ? 'me' : ''}"><span class="rk">${medal(r.rank)}</span><span class="nm">${esc(r.name)}${r.uid === S.uid ? ' (kamu)' : ''}<small>Kelas ${esc(r.kelas)}${r.online === false ? ' · offline' : ''}</small></span><b>${r.s || 0}</b></li>`;

const V = {
  setup: { html: () => `${top()}<div class="card center"><div class="big">⚙️</div><h2>Firebase belum diatur</h2><p>Isi bagian <code>FIREBASE_CONFIG</code> di file HTML. Lihat panduan <b>KARTU-CERITA.md</b>.</p></div>` },
  loading: { html: () => `${top()}<div class="card center"><div class="spin dark"></div><p>Memuat…</p></div>` },
  err: { html: () => `${top()}<div class="card center"><div class="big">📡</div><h2>Tidak bisa tersambung</h2><p>Periksa internet, lalu muat ulang halaman.</p><button class="btn pri" data-act="reload">🔄 Muat Ulang</button></div>` },

  join: {
    html: () => {
      const m = load('me') || {};
      return `${top()}
<div class="hero-kc"><div class="deck" aria-hidden="true">${JENIS.map((j, i) => `<span style="--c:${j.c};--i:${i}">${j.emo}</span>`).join('')}</div>
<h1>Misteri Cerita</h1><p>Baca ceritanya, ingat baik-baik, lalu pecahkan 5 kartu pertanyaan!</p></div>
<form class="card" id="joinForm" autocomplete="off">
<label>PIN Permainan<input id="pin" inputmode="numeric" pattern="[0-9]{6}" placeholder="6 angka dari guru" value="${esc(QS.get('pin') || '')}" required></label>
<label>Nama<input id="nm" maxlength="24" placeholder="Contoh: Budi S" value="${esc(m.name || '')}" required></label>
<label>Kelas<input id="kl" maxlength="10" placeholder="Contoh: 5A" value="${esc(m.kelas || '')}" required></label>
<p class="err" id="jerr" role="alert"></p>
<button class="btn pri big" type="submit">🚀 Masuk Permainan</button>
</form>
<p class="foot"><a href="./">🏠 Kembali ke Beranda Go Pintar</a></p>`;
    },
  },

  // Dibuka dari tautan undangan guru: PIN sudah terisi, siswa cukup mengisi nama dan kelas.
  invite: {
    html: () => {
      const m = S.invMeta;
      const me0 = load('me') || {};
      return `${top()}
<div class="hero-kc"><div class="deck" aria-hidden="true">${JENIS.map((j, i) => `<span style="--c:${j.c};--i:${i}">${j.emo}</span>`).join('')}</div>
<h1>Kamu Diundang! 📩</h1><p>${m.by ? `<b>${esc(m.by)}</b> mengundangmu` : 'Gurumu mengundangmu'} bermain Misteri Cerita.</p></div>
<form class="card" id="joinForm" autocomplete="off">
<div class="invcard"><b>${esc(m.title)}</b><small>🃏 ${m.rounds} cerita · PIN ${esc(QS.get('pin'))}</small></div>
<input type="hidden" id="pin" value="${esc(QS.get('pin'))}">
<label>Nama<input id="nm" maxlength="24" placeholder="Contoh: Budi S" value="${esc(me0.name || '')}" required></label>
<label>Kelas<input id="kl" maxlength="10" placeholder="Contoh: 5A" value="${esc(me0.kelas || '')}" required></label>
<p class="err" id="jerr" role="alert"></p>
<button class="btn pri big" type="submit">🚀 Terima Undangan &amp; Masuk</button>
</form>
<p class="foot"><a href="./">🏠 Kembali ke Beranda Go Pintar</a></p>`;
    },
  },

  lobby: {
    key: () => Object.keys(S.pl).length + '|' + (S.meta?.hostOn === false),
    html: () => {
      const m = me();
      const names = Object.keys(S.pl).map((u) => `<span class="chip${u === S.uid ? ' me' : ''}">${esc(S.pl[u].name)}</span>`).join('');
      return `${top()}${hostBanner()}
<div class="card center"><div class="wait-deck" aria-hidden="true">${JENIS.map((j, i) => `<span style="--c:${j.c};--i:${i}">${j.emo}</span>`).join('')}</div>
<h2>Hai, ${esc(m.name)}! 👋</h2><p>Kamu sudah masuk ke <b>${esc(S.meta?.title || 'permainan')}</b>.<br>Tunggu guru memulai permainan…</p>
<p class="pinline">PIN <b>${esc(S.pin)}</b> · Kelas ${esc(m.kelas)}</p></div>
<div class="card"><h3>👥 ${Object.keys(S.pl).length} pemain sudah masuk</h3><div class="chips">${names}</div>
${S.meta?.masuk === 'wa' && !invTok() ? '' : `<div class="invite"><p class="mut sm">Ada teman sekelas yang belum masuk? Ajak lewat WhatsApp:</p>${waBtn(friendText())}</div>`}</div>
<div class="card tips"><b>Cara bermain</b><ol><li>📖 Baca cerita sampai waktu habis.</li><li>🃏 Cerita hilang, muncul 5 kartu: <b>Siapa, Apa, Di mana, Mengapa, Bagaimana</b>.</li><li>⚡ Jawab benar dan cepat untuk poin terbanyak. Jawaban tidak bisa diubah!</li></ol></div>
<button class="link" data-act="leave">Keluar dari permainan</button>`;
    },
  },

  read: {
    key: () => S.st.r + '|' + (S.meta?.hostOn === false),
    html: () => {
      const s = S.st.story || {};
      return `${top(round())}${hostBanner()}
<div class="readbar">${ringHtml('rg')}<div><b>Waktu membaca</b><small>Pertanyaan muncul setelah waktu habis</small></div></div>
<article class="story-card">${illo(s, true)}<div class="sbody"><span class="kat">${katEmo(s.kat)} ${esc(katName(s.kat))}</span><h2>${esc(s.judul)}</h2>${String(s.isi || '').split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join('')}</div></article>
<p class="hint">📖 Baca dengan teliti. Ingat tokoh, tempat, alasan, dan caranya!</p>`;
    },
    upd: () => setRing('rg', S.st.end - now(), S.st.end - S.st.start),
  },

  vanish: {
    html: () => `${top(round())}<div class="vanish-wrap"><div class="story-card gone"><div class="sbody center"><h2>⏰ Waktu habis!</h2><p>Kartu cerita ditutup…</p></div></div></div>`,
  },

  cards: {
    key: () => [S.st.r, S.open, JSON.stringify(myAns(S.st.r)), JSON.stringify(S.sending), S.meta?.hostOn === false].join('|'),
    html: () => {
      const st = S.st;
      const mine = myAns(st.r);
      const n = Object.keys(mine).length;
      const all = n >= 5;
      // Kartu yang tidak sedang dibuka disusun 2 kolom; bila jumlahnya ganjil, kartu terakhir dibuat lebar.
      const rest = (st.cards || []).map((_, i) => i).filter((i) => S.open !== i || mine[i] != null);
      const wide = rest.length % 2 ? rest[rest.length - 1] : -1;
      const cards = (st.cards || []).map((c, i) => card(c, i, mine[i], i === wide)).join('');
      return `${top(round())}${hostBanner()}
<div class="readbar">${ringHtml('rg')}<div><b>${all ? 'Semua kartu terjawab! 🎉' : `Kartu terjawab ${n}/5`}</b><small id="donec"></small></div></div>
${all ? '<div class="card center done-msg"><div class="big">🧠</div><p>Hebat! Tunggu teman-teman selesai, lalu lihat hasilnya.</p></div>' : '<p class="hint">Ketuk kartu untuk membukanya. Jawaban yang sudah dikirim tidak bisa diubah.</p>'}
<div class="cards${S.dealt === st.r ? '' : ' deal'}">${cards}</div>`;
    },
    mount: () => { S.dealt = S.st.r; },
    upd: () => {
      setRing('rg', S.st.end - now(), S.st.end - S.st.start);
      const el = $('#donec');
      if (el) el.textContent = `⚡ ${S.st.done || 0}/${Object.keys(S.pl).length} teman selesai`;
    },
  },

  review: {
    key: () => S.st.r + '|' + !!S.rv[S.st.r] + '|' + !!S.rs[S.st.r] + '|' + JSON.stringify(S.bd[S.uid] || {}),
    html: () => {
      const r = S.st.r;
      const rv = S.rv[r];
      const rs = S.rs[r];
      if (!rv || !rs) return `${top(round())}<div class="card center"><div class="spin dark"></div><p>Memeriksa jawaban…</p></div>`;
      const ok = Object.values(rs.a || {}).filter((a) => a.ok).length;
      const rk = ranking().find((x) => x.uid === S.uid);
      return `${top(round())}
<div class="card center res-head"><div class="big">${ok >= 4 ? '🏆' : ok >= 2 ? '👍' : '💪'}</div><h2>${ok}/5 jawaban benar</h2><p>${esc(rv.judul)}</p>
<div class="stats"><div><b>+${rs.p || 0}</b><small>poin cerita ini</small></div><div><b>${S.bd[S.uid]?.s || 0}</b><small>total skor</small></div><div><b>#${rk ? rk.rank : '-'}</b><small>peringkat</small></div></div></div>
${review(rv, rs)}
<p class="hint">⏳ Menunggu guru melanjutkan…</p>`;
    },
  },

  final: {
    key: () => S.finalLoaded + '|' + JSON.stringify(S.bd) + '|' + Object.keys(S.pl).length,
    html: () => {
      const rows = ranking();
      const meRow = rows.find((x) => x.uid === S.uid) || { s: 0, b: 0, x: 0, w: 0, n: 0, rank: '-' };
      const nilai = meRow.n ? Math.round((meRow.b / meRow.n) * 100) : 0;
      const pod = [rows[1], rows[0], rows[2]].map((r, i) => (r ? `<div class="pd p${[2, 1, 3][i]}"><div class="pav">${['🥈', '🥇', '🥉'][i]}</div><b>${esc(r.name)}</b><small>${r.s} poin</small><div class="bar">${[2, 1, 3][i]}</div></div>` : '<div></div>')).join('');
      const rounds = Object.keys(S.rv).map(Number).sort((a, b) => a - b);
      return `${top()}
<h2 class="title">🏁 Permainan Selesai!</h2>
<div class="podium">${pod}</div>
<div class="card center"><p class="you">Kamu peringkat <b>#${meRow.rank}</b> dari ${rows.length} pemain</p>
<div class="stats four"><div><b>${meRow.b}</b><small>✅ benar</small></div><div><b>${meRow.x}</b><small>❌ salah</small></div><div><b>${nilai}</b><small>🎯 nilai</small></div><div><b>${fmtSec(meRow.w)}</b><small>⏱️ waktu</small></div></div>
<p class="mut sm">Skor: <b>${meRow.s}</b> poin (ketepatan + kecepatan)</p></div>
<div class="card"><h3>📊 Peringkat Lengkap</h3><ol class="rank">${rows.map(rankRow).join('')}</ol></div>
<div class="card"><h3>📚 Pembahasan</h3>${rounds.length ? rounds.map((r) => `<details${rounds.length === 1 ? ' open' : ''}><summary>Cerita ${r + 1}: ${esc(S.rv[r].judul)}</summary>${review(S.rv[r], S.rs[r] || { a: {} })}</details>`).join('') : '<p class="mut">Memuat pembahasan…</p>'}</div>
${meRow.rank !== '-' ? waBtn(resultText(meRow, nilai, rows.length), 'Bagikan Hasil ke WhatsApp') : ''}
<button class="btn pri" data-act="again">🔁 Main Lagi (PIN baru)</button>
${homeBtn}`;
    },
  },

  ended: { html: () => `${top()}<div class="card center"><div class="big">🏁</div><h2>Permainan sudah selesai</h2><p>Permainan ini sudah ditutup oleh guru.</p><button class="btn pri" data-act="again">🔑 Masuk Permainan Lain</button>${homeBtn}</div>` },
  kicked: { html: () => `${top()}<div class="card center"><div class="big">🚪</div><h2>Kamu keluar dari permainan</h2><p>Guru mengeluarkanmu dari daftar pemain. Jika ini keliru, minta guru lalu masuk lagi dengan PIN.</p><button class="btn pri" data-act="again">🔑 Masuk Lagi</button>${homeBtn}</div>` },
};

function card(c, i, ans, wide) {
  const j = JENIS.find((x) => x.id === c.j) || JENIS[i];
  const sending = S.sending[i];
  if (ans != null) {
    const txt = ans === '?' ? 'Sudah dijawab sebelumnya' : `${'ABCD'[ans]}. ${c.o[ans]}`;
    return `<div class="kcard done${wide ? ' wide' : ''}" style="--c:${j.c}"><div class="kface"><span class="kemo">${j.emo}</span><b>${j.label}</b><small>${sending ? '⏳ Mengirim…' : '✅ Terkirim'}</small><em>${esc(txt)}</em></div></div>`;
  }
  if (S.open !== i) {
    return `<button class="kcard closed${wide ? ' wide' : ''}" style="--c:${j.c};--i:${i}" data-act="open" data-i="${i}" aria-label="Buka kartu ${j.label}"><div class="kface"><span class="kemo">${j.emo}</span><b>${j.label}</b><small>Ketuk untuk membuka</small></div></button>`;
  }
  const body = `<div class="kopts">${(c.o || []).map((o, k) => `<button class="kopt o${k}" data-act="ans" data-i="${i}" data-v="${k}"><b>${'ABCD'[k]}</b><span>${esc(o)}</span></button>`).join('')}</div>`;
  return `<div class="kcard open" style="--c:${j.c}"><div class="kback"><div class="ktag">${j.emo} ${j.label}</div><p class="kq">${esc(c.q)}</p>${body}</div></div>`;
}

function review(rv, rs) {
  return (rv.cards || []).map((c, i) => {
    const j = JENIS.find((x) => x.id === c.j) || JENIS[i];
    const a = (rs.a || {})[i];
    const mine = !a || a.v == null ? 'Tidak menjawab' : `${'ABCD'[a.v]}. ${c.o?.[a.v] ?? ''}`;
    return `<div class="rv ${a && a.ok ? 'ok' : 'no'}" style="--c:${j.c}"><div class="rvt">${j.emo} ${j.label} <span>${a && a.ok ? `✅ +${a.pts}` : '❌'}</span></div><p class="rq">${esc(c.q)}</p><p>Jawabanmu: <b>${esc(mine)}</b></p><p>🔑 Kunci: <b>${esc(c.k)}</b></p>${c.e ? `<p class="bahas">💡 ${esc(c.e)}</p>` : ''}</div>`;
  }).join('');
}

function render() {
  if (!S.joined) return;
  const st = S.st;
  if (!st || !S.meta) return show('loading');
  if (st.ph === 'final') return show('final');
  if (st.ph === 'lobby') return show('lobby');
  if (st.ph === 'read') return show('read');
  if (st.ph === 'cards') return show(Date.now() < S.vanish ? 'vanish' : 'cards');
  if (st.ph === 'review') return show('review');
}

// ---------------------------------------------------------------- masuk & keluar
async function join(ev) {
  ev.preventDefault();
  unlockAudio();
  const pin = $('#pin').value.replace(/\D/g, '');
  const name = cleanName($('#nm').value);
  const kelas = cleanName($('#kl').value).toUpperCase();
  const err = (m) => { $('#jerr').textContent = m; };
  if (!/^\d{6}$/.test(pin)) return err('PIN harus 6 angka.');
  if (!NAME_RE.test(name)) return err('Nama 1–24 karakter: huruf, angka, spasi, titik, petik, atau strip.');
  if (!KELAS_RE.test(kelas)) return err('Kelas 1–10 karakter, contoh: 5A.');
  save('me', { name, kelas });
  busy('🔑 Masuk permainan…');
  try {
    const { D } = fb;
    const pres = (await D.get(R('presence'))).val() || {};
    if (Object.keys(pres).length >= LIMIT && !pres[S.uid]) return err('Server sedang penuh, coba lagi sebentar.');
    const meta = (await D.get(R(`kc/${pin}/meta`))).val();
    if (!meta) return err('PIN tidak ditemukan. Periksa lagi PIN dari guru.');
    const mine = (await D.get(R(`kc/${pin}/players/${S.uid}`))).val();
    if (mine) return enter(pin);
    if (meta.status === 'done') return err('Permainan ini sudah selesai.');
    if (meta.status !== 'lobby') return err('Permainan sudah dimulai. Pemain baru tidak bisa masuk lagi.');
    if (meta.masuk === 'wa') {
      // Permainan khusus undangan: butuh kode rahasia dari tautan WhatsApp guru.
      const tok = pin === QS.get('pin') ? INV : '';
      if (!tok) return err('Permainan ini khusus undangan. Buka tautan undangan dari gurumu (misalnya di WhatsApp), lalu isi nama dan kelas.');
      try { await D.set(R(`kc/${pin}/tick/${S.uid}`), tok); } catch { return err('Tautan undangan tidak berlaku. Minta tautan baru dari gurumu.'); }
      save('inv_' + pin, tok);
    }
    const key = nameKey(name, kelas);
    try {
      await D.update(R(`kc/${pin}`), { [`players/${S.uid}`]: { name, kelas, key, online: true, at: D.serverTimestamp() }, [`names/${key}`]: S.uid });
    } catch {
      const m2 = (await D.get(R(`kc/${pin}/meta`))).val();
      return err(m2 && m2.status !== 'lobby' ? 'Permainan sudah dimulai. Pemain baru tidak bisa masuk lagi.' : `Nama "${name}" di kelas ${kelas} sudah dipakai. Tambahkan inisial, misalnya "${name} ${name === name.toUpperCase() ? 'B' : 'S'}".`);
    }
    sfx('join');
    enter(pin);
  } catch {
    err('Gagal tersambung. Periksa internet lalu coba lagi.');
  } finally { busy(); }
}

function enter(pin) {
  const { D } = fb;
  S.pin = pin; S.joined = true;
  save('cur', pin);
  history.replaceState(null, '', location.pathname + '?pin=' + pin + (EMU ? '&emu=1' : ''));
  const online = R(`kc/${pin}/players/${S.uid}/online`);
  D.onDisconnect(online).set(false);
  D.set(online, true).catch(() => {});
  D.onDisconnect(R('presence/' + S.uid)).remove();
  D.set(R('presence/' + S.uid), true).catch(() => {});
  const on = (p, fn) => S.un.push(D.onValue(P(p), (s) => fn(s.val()), () => {}));
  on('meta', (v) => { S.meta = v; if (!v) return gone(); render(); });
  on('state', onState);
  on('players', (v) => {
    S.pl = v || {};
    if (!S.pl[S.uid] && S.st?.ph !== 'final') {
      // Dikeluarkan guru, atau permainan dihapus? Cek meta dulu.
      return D.get(P('meta')).then((s) => (s.exists() ? kicked() : gone())).catch(() => {});
    }
    render();
  });
  on('board', (v) => { S.bd = v || {}; render(); });
}

function onState(v) {
  const prev = S.st;
  S.st = v;
  if (!v) return;
  if (prev && prev.ph !== v.ph) {
    if (v.ph === 'read') sfx('start');
    if (v.ph === 'cards') { sfx('phase'); if (prev.ph === 'read') { S.vanish = Date.now() + 1100; setTimeout(render, 1150); } S.open = -1; }
  }
  if (v.ph === 'review' || v.ph === 'cards') watchRound(v.r);
  if (v.ph === 'final') loadAll();
  render();
}

function watchRound(r) {
  if (S.subR[r]) return;
  S.subR[r] = true;
  const { D } = fb;
  S.un.push(D.onValue(P(`reveal/r${r}`), (s) => { if (s.val()) { S.rv[r] = s.val(); cheer(r); render(); } }, () => {}));
  S.un.push(D.onValue(P(`res/r${r}/${S.uid}`), (s) => { if (s.val()) { S.rs[r] = s.val(); cheer(r); render(); } }, () => {}));
}
function cheer(r) {
  if (S.cheered[r] || !S.rv[r] || !S.rs[r] || S.st?.ph !== 'review' || S.st.r !== r) return;
  S.cheered[r] = true;
  const ok = Object.values(S.rs[r].a || {}).filter((a) => a.ok).length;
  if (ok) { sfx('good'); confetti(ok >= 4 ? 220 : 90); } else sfx('bad');
}
async function loadAll() {
  if (S.finalLoaded) return;
  S.finalLoaded = true;
  const { D } = fb;
  for (let r = 0; r < (S.meta?.rounds || 1); r++) {
    try {
      const [a, b] = await Promise.all([D.get(P(`reveal/r${r}`)), D.get(P(`res/r${r}/${S.uid}`))]);
      if (a.val()) S.rv[r] = a.val();
      if (b.val()) S.rs[r] = b.val();
    } catch {}
  }
  confetti(160);
  S.key = '';
  render();
}

function stop() { S.un.forEach((u) => u()); S.un = []; S.subR = {}; if (S.pin && S.uid) fb.D.onDisconnect(R(`kc/${S.pin}/players/${S.uid}/online`)).cancel(); }
function gone() {
  if (S.st?.ph === 'final' || S.scr === 'final') { save('cur', null); return; } // tetap tampilkan hasil akhir
  stop(); S.joined = false; save('cur', null); show('ended');
}
function kicked() { stop(); S.joined = false; save('cur', null); show('kicked'); }
// 🏠 Beranda: saat masih dalam permainan minta konfirmasi. Di ruang tunggu, nama dihapus dari daftar pemain;
// di tengah permainan siswa tercatat offline dan bisa masuk lagi dengan PIN yang sama.
async function goHome() {
  const inGame = S.joined && S.st && S.st.ph !== 'final';
  if (inGame) {
    if (!confirm(S.st.ph === 'lobby' ? 'Keluar dari ruang tunggu dan kembali ke beranda?' : 'Permainan masih berjalan. Kembali ke beranda? Kamu bisa masuk lagi dengan PIN yang sama.')) return;
    if (S.meta?.status === 'lobby') {
      const p = S.pl[S.uid];
      const pin = S.pin;
      stop(); S.joined = false; save('cur', null);
      if (p) await fb.D.update(R(`kc/${pin}`), { [`players/${S.uid}`]: null, [`names/${p.key}`]: null }).catch(() => {});
    }
    // Di tengah permainan: cukup pindah halaman; onDisconnect menandai siswa offline dan PIN tetap tersimpan.
  }
  location.href = './';
}
async function leave() {
  if (!confirm('Keluar dari permainan?')) return;
  const p = S.pl[S.uid];
  const pin = S.pin;
  stop(); S.joined = false; save('cur', null);
  if (p && S.meta?.status === 'lobby') await fb.D.update(R(`kc/${pin}`), { [`players/${S.uid}`]: null, [`names/${p.key}`]: null }).catch(() => {});
  location.href = location.pathname + (EMU ? '?emu=1' : '');
}

// ---------------------------------------------------------------- menjawab
async function answer(i, v) {
  const st = S.st;
  if (!st || st.ph !== 'cards') return;
  const r = st.r;
  const mine = myAns(r);
  if (mine[i] != null || S.sending[i]) return;
  if (now() > st.end + 1000) return toast('⏰ Waktu menjawab sudah habis.');
  mine[i] = v;
  S.sending[i] = true;
  save(`a_${S.pin}_${r}`, mine);
  S.open = -1;
  render();
  try {
    await fb.D.set(P(`answers/r${r}/${S.uid}/${i}`), { v, t: Math.max(0, Math.round(now() - st.start)) });
    sfx('send');
  } catch {
    if (now() > st.end) { delete mine[i]; toast('⏰ Waktu habis, jawaban tidak terkirim.'); } else mine[i] = '?';
    save(`a_${S.pin}_${r}`, mine);
  }
  delete S.sending[i];
  render();
}

// ---------------------------------------------------------------- tombol
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act;
  if (act === 'mute') {
    toggleMute(); M.unlock(); M.setOn(!isMuted());
    b.textContent = isMuted() ? '🔇' : '🔊';
    toast(isMuted() ? '🔇 Suara & musik mati' : '🔊 Suara & musik nyala');
    return;
  }
  if (act === 'reload') return location.reload();
  if (act === 'leave') return leave();
  if (act === 'home') { e.preventDefault(); return goHome(); }
  if (act === 'again') { save('cur', null); location.href = location.pathname + (EMU ? '?emu=1' : ''); return; }
  if (act === 'open') { unlockAudio(); sfx('flip'); S.open = +b.dataset.i; render(); return; }
  if (act === 'ans') return answer(+b.dataset.i, +b.dataset.v);
});
// PIN hanya angka: teks yang ditempel (misalnya "PIN 123 456") dirapikan saat diketik.
document.addEventListener('input', (e) => {
  if (e.target.id !== 'pin') return;
  const v = e.target.value.replace(/\D/g, '').slice(0, 6);
  if (v !== e.target.value) e.target.value = v;
});
document.addEventListener('submit', (e) => {
  if (e.target.id === 'joinForm') return join(e);
});

// ---------------------------------------------------------------- jam
setInterval(() => {
  if (!S.joined || !S.st) return;
  const st = S.st;
  if (st.ph === 'read' || st.ph === 'cards') {
    const left = Math.ceil((st.end - now()) / 1000);
    if (left !== S.lastTick) {
      S.lastTick = left;
      if (left > 0 && left <= 5 && !(st.ph === 'cards' && answeredCount(st.r) >= 5)) sfx('tick');
    }
    if (S.scr === 'read' || S.scr === 'cards') V[S.scr].upd();
  }
}, 250);

// ---------------------------------------------------------------- mulai
(async function main() {
  if (!configured()) return show('setup');
  show('loading');
  try {
    await boot(false);
    if (!fb.auth.currentUser) await fb.A.signInAnonymously(fb.auth);
  } catch { return show('err'); }
  S.uid = fb.auth.currentUser.uid;
  fb.D.onValue(R('.info/connected'), (s) => {
    const c = !!s.val();
    $('#net').classList.toggle('on', !c && S.booted);
    if (c) {
      S.booted = true;
      if (S.joined) { fb.D.set(R(`kc/${S.pin}/players/${S.uid}/online`), true).catch(() => {}); fb.D.set(R('presence/' + S.uid), true).catch(() => {}); }
    }
  });
  const cur = load('cur');
  const qp = QS.get('pin');
  if (cur && (!qp || qp === cur)) {
    try {
      const mine = (await timeout2(fb.D.get(R(`kc/${cur}/players/${S.uid}`)))).val();
      if (mine) return enter(cur);
    } catch {}
    save('cur', null);
  }
  if (qp && INV) {
    const m = (await timeout2(fb.D.get(R(`kc/${qp}/meta`))).catch(() => null))?.val();
    if (m) { S.invMeta = m; return show('invite'); }
    show('join');
    $('#jerr').textContent = 'Tautan undangan tidak berlaku atau permainan sudah dihapus. Minta tautan baru dari gurumu.';
    return;
  }
  show('join');
})();
function timeout2(p) { return Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 10000))]); }
if (EMU) { window.__kc = S; window.__mus = M.state; }
