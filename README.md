# NalarPath

Aplikasi latihan matematika visual dua bahasa. Gunakan Node.js 22+ dan npm. Jalankan perintah di direktori ini.

- npm ci memasang dependensi berdasarkan lockfile.
- npm run dev menjalankan mode pengembangan di http://localhost:3000.
- npm run build membuat situs statis dalam out/. Sajikan isi direktori ini dari akar domain.
- python -m http.server 4173 --bind 127.0.0.1 --directory out menjalankan pratinjau lokal di http://127.0.0.1:4173.
- npm test setelah build menjalankan Playwright dengan Microsoft Edge di Windows. Platform lain perlu Chromium Playwright dan perintah python. Server uji otomatis dimulai jika port 4173 belum dipakai.

## Demonstrasi

Buka /en/demo/ untuk kedua contoh. Bandingkan A dan B lalu coba penggeser. Di /id/practice/ coba 140000 → jumlahkan diskon → 200000 → 16000 untuk jalur dasar persentase. Bandingkan dengan 140000 → hitung dari harga baru → 160000 → 20000 untuk jalur sepersepuluh. Jawaban soal lanjutan adalah 168000 dengan alasan kedua. Gunakan /id/guru/ untuk menyaring 12 contoh sintetis.

## Batasan

Hanya satu sesi aktif per tab. Memulai ulang atau mengganti materi meminta konfirmasi jika sesi sudah berjalan. Tidak ada data yang dikirim ke guru. Peta merupakan indikasi dari satu soal, bukan asesmen terstandardisasi. Aturan dan konten di app/content.ts, antarmuka di app/lab.tsx, ilustrasi interaktif di app/visual.tsx. Belum ada akun, backend, layanan AI atau pembayaran. Lihat NalarPath-PRD.md untuk rencana produk.
