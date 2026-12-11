# ⚔️ Go Pintar — Duel Kuis SD Multipemain & 🃏 Kartu Cerita 5W1H

**Go Pintar** adalah duel kuis cepat untuk siswa SD. **2–10 pemain per room**, 5 soal, 15 detik per soal.
Aplikasi berjalan sepenuhnya di **paket gratis Firebase Spark** (Realtime Database + Hosting + login anonim).

**Versi langsung:** <https://go-pintar.web.app> (landing) · game di <https://go-pintar.web.app/main> (proyek Firebase "Go Pintar", ID `duel-kuis-jogotrunan`, database di
`asia-southeast1`). Alamat lama `duel-kuis-jogotrunan.web.app` dialihkan otomatis (301) ke alamat baru.

- **⚔️ Cari Lawan Acak**: pemain digabung ke room publik yang masih menunggu. Duel mulai otomatis saat room
  penuh, atau 20 detik setelah ada minimal 2 pemain.
- **🏫 Buat Room (Guru/Kelas)**: host memilih batas pemain (2–10, bawaan 6), membagikan kode room, lalu
  menekan **▶ Mulai** sendiri.
- **🔑 Gabung dengan Kode**: masukkan kode 5 huruf dari guru/teman. Tautan `…/?room=KODE` juga bisa dipakai.
- Pemain yang mencoba masuk setelah duel dimulai mendapat pesan **"Duel sudah berjalan"**.
- **💬 Ajak teman via WhatsApp**: di lobi (tautan game), di ruang tunggu (tautan `…/main?room=KODE` yang
  langsung membuka room), dan di hasil akhir (bagikan peringkat & skor). Tombol membuka `https://wa.me/?text=…`
  dengan pesan yang sudah terisi.
- **🏠 Beranda** di bagian atas halaman pemain untuk kembali ke halaman depan (di ruang tunggu/duel ada konfirmasi).
- **🎵 Musik latar** yang berganti mengikuti permainan: musik ceria saat **mulai** (lobi & ruang tunggu), jingle
  "Mulai!" lalu musik cepat saat **tanding** (soal), dan fanfare juara lalu musik santai saat **selesai** (hasil akhir).
  Musik dibuat langsung oleh browser (Web Audio, tanpa file lagu, jadi tidak memakan kuota Hosting), mulai setelah
  pemain menyentuh layar, berhenti saat aplikasi ditutup/di latar belakang, dan bisa dimatikan dengan tombol
  **🎵** di pojok kanan bawah (pilihan diingat di HP).

**Game kedua: 🃏 Kartu Cerita 5W1H — Misteri Cerita** (latihan membaca pemahaman). Guru login Google di
`/guru`, membuat permainan, lalu mengundang siswa lewat **tautan WhatsApp** atau **kode PIN** 6 angka. Siswa
membaca cerita sampai waktu habis, lalu menjawab 5 kartu: Siapa, Apa, Di mana, Mengapa, Bagaimana. Ada bank cerita, impor/ekspor CSV,
unduh Excel, dan cetak laporan. Siswa juga bisa mengajak teman sekelas lewat WhatsApp dari ruang tunggu
dan membagikan hasilnya di akhir permainan. Musik latarnya ikut berganti: mulai → membaca (tenang) → kartu
(misteri) → fanfare juara di podium. Panduan lengkap (struktur database, instalasi, panduan guru dan siswa):
**[KARTU-CERITA.md](KARTU-CERITA.md)**.

## Isi folder

| File | Fungsi |
|---|---|
| `public/index.html` | Halaman landing (beranda) ±36 KB (gzip ±11 KB): perkenalan, fitur, cara main, mode, info guru, FAQ |
| `public/main.html` | Aplikasi game siap pakai di alamat `/main`: **satu file terminifikasi ±58 KB** (gzip ±22 KB, termasuk musik) |
| `public/cerita.html`, `public/guru.html` | Kartu Cerita 5W1H: halaman siswa dan panel guru (lihat `KARTU-CERITA.md`) |
| `public/manifest.webmanifest`, `public/icon.svg` | Ikon & pemasangan ke layar utama HP (±1 KB) |
| `src/index.html` | Sumber halaman landing |
| `src/app.js`, `src/style.css`, `src/main.html` | Kode sumber game yang mudah dibaca |
| `src/music.js` | Mesin musik (Web Audio) + lagu asli untuk Game 1 dan Game 2; not lagu ditulis sebagai teks dan mudah diubah |
| `src/soal.js` | Bank soal (di dalam aplikasi, tidak diunduh dari database) |
| `src/cerita/` | Kode sumber Kartu Cerita 5W1H |
| `database.rules.json` | Aturan keamanan Realtime Database (Duel Kuis + bagian `kc` untuk Kartu Cerita) |
| `firestore.rules`, `firestore.indexes.json` | Aturan dan indeks Cloud Firestore (bank cerita & arsip hasil Kartu Cerita) |
| `firebase.json` | Konfigurasi Hosting (header cache, situs, pengalihan) dan emulator |
| `build.mjs` | Membuat `public/index.html` (landing), `public/main.html` (game), `public/cerita.html` dan `public/guru.html` dari `src/` |
| `test/` | Uji rules dan uji end-to-end multipemain dengan Firebase Emulator |

## Halaman & alamat

| Alamat | Isi |
|---|---|
| `/` | Halaman landing: perkenalan Go Pintar, fitur, cara main, 3 mode, info untuk guru, FAQ. Menu atas berisi tombol **▶ Main Game 1** (Duel Kuis) dan **▶ Main Game 2** (Kartu Cerita), plus tombol **Ajak Teman via WhatsApp** |
| `/main` | Game. Tautan `/main?room=KODE` langsung membuka room tersebut |
| `/?room=KODE` | Diteruskan otomatis ke `/main?room=KODE` (tautan lama tetap jalan) |
| `/cerita` | Kartu Cerita 5W1H untuk siswa: ketik kode PIN, atau buka tautan undangan WhatsApp dari guru |
| `/guru` | Panel guru Kartu Cerita (login Google) |

Form **Gabung dengan Kode** di landing langsung membuka `/main?room=KODE`. Aplikasi yang dipasang di layar utama
HP langsung membuka `/main`.

## Pemasangan

1. Buka [console.firebase.google.com](https://console.firebase.google.com) → **Add project** (paket Spark/gratis).
2. **Build → Authentication → Get started → Sign-in method → Anonymous → Enable.**
3. **Build → Realtime Database → Create database** → lokasi **Singapore (asia-southeast1)** → mode terkunci (*locked*).
4. **Project settings → General → Your apps → Web (`</>`)** → daftarkan aplikasi → salin nilai `firebaseConfig`.
5. Buka `public/main.html`, cari blok `FIREBASE_CONFIG` di bagian atas (sengaja tidak diminifikasi), lalu isi
   `apiKey`, `authDomain`, `databaseURL`, `projectId`, dan `appId`. Isi juga blok yang sama di `src/main.html`
   jika nanti ingin build ulang.
6. Unggah rules dan aplikasinya (butuh [Node.js](https://nodejs.org) 20+):

   ```bash
   cd duel-kuis
   npm install
   npx firebase login
   npx firebase use --add          # pilih proyek Anda
   npx firebase deploy --only hosting,database
   ```

   Aplikasi tersedia di `https://NAMA-PROYEK.web.app`.

   Untuk **Kartu Cerita 5W1H**, buat juga Cloud Firestore dan aktifkan login Google, lalu
   `npx firebase deploy --only hosting,database,firestore` (langkah lengkap: `KARTU-CERITA.md` bagian 5).

   `firebase.json` di repo ini sudah diatur untuk proyek Go Pintar: situs `go-pintar` menyajikan aplikasi dan
   situs `duel-kuis-jogotrunan` hanya mengalihkan ke situs itu. Untuk proyek Anda sendiri, hapus blok situs
   kedua dan ganti `"site": "go-pintar"` dengan ID situs Hosting Anda (biasanya sama dengan ID proyek).
   (Rules juga bisa ditempel manual di **Realtime Database → Rules**.)

## Cara main

- **Siswa**: isi nama, sekolah, dan provinsi sekali saja → pilih *Cari Lawan Acak* atau *Gabung dengan Kode*.
- **Guru**: *Buat Room* → atur batas pemain → bagikan kode (tombol **📋 Salin Kode**) → tekan **▶ Mulai**
  setelah murid masuk.

**Penilaian**

- Jawaban benar: **50 + 50 × (sisa waktu ÷ 15 detik)** → 50–100 poin.
- **Bonus +20** untuk penjawab benar **tercepat** di setiap soal.
- Soal ditutup jika semua pemain *online* sudah menjawab, atau waktu 15 detik habis
  (ditambah toleransi jaringan 1,2 detik).
- Setelah tiap soal tampil kunci jawaban dan **peringkat sementara** (5 besar + posisi saya).
- Hasil akhir: **podium juara 1–3**, peringkat lengkap, dan **rekap 5 soal + kunci jawaban**.
- Skor dijumlahkan ke **Papan Peringkat** (20 besar).

**Ketahanan**

- Jika host terputus (`online: false`), pemain *online* dengan uid terkecil (urutan alfabet) otomatis menjadi
  host baru dan melanjutkan duel dari state terakhir. Hal yang sama terjadi bila host masih tersambung tetapi
  macet (misalnya HP membekukan aplikasinya) sehingga soal tidak berlanjut ±10 detik setelah jadwalnya.
- Pemain yang terputus tetap ada di papan skor dengan tanda **offline**; duel tetap berjalan.
- Di ruang tunggu, pemain yang terputus lebih dari 8 detik dikeluarkan agar slotnya bisa dipakai pemain lain.
- Banyak siswa boleh memasukkan kode bersamaan: slot dibagi secara aman (diuji 11 siswa sekaligus ke room
  berkapasitas 10 → tepat 10 masuk, sisanya mendapat pesan "Room sudah penuh").
- Jika halaman dimuat ulang di tengah duel, pemain otomatis tersambung kembali ke room yang sama.

## Batas Gratis

Paket **Spark** (gratis) memberi batas berikut:

| Layanan | Batas Spark |
|---|---|
| Realtime Database — koneksi bersamaan | **100** |
| Realtime Database — penyimpanan | **1 GB** |
| Realtime Database — unduhan | **10 GB / bulan** |
| Hosting — transfer data | **360 MB / hari** |

### Kapasitas: sekitar 90 siswa online bersamaan

Aplikasi sengaja membatasi diri pada **90 koneksi** (sisa 10 sebagai cadangan), misalnya
**9 room × 10 pemain**, atau 15 room × 6 pemain. Di lobi tampil indikator **"🟢 xx/90 pemain online"**.
Jika sudah ada 90 pemain, siswa berikutnya melihat **"Server sedang penuh, coba lagi sebentar"** dan aplikasinya
langsung memutus koneksi agar tidak memakan slot.

Cara aplikasi menjaga agar tetap di bawah batas:

| Batas | Cara menghemat |
|---|---|
| **Koneksi** | `presence/{uid}` dihapus otomatis saat putus (`onDisconnect`). Aplikasi di latar belakang > 60 detik memanggil `goOffline()` (dan `goOnline()` saat dibuka lagi). Diam di lobi > 3 menit → diputus otomatis. |
| **Unduhan** | Data room dipecah (`meta`, `state`, `players`, `board`, `result`). Jawaban (`answers`) **hanya didengar host**; pemain lain cukup membaca penghitung `state/answered`. Host menulis `board` + `result` sekaligus satu kali per soal. Bank soal ada di dalam aplikasi. Papan peringkat dibaca sekali dengan `get()` (20 besar). Tidak pernah mendengarkan root, `rooms`, atau `leaderboard` secara keseluruhan. |
| **Penyimpanan** | Room dihapus host 60 detik setelah selesai. Saat aplikasi dibuka, room milik sendiri yang tertinggal dihapus. Room berumur > 1 jam diabaikan dan boleh dihapus siapa saja. Entri `lobby/waiting` berumur > 60 detik dibersihkan. |
| **Hosting** | Game satu file `main.html` ±58 KB (±22 KB setelah gzip, musik dibuat browser tanpa file lagu) dan landing `index.html` ±36 KB (±11 KB setelah gzip), tanpa gambar besar (emoji/SVG/CSS), tanpa font eksternal. Header `Cache-Control: max-age=3600` di `firebase.json`. SDK Firebase dimuat dari CDN `gstatic.com`, jadi tidak memakan kuota Hosting. |

**Gambaran pemakaian** (diukur dengan Firebase Emulator; Firebase juga menghitung overhead SSL/protokol, jadi
angka sebenarnya sedikit lebih besar):

| Room | Unduhan per pemain (lobi + gabung + 5 soal) | Unduhan host |
|---|---|---|
| 3 pemain | ±7 KB | ±10 KB |
| 10 pemain | ±15 KB | ±20 KB |

Artinya kuota unduhan 10 GB/bulan cukup untuk ratusan ribu "pemain-duel" per bulan. Pada Hosting, 360 MB/hari
cukup untuk ±15.000–20.000 kali membuka aplikasi per hari (setelah itu browser memakai cache).

### Memantau pemakaian

- **Firebase Console → Realtime Database → tab Usage**: grafik **Connections** (koneksi bersamaan — usahakan
  tetap di bawah 100), **Storage**, dan **Downloads** (bulan berjalan).
- **Firebase Console → Hosting → tab Usage**: transfer data harian (batas 360 MB/hari).
- **Firebase Console → ⚙️ → Usage and billing**: ringkasan semua kuota paket Spark.
- Bila ingin melihat isi database, buka **Realtime Database → Data**. Room lama yang tertinggal (misalnya semua
  pemain menutup aplikasi di tengah duel dan tidak pernah membukanya lagi) aman dihapus manual dari sana.

### Butuh lebih banyak? Upgrade ke Blaze

Jika sekolah membutuhkan lebih dari ±90 siswa bermain bersamaan (misalnya lomba antarsekolah), upgrade proyek ke
paket **Blaze** (bayar sesuai pemakaian) di **⚙️ → Usage and billing → Modify plan**.

- Kuota gratis Spark tetap berlaku di Blaze; biaya hanya untuk pemakaian **di atas** kuota tersebut.
- Batas koneksi Realtime Database naik menjadi ±200.000 per database. Biaya saat tulisan ini dibuat sekitar
  US$5/GB/bulan untuk penyimpanan dan US$1/GB untuk unduhan. Cek angka terbaru di
  [firebase.google.com/pricing](https://firebase.google.com/pricing).
- **Pasang batas anggaran** (*budget alert*) di Google Cloud Billing agar tagihan tidak melonjak tanpa diketahui.
- Setelah upgrade, naikkan konstanta `LIMIT` (bawaan 90) di `src/app.js`, lalu jalankan `npm run build` dan
  deploy ulang.

## Struktur data

```
presence/{uid} = true                                  ← onDisconnect().remove()
lobby/waiting/{kode} : { h, t, m }                     ← daftar room publik yang menunggu
rooms/{kode}/meta    : host, status, maxPlayers, isPublic, createdAt, count, v, autoAt, endedAt
rooms/{kode}/state   : q, qStart, revealUntil, qids, orders, answered
rooms/{kode}/players/{uid} : name, school, prov, online      (ditulis sekali saat join)
rooms/{kode}/answers/q{n}/{uid} : c, t                 ← HANYA didengar (dan boleh dibaca) host
rooms/{kode}/board   : { uid: skor }                   ← ditulis host 1× per soal
rooms/{kode}/result/q{n} : { uid: { ok, pts, c, f } }  ← ditulis host saat reveal
leaderboard/{uid}    : name, school, prov, points, games, wins, room, t
```

Tambahan dari rancangan awal: `meta/count` (jumlah pemain, untuk mencegah room kelebihan pemain saat banyak yang
bergabung bersamaan), `meta/v` (versi bank soal), `meta/autoAt` (waktu mulai otomatis room publik),
`meta/endedAt`, serta `c` (pilihan) dan `f` (tercepat) di `result`. `t` pada jawaban berisi milidetik sejak soal
dimulai, diukur dengan jam yang disinkronkan ke server.

## Aturan keamanan (`database.rules.json`)

- `presence/$uid`: hanya pemiliknya.
- `rooms/$kode/players/$uid`: hanya pemiliknya dan hanya jika belum ada (`!data.exists()`), saat room masih
  *waiting*, dan bersamaan dengan `meta/count + 1` (tidak bisa melebihi `maxPlayers`). Pengecualian yang
  diperlukan: field `online` boleh diubah pemiliknya (tanda offline); di ruang tunggu pemain boleh keluar dan host
  boleh mengeluarkan pemain yang terputus (dengan `count − 1`).
- `rooms/$kode/answers/q{n}/$uid`: hanya pemiliknya, hanya sekali (`!data.exists()`), hanya untuk soal yang sedang
  aktif, sebelum reveal, maksimal 17 detik setelah soal dimulai. `t` tidak boleh mengaku lebih cepat > 4 detik
  dari jam server. Node `answers` hanya boleh dibaca host.
- `rooms/$kode/state`, `board`, `result`: hanya host
  (`auth.uid === root.child('rooms/'+$kode+'/meta/host').val()`).
- `meta/host` boleh diambil alih pemain *online* hanya jika host lama offline atau macet.
- Validasi: nama 1–20 karakter, `maxPlayers` 2–10, field asing ditolak.
- `leaderboard/$uid`: baca publik, tulis hanya oleh pemiliknya, `.indexOn: ["points"]`. Tambahan poin harus sama
  persis dengan skor di `board` room yang sudah selesai, dan satu room hanya bisa dicatat sekali.
- Room boleh dihapus host kapan saja; orang lain hanya jika room > 1 jam, sudah selesai > 60 detik, atau
  ditinggalkan (host offline dan tidak ada kemajuan ≥ 60 detik).

## Mengubah soal

Edit `src/soal.js`. Format: `['kategori', 'pertanyaan', ['A', 'B', 'C', 'D'], indeksJawabanBenar]`.
Karena room menyimpan nomor urut soal, **tambahkan soal di akhir daftar saja** dan naikkan `BANK_V`.
Setelah itu jalankan `npm run build` dan deploy ulang.

## Pengembangan & pengujian

```bash
npm install
npm run build                 # src/ → public/index.html (landing, maks 40 KB), public/main.html (game, maks 80 KB),
                              #        public/cerita.html + public/guru.html (Kartu Cerita)

# Uji lokal dengan Firebase Emulator (tanpa menyentuh proyek asli)
npm run emulators             # terminal 1
npm run serve                 # terminal 2 → buka http://127.0.0.1:5055/main?emu=1 di beberapa jendela

npm run test:rules            # uji database.rules.json
npm i -D playwright && npx playwright install chromium
npm run test:e2e              # halaman landing + 12 skenario multipemain dengan beberapa browser sekaligus
npm run test:kc-rules         # aturan keamanan Kartu Cerita (Realtime Database + Firestore)
npm run test:kc               # Kartu Cerita: 1 guru + beberapa HP siswa (lihat KARTU-CERITA.md)
```

Skenario E2E yang diuji: room kelas 3 pemain (skor, bonus tercepat, peringkat sementara, hasil akhir, papan
peringkat), penolakan "Duel sudah berjalan", host terputus di tengah duel, Cari Lawan Acak dengan mulai otomatis
20 detik, penggabungan dua room publik yang dibuat bersamaan, room penuh langsung mulai, pembersihan
`lobby/waiting` basi, "Server sedang penuh", diam di lobi 3 menit, latar belakang 60 detik, penghapusan room
60 detik setelah selesai, dan pembersihan room yang tertinggal saat aplikasi dibuka.
