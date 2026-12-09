// Contoh bank cerita Kartu Cerita 5W1H. Hanya dimuat oleh panel guru (berisi kunci jawaban),
// lalu disalin ke bank cerita milik guru saat pertama kali masuk.
//
// Format pertanyaan: [jenis, pertanyaan, pilihan, kunci, jawabanLain, pembahasan]
//   - Pilihan ganda : pilihan = 4 teks, kunci = indeks jawaban benar (0 = A … 3 = D)
//   - Jawaban singkat: pilihan = null, kunci = teks jawaban, jawabanLain = "a|b|c" (boleh kosong)

const S = (kode, judul, kategori, kelas, tingkat, durasi, ilu, isi, qs) => ({
  kode, judul, kategori, kelas, tingkat, durasi, ilu, isi,
  qs: qs.map(([j, q, o, k, alt, e]) => (o ? { j, q, tp: 'pg', o, k, e } : { j, q, tp: 's', k, alt: alt || '', e })),
});

export const CONTOH = [
  S('C001', 'Kerja Bakti di Sekolah', 2, 5, 'mudah', 60, '🏫🧹🌷',
    'Pada hari Jumat pagi, siswa kelas lima SD Harapan Bangsa melaksanakan kerja bakti. Kegiatan dipimpin oleh Bu Rina, wali kelas mereka. Para siswa membersihkan halaman sekolah, menyapu ruang kelas, dan menanam bunga di taman. Mereka melakukan kegiatan tersebut karena lingkungan sekolah mulai terlihat kotor. Dengan bekerja sama, seluruh pekerjaan selesai sebelum jam pelajaran dimulai. Setelah selesai, halaman sekolah menjadi bersih dan indah.',
    [
      ['siapa', 'Siapa yang memimpin kegiatan kerja bakti?', null, 'Bu Rina', 'Ibu Rina|Rina', 'Kegiatan kerja bakti dipimpin oleh Bu Rina, wali kelas lima.'],
      ['apa', 'Apa kegiatan yang dilakukan siswa kelas lima?', ['Kerja bakti membersihkan sekolah', 'Lomba menanam pohon', 'Upacara bendera', 'Belajar di perpustakaan'], 0, '', 'Siswa kelas lima melaksanakan kerja bakti: membersihkan halaman, menyapu kelas, dan menanam bunga.'],
      ['dimana', 'Di mana kegiatan kerja bakti dilaksanakan?', ['Di taman kota', 'Di SD Harapan Bangsa', 'Di rumah Bu Rina', 'Di lapangan desa'], 1, '', 'Kerja bakti dilaksanakan di sekolah mereka, yaitu SD Harapan Bangsa.'],
      ['mengapa', 'Mengapa siswa melakukan kerja bakti?', ['Karena akan ada lomba kebersihan', 'Karena disuruh kepala sekolah', 'Karena lingkungan sekolah mulai terlihat kotor', 'Karena hari itu libur'], 2, '', 'Cerita menyebutkan mereka bekerja bakti karena lingkungan sekolah mulai terlihat kotor.'],
      ['bagaimana', 'Bagaimana cara siswa menyelesaikan pekerjaan?', ['Dengan bekerja sama', 'Dengan dibantu petugas kebersihan', 'Dengan bergantian setiap minggu', 'Dengan memakai mesin penyapu'], 0, '', 'Dengan bekerja sama, seluruh pekerjaan selesai sebelum jam pelajaran dimulai.'],
    ]),

  S('C002', 'Pasar Pagi Bersama Ibu', 1, 3, 'mudah', 45, '🧺🥕🐟',
    'Hari Minggu pagi, Laras menemani Ibu berbelanja di Pasar Sukamaju. Ibu membawa keranjang anyaman dari rumah supaya tidak perlu memakai kantong plastik. Mereka membeli wortel, tomat, dan ikan segar. Di kios sayur, Laras membantu menghitung uang kembalian. Pak Udin, penjual sayur, memuji Laras karena pandai berhitung. Sebelum pulang, Ibu membelikan Laras kue lapis sebagai hadiah karena sudah membantu.',
    [
      ['siapa', 'Siapa yang memuji Laras karena pandai berhitung?', ['Ibu', 'Pak Udin, penjual sayur', 'Penjual ikan', 'Kakak Laras'], 1, '', 'Pak Udin, penjual sayur, memuji Laras karena pandai berhitung.'],
      ['apa', 'Apa yang dibawa Ibu dari rumah untuk berbelanja?', ['Kantong plastik', 'Keranjang anyaman', 'Tas sekolah', 'Kardus bekas'], 1, '', 'Ibu membawa keranjang anyaman dari rumah.'],
      ['dimana', 'Di mana Laras dan Ibu berbelanja?', ['Di Pasar Sukamaju', 'Di supermarket', 'Di warung dekat rumah', 'Di pasar malam'], 0, '', 'Mereka berbelanja di Pasar Sukamaju pada hari Minggu pagi.'],
      ['mengapa', 'Mengapa Ibu membawa keranjang anyaman?', ['Supaya terlihat bagus', 'Supaya tidak perlu memakai kantong plastik', 'Karena keranjangnya baru', 'Karena belanjaannya berat'], 1, '', 'Ibu membawa keranjang supaya tidak perlu memakai kantong plastik.'],
      ['bagaimana', 'Bagaimana cara Laras membantu Ibu di kios sayur?', ['Membawakan keranjang', 'Menawar harga', 'Menghitung uang kembalian', 'Memilih sayur'], 2, '', 'Di kios sayur, Laras membantu menghitung uang kembalian.'],
    ]),

  S('C003', 'Pensil Warna untuk Sinta', 3, 2, 'mudah', 45, '🖍️👭🎨',
    'Pada pelajaran menggambar, Sinta terlihat sedih. Pensil warnanya tertinggal di rumah. Dodi, teman sebangkunya, melihat Sinta hanya diam. Dodi lalu meletakkan kotak pensil warnanya di tengah meja. "Kita pakai bersama, ya," kata Dodi sambil tersenyum. Sinta pun menggambar pemandangan gunung dan sawah. Bu Guru memuji gambar mereka berdua. Sejak hari itu, Sinta dan Dodi semakin akrab.',
    [
      ['siapa', 'Siapa yang meminjamkan pensil warna kepada Sinta?', null, 'Dodi', '', 'Dodi, teman sebangku Sinta, meminjamkan pensil warnanya.'],
      ['apa', 'Apa yang digambar Sinta?', ['Pemandangan pantai', 'Pemandangan gunung dan sawah', 'Rumah dan taman', 'Bunga matahari'], 1, '', 'Sinta menggambar pemandangan gunung dan sawah.'],
      ['dimana', 'Di mana peristiwa dalam cerita terjadi?', ['Di rumah Sinta', 'Di kelas saat pelajaran menggambar', 'Di perpustakaan', 'Di taman bermain'], 1, '', 'Peristiwa terjadi di kelas, saat pelajaran menggambar.'],
      ['mengapa', 'Mengapa Sinta terlihat sedih?', ['Gambarnya jelek', 'Pensil warnanya tertinggal di rumah', 'Ia bertengkar dengan Dodi', 'Ia sedang sakit'], 1, '', 'Sinta sedih karena pensil warnanya tertinggal di rumah.'],
      ['bagaimana', 'Bagaimana cara Dodi membantu Sinta?', ['Membelikan pensil warna baru', 'Meletakkan kotak pensil warnanya di tengah meja untuk dipakai bersama', 'Menggambarkan untuk Sinta', 'Meminjam pensil dari Bu Guru'], 1, '', 'Dodi meletakkan kotak pensil warnanya di tengah meja dan mengajak memakainya bersama.'],
    ]),

  S('C004', 'Sungai Bersih, Kampung Aman', 4, 4, 'sedang', 60, '🏞️♻️🌧️',
    'Setiap musim hujan, Kampung Cempaka sering kebanjiran. Pak Lurah mengajak warga mencari penyebabnya. Ternyata, saluran air dan sungai di dekat kampung tersumbat sampah plastik. Pada hari Sabtu, warga bergotong royong mengangkat sampah dari sungai. Anak-anak ikut membantu memilah sampah plastik dan sampah daun. Sampah plastik dikumpulkan ke bank sampah, sedangkan daun dijadikan kompos. Pak Lurah juga memasang papan bertuliskan "Buanglah Sampah pada Tempatnya". Musim hujan berikutnya, kampung itu tidak kebanjiran lagi.',
    [
      ['siapa', 'Siapa yang mengajak warga mencari penyebab banjir?', ['Pak RT', 'Pak Lurah', 'Anak-anak', 'Petugas bank sampah'], 1, '', 'Pak Lurah mengajak warga mencari penyebab banjir.'],
      ['apa', 'Apa yang menyumbat saluran air dan sungai?', ['Batu besar', 'Sampah plastik', 'Pohon tumbang', 'Lumpur'], 1, '', 'Saluran air dan sungai tersumbat sampah plastik.'],
      ['dimana', 'Di mana cerita ini terjadi?', ['Di Kampung Cempaka', 'Di Kampung Melati', 'Di kota besar', 'Di tepi pantai'], 0, '', 'Cerita terjadi di Kampung Cempaka.'],
      ['mengapa', 'Mengapa Kampung Cempaka sering kebanjiran?', ['Karena hujan turun setiap hari', 'Karena saluran air dan sungai tersumbat sampah', 'Karena sungainya terlalu kecil', 'Karena tidak ada pohon'], 1, '', 'Banjir terjadi karena saluran air dan sungai tersumbat sampah plastik.'],
      ['bagaimana', 'Bagaimana warga mengolah sampah daun?', ['Dibakar', 'Dibuang ke sungai', 'Dijadikan kompos', 'Dijual ke bank sampah'], 2, '', 'Sampah daun dijadikan kompos, sedangkan sampah plastik dikumpulkan ke bank sampah.'],
    ]),

  S('C005', 'Membatik Bersama Nenek', 5, 4, 'sedang', 60, '🎨👵🧵',
    'Saat liburan, Arif berkunjung ke rumah Nenek di Pekalongan. Nenek adalah seorang pembatik. Di teras rumah, Nenek mengajari Arif membatik. Mula-mula kain diberi pola dengan pensil. Lalu, Nenek mengisi canting dengan malam yang sudah dipanaskan dan menorehkannya mengikuti pola. "Pelan-pelan saja, supaya malamnya tidak menetes," pesan Nenek. Setelah itu, kain dicelup ke pewarna. Nenek bercerita bahwa batik diakui UNESCO sebagai warisan budaya dunia pada 2 Oktober 2009. Karena itu, setiap 2 Oktober diperingati sebagai Hari Batik Nasional.',
    [
      ['siapa', 'Siapa yang mengajari Arif membatik?', ['Ibu', 'Nenek', 'Guru seni', 'Kakek'], 1, '', 'Nenek, seorang pembatik, mengajari Arif membatik.'],
      ['apa', 'Apa nama alat yang dipakai untuk menorehkan malam pada kain?', null, 'Canting', '', 'Nenek mengisi canting dengan malam yang sudah dipanaskan.'],
      ['dimana', 'Di mana rumah Nenek?', ['Di Solo', 'Di Pekalongan', 'Di Yogyakarta', 'Di Cirebon'], 1, '', 'Arif berkunjung ke rumah Nenek di Pekalongan.'],
      ['mengapa', 'Mengapa setiap 2 Oktober diperingati sebagai Hari Batik Nasional?', ['Karena hari itu Nenek berulang tahun', 'Karena batik diakui UNESCO sebagai warisan budaya dunia pada tanggal itu', 'Karena hari itu awal liburan sekolah', 'Karena batik pertama kali dibuat pada tanggal itu'], 1, '', 'Batik diakui UNESCO sebagai warisan budaya dunia pada 2 Oktober 2009.'],
      ['bagaimana', 'Bagaimana pesan Nenek saat menorehkan malam?', ['Cepat-cepat supaya selesai', 'Pelan-pelan supaya malamnya tidak menetes', 'Memakai malam sebanyak-banyaknya', 'Menunggu malam dingin dulu'], 1, '', 'Nenek berpesan agar pelan-pelan supaya malamnya tidak menetes.'],
    ]),

  S('C006', 'Ki Hajar Dewantara dan Taman Siswa', 6, 5, 'sedang', 75, '📚🏫🇮🇩',
    'Pada masa penjajahan Belanda, tidak semua anak Indonesia boleh bersekolah. Sekolah lebih banyak diperuntukkan bagi anak-anak Belanda dan keluarga bangsawan. Ki Hajar Dewantara merasa sedih melihat keadaan itu. Ia ingin semua anak Indonesia mendapat pendidikan. Pada 3 Juli 1922, ia mendirikan Perguruan Taman Siswa di Yogyakarta. Di sekolah itu, guru membimbing murid dengan semboyan "Ing ngarsa sung tuladha, ing madya mangun karsa, tut wuri handayani". Artinya, di depan memberi teladan, di tengah membangun semangat, dan di belakang memberi dorongan. Tanggal lahir Ki Hajar Dewantara, 2 Mei, kini diperingati sebagai Hari Pendidikan Nasional.',
    [
      ['siapa', 'Siapa yang mendirikan Perguruan Taman Siswa?', ['Dr. Sutomo', 'Ki Hajar Dewantara', 'R.A. Kartini', 'Dewi Sartika'], 1, '', 'Perguruan Taman Siswa didirikan oleh Ki Hajar Dewantara.'],
      ['apa', 'Apa nama sekolah yang didirikan pada 3 Juli 1922?', ['Sekolah Rakyat', 'Perguruan Taman Siswa', 'Sekolah Kartini', 'Budi Utomo'], 1, '', 'Pada 3 Juli 1922 didirikan Perguruan Taman Siswa.'],
      ['dimana', 'Di mana Perguruan Taman Siswa didirikan?', ['Di Jakarta', 'Di Bandung', 'Di Yogyakarta', 'Di Surabaya'], 2, '', 'Taman Siswa didirikan di Yogyakarta.'],
      ['mengapa', 'Mengapa Ki Hajar Dewantara mendirikan sekolah?', ['Karena ingin menjadi kepala sekolah', 'Karena ingin semua anak Indonesia mendapat pendidikan', 'Karena disuruh pemerintah Belanda', 'Karena sekolah lain sudah penuh'], 1, '', 'Ia ingin semua anak Indonesia mendapat pendidikan, bukan hanya anak Belanda dan bangsawan.'],
      ['bagaimana', 'Bagaimana arti "tut wuri handayani"?', ['Di depan memberi teladan', 'Di tengah membangun semangat', 'Di belakang memberi dorongan', 'Bersatu kita teguh'], 2, '', '"Tut wuri handayani" artinya di belakang memberi dorongan.'],
    ]),

  S('C007', 'Kupu-kupu di Kebun Dika', 7, 3, 'mudah', 60, '🐛🦋🌼',
    'Dika menemukan seekor ulat hijau di daun jeruk di kebun belakang rumahnya. Ia ingin tahu ulat itu akan menjadi apa. Bersama Ayah, Dika memindahkan ulat ke dalam toples berlubang dan memberinya daun jeruk setiap hari. Ulat itu makan dengan lahap dan tubuhnya makin besar. Seminggu kemudian, ulat menggantung dan membungkus dirinya menjadi kepompong. Dika menunggu dengan sabar. Dua minggu kemudian, kepompong terbuka dan keluarlah kupu-kupu bersayap kuning hitam. Dika dan Ayah lalu melepaskan kupu-kupu itu di kebun agar bisa hidup bebas.',
    [
      ['siapa', 'Siapa yang membantu Dika memelihara ulat?', ['Ibu', 'Kakak', 'Ayah', 'Teman sekelas'], 2, '', 'Dika memelihara ulat bersama Ayah.'],
      ['apa', 'Apa makanan yang diberikan Dika kepada ulat setiap hari?', null, 'Daun jeruk', 'daun pohon jeruk', 'Dika memberi ulat daun jeruk setiap hari.'],
      ['dimana', 'Di mana Dika pertama kali menemukan ulat?', ['Di kebun sekolah', 'Di daun jeruk di kebun belakang rumah', 'Di taman kota', 'Di dalam rumah'], 1, '', 'Ulat ditemukan di daun jeruk di kebun belakang rumah Dika.'],
      ['mengapa', 'Mengapa Dika dan Ayah melepaskan kupu-kupu di kebun?', ['Karena kupu-kupu itu nakal', 'Agar kupu-kupu bisa hidup bebas', 'Karena toplesnya rusak', 'Karena disuruh guru'], 1, '', 'Kupu-kupu dilepaskan agar bisa hidup bebas.'],
      ['bagaimana', 'Bagaimana urutan perubahan ulat dalam cerita?', ['Ulat → kepompong → kupu-kupu', 'Kepompong → ulat → kupu-kupu', 'Telur → kupu-kupu → ulat', 'Ulat → kupu-kupu → kepompong'], 0, '', 'Ulat membungkus diri menjadi kepompong, lalu keluar sebagai kupu-kupu.'],
    ]),

  S('C008', 'Timun Mas', 8, 4, 'sedang', 90, '🥒👧👹',
    'Dahulu kala, di sebuah desa di Jawa Tengah, hiduplah seorang janda bernama Mbok Srini. Ia sangat ingin mempunyai anak. Suatu hari, raksasa bernama Buto Ijo memberinya biji mentimun dengan syarat: jika anaknya sudah besar, anak itu harus diserahkan kepadanya. Dari buah mentimun emas, lahirlah bayi perempuan yang diberi nama Timun Mas. Ketika Timun Mas sudah besar, Buto Ijo datang menagih janji. Mbok Srini memberi Timun Mas empat bungkusan dari seorang pertapa, lalu menyuruhnya lari. Saat dikejar, Timun Mas menebar biji mentimun yang menjadi ladang mentimun, jarum yang menjadi hutan bambu, garam yang menjadi lautan, dan terasi yang menjadi lumpur mendidih. Buto Ijo pun tenggelam di lumpur itu, dan Timun Mas selamat kembali kepada ibunya.',
    [
      ['siapa', 'Siapa nama raksasa dalam cerita?', ['Buto Ijo', 'Buto Abang', 'Sang Pertapa', 'Raja Hutan'], 0, '', 'Raksasa dalam cerita bernama Buto Ijo.'],
      ['apa', 'Apa yang berubah menjadi lautan saat ditebar Timun Mas?', ['Jarum', 'Terasi', 'Garam', 'Biji mentimun'], 2, '', 'Garam yang ditebar Timun Mas berubah menjadi lautan.'],
      ['dimana', 'Di mana cerita Timun Mas terjadi?', ['Di sebuah desa di Jawa Tengah', 'Di Sumatra Barat', 'Di sebuah kerajaan di Bali', 'Di tepi laut Sulawesi'], 0, '', 'Cerita terjadi di sebuah desa di Jawa Tengah.'],
      ['mengapa', 'Mengapa Buto Ijo datang ke rumah Mbok Srini?', ['Untuk meminta mentimun', 'Untuk menagih janji meminta Timun Mas', 'Untuk berterima kasih', 'Untuk mencari pertapa'], 1, '', 'Buto Ijo datang menagih janji agar Timun Mas diserahkan kepadanya.'],
      ['bagaimana', 'Bagaimana Timun Mas bisa selamat dari Buto Ijo?', ['Bersembunyi di hutan bambu', 'Menebar empat bungkusan yang berubah menjadi rintangan', 'Dibantu warga desa', 'Memanjat pohon yang tinggi'], 1, '', 'Timun Mas menebar empat bungkusan yang berubah menjadi ladang mentimun, hutan bambu, lautan, dan lumpur mendidih.'],
    ]),

  S('C009', 'Dompet di Lapangan', 9, 3, 'mudah', 45, '👛⚽🤝',
    'Sepulang sekolah, Raka bermain bola di lapangan desa. Di dekat gawang, ia menemukan sebuah dompet cokelat. Di dalamnya ada uang dan kartu bertuliskan nama Pak Darto. Teman Raka berkata, "Ambil saja uangnya, tidak ada yang tahu." Raka menggeleng. "Ini bukan milik kita," jawabnya. Raka membawa dompet itu ke rumah Pak RT agar bisa dikembalikan kepada pemiliknya. Sore harinya, Pak Darto datang dan berterima kasih karena di dompet itu ada uang untuk membayar sekolah anaknya.',
    [
      ['siapa', 'Siapa pemilik dompet yang ditemukan Raka?', ['Pak RT', 'Pak Darto', 'Teman Raka', 'Ayah Raka'], 1, '', 'Kartu di dalam dompet bertuliskan nama Pak Darto, pemiliknya.'],
      ['apa', 'Apa yang ditemukan Raka di dekat gawang?', ['Bola baru', 'Dompet cokelat', 'Sepatu', 'Jam tangan'], 1, '', 'Raka menemukan sebuah dompet cokelat.'],
      ['dimana', 'Di mana Raka menemukan dompet?', ['Di halaman sekolah', 'Di lapangan desa, dekat gawang', 'Di jalan depan rumah', 'Di pasar'], 1, '', 'Dompet ditemukan di lapangan desa, di dekat gawang.'],
      ['mengapa', 'Mengapa Raka tidak mengambil uang di dalam dompet?', ['Karena uangnya sedikit', 'Karena dompet itu bukan miliknya', 'Karena takut dimarahi Pak RT', 'Karena ia sudah punya uang'], 1, '', 'Raka berkata, "Ini bukan milik kita." Ia memilih bersikap jujur.'],
      ['bagaimana', 'Bagaimana cara Raka mengembalikan dompet?', ['Menyimpannya di rumah', 'Membawanya ke rumah Pak RT', 'Memberikannya kepada temannya', 'Meninggalkannya di lapangan'], 1, '', 'Raka membawa dompet ke rumah Pak RT agar dikembalikan kepada pemiliknya.'],
    ]),

  S('C010', 'Tersesat di Kebun Raya', 10, 5, 'sedang', 75, '🗺️🌳🧭',
    'Saat darmawisata ke Kebun Raya Bogor, Nadia terlalu asyik memotret bunga bangkai yang sedang mekar. Ketika menoleh, rombongan kelasnya sudah tidak terlihat. Nadia mulai panik, tetapi ia teringat pesan Pak Hadi, gurunya: "Kalau terpisah, tetap tenang dan cari petugas." Nadia membuka peta yang dibagikan di pintu masuk. Ia melihat titik kumpul berada di dekat Istana Bogor. Di jalan, Nadia bertemu petugas berseragam hijau dan meminta bantuan. Petugas itu mengantarnya ke titik kumpul. Pak Hadi lega melihat Nadia kembali dengan selamat.',
    [
      ['siapa', 'Siapa yang mengantar Nadia ke titik kumpul?', ['Pak Hadi', 'Teman sekelasnya', 'Petugas berseragam hijau', 'Penjual makanan'], 2, '', 'Petugas berseragam hijau mengantar Nadia ke titik kumpul.'],
      ['apa', 'Apa yang sedang dipotret Nadia sehingga terpisah dari rombongan?', ['Bunga anggrek', 'Bunga bangkai yang sedang mekar', 'Rusa di halaman istana', 'Pohon beringin'], 1, '', 'Nadia terlalu asyik memotret bunga bangkai yang sedang mekar.'],
      ['dimana', 'Di mana letak titik kumpul rombongan?', ['Di pintu masuk', 'Di dekat Istana Bogor', 'Di kantin', 'Di taman bunga'], 1, '', 'Menurut peta, titik kumpul berada di dekat Istana Bogor.'],
      ['mengapa', 'Mengapa Nadia terpisah dari rombongan?', ['Karena salah membaca peta', 'Karena terlalu asyik memotret bunga bangkai', 'Karena pergi ke toilet', 'Karena rombongan sengaja meninggalkannya'], 1, '', 'Nadia terpisah karena terlalu asyik memotret bunga bangkai.'],
      ['bagaimana', 'Bagaimana sikap Nadia setelah sadar terpisah?', ['Menangis dan berlari ke mana-mana', 'Tetap tenang, membuka peta, dan mencari petugas', 'Menunggu di tempat sampai malam', 'Pulang sendiri naik angkot'], 1, '', 'Nadia mengingat pesan gurunya: tetap tenang, membuka peta, lalu meminta bantuan petugas.'],
    ]),

  S('C011', 'Si Kancil dan Buaya', 8, 2, 'mudah', 60, '🦌🐊🌊',
    'Si Kancil ingin menyeberangi sungai untuk mencari buah timun di seberang. Sayangnya, di sungai itu banyak buaya yang lapar. Kancil pun mendapat akal. "Hai, Buaya! Raja hutan menyuruhku menghitung jumlah kalian. Berbarislah dari tepi sini sampai seberang," seru Kancil. Para buaya percaya dan segera berbaris. Kancil melompat dari punggung buaya yang satu ke punggung buaya berikutnya sambil berhitung, "Satu, dua, tiga…" Sesampainya di seberang, Kancil tertawa. "Terima kasih, Buaya! Aku sebenarnya hanya ingin menyeberang." Para buaya pun kesal karena tertipu.',
    [
      ['siapa', 'Siapa yang ingin menyeberangi sungai?', ['Si Buaya', 'Si Kancil', 'Raja hutan', 'Si Kerbau'], 1, '', 'Si Kancil ingin menyeberangi sungai.'],
      ['apa', 'Apa yang ingin dicari Kancil di seberang sungai?', null, 'Buah timun', 'timun|mentimun|buah mentimun', 'Kancil ingin mencari buah timun di seberang sungai.'],
      ['dimana', 'Di mana para buaya berbaris?', ['Di hutan', 'Di sungai, dari tepi sampai seberang', 'Di kebun timun', 'Di danau'], 1, '', 'Para buaya berbaris di sungai, dari tepi sampai seberang.'],
      ['mengapa', 'Mengapa para buaya mau berbaris?', ['Karena ingin bermain', 'Karena percaya Kancil disuruh raja hutan menghitung mereka', 'Karena ingin memakan Kancil', 'Karena takut kepada Kancil'], 1, '', 'Para buaya percaya bahwa Kancil disuruh raja hutan menghitung mereka.'],
      ['bagaimana', 'Bagaimana cara Kancil menyeberangi sungai?', ['Berenang', 'Melompat dari punggung buaya yang satu ke yang lain', 'Naik perahu', 'Lewat jembatan'], 1, '', 'Kancil melompat dari punggung buaya yang satu ke punggung buaya berikutnya.'],
    ]),

  S('C012', 'Ikrar Para Pemuda', 6, 6, 'sulit', 90, '🇮🇩✊📜',
    'Pada tahun 1928, para pemuda dari berbagai daerah di Indonesia berkumpul dalam Kongres Pemuda II di Batavia, yang sekarang bernama Jakarta. Mereka berasal dari perkumpulan seperti Jong Java, Jong Sumatranen Bond, dan Jong Celebes. Para pemuda sadar bahwa penjajah mudah menguasai Indonesia karena bangsa ini terpecah-pecah. Karena itu, mereka sepakat untuk bersatu. Pada 28 Oktober 1928, di gedung di Jalan Kramat Raya 106, mereka mengikrarkan Sumpah Pemuda: bertumpah darah yang satu, berbangsa yang satu, dan menjunjung bahasa persatuan, bahasa Indonesia. Pada kongres itu pula, Wage Rudolf Supratman memperdengarkan lagu "Indonesia Raya" dengan biola. Gedung tersebut kini menjadi Museum Sumpah Pemuda.',
    [
      ['siapa', 'Siapa yang memperdengarkan lagu "Indonesia Raya" dengan biola?', ['Ki Hajar Dewantara', 'Wage Rudolf Supratman', 'Ir. Soekarno', 'Mohammad Hatta'], 1, '', 'Wage Rudolf Supratman memperdengarkan lagu "Indonesia Raya" dengan biola.'],
      ['apa', 'Apa yang diikrarkan para pemuda pada 28 Oktober 1928?', ['Proklamasi Kemerdekaan', 'Sumpah Pemuda', 'Pancasila', 'Undang-Undang Dasar'], 1, '', 'Pada 28 Oktober 1928 para pemuda mengikrarkan Sumpah Pemuda.'],
      ['dimana', 'Di mana Sumpah Pemuda diikrarkan?', ['Di Bandung', 'Di gedung di Jalan Kramat Raya 106, Batavia', 'Di Istana Merdeka', 'Di Yogyakarta'], 1, '', 'Sumpah Pemuda diikrarkan di gedung di Jalan Kramat Raya 106, Batavia (Jakarta).'],
      ['mengapa', 'Mengapa para pemuda sepakat untuk bersatu?', ['Karena ingin mengadakan lomba', 'Karena sadar penjajah mudah menguasai bangsa yang terpecah-pecah', 'Karena disuruh pemerintah Belanda', 'Karena ingin membangun museum'], 1, '', 'Mereka sadar penjajah mudah menguasai Indonesia karena bangsa ini terpecah-pecah.'],
      ['bagaimana', 'Bagaimana bunyi ikrar ketiga Sumpah Pemuda?', ['Bertumpah darah yang satu', 'Berbangsa yang satu', 'Menjunjung bahasa persatuan, bahasa Indonesia', 'Bersatu kita teguh, bercerai kita runtuh'], 2, '', 'Ikrar ketiga: menjunjung bahasa persatuan, bahasa Indonesia.'],
    ]),
];
