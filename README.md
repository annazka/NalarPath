# NalarPath

Aplikasi latihan matematika visual dua bahasa. Gunakan Node.js 22.13+ dan npm. Jalankan perintah di direktori ini.

- npm ci memasang dependensi berdasarkan lockfile.
- npm run dev menjalankan mode pengembangan di http://localhost:3000.
- npm run build lalu npm start menjalankan aplikasi Next.js dengan API.
- npm test setelah build menjalankan Playwright menggunakan Edge di Windows atau Chromium di platform lain. Tes memakai port 4182 dan SQLite sementara, bukan data/ atau Neon. Tes berlabel MOCK AI tidak menjalankan model.

## Kelas dan materi

Buka /id/school/ atau /en/school/. Daftar sebagai guru untuk membuat kelas, lalu bagikan kodenya. Siswa dapat bergabung, membuat latihan pribadi, atau mengerjakan tugas. Guru dapat memeriksa nilai dan jawaban per siswa. Setiap latihan menyimpan satu hasil per pengguna.

Unggah PDF berbasis teks, DOCX, TXT hingga 3 MB atau tempel teks. Server mengekstrak teks (maksimal 40 halaman PDF dan 60.000 karakter) lalu membuang berkas asli. PDF hasil pindai membutuhkan OCR eksternal. Ada dua metode pembuatan soal:

- Mode cepat memilih istilah dari kalimat untuk membuat hingga 10 isian. Berjalan di server, tanpa AI.
- AI lokal membuat pilihan ganda atau isian beserta pembahasan di browser lewat WebGPU. Materi tidak dikirim ke penyedia model.

Periksa soal, kunci, dan pembahasan sebelum menyimpan. Sistem menyimpan soal, kunci, pembahasan dan kutipan sebagai array JSON di quizzes.body. Sebelum jawaban dikirim, API hanya mengirim type, prompt dan options. Siswa yang membuka latihannya sendiri juga mengerjakan dulu sebelum melihat kunci. Kuis lama tanpa type dibaca sebagai isian.

### AI lokal

| | shader-f16 tersedia | tanpa shader-f16 |
| --- | --- | --- |
| ID model | Qwen2.5-1.5B-Instruct-q4f16_1-MLC | Qwen2.5-1.5B-Instruct-q4f32_1-MLC |
| Unduhan | sekitar 880 MB | sekitar 880 MB |
| Memori GPU menurut WebLLM | 1.630 MB | 1.889 MB |

ID, memori, dan konteks 4.096 token berasal dari prebuiltAppConfig di @mlc-ai/web-llm 0.2.89. Ukuran unduhan berasal dari halaman repositori mlc-ai di Hugging Face. WebLLM dan Qwen2.5-1.5B-Instruct berlisensi Apache-2.0. Bobot diunduh dari Hugging Face dan pustaka WASM dari GitHub setelah pengguna setuju, lalu disimpan di cache browser. Pustaka WebLLM (sekitar 6 MB) hanya dimuat di dalam Web Worker.

Soal AI diterima jika formatnya valid, kutipannya ada di materi, tidak berulang, dan operasi hitung sederhana di pembahasan benar. Soal yang gagal dicoba ulang sekali. Pemeriksaan ini tidak menjamin isi soal benar. Kualitas bahasa Indonesia dan hasil hitung model belum diuji pada perangkat WebGPU nyata.

Kode: app/quiz.ts (validasi bersama), app/ai.ts dan app/ai.worker.ts (engine), app/create.tsx (antarmuka).

Di Vercel, hubungkan Neon ke proyek dan gunakan DATABASE_URL atau POSTGRES_URL untuk koneksi PostgreSQL. Backend membuat skema nalarpath saat koneksi pertama. Untuk pengembangan lokal tanpa URL, SQLite menyimpan data di data/school.db. Data SQLite terpisah dari database produksi. Nama pengguna dan kata sandi berlaku untuk akun lokal. Peran dipilih saat mendaftar.

## Demonstrasi

Buka /en/demo/ untuk kedua contoh. Bandingkan A dan B lalu coba penggeser. Di /id/practice/ coba 140000 → jumlahkan diskon → 200000 → 16000 untuk jalur dasar persentase. Bandingkan dengan 140000 → hitung dari harga baru → 160000 → 20000 untuk jalur sepersepuluh. Jawaban soal lanjutan adalah 168000 dengan alasan kedua. Gunakan /id/guru/ untuk menyaring 12 contoh sintetis.

## Batasan

Hanya satu sesi aktif per tab. Memulai ulang atau mengganti materi meminta konfirmasi jika sesi sudah berjalan. Hanya tugas yang diterbitkan lewat menu Kelas mengirimkan jawaban ke guru. Peta merupakan indikasi dari satu soal, bukan asesmen terstandardisasi. Aturan dan konten di app/content.ts, antarmuka di app/lab.tsx, ilustrasi interaktif di app/visual.tsx. Fitur kelas menggunakan API Next.js dan SQLite. Label metode pembuatan soal hanya tampil di pratinjau dan tidak ikut disimpan. Lihat NalarPath-PRD.md untuk rencana produk.
