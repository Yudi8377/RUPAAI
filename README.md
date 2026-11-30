# RUPAAI

**Your Look. Your Style. Your AI.**

RUPAAI is a simulator-first web/PWA prototype with 14 salon-service modules, category-specific specialist-agent routing, and experimental camera/photo previews. Camera access is opt-in; if an embedded sandbox blocks permission, the UI offers a standalone-tab retry.

## Current experience

- **Pratinjau warna rambut** — gunakan kamera browser setelah memberi izin, atau foto JPG/PNG/WebP lokal (maks. 10 MB; sisi terpanjang diubah hingga 1.280 px). Segmentasi berjalan di perangkat saat model tersedia.
- **Tiga mode untuk tiap modul** — live camera, ambil selfie/frame, atau pilih foto lokal. Modul memakai kamera depan sesuai konteks, kecuali kuku yang menyarankan kamera belakang.
- **Agen spesialis untuk 14 kategori** — kartu layanan membuka halaman modul tersendiri dengan opsi layanan, batasan/keselamatan, dan formulir konsultasi yang diarahkan melalui orchestrator ke persona agen kategori.
- **Preview lokal yang terbatas** — hair color memakai segmentasi rambut jika model tersedia; makeup/alis memakai overlay 2D eksperimental pada foto atau kamera. Kartu potong, nails, skincare, spa, dan layanan lain masih menggunakan referensi/konsultasi, bukan try-on hasil yang tervalidasi.
- **AI backend opsional** — endpoint Vercel mengarahkan teks layanan/tujuan ke spesialis. Provider OpenAI-compatible memerlukan `OPENAI_API_KEY` dan `OPENAI_MODEL`; produksi juga mensyaratkan Upstash Redis REST credentials, HMAC secret, dan kuota panggilan harian yang ditentukan sesuai anggaran provider. Semuanya hanya disimpan server-side. Pengguna harus menyetujui pengiriman teks; gambar/frame tidak dikirim ke endpoint AI. Jika provider belum dikonfigurasi, halaman tetap menampilkan checklist konsultasi statis dari data kategori lokal—bukan jawaban AI.
- **14 kategori salon umum** — cut/styling, color, perawatan rambut, scalp/head spa, texture, extensions/wigs, barber, makeup, skincare, brows/lashes, nails, hair removal/body, spa/wellness, dan konsultasi/acara. Bukan standar internasional terverifikasi, menu/harga, atau booking salon aktual.
- **Privasi** — frame dan foto diproses lokal; runtime/model visual tetap diunduh dari pihak ketiga. Teks tujuan hanya dikirim saat pengguna menyetujui dan backend AI dikonfigurasi.
- **Referensi lokal yang dapat dikelola** — setelah menekan tombol simpan, ringkasan konsultasi dan bila ada gambar hasil/frame disimpan di IndexedDB browser/perangkat ini; hapus kapan saja atau unduh ringkasan/gambar untuk dibagikan sendiri. Tidak ada sinkronisasi salon/server. Ekspor PNG dan portrait demo tetap tersedia.
- **Kejutan gaya, PWA, dan UI responsif** — kombinasi inspirasi, cache app-shell, kontrol keyboard/fokus, dan layout mobile.
- **Tipografi self-hosted** — DM Sans dan Playfair Display dibundel lokal dengan pemberitahuan lisensi SIL Open Font.

> **Batas yang diketahui:** live/photo overlays untuk warna rambut, makeup, dan alis masih eksperimental, memerlukan model pihak ketiga, dan belum diuji pada beragam perangkat/penampilan. AI provider belum dikonfigurasi pada repo; jawaban AI live belum tersedia, tetapi checklist lokal statis ditampilkan sebagai fallback dan bukan saran AI khusus kasus. Agen spesialis saat ini memakai satu endpoint/provider; belum ada model generatif lokal, external search, curated knowledge base, atau kemampuan self-training. Panduan kulit bersifat nonmedis—RUPAAI bukan dokter kulit atau sistem diagnosis. Tidak ada penggantian potongan fotorealistis, try-on kuku/skin/body yang tervalidasi, akun salon, riwayat klien bersama, booking, harga, atau operasi salon. Provenance dan lisensi komersial model rambut/wajah belum diverifikasi.

## Development

```bash
npm ci
npm run dev
npm run typecheck
npm run test:unit
npm run build
npm run test:e2e
npm audit
```

Playwright's Chromium browser is a one-time local prerequisite for `npm run test:e2e`:

```bash
npx playwright install chromium
```

Latest local validation: typecheck/build passed, 23 Vitest tests plus 6 Node API-handler tests passed, and 18 Chromium smoke tests passed. The smoke suite uses a simulated camera, covers all three module modes/local capture, IndexedDB save/reload/delete, menu navigation timing, a mocked specialist endpoint, and a missing-provider fallback (unit tests exercise all categories); model downloads are deliberately blocked. It does **not** verify real-provider integration, physical-device camera quality, real-network latency, or live visual accuracy.

## Cross-platform QA

- **Desktop:** open the HTTPS site in a modern browser; camera access requires permission.
- **Android:** use Chrome PWA installation or build the native debug APK with `npm run android:debug`. The CI APK is for QA only and is not signed for Play Store release.
- **iPhone/iPad:** use Safari and Share → Add to Home Screen. A native App Store build needs macOS/Xcode and Apple signing.
- See [cross-platform setup and limitations](docs/CROSS_PLATFORM.md) and the [release checklist](docs/RELEASE_CHECKLIST.md).

PWA installation does not make MediaPipe models or the AI endpoint fully offline. Service modules are consultation prototypes, not salon booking flows; haircut and most non-face service previews remain references.

## Product and release scope

Owner direction is Bahasa Indonesia + English for personal users and salon businesses; the first directory scope is Indonesia-wide with explicitly partial coverage, later expanding internationally. The owner chose mixed opt-in plus licensed-data sourcing, all four salon feature groups (profiles/catalogues, staff/branches/portfolio, leads/light analytics, booking/payments), and requested a pricing recommendation. The current UI and specialist responses are primarily Indonesian; English localization and response-language selection are not implemented. Specific data partners and written rights, exact plan entitlements, rollout verification operations, legal operator/support, and numeric pricing remain open. RUPAAI currently has no live salon listings, accounts, billing, booking, or global dataset. The recommended free directory/founding-salon pilot followed by a monthly salon tier is a proposal, not an approved price or implemented offer. Do not sell or describe it as complete until those decisions, model/data rights, legal review, and physical-device/deployment checks are complete. See the [salon-directory plan](docs/SALON_DIRECTORY_PLAN.md) and [release checklist](docs/RELEASE_CHECKLIST.md).
