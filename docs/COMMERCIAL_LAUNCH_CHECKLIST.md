# RUPAAI — gerbang kesiapan komersial

Dokumen ini adalah daftar gerbang rilis yang harus ditutup dengan bukti. Status hijau pada CI hanya membuktikan langkah otomatis yang dijalankan, bukan bahwa seluruh produk siap dijual.

## Status produk saat ini

**Status: prototipe/preview terbatas — bukan simulator potongan fotorealistis atau operasi salon.**

**Arah yang sudah dikonfirmasi pemilik:** pengalaman Bahasa Indonesia + English untuk personal dan salon (fitur salon lebih tinggi), dengan target direktori Indonesia dan akhirnya internasional. Ini belum diimplementasikan sebagai akun/tiers/direktori. Sumber data, hak komersial, verifikasi, harga, wilayah rilis, dan fitur berbayar masih harus diputuskan.

Yang sudah ada:
- Empat belas halaman modul layanan dengan kamera live, capture selfie, dan unggah foto sebagai tiga mode; kamera dimulai hanya setelah tindakan pengguna.
- Profil spesialis per kategori yang diarahkan orchestrator ke endpoint AI server-side; jawaban nyata memerlukan provider/model credentials yang belum disediakan.
- Endpoint produksi sudah mensyaratkan shared Upstash rate limiter, membatasi 8 permintaan per menit per IP yang di-HMAC serta global kuota harian yang ditetapkan operator, dan menolak berjalan jika konfigurasi tidak lengkap; belum ada provider key maupun rate-limiter secrets pada deployment.
- Segmentasi warna rambut serta overlay makeup/alis 2D eksperimental di perangkat untuk foto dan kamera bila model berjalan.
- Form konsultasi meminta persetujuan sebelum mengirim teks layanan/tujuan; foto dan frame tidak dikirim ke endpoint agen.
- Panduan referensi layanan umum, UI responsif, PWA, dan Capacitor Android untuk QA; APK debug belum ditandatangani untuk distribusi.

Batasan yang wajib terlihat pada pemasaran:
- Potongan rambut, kuku, skincare, spa, dan sebagian besar layanan lain belum punya visual try-on AI tervalidasi; gunakan halaman untuk konsultasi/referensi saja. Makeup/alis dan warna rambut tetap eksperimental.
- Model rambut/wajah diunduh dari pihak ketiga; provenance serta lisensi komersialnya belum diverifikasi. Provider AI belum dikonfigurasi dan jawaban nyata belum diuji.
- Katalog 14 modul bersifat umum dan non-ekshaustif; bukan standar internasional tervalidasi, menu/harga/booking salon.
- Tidak ada listing salon aktual atau dataset nasional/global; belum ada sumber data berlisensi, alur claim/verifikasi salon, atau proses koreksi/pembaruan.
- Belum ada akun personal/salon, tier/entitlement, profil salon persisten, billing, langganan, panel admin, maupun alur dukungan operasional.
- Deployment produksi yang berstatus READY tidak otomatis membuktikan deployment itu berasal dari commit aktif terbaru.

## Gerbang rilis — jangan menandai selesai tanpa bukti

### A. Fitur inti
- [ ] Integrasikan provider hairstyle transfer fotorealistis atau model yang hak komersialnya telah diverifikasi.
- [ ] Konfigurasikan provider/model server-side di Vercel dan jalankan tes e2e nyata untuk 14 spesialis; jangan pernah mengirim API key ke bundle browser.
- [x] Implementasikan atomic shared Upstash rate limiting untuk produksi (8 permintaan/menit per HMAC-hashed IP serta kuota harian global yang ditentukan operator) dan fail-closed ketika konfigurasi tidak tersedia.
- [ ] Konfigurasikan dan uji Redis, provider spend caps, concurrency limits, bot mitigation, monitoring, serta proses respons abuse sebelum endpoint dipublikasikan.
- [ ] Validasi output setiap agen, prompt-injection handling, fallback, timeout, provider retention, dan respons aman lintas kategori.
- [ ] Jelaskan secara terpisah bahwa gambar tetap lokal sedangkan teks dikirim ke provider hanya setelah consent.
- [ ] Sediakan fallback yang jelas saat model/provider gagal, tanpa menyatakan potongan telah diterapkan.
- [ ] Jika makeup/alis atau overlay warna rambut dipasarkan, validasi foto dan live-camera eksperimental pada beragam penampilan/pencahayaan, aksesibilitas, lisensi model, dan ekspektasi hasil.
- [ ] Sebelum menambah booking/menu salon, verifikasi operator, katalog lokal, harga/durasi, kualifikasi, uji alergi/patch, sanitasi, pembatalan, dukungan, dan aturan tiap pasar. Katalog saat ini hanya contoh umum.

### B. Privasi dan keamanan
- [ ] Uji persetujuan eksplisit sebelum teks konsultasi dikirim ke provider AI; foto/frame tetap lokal. Jika unggah gambar ditambahkan kelak, minta consent terpisah.
- [ ] Konfirmasi kebijakan retensi prompt provider dan kebijakan retensi/penghapusan log yang selaras dengan implementasi sebenarnya.
- [ ] Hindari menyimpan foto wajah secara default; jangan memasukkan foto ke analitik/error logs.
- [ ] Tambahkan autentikasi, otorisasi per salon/tenant, validasi input, rate limiting, dan proteksi endpoint sebelum menyimpan data pelanggan.
- [ ] Audit dependency, secret exposure, CSP/security headers, serta aksesibilitas.
- [ ] Tinjauan hukum untuk privasi, syarat layanan, hak foto/model, lisensi aset, dan kontak pengendali data/support.

### C. Produk berbayar
- [ ] Tentukan paket, batas pemakaian, pajak/biaya, kebijakan refund, invoice, dan mekanisme pembatalan.
- [ ] Integrasikan payment provider di backend dengan verifikasi signature webhook dan idempotency.
- [ ] Jangan mengaktifkan fitur premium berdasarkan parameter dari browser saja; hak akses harus diverifikasi server-side.
- [ ] Buat onboarding salon, pengelolaan staf/role, status langganan, dan alur penghapusan akun/data.

### D. Reliabilitas dan operasi
- [ ] Browser test mencakup 14 route spesialis, ketiga mode camera/photo, izin ditolak, model/API gagal, consent, capture/export, dan mobile layout.
- [ ] Uji perangkat fisik Android/iOS: kamera depan/belakang, berbagai warna/tekstur rambut, makeup landmarks, skin tones, pencahayaan, kacamata, sudut kepala, serta tangan untuk nails.
- [ ] Ukur latensi, penggunaan memori, dan performa perangkat kelas bawah.
- [ ] Siapkan monitoring tanpa mengumpulkan frame kamera, alert, backup/restore jika backend persisten ditambahkan, dan prosedur insiden.
- [ ] Uji deployment commit terbaru melalui HTTPS, smoke test URL produksi, serta rollback yang dapat dijalankan.
- [ ] Android release ditandatangani; iOS signing/TestFlight/App Store dikerjakan di macOS/Xcode dengan akun developer yang valid.

## Deployment Vercel melalui GitHub Actions

Atas persetujuan pemilik, project preview kosong `rupaai-commercial-preview` telah dibuat di Vercel Hobby (project ID `prj_HCjNLOYinxxaHqxCfrr1YfLHU4HJ`). Project itu belum terhubung ke GitHub, belum memiliki environment variables atau deployment, dan belum live; Vercel telah menetapkan domain default `rupaai-commercial-preview.vercel.app`, tetapi belum ada konten yang dapat diakses. Setelah commit di branch aktif dipush, siapkan hanya deployment preview—jangan aktifkan produksi.

Workflow `.github/workflows/deploy-production.yml` hanya berjalan pada `main` atau manual dan menjalankan `vercel deploy --prod`. Jangan mengisi workflow produksi dengan ID project preview. Jika kelak owner menyetujui project produksi, gunakan project dan scope terpisah, lalu atur `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, dan secret `VERCEL_TOKEN` di GitHub repository settings. Jangan menyimpan token di file, commit, `.env.example`, atau variabel `VITE_*`.

## Keputusan rilis

RUPAAI boleh dipakai sebagai **preview terbatas untuk menguji recoloring rambut, overlay makeup foto eksperimental, dan referensi layanan umum** setelah URL produksi diverifikasi terhadap commit terbaru. Jangan menjualnya sebagai pemotong rambut fotorealistis, hasil rias tersertifikasi, katalog internasional lengkap, SaaS salon/booking, atau aplikasi mobile release sampai gerbang terkait di atas memiliki bukti uji dan operasional yang nyata.
