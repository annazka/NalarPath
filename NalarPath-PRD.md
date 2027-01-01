# NalarPath

**Product Requirements Document · v1.0 · 1 Januari 2027**  
VentureForge / Everyday Life and Learning · Status usulan siap implementasi · Pemilik produk dan penanggung jawab teknis belum ditetapkan.

**Dua siswa menjawab Rp140.000. Yang satu menjumlahkan diskon. Yang lain salah menghitung 10% dari Rp160.000. Bagaimana guru tahu latihan mana yang perlu diberikan?**

NalarPath meminta siswa menunjukkan caranya, menguji dugaan kesalahan dengan pertanyaan singkat, lalu memberi latihan visual dan soal baru. Keberhasilan satu sesi terlihat ketika siswa bisa menjelaskan langkah yang berubah dan menyelesaikan soal setara tanpa bantuan.

## 01 · Keputusan produk

| Keputusan | Spesifikasi |
|---|---|
| Pengguna pertama | Siswa kelas VII–IX yang bisa menghitung persentase sederhana tetapi perlu bantuan menerapkan konsep dalam soal cerita |
| Pengguna kedua | Guru matematika dan tutor yang menentukan materi remedial |
| Pembeli awal | Pemilik bimbel kecil atau guru privat. Kesediaan membayar masih harus diuji |
| Skenario utama | Diskon bertingkat, dari soal mandiri hingga pengujian ulang dalam target 3 menit |
| Cakupan jenjang | SMP menjadi syarat rilis. Pecahan SD dan peluang SMA masuk setelah alur SMP lolos uji |
| Akses | Web responsif, tanpa akun, bahasa Indonesia dan Inggris, tautan juri langsung membuka demo Inggris |
| Batas klaim | Dugaan kesulitan pada satu soal. Belum ada bukti peningkatan nilai sekolah, retensi, atau akurasi diagnosis kelas |
| Tenggat | 4 Januari 2027 pukul 08.00 WIB. Target kirim 3 Januari pukul 22.00 WIB, sisakan 10 jam cadangan |

**Kalimat pitch** — NalarPath helps Indonesian students trace a wrong math answer back to a specific step, practice that step visually, and try a new problem on their own.

### Kebutuhan dan batasan

- Siswa ingin tahu langkah mana yang harus diperiksa tanpa dipermalukan atau dibanjiri pembahasan.
- Guru ingin melihat bukti di balik rekomendasi agar bisa menyetujui atau mengoreksinya.
- Juri perlu mengalami perbedaan antara dua cara berpikir dalam 60–90 detik, tanpa menyiapkan data atau kunci API.
- Produk tidak menilai kemampuan membaca klinis, memberi peringkat kecerdasan, mengerjakan PR bebas, atau menentukan nilai rapor.

## 02 · Bukti dan pertanyaan riset

| Bukti | Implikasi desain | Batas interpretasi |
|---|---|---|
| [Kemendikdasmen, Mei 2026](https://www.kemendikdasmen.go.id/siaran-pers/15444-hasil-tka-2026-resmi-dirilis-kemendikdasmen-dorong-evaluasi-pembelajaran-yang-lebih-presisi) melaporkan rerata matematika SD 43,41 dan SMP 40,34. Kementerian menyoroti penalaran dan pemecahan masalah | Gunakan situasi sehari-hari dan periksa proses | Nilai skala 0–100 bukan persentase siswa gagal |
| [DetikEdu, TKA SMA/sederajat 2025](https://www.detik.com/edu/sekolah/d-8275062/nilai-rerata-tka-matematika-sma-jeblok-hanya-36-dari-100) melaporkan rerata 36,10 | Siapkan perluasan SMA | Instrumen berbeda. Tidak menunjukkan penurunan longitudinal |
| [Studi kelas V di Sragen](https://www.ojs.fkip.ummetro.ac.id/index.php/matematika/article/view/6893) menemukan kesalahan konsep dan hitung | Pisahkan latihan memahami konsep dari latihan hitung | Temuan lokal |
| [Studi Newman pada 37 siswa kelas VII](https://journal.uinsgd.ac.id/index.php/analisa/article/view/8391) membedakan pemahaman, transformasi, proses, dan jawaban akhir | Gunakan pertanyaan pembeda dan tunjukkan alasan rekomendasi | Adaptasi digital ini belum tervalidasi sebagai instrumen Newman |
| [Kerangka TKA SMP](https://pusmendik.kemendikdasmen.go.id/tka/kerangka/smp/) mencakup penerapan matematika dalam pemecahan masalah | Soal akhir harus berganti konteks atau angka | Soal buatan tim tidak mewakili soal resmi |

**Hipotesis penentu** — Siswa yang memberi jawaban akhir sama dapat membutuhkan bantuan berbeda. Pertanyaan pembeda singkat cukup informatif bagi guru untuk memilih latihan. Uji kedua dugaan ini sebelum menyatakan manfaat.

**Alternatif pengguna** — Minta siswa memperagakan cara terakhir mereka mengatasi soal sulit, misalnya membaca pembahasan, bertanya pada tutor, memakai chatbot atau latihan bank soal. Bandingkan waktu menemukan langkah bermasalah, kebutuhan bantuan, dan hasil soal baru. Hindari klaim bahwa produk lain tidak memiliki diagnosis adaptif.

## 03 · Prioritas dan kriteria penerimaan

P0 wajib lolos sebelum pengiriman. P1 hanya dikerjakan jika P0 stabil. P2 adalah roadmap. Jangan tampilkan tombol menuju fitur yang belum tersedia.

| ID | Fitur | Syarat diterima |
|---|---|---|
| P0-01 | Beranda dan akses juri | Satu ketukan membuka soal. Pilihan bahasa tetap tersimpan saat berpindah layar. Mode contoh dibedakan dari latihan mandiri |
| P0-02 | Jawaban awal | Terima 140000, 140.000, Rp140.000 atau 140,000 sesuai format yang didukung. Tolak bilangan negatif, desimal ambigu dan kosong. Tampilkan pratinjau nominal sebelum kirim |
| P0-03 | Cara berpikir | Siswa memilih langkah, termasuk “Saya belum tahu” dan “Cara lain”. Pilihan tidak membocorkan kunci sebelum jawaban awal dikunci |
| P0-04 | Pertanyaan pembeda | Maksimal tiga pertanyaan singkat. Bukti bertentangan menghasilkan status belum cukup bukti |
| P0-05 | Peta penalaran | Tampilkan tahap, status teks, respons pemicu dan satu rekomendasi. Bedakan belum diuji dari perlu latihan |
| P0-06 | Latihan visual | Dua jalur nyata untuk dasar persentase dan perhitungan. Setiap kontrol mengubah model dan angka secara konsisten |
| P0-07 | Soal transfer | Soal baru tanpa petunjuk. Kunci percobaan pertama dan alasan sebelum pembahasan. Pengulangan tidak menimpa hasil awal |
| P0-08 | Ringkasan | Tampilkan jawaban awal, alasan, respons baru, serta langkah lanjut tanpa skor kemampuan palsu |
| P0-09 | Dua contoh juri | Kedua profil simulasi menjawab Rp140.000, menempuh cabang berbeda, dan dapat diulang. Tidak masuk statistik pengguna |
| P0-10 | Ketahanan sesi | Refresh memulihkan langkah terakhir pada tab yang sama. Hapus sesi menghilangkan semua respons setelah konfirmasi |
| P0-11 | Lokalisasi dan aksesibilitas | Seluruh jalur inti tersedia ID dan EN, bisa menggunakan keyboard, layar 360 px, serta pembesaran teks |
| P1-01 | Modul SD dan SMA | Tiap modul wajib memiliki soal mandiri, dua pemeriksaan, visual, soal transfer, kunci dan tinjauan materi |
| P1-02 | Dasbor guru contoh | Data sintetis terpisah, dapat disaring berdasarkan tahap dan dibuka sampai bukti anonim. Label simulasi selalu terlihat |
| P1-03 | Keyakinan siswa | Tiga pilihan opsional sebelum umpan balik. Bandingkan dengan hasil per soal tanpa memengaruhi diagnosis |
| P2-01 | Kelas dan akun guru | Guru membuat kelas dan membagikan kode, siswa memakai alias acak, guru memeriksa atau mengoreksi hasil dan memberi latihan |
| P2-02 | Pengulangan terjadwal | Soal paralel hari ke-7, laporan retensi terpisah, pengingat atas persetujuan |
| P2-03 | Keluarga dan pembayaran | Akses wali terverifikasi, paket institusi, persetujuan dan penghapusan data sebelum penyimpanan terpusat |
| P2-04 | Penjelasan AI | Hanya mengubah gaya bahasa pembahasan yang telah disetujui. Kunci dan klasifikasi tetap deterministik. Gunakan teks kurasi jika gagal |

## 04 · User flow dan navigasi

### Siswa mandiri

1. Buka /id → pilih “Coba soal diskon” → baca tujuan dan estimasi waktu.
2. Baca soal → masukkan nominal → cek pratinjau → kirim. Sistem menyimpan percobaan pertama.
3. Pilih cara yang dipakai → jawab pertanyaan pembeda. Jika benar dengan alasan kuat, lanjut langsung ke tantangan baru. Jika ragu, tawarkan bantuan.
4. Buka peta → lihat bukti → pilih “Coba dengan gambar” atau “Cara saya berbeda”. Opsi kedua menghapus kepastian klasifikasi dan membuka contoh umum.
5. Ubah model visual → jawab satu pemeriksaan singkat → lanjutkan ke soal baru. Jika masih salah, tampilkan contoh bertahap dan izinkan lanjut tanpa mengklaim berhasil.
6. Kirim soal transfer dan alasan → lihat ringkasan → latihan lain atau hapus sesi. Jika kehabisan soal, beri opsi mengulang dengan label latihan ulang.

### Juri

/en/demo → pilih “Compare two learners” → lihat dua jawaban identik → buka bukti A dan B berdampingan → ubah diskon → coba soal baru → kembali ke perbandingan atau mulai mandiri. Gunakan mesin yang sama untuk contoh dan pengguna. Label “Illustrative examples” selalu tampil.

### Guru

Versi contoh P1 membuka /id/guru → pilih topik → filter tahap → buka bukti → lihat latihan yang disarankan. Contoh 12 sesi fiktif, 5 dasar persen, 3 hitung, 2 berhasil dan 2 belum jelas. Penyebut selalu terlihat. Jangan menggambarkannya sebagai kelas pengguna nyata.

Versi P2 memerlukan autentikasi → buat kelas → bagikan kode kedaluwarsa → pilih topik → lihat ringkasan → tinjau respons → koreksi kategori dengan alasan → kirim latihan → bandingkan hasil. Kelas kosong menampilkan instruksi bergabung. Akses lintas kelas ditolak.

### Status aplikasi

~~~text
HOME → PROBLEM → METHOD → CHECK → MAP → PRACTICE → TRANSFER → REPORT
                            │       └─────────────────↑
                            └── bukti kurang → contoh umum → TRANSFER
~~~

Akses langsung ke langkah tanpa prasyarat mengembalikan pengguna ke langkah valid terakhir. Tombol kembali menampilkan jawaban terkunci sebagai bacaan. Berpindah bahasa, membuka bukti, dan memutar visualisasi tidak menggandakan percobaan.

## 05 · Mesin diagnosis dan konten

### Skenario utama yang dapat direproduksi

Tas Rp200.000 didiskon 20%, lalu 10% dari harga sesudah diskon pertama. Harga antara Rp160.000. Potongan kedua Rp16.000. Harga akhir Rp144.000. Diskon efektif 28%.

| Respons yang diamati | Pertanyaan pembeda | Keputusan dan latihan |
|---|---|---|
| A menjawab Rp140.000 dengan menjumlahkan 20% dan 10% | Memilih Rp200.000 sebagai dasar kedua, tetapi mampu menghitung 10% dari Rp160.000 | Fokus pada perubahan dasar persentase. Perlihatkan batang menyusut dua kali |
| B menjawab Rp140.000 dengan mengurangi Rp20.000 dari Rp160.000 | Memilih dasar Rp160.000, tetapi menyatakan 10% darinya Rp20.000 | Fokus pada perhitungan sepersepuluh. Bagi Rp160.000 menjadi 10 segmen |
| C menjawab Rp144.000 dengan model 0,8 × 0,9 dan dasar benar | Mengapa faktor kedua 0,9? Siswa memilih sisa 90% | Langsung ke transfer. Tawarkan visual opsional |
| D menjawab benar karena menebak atau alasan keliru | Periksa dasar dan potongan kedua | Tampilkan bukti per langkah. Hindari menyatakan penguasaan |
| E menjawab Rp56.000 | Tanyakan yang diminta dan arti Rp56.000 | Jika siswa menghitung total potongan dengan benar, fokus pada interpretasi harga akhir |
| F memberi jawaban lain, kosong atau kontradiktif | Periksa informasi harga, tujuan soal, dan satu langkah hitung | Jika ambigu, tampilkan “Kami belum tahu langkah yang membuatmu ragu”. Beri contoh umum dan opsi minta bantuan guru |

**Urutan aturan.** Validasi masukan → periksa konsistensi metode dan jawaban → cari bukti yang saling mendukung → pilih langkah paling awal yang didukung → jika tidak cukup, gunakan jalur umum. Respons angka saja tidak menentukan kategori. Jika dua tahap bermasalah, tampilkan keduanya, latih yang pertama, lalu periksa kembali. Jangan paksa semua siswa melalui lima pertanyaan.

| Adaptasi tahapan Newman | Bukti yang dapat diamati | Bantuan |
|---|---|---|
| Mengenali informasi | Memilih nominal dan urutan yang tertulis | Sorot potongan teks. Jangan menyimpulkan gangguan membaca |
| Memahami tujuan | Membedakan harga akhir dan total potongan | Pasangkan pertanyaan dengan benda dan jumlah yang dicari |
| Membuat model | Memilih dasar atau rumus | Bandingkan dua batang berurutan dengan model satu potongan |
| Menghitung | Menentukan hasil operasi setelah model benar | Sepuluh segmen, nilai per segmen dan persamaan |
| Menyatakan jawaban | Menghubungkan nilai dengan makna dan satuan | Lengkapi kalimat “Yang harus dibayar adalah …” |

Status per tahap hanya “Didukung jawaban”, “Perlu diperiksa”, “Belum diuji” atau “Bukti berbeda”. Setiap status menyimpan ID bukti. Jika pengguna membantah, jangan terus menyajikan dugaan awal sebagai fakta.

### Latihan dan kunci

| Jenjang | Soal masuk | Pemeriksaan dan interaksi | Transfer |
|---|---|---|---|
| SMP utama | Tas 200.000, diskon 20% lalu 10% | Tentukan dasar dan 10% dari 160.000. Slider membandingkan potongan bertahap dan sekaligus | Sepatu 300.000, 30% lalu 20% → 168.000. Dasar kedua 210.000 |
| SMP alternatif | Buku 100.000, 10% lalu 20% → 72.000 | Periksa dasar 90.000 dan potongan 18.000 | Kursi 400.000, 25% lalu 10% → 270.000. Dasar kedua 300.000 |
| SD | 3/4 dari 12 jeruk → 9 | Berapa kelompok sama besar? Berapa isi tiap kelompok? Bentuk 4 kelompok, lalu tandai 3 | 2/3 dari 15 kelereng → 10. Setiap kelompok 5 |
| SMA | Koin adil dilempar independen. Setelah 5 gambar, peluang angka berikutnya → 1/2 | Apakah lemparan saling memengaruhi? Berapa hasil setara pada lemparan berikut? Perlihatkan pohon peluang | Dadu adil dilempar independen. Setelah 3 kali muncul enam, peluang enam berikutnya → 1/6 |

Pada SD, pisahkan kesalahan pembagian kelompok dan banyaknya kelompok yang diambil. Pada SMA, pisahkan anggapan hasil lama mengubah peluang dan kesalahan menghitung ruang sampel. Hindari menilai peluang teoritis dari frekuensi simulasi pendek.

**Spesifikasi visual SMP.** Slider 0–50% dengan langkah 5%, nilai awal 20 dan 10. Dasar tetap 200.000. Hitung sisa pertama = harga × (100 − d1) / 100 dan akhir = sisa pertama × (100 − d2) / 100. Gunakan bilangan bulat rupiah. Batang selalu berskala terhadap harga awal. Sertakan tombol ±5, reset, label nominal dan kalimat alternatif. Uji 0+0 → 200.000, 50+50 → 50.000 dan 20+10 → 144.000.

## 06 · Desain UI/UX

**Arah visual** — buku latihan interaktif dengan ruang kosong luas, satu pertanyaan per layar dan ilustrasi yang menjelaskan matematika. Gunakan bahasa yang mengajak memeriksa langkah. Hindari emoji evaluatif, timer berjalan, papan peringkat, dan efek merah ketika salah.

| Token | Nilai dan fungsi |
|---|---|
| Warna | Kertas #F8F9F5, permukaan #FFFFFF, tinta #142D30, primer #006653, aksen #D5F5E7, perhatian #854600 di atas #FFF2D6, garis #D6E1DD |
| Tipografi | Plus Jakarta Sans lokal atau system-ui. Judul desktop 44/52, ponsel 30/38, soal 22/32, isi 16/26, angka tabular 28/36 |
| Tata letak | Maksimal 1120 px, lebar baca 680 px. Desktop 12 kolom, jarak 24 px. Ponsel satu kolom, margin 16 px. Grid 8 px, radius panel 16 px |
| Kontrol | Tombol utama hijau tua, teks putih, tinggi 48 px. Pilihan radio seluruh baris dapat diklik. Fokus terlihat 3 px dengan jarak 3 px |
| Gerak | Perubahan batang 200 ms, tanpa gerak jika pengguna mengaktifkan reduced motion. Tidak ada informasi yang hanya terlihat saat hover |
| Bahasa | Gunakan “Mari periksa angka yang dipakai” dan “Coba soal baru”. Hindari “Kamu lemah di matematika”. Format Rp dan IDR tetap menggambarkan rupiah |

### Spesifikasi layar

| Layar | Konten dan tindakan utama | Kondisi khusus |
|---|---|---|
| S01 Beranda | Logo jalur bercabang, ID/EN, judul “Temukan langkah yang membuatmu ragu”, contoh tas, tombol Coba soal | Jika ada sesi, tampilkan Lanjutkan dan Mulai ulang |
| S02 Soal | Label topik, teks soal, kotak input numerik dengan awalan Rp, pratinjau nilai, Kirim jawaban | Teks kesalahan tepat di bawah input. Sediakan “Belum tahu” |
| S03 Pemeriksaan | Soal tetap bisa dibaca, satu pertanyaan per layar, kartu pilihan, tombol Lanjut | Tidak ada pilihan otomatis. Tampilkan langkah saat ini tanpa total palsu |
| S04 Peta | Satu temuan utama, lima baris tahap, panel “Mengapa?” dan CTA Coba dengan gambar | Bukti kurang menghasilkan contoh netral |
| S05 Visual | Model batang atau segmen, nilai hidup, persamaan, reset, pertanyaan singkat | Alternatif tabel teks. Hindari petunjuk untuk soal transfer |
| S06 Transfer | Konteks baru, input, pilihan alasan, Kirim | Pembahasan baru muncul sesudah kedua respons terkunci |
| S07 Ringkasan | Dua kartu percobaan, apa yang berubah, rekomendasi dan hapus sesi | Jika keduanya salah, sarankan satu langkah spesifik untuk dibahas bersama guru |
| S08 Perbandingan | Dua contoh, respons, cabang, tombol Coba sendiri | Pada ponsel gunakan tab A/B dengan jawaban bersama tetap terlihat |
| S09 Guru | Ringkasan per tahap, filter, daftar alias, panel bukti | Data contoh ditandai pada judul dan panel rincian |

### Wireframe desktop · S05

~~~text
 NalarPath                         Latihan visual             ID / EN
 ─────────────────────────────────────────────────────────────────────
 Berapa harga setelah dua diskon?
 ┌─────────────────────────────────────┐  ┌─────────────────────────┐
 │ Harga awal               Rp200.000  │  │ Diskon pertama     20% │
 │ ████████████████████                │  │ [−] ━━━●━━━━━━━ [+]    │
 │ Sesudah diskon pertama   Rp160.000  │  │ Diskon kedua       10% │
 │ ████████████████                    │  │ [−] ━●━━━━━━━━━ [+]    │
 │ Harga akhir              Rp144.000  │  │ Atur ulang             │
 │ ██████████████▍                     │  └─────────────────────────┘
 └─────────────────────────────────────┘
 Diskon kedua memakai Rp160.000. Jadi potongannya Rp16.000.
                                               [ Coba soal baru → ]
~~~

### Wireframe ponsel · S04

~~~text
 NalarPath                   ID
 Peta langkahmu
 ──────────────────────────────
 Angka dasar berubah setelah
 diskon pertama.

 ✓ Mengenali informasi
 – Memahami tujuan   Belum diuji
 ! Membuat model     Periksa
 ✓ Menghitung
 – Jawaban akhir     Belum diuji

 [ Mengapa hasilnya begitu? ▾ ]
   Kamu memakai Rp200.000 lagi.
   Coba lihat harga setelah
   potongan pertama.

 [    Coba dengan gambar     ]
       Cara saya berbeda
~~~

Pada ponsel, tempatkan CTA sesudah konten dan pastikan keyboard virtual tidak menutup input. Setelah navigasi, pindahkan fokus ke judul layar baru. Gunakan fieldset dan legend, aria-live untuk hasil setelah perubahan kontrol selesai, label teks pada semua ikon, serta kontras teks minimal 4,5:1. Uji layar 360, 390, 768 dan 1440 px, keyboard saja dan zoom 200%.

## 07 · Tech stack dan kontrak implementasi

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Web | Next.js App Router, TypeScript strict, ekspor statis | Rute bahasa dan demo dapat dibuka langsung. Tidak perlu server untuk jalur inti |
| UI | Tailwind CSS, komponen HTML semantik, SVG responsif | Batang, segmen dan label dapat dikontrol tanpa library chart besar |
| Konten | JSON berversi, Zod saat build, kamus ID/EN | Soal, kunci, bukti, feedback dan cabang dapat ditinjau terpisah |
| State | React useReducer, sessionStorage per tab, fallback memori | Tidak membutuhkan akun siswa atau database pada demo |
| Evaluasi | Fungsi TypeScript murni, aturan eksplisit, aritmetika bilangan bulat | Dapat diuji ulang dan tetap bekerja tanpa API AI |
| QA | Vitest, Testing Library, Playwright, axe-core | Pisahkan uji logika, aksesibilitas, dan perjalanan pengguna |
| Rilis | Vercel preview dan produksi, berkas statis cadangan | Gunakan URL produksi publik stabil tanpa proteksi login. Kunci versi dependensi di lockfile |
| Setelah pilot | Supabase PostgreSQL, Auth guru, Row Level Security | Hanya jika fitur kelas memerlukan penyimpanan lintas perangkat |

**Struktur kode yang diusulkan**

~~~text
app/[locale]/            beranda, latihan, demo dan guru
content/modules/         smp-discount, sd-fractions, sma-probability
content/messages/        id dan en
domain/                  parseMoney, grade, diagnose, nextStep, summarize
components/              QuestionCard, EvidenceMap, DiscountBars, TransferForm
storage/                 sessionAdapter, schemaMigration
tests/                   fixtures, unit, journeys, accessibility
~~~

**Kontrak data dan batas kepercayaan**

| Entitas | Atribut minimum |
|---|---|
| Module | id, version, gradeBand, conceptId, promptKey, answerSpec, probeIds, rules, visualId, transferIds |
| Probe | id, stage, questionKey, options, expectedOption, evidenceCode |
| Attempt | id acak, mode practice/demo/pilot, moduleVersion, locale, state, initialValue, methodId, answers, hintsUsed |
| Finding | stage, status, evidenceIds, ruleId, practiceId, disputed |
| Transfer | itemId, firstValue, reasonId, firstCorrect, reasonCorrect, assisted, retryCount |
| Report | attemptId, findings, transfer, nextActionKey, completedAt |

- parseMoney menormalisasi format ribuan yang valid. Hanya izinkan pemisah konsisten dan kelompok tiga digit. Tolak 14.00, 1e5 dan input melebihi batas soal. Nominal salah yang masuk akal tetap diterima sebagai jawaban.
- diagnose hanya membaca respons terkunci dan aturan modul. Urutkan berdasarkan prioritas aturan, simpan alasan, pastikan cabang konflik teruji. validateContent menggagalkan build jika kunci, terjemahan, rute, atau pertanyaan transfer hilang.
- nextStep mengabaikan pengiriman ganda. Simpan keadaan sesudah setiap transisi. Jika versi skema berubah atau data rusak, tawarkan mulai ulang. Jika penyimpanan ditolak, jelaskan progress hanya bertahan selama halaman terbuka.
- Tidak ada endpoint publik pada P0. Kunci tertanam di browser sehingga produk hanya untuk latihan mandiri. P2 memerlukan pemeriksaan hak akses di server, pembatasan percobaan kode kelas, dan pemisahan data per institusi.
- Target performa P0 pada koneksi seluler simulasi adalah LCP ≤2,5 detik, CLS ≤0,1, respons kontrol lokal ≤100 ms. Laporkan hasil pengukuran sebenarnya. Jangan menjanjikan akses offline penuh.

### Privasi dan keselamatan

Tanpa nama, email, nomor sekolah, unggahan dokumen, mikrofon, rekaman sesi atau pelacak pemasaran. Jangan masukkan jawaban ke URL maupun log. Gunakan aset lokal dan cek pengaturan log hosting. Hapus respons saat pengguna memilih reset. Beri tahu siswa yang berbagi perangkat untuk menutup tab atau menghapus sesi.

Pilot dengan anak dilakukan melalui guru atau wali yang sesuai, menggunakan persetujuan yang relevan dan pilihan berhenti. Jangan menghubungi anak asing secara langsung. Jika anggota tim di bawah 18 tahun, minta izin wali sebelum menghubungi orang asing sesuai aturan kompetisi. Simpan catatan pilot anonim secara terbatas, pisahkan dari demo publik, hapus catatan mentah setelah 30 hari sebagai kebijakan pilot. Tinjau privasi dan ketentuan sekolah sebelum membuka akun anak atau analitik terpusat.

## 08 · Validasi dan metrik

**Metrik utama** adalah proporsi sesi dengan jawaban awal salah yang berakhir dengan jawaban dan alasan benar pada soal setara, tanpa bantuan pada percobaan transfer pertama. Penyebut mencakup seluruh sesi pilot valid yang awalnya salah, termasuk yang berhenti. Tampilkan juga jumlah yang selesai agar putus sesi terlihat. Jika penyebut nol, tulis “belum dapat dihitung”.

| Ukuran | Cara ukur | Sasaran eksplorasi |
|---|---|---|
| Kelancaran | Peserta menyelesaikan alur tanpa diarahkan moderator / seluruh peserta mulai | ≥80% |
| Kesepakatan guru | Kasus dengan kategori utama sama / seluruh kasus yang ditinjau, termasuk yang ambigu | ≥80% sebagai sinyal awal, laporkan jumlah kasus |
| Transfer | Rumus utama di atas, satu sesi pertama per peserta | ≥60% sebagai hipotesis, tidak dipakai sebagai klaim sebelum diuji |
| Kejelasan | Peserta mampu menjelaskan apa yang berubah setelah latihan | Catat jawaban anonim dengan persetujuan |
| Kemauan mencoba | Tutor menjadwalkan sesi lanjutan / tutor diwawancarai | Satu komitmen uji coba |
| Retensi P2 | Peserta yang benar lagi pada soal paralel hari ke-7 / peserta diuji ulang | Laporkan jumlah yang kembali |

### Protokol pilot singkat

1. Target 5–10 siswa SMP dan 1–2 guru atau tutor jika izin dan waktu tersedia. Bila akses terbatas, uji kegunaan dengan orang dewasa dan beri label jelas. Jangan menggantikan bukti belajar siswa dengan hasil orang dewasa.
2. Tanyakan “Terakhir kali salah soal diskon, bagaimana kamu tahu langkah yang keliru?” Minta guru menunjukkan cara memilih remedial pada contoh anonim.
3. Bagi urutan bentuk soal A dan B secara bergantian. Gunakan tingkat kesulitan sebanding dan periksa kesetaraan dengan guru. Siswa mengerjakan tanpa petunjuk, lalu menjelaskan cara yang digunakan.
4. Guru memberi kategori independen sebelum melihat hasil aplikasi. Catat perbedaan. Siswa mencoba bantuan visual, kemudian soal transfer sendiri.
5. Catat manual hanya kode anonim, bentuk soal, jawaban awal benar/salah, dugaan guru dan sistem, bantuan, selesai/tidak, transfer dan alasan. Mode simulasi, pengembang dan pengulangan tidak dihitung.
6. Tampilkan jumlah dan penyebut, kondisi tes dan batas sampel. Jika hasil rendah, laporkan hambatan dan perubahan produk. Tanpa kelompok pembanding, perubahan langsung tidak membuktikan efek kausal atau retensi.

**Template hasil untuk brief** — Dari [N] peserta, [A] keliru di awal. [B] dari [A] menjawab soal baru dan memberi alasan dengan benar tanpa bantuan. Guru dan aplikasi sepakat pada [C] dari [D] kasus yang ditinjau. Hapus template jika belum ada pengujian.

## 09 · Model bisnis dan distribusi

**Pilih pembeli awal yang bisa diuji.** Tutor matematika kelompok kecil rutin meninjau jawaban murid. Tanyakan berapa menit mereka habiskan untuk menentukan latihan lanjutan dan apakah ringkasan bukti menghemat waktu. Uji kebutuhan sebelum membangun sistem sekolah.

| Penawaran | Hipotesis harga | Nilai yang diuji |
|---|---|---|
| Siswa gratis | Rp0 | Tiga sesi per minggu setelah pilot. Demo kompetisi tanpa batas |
| Tutor | Rp99.000/bulan untuk satu kelas hingga 30 siswa | Ringkasan langkah, bukti dan latihan kelompok |
| Siswa Plus P2 | Rp29.000/bulan | Latihan mandiri tambahan dan pengulangan |
| Lembaga P2 | Mulai Rp499.000/bulan | Beberapa kelas dan administrasi guru |

**Simulasi unit ekonomi** — Asumsi biaya variabel Rp15.000 per tutor per bulan dan biaya tetap Rp750.000 per bulan menghasilkan kontribusi Rp84.000 per tutor. Dibutuhkan 9 tutor berbayar untuk menutup biaya tersebut. Pada 10 tutor, pendapatan Rp990.000 dan sisa Rp90.000 sebelum gaji pendiri, pajak, akuisisi serta pengembangan konten. Jika biaya variabel naik ke Rp30.000, ambang menjadi 11 tutor. Semua angka adalah asumsi, belum merupakan tagihan atau penjualan.

**Distribusi 100 siswa pertama** — Melalui jaringan guru yang dikenal, demonstrasikan satu sesi kepada 10 tutor. Target 5 tutor bersedia menguji dengan 20 siswa per tutor. Ukur undangan, aktivasi, sesi selesai, kelas kembali minggu berikutnya dan minat membeli. Jika guru tidak memakai laporan untuk memilih latihan, prioritaskan revisi alur guru sebelum memperluas paket.

| Periode | Pekerjaan | Keputusan berdasarkan bukti |
|---|---|---|
| Bulan 1 | Tinjau bank soal dengan guru, uji 2 kelas, perbaiki cabang ambigu | Tunda perluasan jika guru sering tidak sepakat |
| Bulan 2 | Uji laporan guru dan soal hari ke-7, perluas ke 5 kelas, ukur waktu persiapan remedial | Teruskan jika guru menggunakan hasil untuk memberi latihan |
| Bulan 3 | Tawarkan pilot berbayar pada tutor, bandingkan harga dan biaya, pilih modul berikutnya | Ukur pembelian dan penggunaan ulang. Prioritaskan modul berdasarkan kesulitan nyata |

## 10 · QA, risiko dan keputusan rilis

| Uji wajib | Hasil yang diharapkan |
|---|---|
| A dan B dengan 140.000 | Bukti, kategori dan visual berbeda. Keduanya mencapai transfer |
| Benar dengan alasan kuat / tebakan | Tantangan langsung / pemeriksaan lanjutan |
| 56.000, respons kontradiktif dan “belum tahu” | Jalur interpretasi atau bantuan umum tanpa label pasti |
| Ubah bahasa saat latihan, refresh dan klik kirim dua kali | Data konsisten, tidak ada duplikasi |
| Angka format lokal, input kosong, karakter acak dan nominal nol | Pratinjau atau pesan tindakan yang tepat. Nol tidak dianggap kosong |
| Transfer benar dengan alasan salah | Dicatat sebagai hasil parsial. Tidak masuk pembilang sukses |
| Hapus sesi dan buka tautan langsung | Tidak ada jawaban lama muncul. Rute kembali ke keadaan valid |
| Mode demo vs pilot | Contoh berlabel, data tidak tercampur |
| Ponsel, desktop, keyboard, zoom, tanpa penyimpanan | Langkah inti selesai, tombol dan angka terbaca |
| Produksi dari jendela privat dan jaringan berbeda | Tidak diminta login, rute dan aset dapat diakses, video dan PDF terbuka |

**Penghalang rilis** — Kunci keliru, cabang macet, data siswa terbuka, hasil fiktif tercampur, atau tautan utama tidak bisa diakses. Perbaiki atau keluarkan modul terkait. Jika waktu habis, pertahankan jalur SMP, pertanyaan pembeda, kedua visual, transfer dan ringkasan. Potong AI, akun, dasbor tambahan dan modul ekstra terlebih dahulu.

**Definition of done** — Seluruh P0 lolos uji, matematika diperiksa ulang, hasil simulasi ditandai, tautan publik diuji tanpa akun, versi produksi dibekukan, bukti pilot jujur, video dan brief memenuhi batas, serta submission berstatus terkirim.

## 11 · Strategi penjurian dan pengiriman

| Rubrik resmi | Bukti yang harus terlihat | Risiko kehilangan poin |
|---|---|---|
| Produk 30% | Juri mencoba dua jalur, menggerakkan slider dan menjawab soal baru | Demo hanya berupa animasi atau gagal saat refresh |
| Masalah dan bukti 25% | Data TKA dengan konteks, studi lokal dan temuan pilot jika ada | Menggeneralisasi studi kecil atau memakai data sintetis sebagai traction |
| Bisnis 20% | Pembeli, jalur distribusi, harga, biaya, rencana tiga bulan | Menyamakan proyeksi dengan penjualan |
| Originalitas 15% | Satu jawaban yang sama memicu dua bantuan berdasarkan bukti berbeda | Mengklaim menemukan metode Newman atau menjadi produk pertama tanpa bukti |
| Pitch 10% | Video jelas berbahasa Inggris dan subtitle, satu halaman brief dengan sumber | Terlalu banyak slide sebelum produk terlihat |

[Peraturan VentureForge](https://ventureforge.devpost.com/rules) memprioritaskan produk saat nilai seri, kemudian bukti masalah. Nilai rata-rata minimum 60 tidak menjamin hadiah. AI dapat membantu penilaian, keputusan akhir pada manusia. [Halaman kompetisi](https://ventureforge.devpost.com/) menyatakan Momen opsional.

### Storyboard video · target 2 menit 45 detik

| Waktu | Gambar dan narasi |
|---|---|
| 00:00–00:12 | Dua kartu Rp140.000. “Two students gave the same wrong answer. Would you teach them the same lesson?” |
| 00:12–00:32 | Tampilkan rerata SMP 40,34 dan satu temuan penelitian dengan sumber kecil yang terbaca. Jelaskan keterbatasan nilai akhir |
| 00:32–01:12 | Rekam produk nyata. A dan B memilih dasar berbeda. Perlihatkan bukti yang memicu rekomendasi |
| 01:12–01:45 | Geser diskon, tunjukkan sepuluh segmen, kerjakan transfer sepatu Rp168.000 dan jelaskan dasar kedua |
| 01:45–02:05 | Sajikan hasil pengujian nyata beserta penyebut atau tunjukkan metode validasi jika pilot belum dilakukan |
| 02:05–02:30 | Jelaskan tutor sebagai pembeli, harga usulan, target lima kelas dan rencana 90 hari |
| 02:30–02:45 | Kembali ke kedua siswa. “Same answer, different next steps.” Tampilkan URL demo |

### Rencana kerja WIB

| Waktu | Hasil minimum |
|---|---|
| 2 Jan 00.00–08.00 | Istirahat dan persiapan. Saat mulai, pastikan registrasi, tim, kunci soal dan akses calon penguji |
| 2 Jan 08.00–13.00 | Bangun satu jalur lengkap sampai transfer, siapkan halaman publik dan jadwalkan uji dengan izin |
| 2 Jan 13.00–19.00 | Lengkapi jalur kedua, status ambigu, visual, perbandingan dan persistensi. Deploy preview |
| 2 Jan 19.00–22.00 | Uji dua bahasa dan ponsel. Bekukan cakupan jika P0 belum stabil |
| 3 Jan 08.00–12.00 | Pilot, tinjauan guru, perbaikan dan dokumentasi. P1 hanya jika waktu cukup |
| 3 Jan 12.00–16.00 | Verifikasi produksi, susun business brief dan deskripsi Devpost |
| 3 Jan 16.00–20.00 | Rekam video, beri subtitle, ekspor dan tes akses semua tautan |
| 3 Jan 20.00–22.00 | Kirim, periksa status dan simpan bukti pengiriman |
| 4 Jan 08.00 | Batas resmi. Pertahankan tautan sampai hasil diumumkan 8 Januari pukul 09.00 WIB |

### Checklist akhir

- [ ] Pastikan seluruh peserta berstatus pelajar/mahasiswa usia minimal 13, izin wali jika di bawah 18, satu tim per orang, maksimal empat anggota dan satu proyek per tim.
- [ ] Daftarkan semua anggota sebelum tenggat dan catat kontribusi nyata masing-masing. Ungkap pekerjaan sebelumnya bila ada.
- [ ] Cantumkan track Everyday Life and Learning, tautan demo publik, video maksimal tiga menit dan business brief satu halaman berupa PDF atau tautan publik.
- [ ] Brief mencakup pengguna, bukti, alternatif saat ini, keunggulan teruji, pendapatan atau biaya, dan rencana tiga bulan. PRD ini tidak menggantikan brief.
- [ ] Sebutkan alat, bantuan AI termasuk riset dan perencanaan jika digunakan, kode eksternal, aset, lisensi dan sumber materi. Bedakan AI untuk pengembangan dari fitur aplikasi.
- [ ] Periksa semua link dalam mode privat. Jika membutuhkan login, berikan akun uji tanpa informasi pribadi. Jangan unggah data pribadi peserta pilot.
- [ ] Pastikan proyek telah dikirim dan tidak tersimpan sebagai draf. Pantau Devpost dan balas pemberitahuan pemenang selambatnya 10 Januari jika terpilih.
