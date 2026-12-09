// Kode bersama halaman siswa (/cerita) dan panel guru (/guru) — Kartu Cerita 5W1H.
const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/firebase-';
export const QS = new URLSearchParams(location.search);
export const EMU = QS.has('emu'); // ?emu=1 → Firebase Emulator (uji lokal)
export const LIMIT = 90; // batas koneksi bersama Go Pintar (paket Spark: 100 koneksi)
export const PTS = 100; // poin dasar jawaban benar (+ bonus kecepatan s.d. 100)

// [nama, emoji, warna]
export const KAT = [null,
  ['Kehidupan sehari-hari', '🏠', '#f97316'],
  ['Lingkungan sekolah', '🏫', '#0ea5e9'],
  ['Persahabatan', '🤝', '#ec4899'],
  ['Lingkungan alam', '🌳', '#16a34a'],
  ['Budaya Nusantara', '🎎', '#ca8a04'],
  ['Sejarah dan pahlawan', '🇮🇩', '#dc2626'],
  ['Hewan dan tumbuhan', '🦋', '#65a30d'],
  ['Cerita rakyat', '📜', '#9333ea'],
  ['Kejujuran dan karakter', '💎', '#0d9488'],
  ['Petualangan', '🧭', '#4f46e5'],
];
export const katName = (k) => (KAT[k] || KAT[1])[0];
export const katEmo = (k) => (KAT[k] || KAT[1])[1];
export const katColor = (k) => (KAT[k] || KAT[1])[2];

export const JENIS = [
  { id: 'siapa', label: 'SIAPA', en: 'Who', emo: '🧑', c: '#ef4444', hint: 'tokoh dalam cerita' },
  { id: 'apa', label: 'APA', en: 'What', emo: '📦', c: '#f59e0b', hint: 'peristiwa atau benda' },
  { id: 'dimana', label: 'DI MANA', en: 'Where', emo: '📍', c: '#10b981', hint: 'tempat kejadian' },
  { id: 'mengapa', label: 'MENGAPA', en: 'Why', emo: '🤔', c: '#3b82f6', hint: 'alasan atau penyebab' },
  { id: 'bagaimana', label: 'BAGAIMANA', en: 'How', emo: '🛠️', c: '#a855f7', hint: 'proses, cara, atau keadaan' },
];
export const TINGKAT = { mudah: 'Mudah', sedang: 'Sedang', sulit: 'Sulit' };

export const $ = (s) => document.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const timeout = (p, ms = 12000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
export function load(k) { try { return JSON.parse(localStorage.getItem('kc_' + k)); } catch { return null; } }
export function save(k, v) { try { localStorage.setItem('kc_' + k, JSON.stringify(v)); } catch {} }
export const medal = (n) => ['🥇', '🥈', '🥉'][n - 1] || n;
export const fmtSec = (ms) => { const s = Math.round((ms || 0) / 1000); return s >= 60 ? `${Math.floor(s / 60)} mnt ${s % 60} dtk` : `${s} dtk`; };

// Kunci unik nama+kelas dalam satu permainan (harus sama dengan aturan database: huruf kecil, tanpa spasi/titik).
export const nameKey = (name, kelas) => (name + '|' + kelas).toLowerCase().replace(/[ .]/g, '');
export const cleanName = (s) => String(s || '').replace(/\s+/g, ' ').trim();
export const NAME_RE = /^[A-Za-z0-9 .'-]{1,24}$/;
export const KELAS_RE = /^[A-Za-z0-9 -]{1,10}$/;

// ---------- Firebase ----------
export const fb = { A: null, D: null, FS: null, app: null, auth: null, db: null, fs: null, off: 0 };
export const configured = () => { const c = window.FIREBASE_CONFIG || {}; return !!c.apiKey && !/^ISI/.test(c.apiKey) && !!c.databaseURL; };
export const now = () => Date.now() + fb.off;

export async function boot(withFirestore) {
  const [app, A, D, FS] = await Promise.all([
    import(SDK + 'app.js'), import(SDK + 'auth.js'), import(SDK + 'database.js'),
    withFirestore ? import(SDK + 'firestore.js') : null,
  ]);
  Object.assign(fb, { A, D, FS });
  fb.app = app.initializeApp(window.FIREBASE_CONFIG);
  fb.auth = A.getAuth(fb.app);
  fb.db = D.getDatabase(fb.app);
  if (FS) fb.fs = FS.getFirestore(fb.app);
  if (EMU) {
    A.connectAuthEmulator(fb.auth, `http://${location.hostname}:9099`, { disableWarnings: true });
    D.connectDatabaseEmulator(fb.db, location.hostname, 9000);
    if (FS) FS.connectFirestoreEmulator(fb.fs, location.hostname, 8080);
  }
  D.onValue(D.ref(fb.db, '.info/serverTimeOffset'), (s) => { fb.off = s.val() || 0; });
  await fb.auth.authStateReady();
  return fb;
}
export const R = (p) => fb.D.ref(fb.db, p);

// ---------- Suara (dibuat dengan Web Audio, tanpa file) ----------
let ac = null;
let muted = load('mute') === true;
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; save('mute', muted); if (!muted) sfx('flip'); return muted; }
function tone(f, d, type = 'sine', v = 0.14, when = 0) {
  const t = ac.currentTime + when;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + d + 0.03);
}
export function unlockAudio() {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch { ac = null; }
}
const SOUNDS = {
  start: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.14, i * 0.09)),
  phase: () => [784, 659, 988].forEach((f, i) => tone(f, 0.18, 'triangle', 0.13, i * 0.1)),
  tick: () => tone(880, 0.06, 'square', 0.04),
  flip: () => tone(620, 0.08, 'triangle', 0.08),
  send: () => { tone(740, 0.08, 'sine', 0.1); tone(988, 0.12, 'sine', 0.1, 0.07); },
  good: () => [784, 988, 1319].forEach((f, i) => tone(f, 0.18, 'triangle', 0.13, i * 0.08)),
  bad: () => tone(196, 0.3, 'sawtooth', 0.05),
  end: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, i * 0.12)),
  join: () => { tone(660, 0.08, 'sine', 0.08); tone(880, 0.1, 'sine', 0.08, 0.06); },
};
export function sfx(kind) {
  if (muted) return;
  unlockAudio();
  if (ac) try { SOUNDS[kind]?.(); } catch {}
}

// ---------- Efek perayaan ----------
export function confetti(n = 150) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  c.className = 'confetti';
  document.body.append(c);
  const x = c.getContext('2d');
  const W = (c.width = innerWidth);
  const H = (c.height = innerHeight);
  const cols = ['#ffc83d', '#ef4444', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#14b8a6'];
  const ps = Array.from({ length: n }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.4, y: H * 0.3, vx: (Math.random() - 0.5) * 13, vy: -Math.random() * 13 - 4,
    s: Math.random() * 7 + 5, c: cols[(Math.random() * cols.length) | 0], r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35,
  }));
  const t0 = performance.now();
  (function frame(t) {
    x.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.vy += 0.33; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore();
    }
    if (t - t0 < 2800) requestAnimationFrame(frame); else c.remove();
  })(t0);
}

// ---------- Hitung mundur berbentuk cincin ----------
const RR = 26;
const CC = 2 * Math.PI * RR;
export const ringHtml = (id) => `<div class="ring" id="${id}"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="${RR}" class="bg"/><circle cx="30" cy="30" r="${RR}" class="fg" stroke-dasharray="${CC.toFixed(1)}"/></svg><b></b></div>`;
export function setRing(id, leftMs, totalMs) {
  const el = document.getElementById(id);
  if (!el) return;
  const left = Math.max(0, leftMs);
  const f = totalMs > 0 ? Math.min(1, left / totalMs) : 0;
  el.querySelector('.fg').style.strokeDashoffset = (CC * (1 - f)).toFixed(1);
  const s = Math.ceil(left / 1000);
  const b = el.querySelector('b');
  if (b.textContent !== String(s)) b.textContent = s;
  el.classList.toggle('low', s <= 5);
}

// ---------- Ilustrasi cerita ----------
export function illo(story, big) {
  const c = katColor(story.kat ?? story.kategori);
  const bg = `background:linear-gradient(135deg,${c},${c}bb 60%,#ffffff55)`;
  if (story.img) return `<div class="illo${big ? ' big' : ''}" style="${bg}"><img src="${esc(story.img)}" alt=""></div>`;
  const emo = [...(story.ilu || katEmo(story.kat ?? story.kategori))].join('');
  return `<div class="illo${big ? ' big' : ''}" style="${bg}"><span>${esc(emo)}</span></div>`;
}

let toastT;
export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), 3200);
}
export function busy(msg) {
  const b = $('#busy');
  if (msg) { b.innerHTML = `<div class="spin"></div><p>${esc(msg)}</p>`; b.classList.add('on'); } else b.classList.remove('on');
}
