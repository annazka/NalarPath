# NalarPath

Aplikasi latihan matematika visual dua bahasa. Gunakan Node.js 22.13+ dan npm. Jalankan perintah di direktori ini.

- npm ci memasang dependensi berdasarkan lockfile.
- npm run dev menjalankan mode pengembangan di http://localhost:3000.
- npm run build lalu npm start menjalankan aplikasi Next.js dengan API.
- npm test setelah build menjalankan Playwright menggunakan Edge di Windows atau Chromium di platform lain.

## Kelas dan materi

Buka /id/school/ atau /en/school/. Daftar sebagai guru untuk membuat kelas, lalu bagikan kodenya. Siswa dapat bergabung, membuat latihan pribadi, atau mengerjakan tugas. Guru dapat memeriksa nilai dan jawaban per siswa. Setiap latihan menyimpan satu hasil per pengguna.

Unggah PDF berbasis teks, DOCX, TXT hingga 3 MB atau tempel teks. Sistem memilih istilah dari kalimat untuk membuat hingga 10 soal isian. Periksa kunci sebelum menyimpan. Sistem menyimpan soal, kunci dan kutipan sumber, lalu membuang berkas asli. PDF hasil pindai membutuhkan OCR eksternal.

Di Vercel, hubungkan Neon ke proyek dan gunakan DATABASE_URL atau POSTGRES_URL untuk koneksi PostgreSQL. Backend membuat skema nalarpath saat koneksi pertama. Untuk pengembangan lokal tanpa URL, SQLite menyimpan data di data/school.db. Data SQLite terpisah dari database produksi. Nama pengguna dan kata sandi berlaku untuk akun lokal. Peran dipilih saat mendaftar.

## Demonstrasi

Buka /en/demo/ untuk kedua contoh. Bandingkan A dan B lalu coba penggeser. Di /id/practice/ coba 140000 → jumlahkan diskon → 200000 → 16000 untuk jalur dasar persentase. Bandingkan dengan 140000 → hitung dari harga baru → 160000 → 20000 untuk jalur sepersepuluh. Jawaban soal lanjutan adalah 168000 dengan alasan kedua. Gunakan /id/guru/ untuk menyaring 12 contoh sintetis.

## Batasan

Hanya satu sesi aktif per tab. Memulai ulang atau mengganti materi meminta konfirmasi jika sesi sudah berjalan. Hanya tugas yang diterbitkan lewat menu Kelas mengirimkan jawaban ke guru. Peta merupakan indikasi dari satu soal, bukan asesmen terstandardisasi. Aturan dan konten di app/content.ts, antarmuka di app/lab.tsx, ilustrasi interaktif di app/visual.tsx. Fitur kelas menggunakan API Next.js dan SQLite. Pembuatan soal berbasis aturan. Lihat NalarPath-PRD.md untuk rencana produk.

## MathLens

Buka /id/scan/ untuk kamera atau /en/example/ untuk contoh tabung. Kamera memerlukan HTTPS atau localhost. Ukuran berasal dari input pengguna. Klasifikasi bentuk merupakan perkiraan. Riwayat 15 latihan terakhir disimpan pada perangkat. Soal dapat diteruskan ke menu Kelas tanpa foto.

Model [EfficientDet Lite0 int8](https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite) dijalankan dengan MediaPipe Tasks Vision. Runtime WASM di public/vision harus mengikuti versi paket @mediapipe/tasks-vision. Lisensi dan pemberitahuan disertakan di direktori tersebut.
Untuk objek umum, MathLens memakai [U²-NetP](https://github.com/xuebinqin/U-2-Net) melalui ONNX Runtime Web dan memilih komponen latar depan terbesar. Bobot berasal dari [rilis rembg](https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx). Berkas runtime lokal di public/vision mengikuti onnxruntime-web 1.22.0. Gunakan Perbaiki siluet untuk menyunting area objek. Ketebalan merupakan estimasi visual. Rumus dan soal memakai geometri pembanding.
