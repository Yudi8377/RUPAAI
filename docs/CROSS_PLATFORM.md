# RUPAAI — perangkat dan distribusi

## Jalur distribusi

- **Desktop (Windows/macOS/Linux):** gunakan situs HTTPS di browser modern; kamera membutuhkan izin pengguna. PWA dapat dipasang dari browser yang mendukung instalasi.
- **Android:** PWA dapat ditambahkan dari Chrome melalui menu instalasi. Proyek Capacitor native Android kini disimpan di `android/`; workflow GitHub Actions `RUPAAI Android APK` membangun APK debug dan mengunggahnya sebagai artifact. APK debug ditujukan untuk QA internal, bukan distribusi Play Store.
- **iPhone/iPad:** gunakan Safari melalui HTTPS dan pilih Share → Add to Home Screen bila tersedia. Untuk aplikasi native, buka proyek Capacitor iOS di Xcode pada macOS, konfigurasi signing dan izin kamera, lalu uji di perangkat nyata. App Store/TestFlight memerlukan akun developer Apple dan signing yang valid.
- **Tablet:** antarmuka web responsif; pengujian harus mencakup orientasi portrait/landscape dan area sentuh.

## Kapabilitas dan batasan saat ini

- Setiap modul layanan menawarkan tiga mode: live camera, ambil selfie/frame, atau pilih foto perangkat. Kamera via `getUserMedia` memerlukan HTTPS (kecuali localhost), izin, dan perangkat kompatibel. Jika iframe sandbox menolak izin, UI menawarkan membuka preview di tab baru, tetapi ini bukan jaminan terhadap izin browser/OS. Kuku merekomendasikan kamera belakang; foto JPG/PNG/WebP maksimal 10 MB diubah hingga sisi terpanjang 1.280 px.
- Hair-color serta makeup/alis yang didukung memproses gambar lokal dengan MediaPipe; model dan runtime diunduh dari pihak ketiga. Modul layanan tidak mengunggah gambar ke agen AI. Jika pengguna memberi persetujuan, hanya pilihan layanan dan teks tujuan konsultasi dikirim melalui server ke provider AI yang telah dikonfigurasi. Tanpa konfigurasi, agen tidak aktif. Cache PWA tidak menjamin model atau AI endpoint tersedia offline.
- Foto/frame-only preview untuk kategori lain adalah referensi konsultasi, bukan simulasi hasil. Haircut cards dan modul styling belum melakukan penggantian rambut fotorealistis; perawatan skincare/spa tidak memberi diagnosis atau efek palsu.
- PWA menyediakan app shell cache dasar; pengalaman offline penuh belum dijanjikan.
- Pilihan potongan rambut tetap berupa kartu referensi. Paket lintas perangkat tidak mengubah fitur itu menjadi penggantian potongan fotorealistis.
- APK workflow menghasilkan **debug APK tanpa tanda tangan rilis**. Jangan mendistribusikannya ke pelanggan sebagai rilis komersial.
- iOS native archive, signing, TestFlight, dan App Store tidak dapat diselesaikan dari runner Linux dan membutuhkan Apple Developer account/Mac dengan Xcode.

## Build Android lokal

Proyek native Android berada di `android/` dan mengakses kamera melalui `getUserMedia` di Capacitor WebView. Untuk build debug diperlukan Node.js 20+, JDK 21, Android SDK platform 35, build-tools 35.0.0, dan lisensi SDK yang sudah diterima.

```bash
npm ci
npm run android:debug
```

Perintah tersebut membangun web assets, menjalankan `cap sync android`, lalu membangun APK debug. Hasilnya berada di `android/app/build/outputs/apk/debug/app-debug.apk`. `npm run cap:android` membuka proyek di Android Studio. Izin kamera dan fitur kamera opsional dideklarasikan di `android/app/src/main/AndroidManifest.xml`.

APK debug tidak ditandatangani untuk rilis Play Store. Sebelum distribusi publik, siapkan kunci signing yang dikelola aman melalui secret CI, buat AAB release, dan uji izin kamera serta alur instal/update pada perangkat fisik.

## QA sebelum rilis publik

1. Jalankan `npm run test:unit`, quality checks, dan Chromium smoke tests.
2. Uji kamera, fallback sandbox, foto demo, dan pemilihan foto lokal pada Android Chrome, iOS Safari, tablet, dan desktop fisik.
3. Uji izin diterima/ditolak, mulai/berhenti berulang, track terputus, rotasi layar, JPG/PNG/WebP, batas ukuran/resize, penggantian/penghapusan foto, makeup overlay pada skin tone/pose/pencahayaan yang beragam, ekspor PNG, dan kondisi jaringan buruk.
4. Pastikan frame dan foto tidak dikirim ke backend, verifikasi unduhan model rambut/wajah secara terpisah, dan evaluasi beban CPU/memori pada perangkat kelas bawah.
5. Sebelum distribusi, buat signing Android, kebijakan privasi final dan kontak dukungan, serta proses update/rollback.
