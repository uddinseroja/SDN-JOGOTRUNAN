# 🃏 Kartu Cerita 5W1H — Misteri Cerita

Game kedua di **Go Pintar**: latihan membaca pemahaman untuk siswa SD. Guru membuat permainan lalu mengundang
siswa dengan salah satu dari **dua cara masuk**: **📲 undangan WhatsApp** (siswa mengetuk tautan) atau
**🔢 kode PIN** 6 angka (siswa mengetik kode). Cerita tampil serentak di HP semua siswa dengan hitung mundur. Saat waktu habis, cerita hilang
dan muncul **5 kartu misteri**: **SIAPA, APA, DI MANA, MENGAPA, BAGAIMANA**. Siswa membuka kartu satu per satu dan
menjawab. Skor dihitung dari ketepatan dan kecepatan, lalu tampil podium, nilai, dan pembahasan.

| Alamat | Untuk | Isi |
|---|---|---|
| `/cerita` | Siswa | Mode kode: ketik PIN + nama + kelas. Mode undangan: tautan `/cerita?pin=123456&u=KODE` dari WhatsApp, cukup isi nama + kelas |
| `/guru` | Guru | Login Google → buat permainan, bank cerita, pantau siswa, arsip hasil, unduh Excel/CSV, cetak laporan |
| `/` | Semua | Halaman landing Go Pintar (Duel Kuis + Kartu Cerita) |

Versi langsung: <https://go-pintar.web.app/cerita> dan <https://go-pintar.web.app/guru>.

---

## Daftar isi

1. [Fitur](#1-fitur)
2. [Isi folder](#2-isi-folder)
3. [Struktur database Firebase](#3-struktur-database-firebase)
4. [Keamanan](#4-keamanan)
5. [Panduan instalasi](#5-panduan-instalasi)
6. [Panduan guru langkah demi langkah](#6-panduan-guru-langkah-demi-langkah)
7. [Panduan siswa langkah demi langkah](#7-panduan-siswa-langkah-demi-langkah)
8. [Skor, nilai, dan peringkat](#8-skor-nilai-dan-peringkat)
9. [Format CSV bank cerita](#9-format-csv-bank-cerita)
10. [Batas paket gratis](#10-batas-paket-gratis)
11. [Pengembangan & pengujian](#11-pengembangan--pengujian)

---

## 1. Fitur

**Alur permainan**

1. Guru membuat permainan → sistem membuat **PIN unik 6 angka** dan guru memilih **cara siswa masuk**:

   | Cara masuk | Guru | Siswa | Siapa yang bisa masuk |
   |---|---|---|---|
   | **📲 Undangan WhatsApp** | Tekan **💬 Kirim Undangan via WhatsApp** → pilih grup kelas atau chat siswa (atau **Salin pesan/tautan**) | Mengetuk tautan undangan → layar "Kamu Diundang!" → isi nama dan kelas | Hanya pemegang tautan. Tautan berisi kode rahasia; siswa yang hanya tahu PIN ditolak |
   | **🔢 Kode PIN** | Tayangkan PIN besar di proyektor, atau tekan **💬 Kirim Kode via WhatsApp** | Membuka `/cerita` → ketik PIN, nama, dan kelas | Siapa saja yang tahu PIN |

2. Guru melihat daftar siswa yang masuk secara langsung dan bisa mengeluarkan siswa yang salah masuk.
3. **Babak membaca**: kartu cerita (judul, ilustrasi, isi) tampil serentak di semua HP. Hitung mundur 30, 45,
   60, 90, atau 120 detik (atau mengikuti durasi tiap cerita). Pertanyaan belum dikirim ke HP siswa selama membaca.
4. **Cerita menghilang** (animasi), lalu muncul **5 kartu**: SIAPA, APA, DI MANA, MENGAPA, BAGAIMANA. Kartu
   dibuka satu per satu dengan animasi balik kartu.
5. Semua jawaban berupa **pilihan ganda A–D** (urutan pilihan diacak di setiap permainan), dikirim **sekali**
   dan tidak bisa diubah.
6. Kartu ditutup otomatis saat semua siswa yang online selesai, atau saat waktu menjawab habis (60–180 detik
   untuk 5 kartu, diatur guru). Guru juga bisa menutupnya lebih awal.
7. **Hasil per cerita**: jumlah benar, poin, peringkat sementara, kunci jawaban, dan pembahasan. Ada efek
   perayaan untuk jawaban benar.
8. Setelah cerita terakhir: **podium 1-2-3**, peringkat lengkap, benar/salah, nilai, waktu, dan pembahasan semua
   cerita. Satu permainan bisa berisi 1–5 cerita.

**Panel guru (`/guru`)**

- 🎮 **Permainan**: judul, filter kelas/kategori/tingkat kesulitan, jumlah cerita (1–5), waktu membaca, waktu
  menjawab, pilih cerita **acak** atau **manual**. Layar PIN besar untuk proyektor, tombol salin tautan,
  pantauan siswa (siapa yang online dan kartu mana yang sudah dijawab), statistik persentase benar per kartu,
  papan peringkat, tombol **Akhiri permainan** kapan saja.
- 📚 **Bank Cerita**: tambah, edit, hapus, lihat. Isian: ID, judul, kategori (10 kategori), kelas 1–6, tingkat
  (mudah/sedang/sulit), durasi membaca, ilustrasi (emoji dan/atau gambar), isi cerita, 5 pertanyaan 5W1H
  pilihan ganda (pilihan A–D), kunci, dan pembahasan. **Impor/ekspor CSV** dan
  **template CSV**. Saat pertama login, **12 contoh cerita** otomatis ditambahkan, termasuk
  **"Kerja Bakti di Sekolah"**.
- 📊 **Hasil**: arsip 30 permainan terakhir. Detail jawaban tiap siswa per kartu, **unduh Excel** (lembar Hasil,
  Analisis Soal, Info), **unduh CSV**, dan **cetak laporan** (dengan tanda tangan guru).
- ❓ **Panduan** singkat di dalam aplikasi.

**Kategori cerita**: 🏠 Kehidupan sehari-hari · 🏫 Lingkungan sekolah · 🤝 Persahabatan · 🌳 Lingkungan alam ·
🎎 Budaya Nusantara · 🇮🇩 Sejarah dan pahlawan · 🦋 Hewan dan tumbuhan · 📜 Cerita rakyat ·
💎 Kejujuran dan karakter · 🧭 Petualangan.

**Tampilan**: berwarna, mengutamakan HP, animasi kartu dibagikan/dibalik/menghilang, hitung mundur berbentuk
cincin (berkedip merah 5 detik terakhir + bunyi detik), efek suara, konfeti, dan podium.

**Musik latar** yang berganti mengikuti babak: musik ceria saat **mulai** (masuk & ruang tunggu), musik tenang
saat **membaca** cerita, musik misteri saat **membuka kartu**, lalu fanfare juara dan musik penutup saat
**selesai** (podium). Musik dan efek suara dibuat langsung oleh browser (tanpa file suara, tidak memakan kuota
Hosting), mulai setelah siswa menyentuh layar, berhenti saat HP dikunci/aplikasi di latar belakang, dan
keduanya bisa dimatikan sekaligus dengan tombol **🔊** di kanan atas (pilihan diingat di HP).

---

## 2. Isi folder

| File | Fungsi |
|---|---|
| `public/cerita.html` | Halaman siswa siap pakai (satu file ±56 KB, gzip ±20 KB, termasuk musik) |
| `public/guru.html` | Panel guru siap pakai (satu file ±98 KB, gzip ±34 KB; berisi 12 contoh cerita) |
| `src/cerita/siswa.js` | Kode halaman siswa |
| `src/cerita/guru.js` | Kode panel guru: login, bank cerita, pengatur permainan, pemeriksa jawaban, hasil |
| `src/cerita/common.js` | Kode bersama: Firebase, suara, konfeti, hitung mundur, ilustrasi, daftar kategori |
| `src/music.js` | Musik latar (dipakai bersama Duel Kuis): lagu mulai, baca, misteri, selesai, dan fanfare juara |
| `src/cerita/contoh.js` | 12 contoh cerita (hanya masuk ke panel guru karena berisi kunci jawaban) |
| `src/cerita/ekspor.js` | Baca/tulis CSV dan pembuat file Excel `.xlsx` (tanpa pustaka tambahan) |
| `src/cerita/cerita.css`, `src/cerita/page.html` | Gaya tampilan dan kerangka HTML kedua halaman |
| `firestore.rules`, `firestore.indexes.json` | Aturan keamanan dan indeks Cloud Firestore |
| `database.rules.json` | Aturan Realtime Database (bagian `kc` untuk Kartu Cerita) |
| `test/kc-rules.test.mjs`, `test/kc.test.mjs` | Uji aturan keamanan dan uji end-to-end guru + siswa |

Konfigurasi Firebase (`FIREBASE_CONFIG`) diambil dari `src/main.html` saat build, jadi ketiga halaman game
memakai proyek yang sama.

---

## 3. Struktur database Firebase

Kartu Cerita memakai dua database di proyek yang sama:

- **Realtime Database**: data permainan yang sedang berjalan (cepat, sinkron langsung ke semua HP). Dihapus
  otomatis 15 menit setelah permainan selesai.
- **Cloud Firestore**: bank cerita dan arsip hasil (disimpan permanen, hanya bisa dibaca guru pemiliknya).

### Realtime Database: `kc/{PIN}`

```text
kc/
  {PIN}/                          ← PIN 6 angka, contoh 482913
    meta/                         ← dibuat guru (login Google)
      host: "uidGuru"
      status: "lobby" | "play" | "done"
      title: "Literasi Kelas 5A"
      createdAt: 1765260000000    ← waktu server
      rounds: 2                   ← jumlah cerita (1–5)
      readSec: 60                 ← 0 = ikuti durasi tiap cerita
      ansSec: 90                  ← waktu menjawab 5 kartu
      ids: ["idCerita1", "idCerita2"]
      hostOn: true                ← false bila halaman guru terputus
      masuk: "wa" | "pin"         ← cara masuk: undangan WhatsApp atau kode PIN
      by: "Bu Rina"               ← nama guru (tampil di layar undangan)
      endedAt: 1765260900000
    state/                        ← babak yang sedang berjalan (hanya guru yang menulis)
      ph: "lobby" | "read" | "cards" | "review" | "final"
      r: 0                        ← nomor cerita (0 = cerita pertama)
      start, end                  ← waktu mulai/akhir babak (waktu server, milidetik)
      story: { judul, isi, ilu, kat, img }      ← hanya saat ph = "read"
      cards: [ { j: "siapa", q: "Siapa…?", tp: "s" },
               { j: "apa", q: "Apa…?", tp: "pg", o: ["…","…","…","…"] }, … ]
                                  ← hanya saat ph = "cards"; TANPA kunci jawaban; pilihan diacak
      done: 2                     ← jumlah siswa yang sudah menjawab 5 kartu
      stats: [3,2,1,2,3], n: 3    ← saat ph = "review": jumlah benar per kartu
    players/{uidSiswa}/           ← ditulis siswa sendiri saat di ruang tunggu
      name: "Budi", kelas: "5A", key: "budi|5a", online: true, at: 1765260000000
    names/{"budi|5a"}: "uidSiswa" ← klaim nama + kelas (mencegah nama ganda)
    inv/{kodeRahasia}: true       ← mode undangan: kode di tautan WhatsApp (tidak bisa dibaca siswa)
    tick/{uidSiswa}: "kodeRahasia" ← tiket masuk siswa (harus cocok dengan inv; tidak bisa dibaca siapa pun)
    answers/r0/{uidSiswa}/{0..4}/ ← jawaban (hanya guru yang bisa membaca)
      v: 2                        ← indeks pilihan yang dipilih (0–3 = A–D sesuai urutan di HP siswa)
      t: 8450                     ← milidetik sejak kartu dibuka
    reveal/r0/                    ← kunci + pembahasan, ditulis guru SETELAH jawaban diperiksa
      judul, cards: [ { j, q, tp, o, k: "teks kunci", e: "pembahasan" }, … ]
    res/r0/{uidSiswa}/            ← hasil per siswa (siswa hanya bisa membaca miliknya sendiri)
      p: 385, a: { 0: { v, ok: true, pts: 195 }, … }
    board/{uidSiswa}/             ← papan skor kumulatif
      s: skor, b: benar, x: salah, w: waktu (ms), n: jumlah kartu
```

### Cloud Firestore

```text
teachers/{uidGuru}        { name, email, seeded: true, createdAt }
stories/{id}              ← bank cerita
  owner: "uidGuru"
  kode: "C001"            ← ID cerita (unik per guru)
  judul, isi (≤ 6000 huruf), ilu (emoji), img (gambar data URL JPEG ≤ ±200 KB, opsional)
  kategori: 1–10, kelas: 1–6, tingkat: "mudah" | "sedang" | "sulit", durasi: 15–300 (detik)
  qs: [ 5 pertanyaan pilihan ganda berurutan siapa, apa, dimana, mengapa, bagaimana ]
        { j: "siapa", q: "pertanyaan", tp: "pg", o: [A, B, C, D], k: 0–3 (kunci), e: "pembahasan" }
  updatedAt
results/{id}              ← arsip hasil permainan
  owner, pin, title, startedAt, endedAt, readSec, ansSec
  stories: [ { id, judul, cards: [ { j, q, k, e } ] } ]
  players: [ { rank, name, kelas, skor, benar, salah, nilai, waktu,
               jw: [ { r, i, v: "B. Di SD Harapan Bangsa", ok, pts } ] } ]
```

Gambar cerita disimpan langsung di dokumen Firestore (dikecilkan otomatis), karena Cloud Storage tidak tersedia
gratis untuk proyek baru.

---

## 4. Keamanan

| Persyaratan | Cara dipenuhi |
|---|---|
| Kunci jawaban tidak terkirim ke HP siswa sebelum jawaban terkumpul | Bank cerita ada di Firestore dan **hanya bisa dibaca guru pemiliknya**. Halaman siswa tidak berisi cerita maupun kunci. Saat babak kartu, HP siswa hanya menerima pertanyaan dan pilihan (diacak). Kunci + pembahasan baru ditulis ke `reveal` setelah guru memeriksa semua jawaban. |
| Jawaban hanya sekali dan tidak bisa diubah | Aturan database: jawaban hanya boleh dibuat jika belum ada (`!data.exists()`), hanya oleh siswa itu sendiri, hanya untuk babak yang aktif, dan hanya sebelum waktu habis (+3 detik toleransi). |
| Siswa tidak bisa mengintip jawaban teman | `answers` hanya bisa dibaca guru; `res/{babak}/{uid}` hanya bisa dibaca siswa pemiliknya. |
| Satu siswa satu kali per sesi | Satu perangkat = satu akun anonim = satu pemain. Nama + kelas harus unik dalam satu permainan (`names/`). Siswa baru tidak bisa masuk setelah permainan dimulai. |
| PIN unik | PIN dibuat acak, dan aturan database menolak membuat `meta` jika PIN sudah dipakai. |
| Mode undangan hanya untuk pemegang tautan | Tautan WhatsApp berisi kode rahasia acak 16 karakter yang disimpan di `inv/` (tidak bisa dibaca siswa). Untuk masuk, siswa harus menulis tiket `tick/{uid}` yang cocok dengan kode itu; tanpa tiket, aturan database menolak pendaftaran pemain. Menebak PIN saja tidak cukup. |
| Skor tidak bisa dipalsukan | Skor, hasil, kunci, dan babak hanya bisa ditulis guru pembuat permainan (`meta/host`). Siswa tidak bisa menulis `state`, `board`, `reveal`, atau `res`. |
| Hanya guru yang bisa membuat permainan | Membuat `meta` dan menulis Firestore mensyaratkan login Google (`sign_in_provider == "google.com"`). |
| Hasil tersimpan | Hasil diarsipkan ke Firestore saat permainan selesai/diakhiri (bisa diunduh ulang kapan saja). |
| Guru bisa mengakhiri permainan kapan saja | Tombol 🛑 **Akhiri permainan**: jawaban yang sudah masuk diperiksa, lalu hasil disimpan. |
| Siswa bisa masuk kembali jika terputus | Siswa membuka lagi `/cerita` (atau memasukkan PIN yang sama) dan langsung kembali ke babak yang sedang berjalan, dengan jawaban yang sudah terkirim tetap tercatat. |
| Guru terputus | Siswa melihat pesan "Guru terputus". Guru membuka lagi `/guru` dan permainan otomatis dilanjutkan. |

---

## 5. Panduan instalasi

> Untuk proyek **Go Pintar** (`duel-kuis-jogotrunan`) langkah 1–3 dan 6 sudah dilakukan. Yang perlu dilakukan
> sekali saja oleh pemilik proyek: **langkah 4** (aktifkan login Google) dan **langkah 5** (tempel aturan
> Realtime Database yang baru).

1. **Proyek Firebase** (paket Spark/gratis) dengan **Realtime Database** dan login **Anonymous** aktif, seperti
   pada `README.md` bagian Pemasangan.
2. **Buat Cloud Firestore**: Firebase Console → **Build → Firestore Database → Create database** → edisi
   **Standard** → lokasi **asia-southeast2 (Jakarta)** → mode **production**.
3. **Unggah aturan & indeks Firestore**:

   ```bash
   cd duel-kuis
   npm install
   npx firebase login
   npx firebase deploy --only firestore
   ```

   Atau tempel isi `firestore.rules` di **Firestore Database → Rules → Publish**. Indeks
   (`firestore.indexes.json`) dibutuhkan menu Hasil; tanpa deploy, Firestore menampilkan tautan untuk
   membuatnya saat menu Hasil pertama kali dibuka.
4. **Aktifkan login Google**: **Build → Authentication → Sign-in method → Add new provider → Google → Enable**
   → pilih *Project support email* → **Save**. Lalu di **Authentication → Settings → Authorized domains**,
   pastikan domain situs (misalnya `go-pintar.web.app`) ada di daftar.
5. **Aturan Realtime Database**: salin seluruh isi `database.rules.json` ke **Realtime Database → Rules →
   Publish** (atau `npx firebase deploy --only database`). Aturan ini mencakup Duel Kuis dan bagian `kc` untuk
   Kartu Cerita.
6. **Build & unggah halaman**:

   ```bash
   npm run build                       # membuat public/cerita.html dan public/guru.html
   npx firebase deploy --only hosting
   ```

   Konfigurasi Firebase diambil dari blok `FIREBASE_CONFIG` di `src/main.html`. Untuk proyek lain, isi blok itu
   dulu lalu build.
7. **Coba**: buka `https://NAMA-SITUS.web.app/guru` di laptop, login Google, buat permainan. Buka
   `https://NAMA-SITUS.web.app/cerita` di HP dan masukkan PIN.

---

## 6. Panduan guru langkah demi langkah

**Sebelum kelas**

1. Buka **`go-pintar.web.app/guru`** di laptop/komputer yang tersambung ke proyektor (atau di HP).
2. Tekan **Masuk dengan Google** dan pilih akun Anda. Jika membuka dari WhatsApp atau aplikasi lain dan login
   gagal, buka tautannya di Chrome.
3. Saat pertama masuk, 12 contoh cerita otomatis tersedia di menu **📚 Bank Cerita**.
4. (Opsional) Tambah cerita sendiri:
   - **➕ Tambah Cerita** → isi ID (otomatis), judul, kategori, kelas, tingkat, durasi membaca, emoji
     ilustrasi atau gambar, dan isi cerita.
   - Isi 5 kartu pilihan ganda: pertanyaan, 4 pilihan A–D, dan pembahasan. Klik huruf A–D di depan pilihan
     yang benar untuk menandai kuncinya. Urutan pilihan diacak otomatis di HP siswa.
   - **💾 Simpan Cerita**.
   - Untuk banyak cerita sekaligus: **📄 Template CSV** → isi di Excel/Google Sheets → simpan sebagai CSV →
     **⬆️ Impor CSV** → periksa ringkasan → **Impor**. Cerita dengan ID yang sama akan diperbarui.

**Saat bermain**

5. Menu **🎮 Permainan**:
   - Isi judul (misalnya "Literasi Kelas 5A").
   - Pilih kelas, kategori, dan tingkat kesulitan (boleh "Semua").
   - Pilih jumlah cerita (1–5), waktu membaca, dan waktu menjawab.
   - Pilih **cara siswa masuk**: **📲 Undangan WhatsApp** atau **🔢 Kode PIN**.
   - Pilih **🎲 acak** atau **✋ pilih sendiri**. Pada pilih sendiri, klik kotak ☐ di kiri judul cerita
     (maks. 5). Nomor bulat di samping kotak menunjukkan urutan main, sesuai urutan Anda mencentang.
     Daftar ikut tersaring oleh pilihan Kelas/Kategori/Tingkat di atasnya. Jika daftar kosong, tekan
     **Tampilkan semua cerita**.
6. Tekan **🎲 Buat Permainan**, lalu undang siswa:
   - **Undangan WhatsApp**: tekan **💬 Kirim Undangan via WhatsApp**, pilih grup kelas (atau chat siswa satu per
     satu), lalu kirim. Bisa juga **📋 Salin pesan** / **🔗 Salin tautan** untuk ditempel di aplikasi lain.
     Jangan menayangkan tautannya ke publik, karena siapa pun yang memegang tautan bisa masuk.
   - **Kode PIN**: tayangkan PIN besar di proyektor, atau tekan **💬 Kirim Kode via WhatsApp**. Pesannya berisi
     alamat `/cerita` dan kodenya.
7. Nama siswa muncul satu per satu. Tekan **✕** pada nama untuk mengeluarkan siswa yang salah masuk.
8. Setelah semua masuk, tekan **▶ Mulai Permainan**.
9. **Babak membaca**: cerita tampil di semua HP. Tekan **⏭️ Selesai membaca** jika semua siswa sudah selesai
   sebelum waktu habis.
10. **Babak kartu**: pantau tabel siswa (titik berwarna = kartu sudah dijawab). Kunci jawaban tampil di layar
    guru, jadi **jangan tayangkan bagian ini ke proyektor** (tayangkan layar PIN/hasil saja). Kartu ditutup
    otomatis saat semua siswa online selesai atau waktu habis, atau tekan **⏹️ Tutup kartu & periksa jawaban**.
11. **Hasil cerita**: persentase benar per kartu, kunci, pembahasan, dan papan peringkat. Bahas bersama siswa,
    lalu tekan **▶ Cerita berikutnya**.
12. Setelah cerita terakhir, tekan **🏁 Lihat hasil akhir**: podium dan tabel hasil. Tekan nama siswa untuk
    melihat jawabannya per kartu.
13. Tekan **🛑 Akhiri permainan** kapan saja jika waktu pelajaran habis. Hasil yang sudah ada tetap disimpan.

**Sesudah kelas**

14. **📗 Excel**, **📄 CSV**, atau **🖨️ Cetak** langsung dari layar hasil akhir, atau kapan saja dari menu
    **📊 Hasil**.

**Tips**

- Biarkan halaman guru tetap terbuka selama permainan, karena perangkat guru yang memeriksa jawaban. Jika
  tertutup atau dimuat ulang, buka lagi `/guru` dan permainan berlanjut.
- Satu kelas besar (lebih dari ±80 siswa online bersamaan) tidak muat di paket gratis. Lihat bagian 10.

---

## 7. Panduan siswa langkah demi langkah

1. Masuk dengan salah satu cara, sesuai pilihan guru:
   - **📲 Undangan WhatsApp**: ketuk tautan undangan dari guru. Muncul layar **"Kamu Diundang!"** dengan judul
     permainan. Isi **nama** dan **kelas** (contoh: 5A), lalu tekan **🚀 Terima Undangan & Masuk**.
   - **🔢 Kode PIN**: buka **`go-pintar.web.app/cerita`**, ketik **PIN** 6 angka dari guru, **nama**, dan
     **kelas**, lalu tekan **🚀 Masuk Permainan**.
2. Jika nama sudah dipakai teman sekelas, tambahkan inisial, misalnya "Budi S". Jika muncul pesan "khusus
   undangan", minta tautan undangan dari guru.
3. Tunggu di ruang tunggu sampai guru menekan Mulai. Ada teman sekelas yang belum masuk? Tekan
   **💬 Ajak Teman via WhatsApp**. Pada mode kode PIN, tautannya berisi PIN; pada mode undangan, tautannya
   sama dengan undangan guru (jadi teman yang menerimanya bisa ikut masuk sebelum permainan dimulai).
4. **Baca cerita** dengan teliti sampai hitung mundur habis. Ingat **siapa** tokohnya, **apa** yang terjadi,
   **di mana**, **mengapa**, dan **bagaimana**.
5. Cerita hilang dan muncul **5 kartu**. Ketuk kartu untuk membukanya, lalu ketuk salah satu pilihan **A, B, C,
   atau D**. **Jawaban langsung terkirim dan tidak bisa diubah**, jadi pikirkan dulu.
6. Makin cepat dan tepat, makin besar poinmu.
7. Lihat hasil: jawaban benar ✅/salah ❌, kunci, dan pembahasan.
8. Di akhir permainan, lihat podium, peringkat, nilai, dan pembahasan semua cerita. Tekan
   **💬 Bagikan Hasil ke WhatsApp** untuk memamerkan skor, atau **🏠 Kembali ke Beranda**.

Tombol **🏠** di kiri atas selalu kembali ke halaman depan Go Pintar. Jika permainan masih berjalan, muncul
konfirmasi dulu. Keluar dari ruang tunggu menghapus namamu dari daftar; keluar di tengah permainan membuatmu
tercatat offline, dan kamu bisa masuk lagi dengan PIN yang sama.

Tombol **🔊** di kanan atas mematikan/menyalakan musik dan efek suara. Matikan jika bermain di kelas yang perlu
tenang, atau pakai earphone.

Jika HP mati atau internet putus, buka lagi `/cerita` di HP yang sama. Kamu langsung kembali ke permainan.

---

## 8. Skor, nilai, dan peringkat

- **Jawaban benar**: 100 poin + **bonus kecepatan** hingga 100 poin (makin cepat sejak kartu dibuka, makin besar
  bonusnya). Jawaban salah atau kosong: 0 poin.
- **Nilai** (0–100) = jumlah benar ÷ jumlah kartu × 100. Contoh: 2 cerita × 5 kartu, benar 8 → nilai 80.
- **Waktu penyelesaian** = jumlah waktu sampai kartu terakhir dijawab di tiap cerita (jika tidak menjawab semua
  kartu, dihitung waktu penuh).
- **Peringkat**: skor tertinggi; jika sama, waktu tercepat.
- Karena urutan pilihan diacak, jawaban diperiksa berdasarkan isi pilihan yang dipilih siswa, bukan hurufnya.

---

## 9. Format CSV bank cerita

Gunakan **📄 Template CSV** dari panel guru. File boleh dipisah koma `,`, titik koma `;` (Excel Indonesia), atau
tab. Satu baris = satu cerita. Kolom:

| Kolom | Isi |
|---|---|
| `id` | ID cerita, misalnya `C013`. Jika sama dengan cerita yang ada, cerita itu diperbarui. Kosong = ID baru otomatis |
| `judul` | Judul cerita |
| `kategori` | Angka 1–10 atau nama kategori (misalnya `Cerita rakyat`) |
| `kelas` | 1–6 |
| `tingkat` | `mudah`, `sedang`, atau `sulit` |
| `durasi_baca` | Detik (15–300) |
| `ilustrasi` | Emoji, misalnya `🏫🧹🌷` |
| `isi` | Isi cerita |
| `siapa_pertanyaan` … `bagaimana_pertanyaan` | Pertanyaan tiap kartu |
| `…_a`, `…_b`, `…_c`, `…_d` | Empat pilihan jawaban (wajib, tidak boleh sama) |
| `…_kunci` | Huruf jawaban benar: `A`, `B`, `C`, atau `D` |
| `…_pembahasan` | Penjelasan jawaban |

Awalan `…` adalah `siapa`, `apa`, `dimana`, `mengapa`, `bagaimana` (total 43 kolom; semua soal pilihan ganda). Baris yang salah dilewati
dan dilaporkan nomor barisnya. Gambar tidak ikut CSV; tambahkan lewat tombol ✏️ Edit.

---

## 10. Batas paket gratis

| Layanan | Batas Spark | Pemakaian Kartu Cerita |
|---|---|---|
| Realtime Database | **100 koneksi bersamaan** (dipakai bersama Duel Kuis), 1 GB data, 10 GB unduhan/bulan | 1 koneksi per siswa + 1 guru. Halaman siswa menolak masuk bila sudah ±90 orang online ("Server sedang penuh"). Satu permainan 30 siswa × 3 cerita ≈ 2–4 MB unduhan |
| Cloud Firestore | 50.000 baca, 20.000 tulis, 20.000 hapus per hari; 1 GiB data | Login guru membaca semua ceritanya (misalnya 50 cerita = 50 baca), membuka menu Hasil ≤ 30 baca, 1 tulis per permainan selesai |
| Hosting | 10 GB/bulan, 360 MB/hari | Halaman siswa ±15 KB (gzip), panel guru ±34 KB |
| Authentication | Login anonim & Google gratis | — |

Untuk lebih dari ±90 siswa bersamaan, bagi menjadi beberapa sesi bergantian, atau upgrade ke paket Blaze
(lihat `README.md`).

---

## 11. Pengembangan & pengujian

```bash
npm install
npm run build                 # membuat juga public/cerita.html dan public/guru.html

npm run emulators             # terminal 1: Auth, Realtime Database, Firestore (butuh Java)
npm run serve                 # terminal 2 → http://127.0.0.1:5055/guru?emu=1 dan /cerita?emu=1

npm run test:kc-rules         # uji aturan keamanan Realtime Database (kc/) + Firestore
npm run test:kc               # uji end-to-end: 1 guru + beberapa HP siswa sekaligus
```

Di mode emulator (`?emu=1`), panel guru menampilkan tombol **Masuk sebagai guru uji** sebagai pengganti login
Google.

Skenario yang diuji: login guru dan contoh cerita otomatis (tidak tergandakan), filter bank cerita, permainan
lengkap 3 siswa (nama ganda ditolak, kelas dibuat huruf besar, babak membaca tanpa pertanyaan, kunci dan
pembahasan tidak terkirim ke HP siswa sebelum diperiksa, jawaban kedua ditolak, pemeriksaan otomatis saat semua
siswa online selesai, skor/benar/salah, podium, arsip Firestore, unduh Excel dan CSV, detail jawaban siswa),
siswa yang masuk setelah mulai ditolak, siswa dan guru memuat ulang halaman lalu tersambung lagi, mengakhiri
permainan lebih awal, impor CSV (baru, memperbarui, baris rusak), edit/validasi/hapus cerita, ekspor CSV, bank
cerita terpisah per guru, tampilan HP tanpa gulir ke samping, serta **dua cara masuk**: mode kode PIN (siswa
mengetik PIN; pesan WhatsApp berisi kode) dan mode undangan WhatsApp (pesan berisi tautan undangan, siswa yang
hanya tahu PIN ditolak, tautan dengan kode palsu ditolak, pemegang tautan masuk tanpa mengetik PIN).
