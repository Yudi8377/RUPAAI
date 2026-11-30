export type PreviewKind = 'hair-color' | 'makeup' | 'brows' | 'reference' | 'consultation';
export type CameraFacing = 'user' | 'environment';

export type SalonAgentModule = {
  id: string;
  number: string;
  title: string;
  examples: string;
  summary: string;
  agentName: string;
  agentRole: string;
  options: string[];
  previewKind: PreviewKind;
  cameraFacing: CameraFacing;
  cameraTarget: string;
  simulationNote: string;
  safetyNote: string;
};

/**
 * Service specialists are routed by id through one orchestrator endpoint.
 * They share an LLM provider when configured, but have separate scope,
 * instructions, service options, and safety constraints.
 */
export const salonAgentModules: SalonAgentModule[] = [
  {
    id: 'cut-styling', number: '01', title: 'Potong & styling',
    examples: 'Potong gunting/clipper, trim, bob, layer, wash & blow-dry, braid, curl, updo, dan styling acara.',
    summary: 'Rencanakan bentuk dan styling yang ingin dibawa ke konsultasi stylist.',
    agentName: 'Rupa Hair Stylist', agentRole: 'Agen konsultan potong dan styling rambut',
    options: ['Precision trim', 'Bob', 'Soft layers', 'Pixie', 'Braid', 'Curl styling', 'Updo acara'],
    previewKind: 'reference', cameraFacing: 'user', cameraTarget: 'Wajah dan rambut',
    simulationNote: 'Kamera dapat merekam referensi; penggantian potongan fotorealistis belum tersedia. Hasil modul berupa brief dan referensi styling, bukan prediksi potongan.',
    safetyNote: 'Panjang, tekstur, pola ikal, dan kondisi rambut perlu dinilai stylist secara langsung.',
  },
  {
    id: 'hair-color', number: '02', title: 'Warna rambut',
    examples: 'Warna menyeluruh/root retouch, gray blending, highlight/lowlights, balayage/ombré, babylights, gloss/toner, fashion colors, dan koreksi warna setelah konsultasi serta uji helai/patch bila dianjurkan.',
    summary: 'Bandingkan shade warna rambut pada foto atau preview kamera bila model tersedia.',
    agentName: 'Rupa Colorist', agentRole: 'Agen konsultasi warna dan perawatan kimia rambut',
    options: ['Chocolate', 'Mocha', 'Copper', 'Honey blonde', 'Rose brown', 'Burgundy', 'Midnight blue'],
    previewKind: 'hair-color', cameraFacing: 'user', cameraTarget: 'Rambut',
    simulationNote: 'Overlay warna memakai segmentasi rambut lokal jika model tersedia. Untuk mask lebih rapi, gunakan cahaya merata dari depan, pastikan rambut terlihat utuh, dan hindari backlight atau sorot yang terlalu kuat. Hasil tetap eksperimental dan bukan jaminan warna salon.',
    safetyNote: 'Tanyakan riwayat pewarnaan, uji alergi/patch, uji helai, dan kelayakan proses kimia kepada colorist.',
  },
  {
    id: 'hair-care', number: '03', title: 'Perawatan rambut',
    examples: 'Deep conditioning, hidrasi, bond-building, perawatan kerusakan, masker, dan saran rutinitas produk rumah.',
    summary: 'Susun pertanyaan dan target perawatan tanpa mendiagnosis kondisi rambut.',
    agentName: 'Rupa Hair Care', agentRole: 'Agen konsultasi perawatan batang rambut',
    options: ['Hidrasi', 'Kelembutan', 'Kilau', 'Perawatan setelah pewarnaan', 'Bond care'],
    previewKind: 'consultation', cameraFacing: 'user', cameraTarget: 'Rambut (opsional)',
    simulationNote: 'Kamera hanya menjadi referensi konsultasi. Modul tidak mengklaim mengukur kerusakan atau memprediksi hasil perawatan.',
    safetyNote: 'Hentikan produk yang memicu iritasi dan minta saran tenaga kesehatan untuk keluhan kulit kepala atau rambut yang menetap.',
  },
  {
    id: 'scalp-head-spa', number: '04', title: 'Kulit kepala & head spa',
    examples: 'Pembersihan atau eksfoliasi kosmetik, pijat kulit kepala, head spa, dan konsultasi nonmedis; bukan diagnosis penyakit.',
    summary: 'Jelajahi alur layanan kosmetik dan pertanyaan untuk ditanyakan kepada penyedia.',
    agentName: 'Rupa Scalp Guide', agentRole: 'Agen panduan layanan kulit kepala nonmedis',
    options: ['Head spa', 'Pijat kulit kepala', 'Pembersihan kosmetik', 'Konsultasi rutin'],
    previewKind: 'consultation', cameraFacing: 'user', cameraTarget: 'Kepala (opsional)',
    simulationNote: 'Kamera tidak dapat mendiagnosis kondisi kulit kepala. Simulasi menampilkan alur konsultasi, bukan hasil medis.',
    safetyNote: 'Untuk gatal, luka, rambut rontok berat, atau keluhan berulang, konsultasikan ke tenaga kesehatan yang sesuai.',
  },
  {
    id: 'texture-smoothing', number: '05', title: 'Tekstur & smoothing',
    examples: 'Perm, layanan pengeritingan, relaxer, pelurusan kimia, smoothing, dan perawatan keratin sesuai evaluasi profesional.',
    summary: 'Bandingkan pertanyaan tentang perubahan tekstur dan perawatan kimia.',
    agentName: 'Rupa Texture Specialist', agentRole: 'Agen konsultasi layanan tekstur rambut',
    options: ['Soft wave', 'Defined curl', 'Smoothing', 'Pelurusan', 'Perm'],
    previewKind: 'reference', cameraFacing: 'user', cameraTarget: 'Rambut',
    simulationNote: 'Hasil tekstur kimia tidak disimulasikan fotorealistis; kamera hanya referensi gaya dan kondisi awal.',
    safetyNote: 'Kecocokan bahan bergantung riwayat kimia, kondisi rambut, dan evaluasi stylist; jangan melakukan proses kimia tanpa konsultasi.',
  },
  {
    id: 'extensions-wigs', number: '06', title: 'Ekstensi, wig & hair systems',
    examples: 'Konsultasi kecocokan, pemasangan, penataan, perawatan, pelepasan ekstensi, wig, atau hairpiece jika teknisi terlatih tersedia.',
    summary: 'Buat brief panjang, volume, warna, dan jenis attachment untuk dibahas dengan teknisi.',
    agentName: 'Rupa Hairpiece Specialist', agentRole: 'Agen konsultasi ekstensi dan hair system',
    options: ['Tambah panjang', 'Tambah volume', 'Wig fitting', 'Hairpiece', 'Maintenance'],
    previewKind: 'reference', cameraFacing: 'user', cameraTarget: 'Kepala dan rambut',
    simulationNote: 'Kamera membantu melihat referensi umum; ukuran, attachment, dan kecocokan hairpiece harus diperiksa langsung.',
    safetyNote: 'Pemasangan, ketegangan, perawatan, dan pelepasan perlu mengikuti panduan teknisi terlatih.',
  },
  {
    id: 'barber-grooming', number: '07', title: 'Barber & grooming',
    examples: 'Fade, taper, clipper cut, beard trim/shaping, line-up, dan cukur; layanan, alat, dan kualifikasi bergantung penyedia.',
    summary: 'Siapkan referensi potongan pendek, garis rambut, atau bentuk grooming.',
    agentName: 'Rupa Barber', agentRole: 'Agen konsultasi barber dan grooming',
    options: ['Fade', 'Taper', 'Clipper cut', 'Beard trim', 'Beard shaping', 'Line-up'],
    previewKind: 'reference', cameraFacing: 'user', cameraTarget: 'Wajah, rambut, dan janggut',
    simulationNote: 'Preview kamera menjadi referensi saja; belum ada penggantian rambut atau janggut pada foto.',
    safetyNote: 'Komunikasikan panjang guard, bentuk garis, sensitivitas kulit, dan sanitasi alat kepada barber.',
  },
  {
    id: 'makeup', number: '08', title: 'Rias wajah',
    examples: 'Rias natural/sehari-hari, evening, editorial/foto, acara, dan trial bridal; konfirmasi kebersihan alat dan produk.',
    summary: 'Eksplorasi shade rias pada foto atau kamera sebagai overlay visual eksperimental.',
    agentName: 'Rupa Makeup Artist', agentRole: 'Agen konsultasi makeup dan tampilan acara',
    options: ['Natural', 'Rose glow', 'Soft glam', 'Evening', 'Bridal trial'],
    previewKind: 'makeup', cameraFacing: 'user', cameraTarget: 'Wajah',
    simulationNote: 'Overlay 2D eksperimental; demo memakai landmark contoh, foto pribadi/live memerlukan model wajah dan hasilnya bukan rias profesional.',
    safetyNote: 'Pilih produk yang sesuai preferensi dan kondisi pribadi; pastikan kebersihan alat dan hentikan pemakaian jika terjadi iritasi.',
  },
  {
    id: 'facial-skincare', number: '09', title: 'Wajah & skincare',
    examples: 'Facial kosmetik, pembersihan, eksfoliasi nonmedis, hidrasi, masker, dan pijat wajah; bukan perawatan medis atau diagnosis.',
    summary: 'Rencanakan preferensi facial kosmetik dan pertanyaan tentang bahan atau sensitivitas.',
    agentName: 'Rupa Skin Guide', agentRole: 'Agen informasi facial kosmetik nonmedis',
    options: ['Pembersihan lembut', 'Hidrasi', 'Masker', 'Facial relaksasi', 'Konsultasi produk'],
    previewKind: 'consultation', cameraFacing: 'user', cameraTarget: 'Wajah (opsional)',
    simulationNote: 'Tidak ada analisis kulit atau perubahan kulit palsu. Kamera hanya untuk referensi konsultasi yang dipilih pengguna.',
    safetyNote: 'Agen tidak mendiagnosis atau meresepkan. Untuk kondisi medis, reaksi, atau nyeri, hubungi tenaga kesehatan berizin.',
  },
  {
    id: 'brows-lashes', number: '10', title: 'Alis & bulu mata',
    examples: 'Bentuk/tint alis, brow lamination, lash tint/lift, dan ekstensi bulu mata sesuai pelatihan serta aturan setempat.',
    summary: 'Lihat overlay referensi alis eksperimental dan susun preferensi untuk teknisi.',
    agentName: 'Rupa Brow & Lash Artist', agentRole: 'Agen konsultasi alis dan bulu mata',
    options: ['Natural brow', 'Defined brow', 'Brow tint', 'Lash lift', 'Lash extension'],
    previewKind: 'brows', cameraFacing: 'user', cameraTarget: 'Mata dan alis',
    simulationNote: 'Landmark wajah dapat membantu overlay alis 2D; simulasi lash lift/extension fotorealistis belum tersedia.',
    safetyNote: 'Layanan dekat mata memerlukan teknisi terlatih, produk yang sesuai, patch test bila dianjurkan, dan kebersihan alat.',
  },
  {
    id: 'nails', number: '11', title: 'Kuku & nail art',
    examples: 'Manikur, pedikur, gel polish, akrilik/dip, ekstensi kuku, perawatan kutikula, dan nail art.',
    summary: 'Pilih warna atau referensi nail art untuk dibawa ke nail artist.',
    agentName: 'Rupa Nail Artist', agentRole: 'Agen konsultasi warna dan desain kuku',
    options: ['Sheer nude', 'Classic red', 'French tip', 'Gel color', 'Nail art', 'Manicure'],
    previewKind: 'reference', cameraFacing: 'environment', cameraTarget: 'Tangan/kuku dengan kamera belakang',
    simulationNote: 'Untuk foto kuku gunakan kamera belakang atau unggah foto tangan. Belum ada segmentasi tangan atau try-on kuku yang tervalidasi.',
    safetyNote: 'Tanyakan sanitasi alat, ventilasi produk, kondisi kuku, dan perawatan setelah layanan kepada penyedia.',
  },
  {
    id: 'hair-removal', number: '12', title: 'Hair removal & body care',
    examples: 'Waxing, sugaring, threading, dan perawatan tubuh kosmetik sesuai persetujuan pelanggan dan kualifikasi penyedia.',
    summary: 'Baca alur persiapan dan pertanyaan tentang area layanan serta sensitivitas kulit.',
    agentName: 'Rupa Body Care Guide', agentRole: 'Agen informasi hair removal nonmedis',
    options: ['Waxing', 'Sugaring', 'Threading', 'Perawatan tubuh kosmetik'],
    previewKind: 'consultation', cameraFacing: 'user', cameraTarget: 'Tidak memerlukan kamera',
    simulationNote: 'Efek hair removal tidak diprediksi melalui kamera; modul memberi panduan persiapan dan konsultasi saja.',
    safetyNote: 'Konfirmasi area, kontraindikasi, kebersihan, persetujuan, dan aftercare dengan penyedia; bukan saran medis.',
  },
  {
    id: 'spa-wellness', number: '13', title: 'Spa & body wellness',
    examples: 'Pijat relaksasi, body scrub, atau body wrap hanya jika ditawarkan oleh tenaga berkualifikasi/berizin sesuai hukum setempat.',
    summary: 'Susun preferensi kenyamanan, tekanan, dan pertanyaan untuk penyedia spa.',
    agentName: 'Rupa Spa Guide', agentRole: 'Agen informasi pengalaman spa nonmedis',
    options: ['Pijat relaksasi', 'Body scrub', 'Body wrap', 'Ritual spa'],
    previewKind: 'consultation', cameraFacing: 'user', cameraTarget: 'Tidak memerlukan kamera',
    simulationNote: 'Kamera tidak dapat mensimulasikan efek pijat atau spa; agen hanya membantu merencanakan pengalaman dan preferensi.',
    safetyNote: 'Pastikan layanan, kualifikasi, persetujuan, dan kebersihan; sampaikan kebutuhan kesehatan langsung ke penyedia.',
  },
  {
    id: 'consultation-events', number: '14', title: 'Konsultasi & layanan acara',
    examples: 'Konsultasi rambut/warna, patch atau strand test, trial rambut/rias, serta paket bridal/acara atau grup jika salon menyediakannya.',
    summary: 'Buat rencana layanan dan daftar pertanyaan sebelum konsultasi acara.',
    agentName: 'Rupa Event Planner', agentRole: 'Agen perencana konsultasi kecantikan dan acara',
    options: ['Trial bridal', 'Styling acara', 'Paket grup', 'Konsultasi warna', 'Rencana bertahap'],
    previewKind: 'reference', cameraFacing: 'user', cameraTarget: 'Wajah dan rambut (opsional)',
    simulationNote: 'Kamera dapat menjadi moodboard lokal; paket, durasi, harga, dan ketersediaan wajib dikonfirmasi ke salon.',
    safetyNote: 'Tidak ada pemesanan otomatis. Konfirmasi jadwal, harga, deposit, pembatalan, dan layanan langsung dengan penyedia.',
  },
];

export function getSalonAgentModule(id: string | null | undefined): SalonAgentModule | undefined {
  if (!id) return undefined;
  return salonAgentModules.find(module => module.id === id);
}
