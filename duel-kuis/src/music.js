// Musik latar Go Pintar — dibuat langsung dengan Web Audio (tanpa file audio, jadi tidak menambah unduhan
// maupun kuota hosting). Semua lagu adalah komposisi asli sederhana bergaya game.
//
//   play(nama)          → putar musik latar berulang (berganti dengan crossfade)
//   sting(nama, lanjut) → jingle sekali main, lalu lanjut ke musik latar `lanjut`
//   setOn(bool)         → nyalakan / matikan musik
//   unlock()            → panggil saat pemain menyentuh layar (browser baru mengizinkan suara setelah itu)
//
// Notasi lagu: tiap bagian (instrumen) berisi satu baris per birama. Token: "C5" not, "C4+E4+G4" akor,
// "-" menyambung not sebelumnya, "." diam, "x"/"o" pukulan drum keras/lembut. Jumlah token per baris
// menentukan ketukan (8 = seperdelapan, 16 = seperenambelas). `x` = transposisi (semitone); bass dinaikkan
// satu oktaf agar tetap terdengar di speaker HP yang tidak bisa memutar nada sangat rendah.

const SONGS = {
  // Lobi & ruang tunggu: ceria dan santai (C mayor).
  mulai: {
    bpm: 112, bars: 8, parts: [
      { i: 'lead', v: 0.070, n: ['C5 E5 G5 E5 A5 G5 E5 -', 'C5 E5 A5 G5 E5 - C5 -', 'F5 A5 C6 A5 G5 F5 E5 -', 'D5 - G5 - B4 - D5 -',
        'E5 G5 C6 - B5 C6 G5 -', 'A5 G5 E5 - C5 D5 E5 -', 'F5 - A5 - G5 - F5 -', 'D5 E5 F5 D5 G5 - - .'] },
      { i: 'bass', v: 0.075, x: 12, n: ['C3 . G2 . C3 . G2 .', 'A2 . E2 . A2 . E2 .', 'F2 . C3 . F2 . C3 .', 'G2 . D3 . G2 . B2 .'] },
      { i: 'pad', v: 0.022, n: ['C4+E4+G4 - - - - - - -', 'A3+C4+E4 - - - - - - -', 'F3+A3+C4 - - - - - - -', 'G3+B3+D4 - - - - - - -'] },
      { i: 'kick', v: 0.28, n: ['x . . . x . . .'] },
      { i: 'snare', v: 0.1, n: ['. . x . . . x .'] },
      { i: 'hat', v: 0.058, n: ['. x . x . x . x'] },
    ],
  },
  // Game 1 saat duel: cepat dan bersemangat (A minor).
  tanding: {
    bpm: 140, bars: 8, parts: [
      { i: 'lead', v: 0.063, n: ['A4 C5 E5 A5 G5 E5 C5 E5', 'F4 A4 C5 F5 E5 C5 A4 C5', 'G4 C5 E5 G5 F5 E5 D5 E5', 'D5 - B4 - G4 - B4 D5',
        'E5 - E5 A5 G5 - E5 -', 'F5 - F5 A5 G5 F5 E5 -', 'E5 - G5 - C6 - B5 -', 'B5 A5 G5 F5 E5 D5 B4 -'] },
      { i: 'bass', v: 0.075, x: 12, n: ['A2 A2 A3 A2 A2 A2 A3 A2', 'F2 F2 F3 F2 F2 F2 F3 F2', 'C3 C3 C4 C3 C3 C3 C4 C3', 'G2 G2 G3 G2 G2 G2 G3 G2'] },
      { i: 'kick', v: 0.30, n: ['x . . . x . . . x . . . x . . .'] },
      { i: 'snare', v: 0.12, n: ['. . . . x . . . . . . . x . . .'] },
      { i: 'hat', v: 0.058, n: ['. . x . . . x . . . x . . . x o'] },
    ],
  },
  // Game 2 saat membaca cerita: tenang agar siswa bisa fokus (F mayor, tanpa drum).
  baca: {
    bpm: 72, bars: 4, parts: [
      { i: 'pad', v: 0.035, n: ['F3+A3+C4+E4 - - - - - - -', 'D3+F3+A3+C4 - - - - - - -', 'Bb2+D3+F3+A3 - - - - - - -', 'C3+E3+G3+D4 - - - - - - -'] },
      { i: 'bell', v: 0.105, n: ['C5 . . . A4 . . .', 'D5 . . . F4 . A4 .', 'F5 . . . D5 . . .', 'E5 . . . G4 . C5 .'] },
      { i: 'bass', v: 0.04, x: 12, n: ['F2 - - - - - - -', 'D2 - - - - - - -', 'Bb2 - - - - - - -', 'C3 - - - - - - -'] },
    ],
  },
  // Game 2 saat membuka 5 kartu: misterius dan menegangkan (D minor).
  misteri: {
    bpm: 118, bars: 8, parts: [
      { i: 'pluck', v: 0.128, n: ['D4 F4 A4 D5 A4 F4 D4 F4', 'D4 F4 Bb4 D5 Bb4 F4 D4 F4', 'D4 G4 Bb4 D5 Bb4 G4 D4 G4', 'C#4 E4 A4 C#5 A4 E4 C#4 E4'] },
      { i: 'lead', v: 0.049, n: ['. . . . . . . .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .',
        'A5 - - - F5 - - -', 'G5 - F5 - D5 - - -', 'Bb5 - A5 - G5 - - -', 'A5 - G5 - E5 - C#5 -'] },
      { i: 'bass', v: 0.075, x: 12, n: ['D3 . D2 . D3 . C3 .', 'Bb2 . Bb1 . Bb2 . A2 .', 'G2 . G3 . G2 . F2 .', 'A2 . A1 . A2 . C#3 .'] },
      { i: 'kick', v: 0.25, n: ['x . . . . . . . . . x . . . . .'] },
      { i: 'snare', v: 0.09, n: ['. . . . . . . . x . . . . . . .'] },
      { i: 'hat', v: 0.046, n: ['x . o . x . o . x . o . x . o .'] },
    ],
  },
  // Hasil akhir: merayakan dengan santai (G mayor).
  selesai: {
    bpm: 100, bars: 4, parts: [
      { i: 'bell', v: 0.112, n: ['B4 D5 G5 - D5 B4 D5 -', 'B4 E5 G5 - E5 B4 G4 -', 'C5 E5 G5 - A5 G5 E5 -', 'D5 F#5 A5 - F#5 E5 D5 -'] },
      { i: 'bass', v: 0.075, x: 12, n: ['G2 . D3 . G2 . D3 .', 'E2 . B2 . E2 . B2 .', 'C3 . G2 . C3 . G2 .', 'D3 . A2 . D3 . F#2 .'] },
      { i: 'pad', v: 0.022, n: ['G3+B3+D4 - - - - - - -', 'E3+G3+B3 - - - - - - -', 'C4+E4+G4 - - - - - - -', 'D4+F#4+A4 - - - - - - -'] },
      { i: 'kick', v: 0.22, n: ['x . . . x . . .'] },
      { i: 'snare', v: 0.07, n: ['. . x . . . x .'] },
      { i: 'hat', v: 0.052, n: ['. x . x . x . x'] },
    ],
  },
  // Jingle "Mulai!" saat duel dimulai.
  go: {
    bpm: 150, bars: 1, parts: [
      { i: 'lead', v: 0.098, n: ['C5 E5 G5 C6 - - - - - - . . . . . .'] },
      { i: 'pad', v: 0.05, n: ['. . . C4+E4+G4+C5 - - - - - - - . . . . .'] },
      { i: 'kick', v: 0.33, n: ['. . . x . . . . . . . . . . . .'] },
      { i: 'snare', v: 0.16, n: ['. . . x . . . . . . . . . . . .'] },
    ],
  },
  // Fanfare "Selesai!" saat hasil akhir muncul.
  menang: {
    bpm: 120, bars: 2, parts: [
      { i: 'lead', v: 0.098, n: ['G4 . G4 . G4 . C5 - - - E5 - G5 - - -', 'C6 - - - - - - - - - . . . . . .'] },
      { i: 'pad', v: 0.05, n: ['. . . . . . C4+E4+G4 - - - - - G3+B3+D4 - - -', 'C4+E4+G4+C5 - - - - - - - - - . . . . . .'] },
      { i: 'bass', v: 0.075, x: 12, n: ['. . . . . . C3 - - - - - G2 - - -', 'C3 - - - - - - - . . . . . . . .'] },
      { i: 'kick', v: 0.33, n: ['. . . . . . x . . . . . x . . .', 'x . . . . . . . . . . . . . . .'] },
      { i: 'snare', v: 0.14, n: ['. . . . . . . . . . . . . . . .', 'x . . . . . . . . . . . . . . .'] },
    ],
  },
};

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function hz(n) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(n);
  if (!m) throw new Error('Not tidak dikenal: ' + n);
  const midi = 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

// Lagu → daftar peristiwa { t (detik sejak awal), d (lama), i (instrumen), v (volume), f (frekuensi) }.
function compile(song) {
  const bar = 240 / song.bpm;
  const ev = [];
  for (const p of song.parts) {
    let last = null;
    for (let b = 0; b < song.bars; b++) {
      const tk = p.n[b % p.n.length].trim().split(/\s+/);
      const st = bar / tk.length;
      tk.forEach((t, k) => {
        if (t === '-') { if (last) last.d += st; return; }
        last = null;
        if (t === '.') return;
        const drum = t === 'x' || t === 'o';
        const e = { t: b * bar + k * st, d: st, i: p.i, v: p.v * (t === 'o' ? 0.5 : 1), f: drum ? [] : t.split('+').map((q) => hz(q) * 2 ** ((p.x || 0) / 12)) };
        ev.push(e);
        if (!drum) last = e;
      });
    }
  }
  ev.sort((a, b) => a.t - b.t);
  return { ev, dur: song.bars * bar };
}
const cache = {};
const song = (n) => (cache[n] ||= compile(SONGS[n]));

// ---------- instrumen sintetis ----------
let noiseBuf = null;
function noise(ac) {
  if (!noiseBuf || noiseBuf.sampleRate !== ac.sampleRate) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}
const TYPE = { lead: 'square', bass: 'sawtooth', pluck: 'triangle', bell: 'sine', pad: 'triangle' };
function voice(ac, out, e, t) {
  const g = ac.createGain();
  g.connect(out);
  if (e.i === 'kick') {
    const o = ac.createOscillator();
    o.frequency.setValueAtTime(210, t);
    o.frequency.exponentialRampToValueAtTime(60, t + 0.09);
    g.gain.setValueAtTime(e.v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g); o.start(t); o.stop(t + 0.22);
    return;
  }
  if (e.i === 'snare' || e.i === 'hat') {
    const s = ac.createBufferSource();
    s.buffer = noise(ac);
    const f = ac.createBiquadFilter();
    f.type = e.i === 'hat' ? 'highpass' : 'bandpass';
    f.frequency.value = e.i === 'hat' ? 7000 : 1800;
    const len = e.i === 'hat' ? 0.05 : 0.16;
    g.gain.setValueAtTime(e.v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g);
    s.start(t, Math.random() * 0.5); s.stop(t + len + 0.05);
    return;
  }
  let dest = g;
  if (e.i === 'lead' || e.i === 'bass') { // gelombang kotak/gergaji yang dilunakkan
    const f = ac.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = e.i === 'lead' ? 3200 : 1100;
    f.connect(g); dest = f;
  }
  const d = e.d;
  let end;
  if (e.i === 'pluck' || e.i === 'bell') {
    end = t + Math.min(e.i === 'bell' ? 1.6 : 0.5, Math.max(d * 1.6, 0.25));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(e.v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
  } else if (e.i === 'pad') {
    end = t + d + 0.45;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(e.v, t + Math.min(0.3, d / 2));
    g.gain.setValueAtTime(e.v, t + d);
    g.gain.linearRampToValueAtTime(0.0001, end);
  } else { // lead, bass
    const off = t + Math.max(0.04, d * 0.88);
    end = off + 0.06;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(e.v, t + 0.01);
    g.gain.setTargetAtTime(e.v * 0.65, t + 0.02, 0.08);
    g.gain.setValueAtTime(e.v * 0.65, off);
    g.gain.linearRampToValueAtTime(0.0001, end);
  }
  for (const fr of e.f) {
    const tones = e.i === 'pad' ? [-5, 5] : [0]; // pad: dua nada sedikit dibedakan agar terdengar lembut
    for (const c of tones) {
      const o = ac.createOscillator();
      o.type = TYPE[e.i] || 'sine';
      o.frequency.value = fr;
      o.detune.value = c;
      o.connect(dest); o.start(t); o.stop(end + 0.05);
    }
  }
}

// ---------- pemutar ----------
const MASTER = 1.1; // volume keseluruhan (puncak ±0,4 → tidak pecah)
let ac = null;
let master = null;
let on = true;
let ready = false; // sudah ada sentuhan pemain
let want = null;   // musik latar yang diminta
let cur = null;    // { name, ev, dur, g, start, idx }
let timer = 0;

function ensure() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain();
      master.gain.value = MASTER;
      master.connect(ac.destination);
      timer = setInterval(pump, 60);
    } catch { ac = null; return false; }
  }
  if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {});
  return true;
}
function startLoop(name, at) {
  const s = song(name);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(1, at + 0.6);
  g.connect(master);
  cur = { name, ev: s.ev, dur: s.dur, g, start: at, idx: 0 };
}
function fadeOut(c) {
  if (!c || !ac) return;
  const t = ac.currentTime;
  c.g.gain.cancelScheduledValues(t);
  c.g.gain.setValueAtTime(Math.max(0.0001, c.g.gain.value), t);
  c.g.gain.linearRampToValueAtTime(0.0001, t + 0.35);
  setTimeout(() => c.g.disconnect(), 2000);
}
// Menjadwalkan not 0,3 detik ke depan (cara yang stabil walau setInterval kadang terlambat).
function pump() {
  if (!cur || !ac || !cur.ev.length) return;
  const now = ac.currentTime;
  for (let n = 0; n < 300; n++) {
    if (cur.idx >= cur.ev.length) { cur.idx = 0; cur.start += cur.dur; }
    const e = cur.ev[cur.idx];
    const t = cur.start + e.t;
    if (t > now + 0.3) break;
    if (t >= now - 0.02) voice(ac, cur.g, e, t);
    cur.idx++;
  }
}
function sync() {
  if (!on || !ready || !ensure()) return;
  if (cur && cur.name === want) return;
  fadeOut(cur);
  cur = null;
  if (want) startLoop(want, ac.currentTime + 0.05);
}

export function play(name) { want = name || null; sync(); }
export function sting(name, then) {
  if (then !== undefined) want = then;
  if (!on || !ready || !ensure()) return;
  const s = song(name);
  const t = ac.currentTime + 0.05;
  fadeOut(cur);
  cur = null;
  const g = ac.createGain();
  g.connect(master);
  for (const e of s.ev) voice(ac, g, e, t + e.t);
  setTimeout(() => g.disconnect(), (s.dur + 2.5) * 1000);
  if (want) startLoop(want, t + s.dur);
}
export function setOn(v) {
  on = !!v;
  if (!on) { fadeOut(cur); cur = null; } else sync();
}
export const isOn = () => on;
export function unlock() {
  if (ready && ac && ac.state === 'running') return;
  ready = true;
  if (on) { ensure(); sync(); }
}
export const state = () => ({ on, ready, want, cur: cur ? cur.name : null, ctx: ac ? ac.state : 'none' });

// Hemat baterai: musik berhenti saat aplikasi di latar belakang, lanjut saat dibuka lagi.
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  if (document.hidden) ac.suspend().catch(() => {});
  else if (on && ready) ac.resume().catch(() => {});
});

// Untuk pratinjau/pengujian: render lagu ke AudioBuffer tanpa memutarnya.
export function renderSong(name, secs, rate = 22050, then) {
  const oc = new OfflineAudioContext(1, Math.ceil(secs * rate), rate);
  const m = oc.createGain();
  m.gain.value = MASTER;
  m.connect(oc.destination);
  const s = song(name);
  let off = 0;
  if (then) { for (const e of s.ev) voice(oc, m, e, e.t); off = s.dur; }
  const loop = then ? song(then) : s;
  for (let base = off; base < secs; base += loop.dur) {
    for (const e of loop.ev) if (base + e.t < secs) voice(oc, m, e, base + e.t);
    if (!then && base + loop.dur >= secs) break;
  }
  return oc.startRendering();
}
