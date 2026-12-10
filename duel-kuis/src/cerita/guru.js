// Kartu Cerita 5W1H — panel guru (/guru).
// Guru masuk dengan akun Google. Bank cerita & arsip hasil disimpan di Cloud Firestore (hanya bisa dibaca
// pemiliknya). Permainan langsung berjalan di Realtime Database (kc/{PIN}); perangkat guru menjadi
// pengatur permainan: membuka babak, memeriksa jawaban, dan menghitung skor. Kunci jawaban hanya ada di
// perangkat guru dan baru dikirim ke siswa (node reveal) setelah semua jawaban terkumpul.
import {
  EMU, PTS, KAT, JENIS, TINGKAT, $, esc, load, save, medal, fmtSec, katName, katEmo, katColor,
  fb, configured, now, boot, R, sfx, unlockAudio, toggleMute, isMuted, confetti, ringHtml, setRing, illo, toast, busy,
} from './common.js';
import { CONTOH } from './contoh.js';
import { parseCSV, toCSV, unsafe, download, xlsx, XLSX_MIME } from './ekspor.js';

const READ_OPTS = [30, 45, 60, 90, 120];
const ANS_OPTS = [60, 90, 120, 150, 180];
const DEL_AFTER = 15 * 60 * 1000; // permainan di Realtime Database dihapus 15 menit setelah selesai
const S = {
  user: null, tab: 'game', stories: [], loaded: false,
  filt: { kelas: '', kat: '', tkt: '', q: '' },
  edit: null, edImg: undefined, imp: null,
  pin: null, meta: null, st: null, pl: {}, bd: {}, ans: {}, un: [], ansUn: null, op: false, lastTick: -1, delT: null,
  last: null, results: null, detail: null, liveKey: '', pick: [],
};
const view = () => $('#view');
const P = (p) => R(`kc/${S.pin}/${p}`);
const FSx = () => fb.FS;
const col = (n) => FSx().collection(fb.fs, n);

// ================================================================ util
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const TOK_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const token = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => TOK_CH[x % TOK_CH.length]).join('');
const keyText = (q) => q.o[q.k];
const fmtDate = (t) => new Date(t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
const JL = Object.fromEntries(JENIS.map((j) => [j.id, j.label]));
const jen = (id) => JENIS.find((j) => j.id === id) || JENIS[0];
const nextKode = () => 'C' + String(S.stories.reduce((m, s) => Math.max(m, +(/^C(\d+)$/.exec(s.kode) || [0, 0])[1]), 0) + 1).padStart(3, '0');

// ================================================================ kerangka tampilan
function shell() {
  const u = S.user;
  $('#app').innerHTML = `<header class="ghd"><div class="logo">🃏 Kartu Cerita <small>Panel Guru</small></div>
<div class="who">${u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">` : '👩‍🏫'}<span>${esc(u.displayName || u.email || 'Guru')}</span>
<button class="icon" data-act="mute" aria-label="Suara">${isMuted() ? '🔇' : '🔊'}</button><button class="btn sm ghost" data-act="logout">Keluar</button></div></header>
<nav class="tabs">${[['game', '🎮 Permainan'], ['bank', '📚 Bank Cerita'], ['hasil', '📊 Hasil'], ['help', '❓ Panduan']].map(([t, l]) => `<button data-act="tab" data-t="${t}" class="${S.tab === t ? 'on' : ''}">${l}</button>`).join('')}</nav>
<main id="view"></main>`;
}
function render() {
  if (!S.user) return;
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === S.tab));
  S.liveKey = '';
  if (S.tab === 'game') return renderGame();
  if (S.tab === 'bank') return (view().innerHTML = S.edit ? editorHtml(S.edit) : bankHtml(), S.edit && mountEditor());
  if (S.tab === 'hasil') return renderHasil();
  if (S.tab === 'help') return (view().innerHTML = helpHtml());
}
function ov(html) { const o = $('#ov'); o.innerHTML = `<div class="ovbox">${html}</div>`; o.classList.add('on'); }
const closeOv = () => $('#ov').classList.remove('on');

// ================================================================ masuk
function loginHtml(msg) {
  return `<div class="login"><div class="hero-kc"><div class="deck" aria-hidden="true">${JENIS.map((j, i) => `<span style="--c:${j.c};--i:${i}">${j.emo}</span>`).join('')}</div>
<h1>Kartu Cerita 5W1H</h1><p>Panel guru untuk membuat permainan, mengelola bank cerita, dan melihat hasil siswa.</p></div>
<div class="card center"><button class="btn google big" data-act="login"><svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.5 5.8c4.4-4 6.8-10 6.8-17.1z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-10l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg> Masuk dengan Google</button>
<p class="mut sm">Siswa tidak perlu akun. Mereka cukup membuka <b>${esc(location.host)}/cerita</b> dan memasukkan PIN.</p>
${msg ? `<p class="err">${esc(msg)}</p>` : ''}
${EMU ? '<hr><p class="sm">Mode uji (emulator):</p><input id="emuId" value="guru1" aria-label="ID guru uji"><button class="btn sec" data-act="loginEmu">Masuk sebagai guru uji</button>' : ''}</div>
<p class="foot"><a href="./">← Go Pintar</a> · <a href="cerita${EMU ? '?emu=1' : ''}">Halaman siswa</a></p></div>`;
}
async function login() {
  const { A } = fb;
  const p = new A.GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  try { await A.signInWithPopup(fb.auth, p); } catch (e) {
    if (/popup-blocked|operation-not-supported/.test(e.code || '')) return A.signInWithRedirect(fb.auth, p);
    if (/popup-closed|cancelled-popup/.test(e.code || '')) return;
    $('#app').innerHTML = loginHtml(/unauthorized-domain/.test(e.code || '') ? 'Domain ini belum diizinkan di Firebase Authentication (Authorized domains).'
      : /operation-not-allowed/.test(e.code || '') ? 'Login Google belum diaktifkan di Firebase Console (Authentication → Sign-in method → Google).'
      : 'Gagal masuk. Jika memakai aplikasi lain (WhatsApp, dll.), buka halaman ini di Chrome.');
  }
}
async function loginEmu() {
  const id = ($('#emuId').value || 'guru1').replace(/\W/g, '');
  const { A } = fb;
  await A.signInWithCredential(fb.auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: id, email: id + '@contoh.sch.id', email_verified: true, name: 'Guru ' + id })));
}

async function afterLogin(user) {
  S.user = user;
  shell();
  view().innerHTML = '<div class="card center"><div class="spin dark"></div><p>Memuat bank cerita…</p></div>';
  try {
    await loadStories();
    const tRef = FSx().doc(fb.fs, 'teachers', user.uid);
    const t = await FSx().getDoc(tRef);
    if (!t.exists() || !t.data().seeded) {
      if (!S.stories.length) await seed();
      await FSx().setDoc(tRef, { name: user.displayName || '', email: user.email || '', seeded: true, createdAt: Date.now() }, { merge: true });
    }
  } catch (e) {
    console.error(e);
    view().innerHTML = `<div class="card center"><div class="big">⚠️</div><h2>Bank cerita tidak bisa dimuat</h2><p>Pastikan Cloud Firestore sudah dibuat dan aturan keamanannya terpasang (lihat panduan instalasi).</p><button class="btn pri" data-act="reload">🔄 Coba lagi</button></div>`;
    return;
  }
  cleanupOld();
  const live = load('live');
  if (live) {
    const m = (await fb.D.get(R(`kc/${live}/meta`)).catch(() => null))?.val();
    if (m && m.host === user.uid && m.status !== 'done') { toast(`Melanjutkan permainan PIN ${live}`); return host(live); }
    save('live', null);
  }
  render();
}
async function loadStories() {
  const snap = await FSx().getDocs(FSx().query(col('stories'), FSx().where('owner', '==', S.user.uid)));
  S.stories = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => String(a.kode).localeCompare(String(b.kode), 'id', { numeric: true }));
  S.loaded = true;
}
async function seed() {
  const b = FSx().writeBatch(fb.fs);
  for (const s of CONTOH) b.set(FSx().doc(col('stories')), { ...s, owner: S.user.uid, updatedAt: Date.now() });
  await b.commit();
  await loadStories();
  toast(`✨ ${CONTOH.length} contoh cerita ditambahkan ke bank cerita Anda.`);
}

// ================================================================ BANK CERITA
const filtered = (f = S.filt) => S.stories.filter((s) => (!f.kelas || s.kelas === +f.kelas) && (!f.kat || s.kategori === +f.kat) && (!f.tkt || s.tingkat === f.tkt)
  && (!f.q || (s.judul + ' ' + s.kode).toLowerCase().includes(f.q.toLowerCase())));
const optKelas = (v, all) => `${all ? `<option value="">${all}</option>` : ''}${[1, 2, 3, 4, 5, 6].map((k) => `<option value="${k}"${+v === k ? ' selected' : ''}>Kelas ${k}</option>`).join('')}`;
const optKat = (v, all) => `${all ? `<option value="">${all}</option>` : ''}${KAT.slice(1).map((k, i) => `<option value="${i + 1}"${+v === i + 1 ? ' selected' : ''}>${k[1]} ${k[0]}</option>`).join('')}`;
const optTkt = (v, all) => `${all ? `<option value="">${all}</option>` : ''}${Object.entries(TINGKAT).map(([k, l]) => `<option value="${k}"${v === k ? ' selected' : ''}>${l}</option>`).join('')}`;

function bankHtml() {
  const f = S.filt;
  const list = filtered();
  return `<div class="toolbar"><button class="btn pri" data-act="newStory">➕ Tambah Cerita</button>
<button class="btn ghost" data-act="importCSV">⬆️ Impor CSV</button><button class="btn ghost" data-act="exportCSV">⬇️ Ekspor CSV</button><button class="btn ghost" data-act="template">📄 Template CSV</button>
<input type="file" id="csvIn" accept=".csv,text/csv" hidden></div>
<div class="filters" id="bankFilt"><select data-f="kelas">${optKelas(f.kelas, 'Semua kelas')}</select><select data-f="kat">${optKat(f.kat, 'Semua kategori')}</select><select data-f="tkt">${optTkt(f.tkt, 'Semua tingkat')}</select><input data-f="q" value="${esc(f.q)}" placeholder="🔍 Cari judul / ID"></div>
<p class="mut sm" id="bankInfo">${list.length} dari ${S.stories.length} cerita</p>
<div class="slist" id="slist">${slistHtml(list)}</div>`;
}
function slistHtml(list) {
  if (!list.length) return `<div class="card center"><p>Belum ada cerita yang cocok.</p>${S.stories.length ? '' : '<button class="btn sec" data-act="seed">✨ Muat contoh cerita</button>'}</div>`;
  return list.map((s) => `<article class="scard"><div class="sthumb" style="background:${katColor(s.kategori)}">${s.img ? `<img src="${esc(s.img)}" alt="">` : `<span>${esc([...(s.ilu || katEmo(s.kategori))].slice(0, 3).join(''))}</span>`}</div>
<div class="sinfo"><small>${esc(s.kode)} · ${katEmo(s.kategori)} ${esc(katName(s.kategori))}</small><b>${esc(s.judul)}</b><small>Kelas ${s.kelas} · ${TINGKAT[s.tingkat] || s.tingkat} · ⏱️ ${s.durasi} dtk · 5 soal PG</small></div>
<div class="sact"><button class="btn sm ghost" data-act="viewStory" data-id="${s.id}" aria-label="Lihat">👁️</button><button class="btn sm ghost" data-act="editStory" data-id="${s.id}" aria-label="Edit">✏️</button><button class="btn sm ghost" data-act="delStory" data-id="${s.id}" aria-label="Hapus">🗑️</button></div></article>`).join('');
}
function updBankList() { const l = filtered(); $('#slist').innerHTML = slistHtml(l); $('#bankInfo').textContent = `${l.length} dari ${S.stories.length} cerita`; }

const blankStory = () => ({ kode: nextKode(), judul: '', kategori: 1, kelas: 4, tingkat: 'sedang', durasi: 60, ilu: '', isi: '', qs: JENIS.map((j) => ({ j: j.id, q: '', tp: 'pg', o: ['', '', '', ''], k: 0, e: '' })) });
function editorHtml(s) {
  return `<div class="card editor"><div class="ehd"><h2>${s.id ? '✏️ Edit Cerita' : '➕ Cerita Baru'}</h2><button class="icon" data-act="closeEd" aria-label="Tutup">✕</button></div>
<form id="edForm" novalidate>
<div class="grid3">
<label>ID cerita<input name="kode" value="${esc(s.kode)}" maxlength="40" required></label>
<label>Kategori<select name="kategori">${optKat(s.kategori)}</select></label>
<label>Jenjang kelas<select name="kelas">${optKelas(s.kelas)}</select></label>
<label>Tingkat kesulitan<select name="tingkat">${optTkt(s.tingkat)}</select></label>
<label>Durasi membaca<select name="durasi">${[30, 45, 60, 75, 90, 120, 150, 180].concat(s.durasi).filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b).map((d) => `<option value="${d}"${d === s.durasi ? ' selected' : ''}>${d} detik</option>`).join('')}</select></label>
<label>Ilustrasi (emoji)<input name="ilu" value="${esc(s.ilu)}" maxlength="12" placeholder="Contoh: 🏫🧹🌷"></label>
</div>
<label>Judul cerita<input name="judul" value="${esc(s.judul)}" maxlength="120" required></label>
<label>Isi cerita <small id="wc"></small><textarea name="isi" rows="8" maxlength="6000" required>${esc(s.isi)}</textarea></label>
<div class="imgrow"><div id="imgPrev">${illo({ ...s, img: S.edImg === undefined ? s.img : S.edImg, kategori: s.kategori })}</div><div><label class="btn ghost sm">🖼️ Pilih gambar<input type="file" id="imgIn" accept="image/*" hidden></label> <button type="button" class="btn ghost sm" data-act="imgDel">Hapus gambar</button><p class="mut sm">Opsional. Gambar otomatis dikecilkan (maks. ±200 KB). Tanpa gambar, emoji ilustrasi yang tampil.</p></div></div>
<h3>Lima kartu pertanyaan 5W1H</h3>
${JENIS.map((j, i) => qBlock(j, s.qs[i] || { j: j.id, q: '', tp: 'pg', o: ['', '', '', ''], k: 0, e: '' }, i)).join('')}
<p class="err" id="edErr" role="alert"></p>
<div class="row sticky"><button class="btn pri" type="submit">💾 Simpan Cerita</button><button type="button" class="btn ghost" data-act="closeEd">Batal</button></div>
</form></div>`;
}
// Semua kartu pilihan ganda A–D.
function qBlock(j, q, i) {
  const o = Array.isArray(q.o) ? q.o : ['', '', '', ''];
  return `<fieldset class="qb" style="--c:${j.c}"><legend>${j.emo} Kartu ${j.label} <small>— ${j.hint}</small></legend>
<label>Pertanyaan<input name="q${i}" value="${esc(q.q)}" maxlength="300" placeholder="${['Siapa…?', 'Apa…?', 'Di mana…?', 'Mengapa…?', 'Bagaimana…?'][i]}"></label>
<div class="pgbox"><p class="sm"><b>Pilihan jawaban A–D</b></p>${[0, 1, 2, 3].map((k) => `<div class="optrow"><label class="okr" title="Tandai jawaban benar"><input type="radio" name="k${i}" value="${k}"${q.k === k ? ' checked' : ''}><b>${'ABCD'[k]}</b></label><input name="o${i}_${k}" value="${esc(o[k] || '')}" maxlength="150" placeholder="Pilihan ${'ABCD'[k]}"></div>`).join('')}<small class="mut">Klik huruf di depan pilihan untuk menandai jawaban yang benar. Urutan pilihan diacak di HP siswa.</small></div>
<label>Pembahasan<textarea name="e${i}" rows="2" maxlength="600" placeholder="Penjelasan jawaban yang benar">${esc(q.e || '')}</textarea></label>
</fieldset>`;
}
function mountEditor() {
  const ta = document.querySelector('#edForm [name=isi]');
  const wc = () => { $('#wc').textContent = `(${ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0} kata)`; };
  ta.addEventListener('input', wc); wc();
  $('#imgIn').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try { S.edImg = await shrinkImage(f); updImg(); } catch { toast('Gambar tidak bisa dibaca.'); }
  });
}
function updImg() {
  const fd = new FormData($('#edForm'));
  $('#imgPrev').innerHTML = illo({ img: S.edImg === undefined ? S.edit.img : S.edImg, ilu: fd.get('ilu'), kategori: +fd.get('kategori') });
}
async function shrinkImage(file) {
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); });
  for (const [max, q] of [[720, 0.72], [560, 0.65], [420, 0.6], [320, 0.55]]) {
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', q);
    if (url.length <= 200000) return url;
  }
  throw new Error('besar');
}
function readEditor() {
  const fd = new FormData($('#edForm'));
  const g = (k) => String(fd.get(k) ?? '').trim();
  const s = { kode: g('kode'), judul: g('judul'), kategori: +g('kategori'), kelas: +g('kelas'), tingkat: g('tingkat'), durasi: +g('durasi'), ilu: g('ilu'), isi: g('isi'), qs: [] };
  if (!s.kode) return 'ID cerita wajib diisi.';
  if (S.stories.some((x) => x.kode === s.kode && x.id !== S.edit.id)) return `ID cerita "${s.kode}" sudah dipakai cerita lain.`;
  if (!s.judul) return 'Judul cerita wajib diisi.';
  if (!s.isi) return 'Isi cerita wajib diisi.';
  for (let i = 0; i < 5; i++) {
    const j = JENIS[i];
    const q = { j: j.id, q: g('q' + i), tp: 'pg', o: [0, 1, 2, 3].map((k) => g(`o${i}_${k}`)), k: 0, e: g('e' + i) };
    if (!q.q) return `Pertanyaan kartu ${j.label} wajib diisi.`;
    if (q.o.some((o) => !o)) return `Isi keempat pilihan A–D pada kartu ${j.label}.`;
    if (new Set(q.o.map((o) => o.toLowerCase())).size < 4) return `Pilihan pada kartu ${j.label} tidak boleh ada yang sama.`;
    if (fd.get('k' + i) == null) return `Tandai jawaban yang benar pada kartu ${j.label}.`;
    q.k = +fd.get('k' + i);
    s.qs.push(q);
  }
  return s;
}
async function saveStory(ev) {
  ev.preventDefault();
  const s = readEditor();
  if (typeof s === 'string') { $('#edErr').textContent = s; return; }
  const img = S.edImg === undefined ? S.edit.img : S.edImg;
  const data = { ...s, owner: S.user.uid, updatedAt: Date.now() };
  if (img) data.img = img;
  busy('💾 Menyimpan…');
  try {
    if (S.edit.id) await FSx().setDoc(FSx().doc(fb.fs, 'stories', S.edit.id), data);
    else await FSx().addDoc(col('stories'), data);
    await loadStories();
    S.edit = null; S.edImg = undefined;
    toast('✅ Cerita tersimpan.');
    render();
  } catch (e) { console.error(e); $('#edErr').textContent = 'Gagal menyimpan. Periksa koneksi lalu coba lagi.'; } finally { busy(); }
}
async function delStory(id) {
  const s = S.stories.find((x) => x.id === id);
  if (!s || !confirm(`Hapus cerita "${s.judul}"? Tindakan ini tidak bisa dibatalkan.`)) return;
  busy('Menghapus…');
  try { await FSx().deleteDoc(FSx().doc(fb.fs, 'stories', id)); S.stories = S.stories.filter((x) => x.id !== id); toast('🗑️ Cerita dihapus.'); render(); } catch { toast('Gagal menghapus.'); } finally { busy(); }
}
function viewStory(id) {
  const s = S.stories.find((x) => x.id === id);
  if (!s) return;
  ov(`<div class="ehd"><h2>${esc(s.judul)}</h2><button class="icon" data-act="closeOv">✕</button></div>
<article class="story-card">${illo(s, true)}<div class="sbody"><span class="kat">${katEmo(s.kategori)} ${esc(katName(s.kategori))} · Kelas ${s.kelas} · ${TINGKAT[s.tingkat]}</span>${s.isi.split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join('')}</div></article>
${s.qs.map((q, i) => `<div class="rv ok" style="--c:${jen(q.j).c}"><div class="rvt">${jen(q.j).emo} ${JL[q.j]}</div><p class="rq">${esc(q.q)}</p><ol type="A" class="opts">${q.o.map((o, k) => `<li${k === q.k ? ' class="key"' : ''}>${esc(o)}${k === q.k ? ' ✅' : ''}</li>`).join('')}</ol>${q.e ? `<p class="bahas">💡 ${esc(q.e)}</p>` : ''}</div>`).join('')}`);
}

// ---------- CSV bank cerita
const CSV_HEAD = ['id', 'judul', 'kategori', 'kelas', 'tingkat', 'durasi_baca', 'ilustrasi', 'isi',
  ...JENIS.flatMap((j) => ['pertanyaan', 'a', 'b', 'c', 'd', 'kunci', 'pembahasan'].map((c) => `${j.id}_${c}`))];
function storyRow(s) {
  return [s.kode, s.judul, s.kategori, s.kelas, s.tingkat, s.durasi, s.ilu || '', s.isi,
    ...s.qs.flatMap((q) => [q.q, ...q.o, 'ABCD'[q.k], q.e || ''])];
}
function rowStory(cells, idx) {
  const g = (name) => unsafe(String(cells[idx[name]] ?? '').trim());
  const katRaw = g('kategori');
  const kategori = /^\d+$/.test(katRaw) ? +katRaw : KAT.findIndex((k, i) => i && k[0].toLowerCase() === katRaw.toLowerCase());
  const s = { kode: g('id'), judul: g('judul'), kategori, kelas: +g('kelas'), tingkat: g('tingkat').toLowerCase() || 'sedang', durasi: +g('durasi_baca') || 60, ilu: g('ilustrasi'), isi: g('isi'), qs: [] };
  if (!s.judul) throw new Error('judul kosong');
  if (!s.isi) throw new Error('isi cerita kosong');
  if (!(s.kategori >= 1 && s.kategori <= 10)) throw new Error('kategori harus 1–10 atau nama kategori');
  if (!(s.kelas >= 1 && s.kelas <= 6)) throw new Error('kelas harus 1–6');
  if (!TINGKAT[s.tingkat]) throw new Error('tingkat harus mudah/sedang/sulit');
  s.durasi = Math.min(300, Math.max(15, Math.round(s.durasi)));
  for (const j of JENIS) {
    const p = (c) => g(`${j.id}_${c}`);
    const q = { j: j.id, q: p('pertanyaan'), e: p('pembahasan') };
    if (!q.q) throw new Error(`pertanyaan ${j.label} kosong`);
    q.tp = 'pg';
    q.o = ['a', 'b', 'c', 'd'].map(p);
    if (q.o.some((o) => !o)) throw new Error(`pilihan A–D ${j.label} belum lengkap (semua soal pilihan ganda)`);
    if (new Set(q.o.map((o) => o.toLowerCase())).size < 4) throw new Error(`pilihan ${j.label} ada yang sama`);
    q.k = 'ABCD'.indexOf(p('kunci').toUpperCase());
    if (p('kunci').length !== 1 || q.k < 0) throw new Error(`kunci ${j.label} harus A, B, C, atau D`);
    s.qs.push(q);
  }
  return s;
}
function exportCSV() {
  const list = filtered();
  if (!list.length) return toast('Tidak ada cerita untuk diekspor.');
  download('bank-cerita-5w1h.csv', toCSV([CSV_HEAD, ...list.map(storyRow)]), 'text/csv;charset=utf-8');
}
function template() {
  download('template-bank-cerita.csv', toCSV([CSV_HEAD, storyRow(CONTOH[0])]), 'text/csv;charset=utf-8');
}
async function readImport(file) {
  const rows = parseCSV(await file.text());
  if (rows.length < 2) return toast('File CSV kosong.');
  const head = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
  const idx = Object.fromEntries(head.map((h, i) => [h, i]));
  const miss = CSV_HEAD.filter((h) => !(h in idx));
  if (miss.length) return toast(`Kolom CSV tidak lengkap: ${miss.slice(0, 4).join(', ')}${miss.length > 4 ? ', …' : ''}. Pakai Template CSV.`);
  const ok = [];
  const bad = [];
  rows.slice(1).forEach((r, i) => { try { ok.push(rowStory(r, idx)); } catch (e) { bad.push(`Baris ${i + 2}: ${e.message}`); } });
  S.imp = ok;
  const upd = ok.filter((s) => S.stories.some((x) => x.kode === s.kode)).length;
  ov(`<div class="ehd"><h2>⬆️ Impor Bank Cerita</h2><button class="icon" data-act="closeOv">✕</button></div>
<p>✅ <b>${ok.length}</b> cerita siap diimpor${upd ? ` (<b>${upd}</b> memperbarui cerita dengan ID yang sama)` : ''}.</p>
${bad.length ? `<p class="err">⚠️ ${bad.length} baris dilewati:</p><ul class="errlist">${bad.slice(0, 12).map((b) => `<li>${esc(b)}</li>`).join('')}${bad.length > 12 ? '<li>…</li>' : ''}</ul>` : ''}
<ul class="implist">${ok.slice(0, 20).map((s) => `<li>${esc(s.kode || '(ID baru)')} — ${esc(s.judul)}</li>`).join('')}${ok.length > 20 ? '<li>…</li>' : ''}</ul>
<div class="row"><button class="btn pri" data-act="doImport"${ok.length ? '' : ' disabled'}>Impor ${ok.length} cerita</button><button class="btn ghost" data-act="closeOv">Batal</button></div>`);
}
async function doImport() {
  const list = S.imp || [];
  busy('⬆️ Mengimpor…');
  try {
    for (let i = 0; i < list.length; i += 400) {
      const b = FSx().writeBatch(fb.fs);
      for (const s of list.slice(i, i + 400)) {
        if (!s.kode) s.kode = nextKode();
        const ex = S.stories.find((x) => x.kode === s.kode);
        const data = { ...s, owner: S.user.uid, updatedAt: Date.now() };
        if (ex?.img) data.img = ex.img;
        b.set(ex ? FSx().doc(fb.fs, 'stories', ex.id) : FSx().doc(col('stories')), data);
        if (!ex) S.stories.push({ ...data, id: 'tmp' + i });
      }
      await b.commit();
    }
    await loadStories();
    closeOv();
    toast(`✅ ${list.length} cerita diimpor.`);
    render();
  } catch (e) { console.error(e); toast('Gagal mengimpor. Periksa isi CSV lalu coba lagi.'); } finally { busy(); }
}

// ================================================================ PERMAINAN
function gameFormHtml() {
  const g = load('gset') || { kelas: '', kat: '', tkt: '', n: 1, read: 0, ans: 90, mode: 'acak', masuk: 'wa' };
  return `<div class="card"><h2>🎮 Buat Permainan Baru</h2>
<p class="mut">Pilih cerita, atur waktu, pilih cara siswa masuk, lalu undang siswa.</p>
<form id="gForm">
<label>Judul permainan<input name="title" maxlength="80" placeholder="Contoh: Literasi Kelas 5A" value="${esc(g.title || '')}"></label>
<div class="grid3">
<label>Kelas<select name="kelas">${optKelas(g.kelas, 'Semua kelas')}</select></label>
<label>Kategori<select name="kat">${optKat(g.kat, 'Semua kategori')}</select></label>
<label>Tingkat kesulitan<select name="tkt">${optTkt(g.tkt, 'Semua tingkat')}</select></label>
<label>Jumlah cerita<select name="n">${[1, 2, 3, 4, 5].map((n) => `<option value="${n}"${+g.n === n ? ' selected' : ''}>${n} cerita</option>`).join('')}</select></label>
<label>Waktu membaca<select name="read"><option value="0">Ikuti durasi tiap cerita</option>${READ_OPTS.map((s) => `<option value="${s}"${+g.read === s ? ' selected' : ''}>${s} detik</option>`).join('')}</select></label>
<label>Waktu menjawab 5 kartu<select name="ans">${ANS_OPTS.map((s) => `<option value="${s}"${+g.ans === s ? ' selected' : ''}>${s} detik</option>`).join('')}</select></label>
</div>
<h3>Cara siswa masuk</h3>
<div class="masuk">
<label class="opt"><input type="radio" name="masuk" value="wa"${g.masuk !== 'pin' ? ' checked' : ''}><span><b>📲 Undangan WhatsApp</b><small>Kirim tautan undangan ke grup kelas/chat siswa. Siswa cukup mengetuk tautan, lalu mengisi nama dan kelas. Hanya yang punya tautan yang bisa masuk.</small></span></label>
<label class="opt"><input type="radio" name="masuk" value="pin"${g.masuk === 'pin' ? ' checked' : ''}><span><b>🔢 Kode PIN</b><small>Tayangkan atau kirim kode 6 angka. Siswa membuka <b>${esc(location.host)}/cerita</b> lalu mengetik kodenya.</small></span></label>
</div>
<h3>Pilih cerita</h3>
<div class="seg"><label><input type="radio" name="mode" value="acak"${g.mode !== 'pilih' ? ' checked' : ''}> 🎲 Pilih cerita secara acak</label><label><input type="radio" name="mode" value="pilih"${g.mode === 'pilih' ? ' checked' : ''}> ✋ Pilih cerita sendiri</label></div>
<div id="gPick"></div>
<p class="err" id="gErr" role="alert"></p>
<button class="btn pri big" type="submit">🎲 Buat Permainan</button>
</form></div>
${S.last ? `<div class="card"><h3>🏁 Hasil terakhir: ${esc(S.last.title)}</h3><p class="mut">${S.last.players.length} pemain · ${fmtDate(S.last.endedAt)}</p><div class="row">${resButtons('last')}</div></div>` : ''}`;
}
function readGameForm() {
  const fd = new FormData($('#gForm'));
  const g = Object.fromEntries(fd.entries());
  const on = new Set(fd.getAll('pick'));
  g.picked = S.pick.filter((id) => on.has(id));
  return g;
}
const pickRow = (s) => `<label class="pick"><input type="checkbox" name="pick" value="${s.id}"${S.pick.includes(s.id) ? ' checked' : ''}><b class="pno" aria-hidden="true"></b><span class="pemo">${esc([...(s.ilu || katEmo(s.kategori))].slice(0, 2).join(''))}</span><span class="ptx"><b>${esc(s.judul)}</b><small>${esc(s.kode)} · Kelas ${s.kelas} · ${TINGKAT[s.tingkat]} · ${s.durasi} dtk</small></span></label>`;
function filterNote(g) {
  const parts = [g.kelas && `Kelas ${g.kelas}`, g.kat && KAT[+g.kat]?.[0], g.tkt && TINGKAT[g.tkt]].filter(Boolean);
  return parts.length ? parts.join(' · ') : '';
}
function updPick() {
  const g = readGameForm();
  const list = filtered({ kelas: g.kelas, kat: g.kat, tkt: g.tkt, q: '' });
  const ids = new Set(list.map((s) => s.id));
  S.pick = S.pick.filter((id) => ids.has(id)); // cerita yang tersaring keluar tidak ikut dipilih
  const note = filterNote(g);
  if (!list.length) {
    $('#gPick').innerHTML = `<div class="pickempty"><p>📭 <b>Tidak ada cerita${note ? ` untuk ${esc(note)}` : ''}.</b></p><p class="mut sm">${S.stories.length ? `Bank Anda berisi ${S.stories.length} cerita, tetapi tidak ada yang cocok dengan pilihan Kelas/Kategori/Tingkat di atas.` : 'Bank cerita Anda masih kosong.'}</p><div class="row">${S.stories.length ? '<button type="button" class="btn sm pri" data-act="pickAll">Tampilkan semua cerita</button>' : ''}<button type="button" class="btn sm ghost" data-act="tab" data-t="bank">📚 Buka Bank Cerita</button></div></div>`;
    return;
  }
  $('#gPick').innerHTML = g.mode === 'pilih'
    ? `<p class="pickhint">👉 Klik kotak <span class="box">☐</span> di kiri judul untuk memilih cerita (maks. 5). Cerita dimainkan sesuai urutan Anda mencentang.</p>
<p class="mut sm"><span id="pickCount"></span> · ${list.length} cerita${note ? ` untuk ${esc(note)}` : ''}${note ? ' · <button type="button" class="linkbtn" data-act="pickAll">tampilkan semua</button>' : ''}</p>
<div class="picklist" id="pickList">${list.map(pickRow).join('')}</div>`
    : `<p class="mut sm">🎲 ${list.length} cerita cocok${note ? ` (${esc(note)})` : ''}. ${Math.min(+g.n, list.length)} cerita akan dipilih acak.</p>`;
  updPickMarks();
}
function updPickMarks() {
  const box = $('#pickList');
  if (!box) return;
  const full = S.pick.length >= 5;
  for (const el of box.querySelectorAll('.pick')) {
    const inp = el.querySelector('input');
    const n = S.pick.indexOf(inp.value);
    inp.checked = n >= 0;
    el.querySelector('.pno').textContent = n >= 0 ? n + 1 : '';
    inp.disabled = full && n < 0;
    el.classList.toggle('off', full && n < 0);
  }
  $('#pickCount').innerHTML = `<b>${S.pick.length}</b> dari maks. 5 cerita dipilih`;
  if (S.pick.length) $('#gErr').textContent = '';
}
function onPick(inp) {
  S.pick = S.pick.filter((id) => id !== inp.value);
  if (inp.checked) {
    if (S.pick.length >= 5) { inp.checked = false; toast('Maksimal 5 cerita per permainan.'); }
    else S.pick.push(inp.value);
  }
  updPickMarks();
}
function pickAll() {
  for (const n of ['kelas', 'kat', 'tkt']) $(`#gForm [name=${n}]`).value = '';
  updPick();
}
async function createGame(ev) {
  ev.preventDefault();
  unlockAudio();
  const g = readGameForm();
  save('gset', { title: g.title, kelas: g.kelas, kat: g.kat, tkt: g.tkt, n: g.n, read: g.read, ans: g.ans, mode: g.mode, masuk: g.masuk });
  const pool = filtered({ kelas: g.kelas, kat: g.kat, tkt: g.tkt, q: '' });
  const chosen = g.mode === 'pilih' ? g.picked.map((id) => S.stories.find((s) => s.id === id)).filter(Boolean).slice(0, 5) : shuffle([...pool]).slice(0, +g.n);
  if (!chosen.length) {
    $('#gErr').textContent = !pool.length ? 'Tidak ada cerita yang cocok. Ubah Kelas/Kategori/Tingkat menjadi "Semua …" atau tambah cerita di Bank Cerita.'
      : g.mode === 'pilih' ? 'Belum ada cerita yang dipilih. Centang kotak ☐ di kiri judul cerita pada daftar di atas.' : 'Belum ada cerita yang cocok.';
    const box = $('#gPick');
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash');
    box.addEventListener('animationend', () => box.classList.remove('flash'), { once: true });
    return;
  }
  if (S.pin) await dropGame();
  const masuk = g.masuk === 'pin' ? 'pin' : 'wa';
  busy('🎲 Membuat permainan…');
  const { D } = fb;
  try {
    for (let t = 0; t < 30; t++) {
      const pin = String(100000 + Math.floor(Math.random() * 900000));
      try {
        await D.set(R(`kc/${pin}/meta`), {
          host: S.user.uid, status: 'lobby', createdAt: D.serverTimestamp(), title: g.title || `Kartu Cerita ${new Date().toLocaleDateString('id-ID')}`,
          rounds: chosen.length, readSec: +g.read, ansSec: +g.ans, ids: chosen.map((s) => s.id), hostOn: true,
          masuk, by: String(S.user.displayName || '').slice(0, 40),
        });
      } catch (e) { if (/permission/i.test(e.message)) continue; throw e; }
      await D.set(R(`kc/${pin}/state`), { ph: 'lobby', r: 0 });
      if (masuk === 'wa') {
        // Kode rahasia undangan: hanya ada di tautan WhatsApp dan tidak bisa dibaca siswa dari database.
        const tok = token();
        await D.set(R(`kc/${pin}/inv/${tok}`), true);
        save('inv_' + pin, tok);
      }
      const mine = (load('mine') || []).filter((p) => p !== pin).slice(-9);
      save('mine', [...mine, pin]);
      sfx('join');
      return host(pin);
    }
    $('#gErr').textContent = 'Gagal membuat PIN. Coba lagi.';
  } catch (e) { console.error(e); $('#gErr').textContent = 'Gagal membuat permainan. Periksa koneksi internet.'; } finally { busy(); }
}

// Menjadi pengatur permainan (juga dipakai saat melanjutkan setelah halaman dimuat ulang).
function host(pin) {
  const { D } = fb;
  stopHost();
  S.pin = pin; S.tab = 'game'; S.ans = {}; S.st = null; S.meta = null;
  S.inv = load('inv_' + pin);
  save('live', pin);
  if (!S.inv) {
    D.get(P('inv')).then((s) => { const k = Object.keys(s.val() || {})[0]; if (k && S.pin === pin) { S.inv = k; save('inv_' + pin, k); liveRender(true); } }).catch(() => {});
  }
  const on = (p, fn) => S.un.push(D.onValue(P(p), (s) => fn(s.val()), () => {}));
  D.onDisconnect(P('meta/hostOn')).set(false);
  D.set(P('meta/hostOn'), true).catch(() => {});
  on('meta', (v) => { S.meta = v; if (!v && S.pin === pin) { stopHost(); S.pin = null; save('live', null); render(); return; } liveRender(); });
  on('state', (v) => { const prev = S.st; S.st = v; if (v) onPhase(prev, v); liveRender(); });
  on('players', (v) => { S.pl = v || {}; liveRender(); });
  on('board', (v) => { S.bd = v || {}; liveRender(); });
  render();
}
function onPhase(prev, v) {
  if (prev && prev.ph === v.ph && prev.r === v.r) return;
  if (v.ph === 'read') sfx('start');
  if (v.ph === 'cards') { sfx('phase'); watchAnswers(v.r); } else if (S.ansUn) { S.ansUn(); S.ansUn = null; }
  if (v.ph === 'review') sfx('good');
  if (v.ph === 'final') { sfx('end'); confetti(); }
}
function watchAnswers(r) {
  if (S.ansUn) S.ansUn();
  S.ans = {};
  S.ansUn = fb.D.onValue(P(`answers/r${r}`), (s) => {
    S.ans = s.val() || {};
    const done = Object.keys(S.pl).filter((u) => Object.keys(S.ans[u] || {}).length >= 5).length;
    if (S.st && S.st.ph === 'cards' && S.st.r === r && S.st.done !== done) fb.D.set(P('state/done'), done).catch(() => {});
    liveRender();
  }, () => {});
}
function stopHost() {
  S.un.forEach((u) => u()); S.un = [];
  if (S.ansUn) { S.ansUn(); S.ansUn = null; }
  if (S.pin) fb.D.onDisconnect(P('meta/hostOn')).cancel();
}
const storyOf = (r) => S.stories.find((s) => s.id === S.meta.ids[r]);
const op = async (fn) => { if (S.op) return; S.op = true; try { await fn(); } catch (e) { console.error(e); toast('Gagal menyimpan ke server. Periksa koneksi.'); } finally { S.op = false; } };

const startGame = () => op(async () => {
  if (!Object.keys(S.pl).length) return toast('Belum ada siswa yang masuk.');
  await toRead(0);
});
async function toRead(r) {
  const s = storyOf(r);
  if (!s) throw new Error('Cerita tidak ditemukan di bank cerita');
  const t = now();
  const story = { judul: s.judul, isi: s.isi, ilu: s.ilu || '', kat: s.kategori };
  if (s.img) story.img = s.img;
  await fb.D.update(R(`kc/${S.pin}`), {
    state: { ph: 'read', r, start: t, end: t + (S.meta.readSec || s.durasi) * 1000, story },
    'meta/status': 'play',
  });
}
async function toCards(r) {
  const s = storyOf(r);
  const t = now();
  const cards = s.qs.map((q) => ({ j: q.j, q: q.q, tp: 'pg', o: shuffle([...q.o]) })); // urutan pilihan diacak, tanpa kunci
  await fb.D.set(P('state'), { ph: 'cards', r, start: t, end: t + S.meta.ansSec * 1000, cards, judul: s.judul, done: 0 });
}
// Pilihan diacak per permainan, jadi jawaban dicocokkan lewat teks pilihan yang dipilih siswa.
const check = (q, c, v) => Number.isInteger(v) && !!c.o && c.o[v] === q.o[q.k];
// Memeriksa semua jawaban satu cerita, lalu menulis kunci + hasil + papan skor sekaligus.
async function grade(toPhase = 'review') {
  const st = S.st;
  const r = st.r;
  const s = storyOf(r);
  const T = st.end - st.start;
  const ans = (await fb.D.get(P(`answers/r${r}`))).val() || {};
  const upd = {};
  const board = { ...S.bd };
  const stats = [0, 0, 0, 0, 0];
  for (const uid of Object.keys(S.pl)) {
    const a = ans[uid] || {};
    let p = 0; let b = 0; let last = 0; let cnt = 0;
    const out = {};
    for (let i = 0; i < 5; i++) {
      const x = a[i];
      if (!x) continue;
      cnt++;
      const ok = check(s.qs[i], st.cards[i], x.v);
      const pts = ok ? PTS + Math.round(PTS * Math.max(0, 1 - x.t / T)) : 0;
      p += pts; b += ok ? 1 : 0; last = Math.max(last, x.t);
      if (ok) stats[i]++;
      out[i] = { v: x.v, ok, pts };
    }
    const prev = board[uid] || { s: 0, b: 0, x: 0, w: 0, n: 0 };
    board[uid] = { s: prev.s + p, b: prev.b + b, x: prev.x + (5 - b), w: prev.w + (cnt === 5 ? Math.min(last, T) : T), n: prev.n + 5 };
    upd[`res/r${r}/${uid}`] = { p, a: out };
  }
  upd[`reveal/r${r}`] = { judul: s.judul, cards: st.cards.map((c, i) => ({ ...c, k: keyText(s.qs[i]), e: s.qs[i].e || '' })) };
  upd.board = board;
  upd.state = { ph: toPhase, r, judul: s.judul, stats, n: Object.keys(S.pl).length };
  if (toPhase === 'final') { upd['meta/status'] = 'done'; upd['meta/endedAt'] = fb.D.serverTimestamp(); }
  await fb.D.update(R(`kc/${S.pin}`), upd);
}
const next = () => op(async () => { const r = S.st.r + 1; if (r < S.meta.rounds) await toRead(r); else await finish(); });
const skipRead = () => op(() => toCards(S.st.r));
const closeCards = () => op(() => grade('review'));
const endGame = () => {
  if (!confirm('Akhiri permainan sekarang? Hasil yang sudah ada akan disimpan.')) return;
  op(async () => { if (S.st?.ph === 'cards') { await grade('final'); await archive(); } else await finish(); });
};
async function finish() {
  await fb.D.update(R(`kc/${S.pin}`), { state: { ph: 'final', r: S.st?.r || 0 }, 'meta/status': 'done', 'meta/endedAt': fb.D.serverTimestamp() });
  await archive();
}
const cancelGame = () => { if (confirm('Batalkan permainan ini? Siswa yang sudah masuk akan keluar.')) dropGame().then(render); };
async function kick(uid) {
  const p = S.pl[uid];
  if (!p || !confirm(`Keluarkan ${p.name} (${p.kelas}) dari permainan?`)) return;
  await fb.D.update(R(`kc/${S.pin}`), { [`players/${uid}`]: null, [`names/${p.key}`]: null }).catch(() => toast('Gagal mengeluarkan siswa.'));
}
async function dropGame() {
  const pin = S.pin;
  stopHost();
  S.pin = null; S.meta = null; S.st = null; S.pl = {}; S.bd = {}; S.ans = {}; S.inv = null;
  save('live', null);
  clearTimeout(S.delT);
  if (pin) await fb.D.remove(R(`kc/${pin}`)).catch(() => {});
}
async function cleanupOld() {
  const keep = [];
  for (const pin of load('mine') || []) {
    try {
      const m = (await fb.D.get(R(`kc/${pin}/meta`))).val();
      if (!m) continue;
      if (m.host === S.user.uid && ((m.status === 'done' && m.endedAt < now() - DEL_AFTER) || m.createdAt < now() - 6 * 3600 * 1000)) await fb.D.remove(R(`kc/${pin}`));
      else keep.push(pin);
    } catch { keep.push(pin); }
  }
  save('mine', keep);
}

// Menyimpan hasil permainan ke Firestore (arsip yang bisa diunduh/dicetak kapan saja).
async function archive() {
  const { D, FS } = fb;
  const pin = S.pin;
  const [meta, pl, bd, rv, rs] = await Promise.all(['meta', 'players', 'board', 'reveal', 'res'].map((p) => D.get(P(p)).then((s) => s.val() || {})));
  const rounds = Object.keys(rv).map((k) => +k.slice(1)).sort((a, b) => a - b);
  const players = Object.keys(pl).map((uid) => {
    const b = bd[uid] || { s: 0, b: 0, x: 0, w: 0, n: 0 };
    const jw = [];
    rounds.forEach((r) => (rv['r' + r].cards || []).forEach((c, i) => {
      const a = rs['r' + r]?.[uid]?.a?.[i];
      jw.push({ r, i, v: a ? `${'ABCD'[a.v]}. ${c.o[a.v]}` : '', ok: !!a?.ok, pts: a?.pts || 0 });
    }));
    return { name: pl[uid].name, kelas: pl[uid].kelas, skor: b.s, benar: b.b, salah: rounds.length * 5 - b.b, nilai: rounds.length ? Math.round((b.b / (rounds.length * 5)) * 100) : 0, waktu: b.w, jw };
  }).sort((a, b) => b.skor - a.skor || a.waktu - b.waktu || a.name.localeCompare(b.name));
  players.forEach((p, i) => { p.rank = i && p.skor === players[i - 1].skor && p.waktu === players[i - 1].waktu ? players[i - 1].rank : i + 1; });
  const doc = {
    owner: S.user.uid, pin, title: meta.title || 'Kartu Cerita', startedAt: meta.createdAt || Date.now(), endedAt: Date.now(),
    readSec: meta.readSec || 0, ansSec: meta.ansSec || 0,
    stories: rounds.map((r) => ({ id: (meta.ids || [])[r] || '', judul: rv['r' + r].judul, cards: rv['r' + r].cards.map((c) => ({ j: c.j, q: c.q, k: c.k, e: c.e || '' })) })),
    players,
  };
  try {
    const ref = await FS.addDoc(col('results'), doc);
    S.last = { ...doc, id: ref.id };
    toast('💾 Hasil permainan tersimpan di menu Hasil.');
  } catch (e) { console.error(e); S.last = doc; toast('Hasil belum tersimpan ke arsip (cek koneksi), tetapi masih bisa diunduh sekarang.'); }
  S.results = null;
  clearTimeout(S.delT);
  S.delT = setTimeout(() => { if (S.pin === pin) dropGame().then(render); else fb.D.remove(R(`kc/${pin}`)).catch(() => {}); }, DEL_AFTER);
  liveRender(true);
}

// ---------- tampilan permainan langsung
function ranking() {
  const rows = Object.keys(S.pl).map((uid) => ({ uid, ...S.pl[uid], ...(S.bd[uid] || { s: 0, b: 0, x: 0, w: 0, n: 0 }) }));
  rows.sort((a, b) => b.s - a.s || a.w - b.w || String(a.name).localeCompare(String(b.name)));
  rows.forEach((r, i) => { r.rank = i && r.s === rows[i - 1].s && r.w === rows[i - 1].w ? rows[i - 1].rank : i + 1; });
  return rows;
}
const siteUrl = () => `${location.origin}${location.pathname.replace(/guru(\.html)?$/, '')}`;
const isWa = () => S.meta?.masuk === 'wa';
// Mode undangan: tautan berisi PIN + kode rahasia. Mode kode: alamat halaman siswa (kode diketik siswa).
const joinUrl = () => (isWa() ? `${siteUrl()}cerita?pin=${S.pin}&u=${S.inv}${EMU ? '&emu=1' : ''}` : `${siteUrl()}cerita${EMU ? '?emu=1' : ''}`);
function inviteText() {
  const m = S.meta || {};
  const dari = S.user?.displayName ? ` dari ${S.user.displayName}` : '';
  if (isWa()) {
    return `📩 *Undangan Kartu Cerita 5W1H*${dari}\n📚 ${m.title}\n\n👉 Ketuk tautan ini untuk ikut bermain:\n${joinUrl()}\n\nIsi nama dan kelas, lalu tunggu permainan dimulai. Selamat bermain! 🃏`;
  }
  return `📚 *Kartu Cerita 5W1H* — ${m.title}\n\n1️⃣ Buka ${joinUrl()}\n2️⃣ Masukkan kode: *${S.pin}*\n3️⃣ Isi nama dan kelas, lalu tunggu permainan dimulai.\n\nSelamat bermain! 🃏`;
}
const waHref = () => 'https://wa.me/?text=' + encodeURIComponent(inviteText());
const shareBtns = () => `<div class="row center"><button class="btn sm ghost" data-act="copyMsg">📋 Salin pesan</button>${isWa() ? '<button class="btn sm ghost" data-act="copyLink">🔗 Salin tautan</button>' : ''}${navigator.share ? '<button class="btn sm ghost" data-act="share">📤 Bagikan lainnya</button>' : ''}</div>`;
function renderGame() {
  if (!S.pin) { S.pick = []; view().innerHTML = gameFormHtml(); updPick(); return; }
  liveRender(true);
}
function liveRender(force) {
  if (S.tab !== 'game' || !S.pin) return;
  const st = S.st;
  const key = st ? `${st.ph}|${st.r}|${S.last ? 1 : 0}|${S.inv || ''}|${S.meta?.masuk || ''}` : 'load';
  if (force || key !== S.liveKey) { S.liveKey = key; view().innerHTML = liveHtml(); }
  updLive();
}
function liveHtml() {
  const st = S.st;
  const m = S.meta;
  if (!st || !m) return '<div class="card center"><div class="spin dark"></div><p>Menyambungkan permainan…</p></div>';
  const bar = `<div class="livebar"><span class="pill">PIN <b>${S.pin}</b></span><span class="pill">${esc(m.title)}</span><span class="pill">${m.masuk === 'wa' ? '📲 Undangan WA' : '🔢 Kode PIN'}</span>${st.ph !== 'lobby' && st.ph !== 'final' ? `<span class="pill">📖 Cerita ${st.r + 1}/${m.rounds}</span>` : ''}<span class="pill" id="onl"></span>${m.hostOn === false ? '' : ''}</div>`;
  const endBtn = st.ph !== 'final' ? '<button class="btn danger" data-act="endGame">🛑 Akhiri permainan</button>' : '';
  if (st.ph === 'lobby') {
    const box = isWa()
      ? (S.inv
        ? `<div class="card center pinbox invite"><div class="big">📲</div><h3>Undang siswa lewat WhatsApp</h3><p class="mut sm">Kirim tautan undangan ke grup kelas atau chat siswa. Siswa cukup mengetuk tautan, lalu mengisi nama dan kelas.</p>
<a class="btn wa big" id="waBtn" href="${esc(waHref())}" target="_blank" rel="noopener">💬 Kirim Undangan via WhatsApp</a>${shareBtns()}
<input class="invlink" id="invLink" readonly value="${esc(joinUrl())}" aria-label="Tautan undangan" onclick="this.select()">
<p class="mut sm">🔒 Khusus undangan: siswa yang hanya tahu PIN <b>${S.pin}</b> tidak bisa masuk tanpa tautan ini.</p></div>`
        : '<div class="card center pinbox"><div class="spin dark"></div><p>Menyiapkan tautan undangan…</p></div>')
      : `<div class="card center pinbox"><p>Buka di HP siswa:</p><b class="url">${esc(location.host)}/cerita</b><p>lalu masukkan kode</p><div class="bigpin">${S.pin.slice(0, 3)} ${S.pin.slice(3)}</div>
<a class="btn wa" id="waBtn" href="${esc(waHref())}" target="_blank" rel="noopener">💬 Kirim Kode via WhatsApp</a>${shareBtns()}</div>`;
    return `${bar}<div class="grid-live">${box}
<div class="card"><h3>👥 <span id="pc">0</span> siswa sudah masuk</h3><div id="plist" class="chips"></div>
<p class="mut sm">⏱️ Membaca: ${m.readSec ? m.readSec + ' detik' : 'sesuai durasi cerita'} · Menjawab: ${m.ansSec} detik · ${m.rounds} cerita</p></div></div>
<div class="row"><button class="btn pri big" data-act="start" id="startBtn">▶ Mulai Permainan</button><button class="btn ghost" data-act="cancel">Batalkan</button></div>`;
  }
  if (st.ph === 'read') {
    const s = st.story || {};
    return `${bar}<div class="readbar">${ringHtml('rg')}<div><b>Babak membaca</b><small>Cerita tampil serentak di semua HP siswa</small></div></div>
<article class="story-card">${illo(s, true)}<div class="sbody"><span class="kat">${katEmo(s.kat)} ${esc(katName(s.kat))}</span><h2>${esc(s.judul)}</h2>${String(s.isi || '').split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join('')}</div></article>
<div class="row"><button class="btn pri" data-act="skipRead">⏭️ Selesai membaca, tampilkan kartu</button>${endBtn}</div>`;
  }
  if (st.ph === 'cards') {
    const s = storyOf(st.r);
    return `${bar}<div class="readbar">${ringHtml('rg')}<div><b>Babak kartu pertanyaan</b><small id="donec"></small></div></div>
<div class="grid-live"><div class="card"><h3>📡 Pantau Siswa</h3><div id="mon"></div></div>
<div class="card"><h3>🃏 Kartu: ${esc(s?.judul)}</h3>${(st.cards || []).map((c, i) => `<div class="qmini" style="--c:${jen(c.j).c}"><b>${jen(c.j).emo} ${JL[c.j]}</b> ${esc(c.q)}<small>🔑 ${esc(s ? keyText(s.qs[i]) : '')}</small></div>`).join('')}<p class="mut sm">Kunci hanya tampil di layar guru. Jangan tayangkan bagian ini ke siswa.</p></div></div>
<div class="row"><button class="btn pri" data-act="closeCards">⏹️ Tutup kartu &amp; periksa jawaban</button>${endBtn}</div>`;
  }
  if (st.ph === 'review') {
    const s = storyOf(st.r);
    const last = st.r + 1 >= m.rounds;
    return `${bar}<div class="grid-live"><div class="card"><h3>✅ Hasil Cerita ${st.r + 1}: ${esc(st.judul)}</h3>${(s?.qs || []).map((q, i) => { const pct = st.n ? Math.round(((st.stats || [])[i] / st.n) * 100) : 0; return `<div class="qstat" style="--c:${jen(q.j).c}"><div><b>${jen(q.j).emo} ${JL[q.j]}</b> ${esc(q.q)}<small>🔑 ${esc(keyText(q))}${q.e ? ` · 💡 ${esc(q.e)}` : ''}</small></div><div class="pbar"><i style="width:${pct}%"></i><span>${pct}%</span></div></div>`; }).join('')}</div>
<div class="card"><h3>🏆 Papan Peringkat</h3><ol class="rank" id="lb"></ol></div></div>
<div class="row"><button class="btn pri big" data-act="next">${last ? '🏁 Lihat hasil akhir' : '▶ Cerita berikutnya'}</button>${endBtn}</div>`;
  }
  // final
  const rows = ranking();
  const pod = [rows[1], rows[0], rows[2]].map((r, i) => (r ? `<div class="pd p${[2, 1, 3][i]}"><div class="pav">${['🥈', '🥇', '🥉'][i]}</div><b>${esc(r.name)}</b><small>${esc(r.kelas)} · ${r.s} poin</small><div class="bar">${[2, 1, 3][i]}</div></div>` : '<div></div>')).join('');
  return `${bar}<h2 class="title">🏁 Permainan Selesai!</h2><div class="podium">${pod}</div>
<div class="card"><div class="row between"><h3>📊 Hasil Seluruh Pemain</h3><div class="row">${S.last ? resButtons('last') : '<span class="mut sm">Menyimpan hasil…</span>'}</div></div>${S.last ? resTable(S.last, 'last') : ''}</div>
<div class="row"><button class="btn pri" data-act="newGame">🎮 Buat permainan baru</button></div>`;
}
function updLive() {
  if (S.tab !== 'game' || !S.pin || !S.st) return;
  const st = S.st;
  const ids = Object.keys(S.pl);
  const onl = ids.filter((u) => S.pl[u].online).length;
  const o = $('#onl');
  if (o) o.textContent = `🟢 ${onl}/${ids.length} online`;
  if (st.ph === 'lobby') {
    $('#pc').textContent = ids.length;
    $('#plist').innerHTML = ids.length ? ids.map((u) => `<span class="chip${S.pl[u].online ? '' : ' off'}">${esc(S.pl[u].name)} <small>${esc(S.pl[u].kelas)}</small><button data-act="kick" data-u="${u}" aria-label="Keluarkan">✕</button></span>`).join('') : `<p class="mut">${isWa() ? 'Menunggu siswa membuka tautan undangan…' : 'Menunggu siswa memasukkan kode…'}</p>`;
    const b = $('#startBtn');
    if (b) b.disabled = !ids.length;
  }
  if (st.ph === 'read' || st.ph === 'cards') setRing('rg', st.end - now(), st.end - st.start);
  if (st.ph === 'cards') {
    const d = $('#donec');
    if (d) d.textContent = `⚡ ${st.done || 0}/${ids.length} siswa selesai menjawab`;
    const mon = $('#mon');
    if (mon) {
      const rows = ranking();
      mon.innerHTML = `<table class="tbl"><thead><tr><th>Siswa</th><th>Kartu</th><th>Skor</th></tr></thead><tbody>${rows.map((r) => {
        const a = S.ans[r.uid] || {};
        return `<tr><td><span class="dot${r.online ? ' on' : ''}"></span>${esc(r.name)} <small>${esc(r.kelas)}</small></td><td class="dots">${[0, 1, 2, 3, 4].map((i) => `<i class="${a[i] ? 'y' : ''}" style="--c:${JENIS[i].c}"></i>`).join('')}</td><td>${r.s}</td></tr>`;
      }).join('')}</tbody></table>`;
    }
  }
  if (st.ph === 'review') {
    const lb = $('#lb');
    if (lb) lb.innerHTML = ranking().slice(0, 10).map((r) => `<li><span class="rk">${medal(r.rank)}</span><span class="nm">${esc(r.name)}<small>${esc(r.kelas)}</small></span><b>${r.s}</b></li>`).join('');
  }
}

// Jam pengatur: membuka kartu saat waktu membaca habis, dan memeriksa jawaban saat waktu menjawab habis
// atau semua siswa yang online sudah menjawab 5 kartu.
setInterval(() => {
  const st = S.st;
  if (!S.pin || !st || !S.meta || S.meta.host !== S.user?.uid) return;
  if (st.ph === 'read' || st.ph === 'cards') {
    const left = Math.ceil((st.end - now()) / 1000);
    if (left !== S.lastTick) { S.lastTick = left; if (left > 0 && left <= 5) sfx('tick'); }
  }
  if (st.ph === 'read' && now() >= st.end) op(() => toCards(st.r));
  if (st.ph === 'cards') {
    const ids = Object.keys(S.pl);
    const online = ids.filter((u) => S.pl[u].online);
    const doneAll = ids.length > 0 && (online.length ? online : ids).every((u) => Object.keys(S.ans[u] || {}).length >= 5);
    // Database menerima jawaban s.d. 3 detik setelah waktu habis; tunggu itu dulu agar semua jawaban ikut diperiksa.
    if (now() >= st.end + 3200 || doneAll) op(() => grade('review'));
  }
  updLive();
}, 250);

// ================================================================ HASIL
function resButtons(id) {
  return `<button class="btn sm sec" data-act="xls" data-id="${id}">📗 Excel</button><button class="btn sm ghost" data-act="csv" data-id="${id}">📄 CSV</button><button class="btn sm ghost" data-act="print" data-id="${id}">🖨️ Cetak</button>`;
}
function resTable(d, id) {
  return `<div class="tblwrap"><table class="tbl"><thead><tr><th>#</th><th>Nama</th><th>Kelas</th><th>Benar</th><th>Salah</th><th>Nilai</th><th>Skor</th><th>Waktu</th></tr></thead><tbody>${d.players.map((p, i) => `<tr class="click" data-act="student" data-id="${id}" data-i="${i}"><td>${medal(p.rank)}</td><td><b>${esc(p.name)}</b></td><td>${esc(p.kelas)}</td><td>${p.benar}</td><td>${p.salah}</td><td><b>${p.nilai}</b></td><td>${p.skor}</td><td>${fmtSec(p.waktu)}</td></tr>`).join('')}</tbody></table></div><p class="mut sm">Klik nama siswa untuk melihat jawaban per kartu.</p>`;
}
const resById = (id) => (id === 'last' ? S.last : (S.results || []).find((r) => r.id === id) || (S.detail?.id === id ? S.detail : null));
function studentDetail(id, i) {
  const d = resById(id);
  const p = d?.players[i];
  if (!p) return;
  ov(`<div class="ehd"><h2>${esc(p.name)} <small>Kelas ${esc(p.kelas)}</small></h2><button class="icon" data-act="closeOv">✕</button></div>
<div class="stats four"><div><b>${p.benar}</b><small>benar</small></div><div><b>${p.salah}</b><small>salah</small></div><div><b>${p.nilai}</b><small>nilai</small></div><div><b>#${p.rank}</b><small>peringkat</small></div></div>
${d.stories.map((s, r) => `<h3>📖 ${esc(s.judul)}</h3>${s.cards.map((c, ci) => { const a = p.jw.find((x) => x.r === r && x.i === ci) || {}; return `<div class="rv ${a.ok ? 'ok' : 'no'}" style="--c:${jen(c.j).c}"><div class="rvt">${jen(c.j).emo} ${JL[c.j]} <span>${a.ok ? `✅ +${a.pts}` : '❌'}</span></div><p class="rq">${esc(c.q)}</p><p>Jawaban: <b>${esc(a.v || 'Tidak menjawab')}</b></p><p>🔑 ${esc(c.k)}</p></div>`; }).join('')}`).join('')}`);
}
function resultSheets(d) {
  const head = ['Peringkat', 'Nama', 'Kelas', 'Benar', 'Salah', 'Nilai', 'Skor', 'Waktu (detik)'];
  d.stories.forEach((s, r) => s.cards.forEach((c) => head.push(`Cerita ${r + 1} - ${JL[c.j]}`)));
  const rows = d.players.map((p) => [p.rank, p.name, p.kelas, p.benar, p.salah, p.nilai, p.skor, Math.round(p.waktu / 1000),
    ...d.stories.flatMap((s, r) => s.cards.map((c, i) => { const a = p.jw.find((x) => x.r === r && x.i === i); return a && a.v ? `${a.ok ? '✓' : '✗'} ${a.v}` : '✗ (kosong)'; }))]);
  const an = [['Cerita', 'Kartu', 'Pertanyaan', 'Kunci jawaban', 'Jumlah benar', 'Persentase benar', 'Pembahasan']];
  d.stories.forEach((s, r) => s.cards.forEach((c, i) => {
    const n = d.players.filter((p) => p.jw.find((x) => x.r === r && x.i === i && x.ok)).length;
    an.push([s.judul, JL[c.j], c.q, c.k, n, d.players.length ? Math.round((n / d.players.length) * 100) : 0, c.e || '']);
  }));
  const info = [['Judul permainan', d.title], ['PIN', d.pin], ['Tanggal', fmtDate(d.endedAt)], ['Jumlah pemain', d.players.length],
    ['Rata-rata nilai', d.players.length ? Math.round(d.players.reduce((n, p) => n + p.nilai, 0) / d.players.length) : 0], ['Cerita', d.stories.map((s) => s.judul).join('; ')]];
  return [{ name: 'Hasil', rows: [head, ...rows] }, { name: 'Analisis Soal', rows: an }, { name: 'Info', rows: [['Keterangan', 'Isi'], ...info] }];
}
const fileBase = (d) => `hasil-kartu-cerita-${d.pin}-${new Date(d.endedAt).toISOString().slice(0, 10)}`;
function exportXls(id) { const d = resById(id); if (d) download(fileBase(d) + '.xlsx', xlsx(resultSheets(d)), XLSX_MIME); }
function exportCsvRes(id) { const d = resById(id); if (d) download(fileBase(d) + '.csv', toCSV(resultSheets(d)[0].rows), 'text/csv;charset=utf-8'); }
function printRes(id) {
  const d = resById(id);
  if (!d) return;
  const [hasil, analisis] = resultSheets(d);
  const avg = d.players.length ? Math.round(d.players.reduce((n, p) => n + p.nilai, 0) / d.players.length) : 0;
  $('#print').innerHTML = `<h1>Laporan Hasil Permainan — Kartu Cerita 5W1H</h1>
<table class="meta"><tr><td>Judul</td><td>${esc(d.title)}</td><td>Tanggal</td><td>${esc(fmtDate(d.endedAt))}</td></tr><tr><td>PIN</td><td>${esc(d.pin)}</td><td>Jumlah pemain</td><td>${d.players.length}</td></tr><tr><td>Cerita</td><td colspan="3">${d.stories.map((s) => esc(s.judul)).join('; ')}</td></tr><tr><td>Rata-rata nilai</td><td colspan="3"><b>${avg}</b></td></tr></table>
<h2>Peringkat Siswa</h2><table><thead><tr>${hasil.rows[0].slice(0, 8).map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${hasil.rows.slice(1).map((r) => `<tr>${r.slice(0, 8).map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>
<h2>Analisis Soal</h2><table><thead><tr>${analisis.rows[0].slice(0, 6).map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${analisis.rows.slice(1).map((r) => `<tr>${r.slice(0, 6).map((v, i) => `<td>${esc(i === 5 ? v + '%' : v)}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p class="sign">Mengetahui,<br><br><br>( ................................ )<br>Guru Kelas</p>`;
  window.print();
}
async function renderHasil() {
  if (S.detail) {
    const d = S.detail;
    view().innerHTML = `<button class="btn ghost sm" data-act="resBack">← Kembali</button><div class="card"><h2>${esc(d.title)}</h2><p class="mut">PIN ${esc(d.pin)} · ${fmtDate(d.endedAt)} · ${d.players.length} pemain · ${d.stories.map((s) => esc(s.judul)).join(', ')}</p><div class="row">${resButtons(d.id)}<button class="btn sm danger" data-act="delRes" data-id="${d.id}">🗑️ Hapus</button></div>${resTable(d, d.id)}</div>`;
    return;
  }
  if (!S.results) {
    view().innerHTML = '<div class="card center"><div class="spin dark"></div><p>Memuat arsip hasil…</p></div>';
    try {
      const { FS } = fb;
      const q = FS.query(col('results'), FS.where('owner', '==', S.user.uid), FS.orderBy('endedAt', 'desc'), FS.limit(30));
      S.results = (await FS.getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (e) {
      console.error(e);
      view().innerHTML = '<div class="card center"><p>Arsip hasil belum bisa dimuat. Jika baru dipasang, indeks Firestore mungkin masih dibuat (tunggu beberapa menit).</p><button class="btn pri" data-act="tab" data-t="hasil">🔄 Coba lagi</button></div>';
      S.results = null;
      return;
    }
  }
  view().innerHTML = `<div class="card"><h2>📊 Arsip Hasil Permainan</h2><p class="mut">30 permainan terakhir. Klik untuk melihat detail, mengunduh, atau mencetak.</p></div>
${S.results.length ? S.results.map((d) => { const avg = d.players.length ? Math.round(d.players.reduce((n, p) => n + p.nilai, 0) / d.players.length) : 0; return `<div class="card rescard"><div class="click" data-act="resOpen" data-id="${d.id}"><b>${esc(d.title)}</b><small>${fmtDate(d.endedAt)} · PIN ${esc(d.pin)} · ${d.players.length} pemain · rata-rata nilai ${avg}</small><small>📖 ${d.stories.map((s) => esc(s.judul)).join(', ')}</small></div><div class="row">${resButtons(d.id)}</div></div>`; }).join('') : '<div class="card center"><p>Belum ada hasil permainan.</p></div>'}`;
}
async function delRes(id) {
  if (!confirm('Hapus arsip hasil ini?')) return;
  try { await fb.FS.deleteDoc(fb.FS.doc(fb.fs, 'results', id)); S.results = (S.results || []).filter((r) => r.id !== id); S.detail = null; render(); } catch { toast('Gagal menghapus.'); }
}

// ================================================================ PANDUAN
function helpHtml() {
  return `<div class="card help"><h2>❓ Panduan Singkat</h2>
<h3>1. Siapkan bank cerita</h3><ol><li>Buka menu <b>📚 Bank Cerita</b>. Saat pertama masuk, ${CONTOH.length} contoh cerita sudah tersedia.</li><li>Tekan <b>➕ Tambah Cerita</b>, isi judul, kategori, kelas, tingkat, durasi membaca, isi cerita, dan 5 kartu pilihan ganda (Siapa, Apa, Di mana, Mengapa, Bagaimana): pertanyaan, pilihan A–D, kunci, dan pembahasan.</li><li>Untuk banyak cerita sekaligus: <b>📄 Template CSV</b> → isi di Excel/Google Sheets → simpan sebagai CSV → <b>⬆️ Impor CSV</b>.</li></ol>
<h3>2. Mulai permainan</h3><ol><li>Menu <b>🎮 Permainan</b>: pilih kelas/kategori/tingkat, jumlah cerita, waktu membaca, dan waktu menjawab.</li><li>Pilih cerita <b>🎲 acak</b>, atau <b>✋ pilih sendiri</b>: klik kotak ☐ di kiri judul cerita (maks. 5). Nomor di samping kotak = urutan main.</li><li>Pilih cara siswa masuk: <b>📲 Undangan WhatsApp</b> (siswa mengetuk tautan undangan, hanya pemegang tautan yang bisa masuk) atau <b>🔢 Kode PIN</b> (siswa membuka <b>${esc(location.host)}/cerita</b> dan mengetik kode).</li><li>Tekan <b>Buat Permainan</b>, lalu tekan <b>💬 Kirim via WhatsApp</b> dan pilih grup kelas. Untuk mode kode, PIN juga bisa ditayangkan di proyektor.</li><li>Siswa mengisi nama dan kelas, lalu menunggu.</li><li>Setelah semua masuk, tekan <b>▶ Mulai Permainan</b>.</li></ol>
<h3>3. Selama bermain</h3><ul><li>Cerita tampil serentak. Saat waktu habis, cerita hilang dan muncul 5 kartu pertanyaan.</li><li>Pantau siapa yang sudah menjawab. Kartu otomatis ditutup saat semua siswa selesai atau waktu habis.</li><li>Bahas jawaban, lalu tekan <b>Cerita berikutnya</b>. Tombol <b>🛑 Akhiri permainan</b> bisa ditekan kapan saja.</li><li>Biarkan halaman guru tetap terbuka selama permainan. Jika tertutup, buka lagi /guru dan permainan berlanjut.</li></ul>
<h3>4. Hasil</h3><ul><li>Hasil otomatis tersimpan di menu <b>📊 Hasil</b>: nama, benar, salah, nilai (0–100), skor, waktu, dan peringkat.</li><li>Unduh <b>📗 Excel</b> atau <b>📄 CSV</b>, atau <b>🖨️ Cetak</b> laporan.</li></ul>
<h3>Skor</h3><p>Jawaban benar: ${PTS} poin + bonus kecepatan hingga ${PTS} poin. <b>Nilai</b> = jumlah benar ÷ jumlah kartu × 100.</p></div>`;
}

async function copy(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg); } catch { prompt('Salin teks ini:', text); }
}

// ================================================================ peristiwa
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) { if (e.target.id === 'ov') closeOv(); return; }
  const a = b.dataset.act;
  const id = b.dataset.id;
  const acts = {
    login, loginEmu, reload: () => location.reload(),
    logout: async () => { if (S.pin && S.st?.ph !== 'final' && !confirm('Permainan masih berjalan. Tetap keluar?')) return; stopHost(); await fb.A.signOut(fb.auth); location.reload(); },
    mute: () => { toggleMute(); b.textContent = isMuted() ? '🔇' : '🔊'; },
    tab: () => { S.tab = b.dataset.t; if (S.tab === 'hasil') { S.results = null; S.detail = null; } render(); },
    newStory: () => { S.edit = blankStory(); S.edImg = undefined; render(); },
    editStory: () => { const s = S.stories.find((x) => x.id === id); S.edit = JSON.parse(JSON.stringify(s)); S.edImg = undefined; render(); },
    delStory: () => delStory(id), viewStory: () => viewStory(id),
    closeEd: () => { if (confirm('Tutup tanpa menyimpan?')) { S.edit = null; render(); } },
    imgDel: () => { S.edImg = null; updImg(); },
    seed: () => seed().then(render), pickAll,
    exportCSV, template, importCSV: () => $('#csvIn').click(), doImport,
    closeOv, start: startGame, cancel: cancelGame, kick: () => kick(b.dataset.u), skipRead, closeCards, next, endGame,
    newGame: async () => { await dropGame(); render(); },
    copyLink: () => copy(joinUrl(), '🔗 Tautan undangan disalin.'),
    copyMsg: () => copy(inviteText(), '📋 Pesan disalin. Tempel di WhatsApp, SMS, atau grup kelas.'),
    share: () => navigator.share({ title: 'Kartu Cerita 5W1H', text: inviteText() }).catch(() => {}),
    xls: () => exportXls(id), csv: () => exportCsvRes(id), print: () => printRes(id),
    student: () => studentDetail(id, +b.dataset.i),
    resOpen: () => { S.detail = resById(id); render(); }, resBack: () => { S.detail = null; render(); }, delRes: () => delRes(id),
  };
  acts[a]?.();
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'csvIn' && t.files[0]) { readImport(t.files[0]); t.value = ''; return; }
  if (t.dataset.f) { S.filt[t.dataset.f] = t.value; updBankList(); return; }
  if (t.closest('#gForm') && t.name === 'pick') return onPick(t);
  if (t.closest('#gForm') && t.name !== 'title') updPick();
  if (t.closest('#edForm') && (t.name === 'ilu' || t.name === 'kategori')) updImg();
});
document.addEventListener('input', (e) => { if (e.target.dataset.f === 'q') { S.filt.q = e.target.value; updBankList(); } });
document.addEventListener('submit', (e) => {
  if (e.target.id === 'edForm') return saveStory(e);
  if (e.target.id === 'gForm') return createGame(e);
});

// ================================================================ mulai
(async function main() {
  if (!configured()) { $('#app').innerHTML = '<div class="card center"><div class="big">⚙️</div><h2>Firebase belum diatur</h2><p>Isi FIREBASE_CONFIG. Lihat KARTU-CERITA.md.</p></div>'; return; }
  $('#app').innerHTML = '<div class="card center"><div class="spin dark"></div><p>Memuat…</p></div>';
  try { await boot(true); } catch { $('#app').innerHTML = '<div class="card center"><div class="big">📡</div><h2>Tidak bisa tersambung</h2><p>Periksa internet lalu muat ulang.</p></div>'; return; }
  await fb.A.getRedirectResult(fb.auth).catch(() => null);
  fb.D.onValue(R('.info/connected'), (s) => { $('#net').classList.toggle('on', !s.val() && !!S.user); if (s.val() && S.pin) fb.D.set(P('meta/hostOn'), true).catch(() => {}); });
  fb.A.onAuthStateChanged(fb.auth, (u) => {
    const guru = u && u.providerData.some((p) => p.providerId === 'google.com');
    if (guru && S.user?.uid !== u.uid) afterLogin(u);
    else if (!guru) { S.user = null; $('#app').innerHTML = loginHtml(); }
  });
})();
if (EMU) window.__kg = S;
