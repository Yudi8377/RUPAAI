import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('landing page renders and camera access starts only after user action', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, '__rupaaiCameraCalls', { value: 0, writable: true });
    const mediaDevices = navigator.mediaDevices;
    if (mediaDevices) {
      Object.defineProperty(mediaDevices, 'getUserMedia', {
        configurable: true,
        value: () => {
          navigator.__rupaaiCameraCalls += 1;
          return Promise.reject(new DOMException('Permission denied by browser test', 'NotAllowedError'));
        },
      });
    }
  });

  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.route('https://storage.googleapis.com/mediapipe-models/**', route => route.abort());
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Rambut baru/i })).toBeVisible();
  const startCameraButton = page.getByRole('button', { name: 'Aktifkan kamera' });
  await expect(startCameraButton).toBeVisible();
  await expect(startCameraButton).toBeInViewport();
  expect(await page.evaluate(() => navigator.__rupaaiCameraCalls)).toBe(0);

  await page.getByRole('button', { name: 'Aktifkan kamera' }).click();
  await expect(page.getByRole('alert')).toContainText('Izin kamera ditolak atau dibatasi kebijakan sandbox');
  expect(await page.evaluate(() => navigator.__rupaaiCameraCalls)).toBe(1);
  await page.getByRole('button', { name: 'Coba foto demo' }).click();
  await expect(page.locator('.photo-output')).toHaveClass(/is-visible/);
  await expect(page.locator('.photo-output')).toHaveAttribute('aria-label', 'Foto lokal Potret demo RUPAAI dengan pratinjau warna');
  expect(await page.evaluate(() => navigator.__rupaaiCameraCalls)).toBe(1);
  expect(pageErrors).toEqual([]);
});

test('embedded preview offers a standalone tab after camera permission is denied', async ({ page }) => {
  await page.addInitScript(() => {
    const mediaDevices = navigator.mediaDevices;
    if (mediaDevices) {
      Object.defineProperty(mediaDevices, 'getUserMedia', {
        configurable: true,
        value: () => Promise.reject(new DOMException('Permission denied by embedded preview test', 'NotAllowedError')),
      });
    }
  });
  await page.goto('/');
  const previewUrl = page.url();
  await page.evaluate(() => {
    const frame = document.createElement('iframe');
    frame.title = 'embedded RUPAAI preview';
    frame.allow = 'camera';
    frame.src = window.location.href;
    document.body.append(frame);
  });

  const embeddedApp = page.frameLocator('iframe[title="embedded RUPAAI preview"]');
  await embeddedApp.getByRole('button', { name: 'Aktifkan kamera' }).click();
  await expect(embeddedApp.getByRole('alert')).toContainText('Izin kamera ditolak');
  const openStandalone = embeddedApp.getByRole('link', { name: 'Buka pratinjau di tab baru' });
  await expect(openStandalone).toHaveAttribute('href', previewUrl);
  await expect(openStandalone).toHaveAttribute('target', '_blank');
  await expect(openStandalone).toHaveAttribute('rel', 'noopener noreferrer');
});


test('hair color controls are available without starting the camera', async ({ page }) => {
  const externalFontRequests = [];
  page.on('request', request => {
    if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(request.url())) externalFontRequests.push(request.url());
  });
  await page.goto('/');
  await page.evaluate(async () => { await document.fonts.ready; });
  expect(externalFontRequests).toEqual([]);
  expect(await page.evaluate(() => Array.from(document.fonts).some(font => font.family.includes('DM Sans Variable') && font.status === 'loaded'))).toBe(true);
  await expect(page.getByRole('heading', { name: /Coba warna/i })).toBeVisible();
  await expect(page.getByText('Privasi diutamakan')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Warna rambut' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('button', { name: 'Pilih warna Chocolate' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hubungkan webcam' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Simpan frame' })).toBeDisabled();
  expect(await page.evaluate(() => Boolean(navigator.mediaDevices?.getUserMedia))).toBe(true);
});


test('camera preview remains usable, explains blocked AI, and releases repeated camera sessions', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await context.grantPermissions(['camera']);
  await page.addInitScript(() => {
    window.__rupaaiCameraStreams = [];
    const mediaDevices = navigator.mediaDevices;
    const getUserMedia = mediaDevices.getUserMedia.bind(mediaDevices);
    Object.defineProperty(mediaDevices, 'getUserMedia', {
      configurable: true,
      value: async (...args) => {
        const stream = await getUserMedia(...args);
        window.__rupaaiCameraStreams.push(stream);
        return stream;
      },
    });
  });
  await page.route('https://storage.googleapis.com/mediapipe-models/**', route => route.abort());

  await page.goto('/');
  await page.getByRole('button', { name: 'Aktifkan kamera' }).click();

  await expect(page.getByText(/Model AI rambut gagal dimuat/i)).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('video.camera-video')).toHaveClass(/is-on/);
  const quickColors = page.getByRole('group', { name: 'Pilih warna rambut' });
  await expect(quickColors).toBeVisible();
  await expect(quickColors).toBeInViewport();
  await quickColors.getByRole('button', { name: 'Pilih warna Copper' }).click();
  await expect(quickColors.getByRole('button', { name: 'Pilih warna Copper' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.quick-color-label')).toContainText('Copper');
  await expect(page.getByRole('button', { name: 'Matikan kamera' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Simpan frame' })).toBeEnabled();
  expect(await page.evaluate(() => window.__rupaaiCameraStreams.length)).toBe(1);

  await page.waitForFunction(() => (document.querySelector('video.camera-video')?.videoWidth ?? 0) > 0);
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Simpan frame' }).click();
  expect((await downloadEvent).suggestedFilename()).toBe('rupaai-camera-preview.png');

  await page.getByRole('button', { name: 'Matikan kamera' }).click();
  await expect(page.locator('video.camera-video')).not.toHaveClass(/is-on/);
  expect(await page.evaluate(() => window.__rupaaiCameraStreams[0].getTracks().every(track => track.readyState === 'ended'))).toBe(true);

  await page.getByRole('button', { name: 'Aktifkan kamera' }).click();
  await expect(page.getByText(/Model AI rambut gagal dimuat/i)).toBeVisible({ timeout: 10_000 });
  expect(await page.evaluate(() => window.__rupaaiCameraStreams.length)).toBe(2);
  await page.getByRole('button', { name: 'Matikan kamera' }).click();
  expect(await page.evaluate(() => window.__rupaaiCameraStreams.every(stream => stream.getTracks().every(track => track.readyState === 'ended')))).toBe(true);
});


test('photo preview accepts a local image, keeps the camera off, and reports model failure honestly', async ({ page }) => {
  const requests = [];
  page.on('request', request => requests.push({ method: request.method(), url: request.url() }));
  await page.route('https://storage.googleapis.com/mediapipe-models/**', route => route.abort());
  await page.goto('/');
  await expect(page.locator('input[type="file"]')).toHaveCSS('width', '1px');
  await page.getByRole('button', { name: 'Foto dari perangkat' }).click();
  await page.setInputFiles('input[type="file"]', {
    name: 'unsupported.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
  });
  await expect(page.getByRole('alert')).toContainText('Pilih foto JPG, PNG, atau WebP');

  await page.setInputFiles('input[type="file"]', {
    name: 'rupaai-editorial-portrait.png',
    mimeType: 'image/png',
    buffer: await readFile(new URL('../public/images/rupaai-editorial-portrait.png', import.meta.url)),
  });

  await expect(page.locator('.photo-output')).toHaveClass(/is-visible/);
  await expect(page.locator('.photo-output')).toHaveAttribute('aria-label', 'Foto lokal rupaai-editorial-portrait.png dengan pratinjau warna');
  await expect(page.locator('.photo-status-error')).toContainText(/Warna rambut belum tersedia/);
  await page.setInputFiles('input[type="file"]', {
    name: 'unsupported.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
  });
  await expect(page.getByRole('alert')).toContainText('Pilih foto JPG, PNG, atau WebP');
  await expect(page.locator('.photo-output')).not.toHaveClass(/is-visible/);
  await page.setInputFiles('input[type="file"]', {
    name: 'rupaai-editorial-portrait.png', mimeType: 'image/png',
    buffer: await readFile(new URL('../public/images/rupaai-editorial-portrait.png', import.meta.url)),
  });
  await expect(page.locator('.photo-output')).toHaveClass(/is-visible/);
  await expect(page.getByRole('button', { name: 'Simpan foto' })).toBeDisabled();
  await expect(page.locator('.camera-disclaimer')).toContainText('Foto tidak diunggah');
  await page.getByRole('tab', { name: 'Rias wajah' }).click();
  await expect(page.locator('.makeup-error')).toContainText('Model rias wajah belum dapat dimuat');
  expect(requests.some(request => request.method !== 'GET')).toBe(false);
  expect(requests.some(request => request.url.includes('face_landmarker.task'))).toBe(true);
  await page.getByRole('button', { name: 'Hapus foto' }).click();
  await expect(page.locator('.photo-upload-prompt strong')).toHaveText('Pilih foto rambutmu');
});

test('makeup demo works without camera or a face-model download', async ({ page }) => {
  const requests = [];
  page.on('request', request => requests.push(request.url()));
  await page.route('https://storage.googleapis.com/mediapipe-models/**', route => route.abort());
  await page.goto('/');
  await page.getByRole('tab', { name: 'Rias wajah' }).click();
  await page.locator('#panel-makeup').getByRole('button', { name: 'Coba foto demo' }).click();

  await expect(page.locator('.photo-output')).toHaveClass(/is-visible/);
  await expect(page.locator('.makeup-status-ready')).toContainText('landmark contoh');
  await expect(page.locator('.photo-caption')).toContainText('Foto demo');
  await expect(page.getByRole('button', { name: 'Simpan foto' })).toBeEnabled();
  expect(requests.some(url => url.includes('face_landmarker.task'))).toBe(false);

  await page.getByRole('button', { name: 'Blush' }).click();
  const cheekPixel = () => page.locator('.photo-output').evaluate(canvas => {
    const context = canvas.getContext('2d');
    const pixel = context.getImageData(Math.round(canvas.width * 0.365), Math.round(canvas.height * 0.392), 1, 1).data;
    return Array.from(pixel).join(',');
  });
  const before = await cheekPixel();
  const rose = page.getByRole('button', { name: 'Pilih Rose untuk Blush' });
  await rose.click();
  await expect(rose).toHaveAttribute('aria-pressed', 'true');
  await page.waitForFunction(previous => {
    const canvas = document.querySelector('.photo-output');
    const pixel = canvas.getContext('2d').getImageData(Math.round(canvas.width * 0.365), Math.round(canvas.height * 0.392), 1, 1).data;
    return Array.from(pixel).join(',') !== previous;
  }, before);

  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Simpan foto' }).click();
  expect((await downloadEvent).suggestedFilename()).toBe('rupaai-photo-preview.png');
});

test('salon service guide opens separate specialist modules without pretending to book', async ({ page }) => {
  await page.goto('/#salon-services');
  const section = page.locator('#salon-services');
  await expect(page.getByRole('heading', { name: 'Kenali ragam layanan salon.' })).toBeVisible();
  await expect(section.locator('.salon-service-card')).toHaveCount(14);
  const colorService = section.getByRole('link', { name: 'Buka modul Warna rambut' });
  await expect(colorService).toHaveAttribute('href', '/?service=hair-color');
  await expect(colorService).toContainText('balayage');
  await expect(section).toContainText('bukan daftar wajib/komplet');
  await expect(section).toContainText('Ekstensi, wig & hair systems');
  await expect(section).toContainText('Barber & grooming');
  await expect(section).toContainText('Spa & body wellness');
  await expect(section.getByRole('button', { name: /Booking/i })).toHaveCount(0);

  await colorService.click();
  await expect(page).toHaveURL(/service=hair-color/);
  await expect(page.getByRole('heading', { name: 'Warna rambut' })).toBeVisible();
  await expect(page.locator('.service-agent-badge')).toContainText('Rupa Colorist');
  const modes = page.getByRole('group', { name: 'Pilih mode simulasi' });
  await expect(modes.getByRole('button', { name: 'Live camera' })).toBeVisible();
  await expect(modes.getByRole('button', { name: 'Ambil selfie' })).toBeVisible();
  await expect(modes.getByRole('button', { name: 'Pilih foto' })).toBeVisible();
  await page.getByRole('button', { name: 'Kembali ke layanan' }).click();
  await expect(page.locator('#salon-services')).toBeInViewport();
});

test('service module supports the three camera/photo modes, local capture, and consented specialist text', async ({ page, context }) => {
  await context.grantPermissions(['camera']);
  await page.addInitScript(() => {
    window.__rupaaiModuleStreams = [];
    const mediaDevices = navigator.mediaDevices;
    if (mediaDevices) {
      const getUserMedia = mediaDevices.getUserMedia.bind(mediaDevices);
      Object.defineProperty(mediaDevices, 'getUserMedia', {
        configurable: true,
        value: async (...args) => {
          const stream = await getUserMedia(...args);
          window.__rupaaiModuleStreams.push(stream);
          return stream;
        },
      });
    }
  });
  await page.route('**/api/service-agent', async route => {
    const request = route.request();
    const body = request.postDataJSON();
    expect(body.serviceId).toBe('cut-styling');
    expect(body.consent).toBe(true);
    expect(body.goal).toBe('Saya ingin mempertahankan panjang rambut.');
    expect(body).not.toHaveProperty('photo');
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
      agentName: 'Rupa Hair Stylist',
      result: { title: 'Brief konsultasi', summary: 'Bawa referensi panjang dan tekstur rambut.', preparation: ['Pilih foto inspirasi'], stylistQuestions: ['Berapa lama styling bertahan?'], safetyNote: 'Konfirmasi langsung dengan stylist.', previewPlan: 'Referensi saja; potongan tidak diganti.' },
    }) });
  });
  await page.goto('/?service=cut-styling');
  await expect(page.getByRole('heading', { name: 'Potong & styling' })).toBeVisible();
  const modes = page.getByRole('group', { name: 'Pilih mode simulasi' });
  await modes.getByRole('button', { name: 'Ambil selfie' }).click();
  await page.getByRole('button', { name: 'Aktifkan kamera depan' }).click();
  await page.waitForFunction(() => (document.querySelector('.service-live-video')?.videoWidth ?? 0) > 0);
  await page.getByRole('button', { name: 'Ambil selfie/frame' }).click();
  await expect(page.locator('.service-result-canvas')).toBeVisible();
  await expect(page.locator('.service-vision-status')).toContainText('Foto hanya menjadi referensi konsultasi');

  await modes.getByRole('button', { name: 'Pilih foto' }).click();
  await page.setInputFiles('input[type="file"]', {
    name: 'styling-reference.png', mimeType: 'image/png',
    buffer: await readFile(new URL('../public/images/rupaai-editorial-portrait.png', import.meta.url)),
  });
  await expect(page.locator('.service-result-canvas')).toBeVisible();
  await expect(page.locator('.service-vision-status')).toContainText('Foto hanya menjadi referensi konsultasi');

  const consent = page.getByLabel(/Saya setuju pilihan layanan dan teks tujuan/);
  await consent.check();
  await page.getByLabel('Apa yang ingin kamu capai atau tanyakan?').fill('Saya ingin mempertahankan panjang rambut.');
  await expect(consent).not.toBeChecked();
  await expect(page.getByRole('button', { name: 'Minta saran agen' })).toBeDisabled();
  await consent.check();
  await page.getByRole('button', { name: 'Minta saran agen' }).click();
  await expect(page.getByText('Bawa referensi panjang dan tekstur rambut.')).toBeVisible();
  await expect(page.locator('.service-agent-result')).toContainText('Rupa Hair Stylist · Brief konsultasi');
  await page.setViewportSize({ width: 320, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
});

test('PWA metadata is present and installation guidance works', async ({ page }) => {
  await page.goto('/');
  const cachedHero = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    const shellName = (await caches.keys()).find(name => name.startsWith('rupaai-shell-'));
    const shell = shellName ? await caches.open(shellName) : null;
    return registration.active?.state === 'activated'
      && Boolean(await shell?.match('/images/rupaai-editorial-portrait.png'));
  });
  expect(cachedHero).toBe(true);
  const manifest = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(manifest).toBe('/manifest.webmanifest');
  const response = await page.request.get('/manifest.webmanifest');
  expect(response.ok()).toBeTruthy();
  const data = await response.json();
  expect(data.name).toContain('RUPAAI');
  expect(data.display).toBe('standalone');
  expect(data.icons).toEqual(expect.arrayContaining([
    expect.objectContaining({ src: '/icons/rupaai-192.png', sizes: '192x192', type: 'image/png' }),
    expect.objectContaining({ src: '/icons/rupaai-maskable.png', purpose: 'maskable' }),
  ]));
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/icons/rupaai-apple-touch.png');
  const installHelpButton = page.getByRole('button', { name: 'Cara memasang' });
  await installHelpButton.click();
  const dialog = page.getByRole('dialog', { name: /Pasang untuk akses lebih cepat/i });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Add to Home Screen');

  const closeButton = dialog.getByRole('button', { name: 'Tutup' });
  const confirmButton = dialog.getByRole('button', { name: 'Mengerti' });
  await expect(closeButton).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(confirmButton).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(closeButton).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(installHelpButton).toBeFocused();
});

test('dismissed native install prompt is not reused', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    Object.defineProperty(window, '__rupaaiInstallPromptCalls', { value: 0, writable: true });
    const event = new Event('beforeinstallprompt', { cancelable: true });
    event.prompt = async () => { window.__rupaaiInstallPromptCalls += 1; };
    event.userChoice = Promise.resolve({ outcome: 'dismissed', platform: 'web' });
    window.dispatchEvent(event);
  });

  const installButton = page.getByRole('button', { name: 'Pasang aplikasi RUPAAI' });
  await expect(installButton).toHaveText('Pasang aplikasi');
  await installButton.click();
  await expect(installButton).toHaveCount(0);
  expect(await page.evaluate(() => window.__rupaaiInstallPromptCalls)).toBe(1);

  await page.getByRole('button', { name: 'Cara memasang' }).click();
  await expect(page.getByRole('dialog', { name: /Pasang untuk akses lebih cepat/i })).toBeVisible();
  expect(await page.evaluate(() => window.__rupaaiInstallPromptCalls)).toBe(1);
});

test('third-party license notices are published and linked from the app', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Lisensi pihak ketiga' })).toHaveAttribute('href', '/licenses.html');

  const response = await page.goto('/licenses.html');
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Kredit & Lisensi Pihak Ketiga' })).toBeVisible();
  await expect(page.getByText(/Ilustrasi editorial RUPAAI/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Baca lisensi DM Sans' })).toHaveAttribute('href', '/licenses/DM-Sans-OFL.txt');
  await expect(page.getByText(/Lisensi dan asal-usul kedua berkas model perlu diverifikasi/i)).toBeVisible();
  expect((await page.request.get('/licenses/Apache-2.0.txt')).status()).toBe(200);
});

test('privacy and terms accurately describe local photo processing', async ({ page }) => {
  const privacyResponse = await page.goto('/privacy.html');
  expect(privacyResponse?.status()).toBe(200);
  await expect(page.locator('main')).toContainText('Foto lokal');
  await expect(page.locator('main')).toContainText('10 MB');
  await expect(page.locator('main')).toContainText('1.280 piksel');
  await expect(page.locator('main')).toContainText('IndexedDB pada origin browser/perangkat ini');
  await expect(page.locator('main')).toContainText('Tidak ada unggahan atau sinkronisasi otomatis');
  await expect(page.locator('main')).toContainText('Foto, frame, nama file, dan pixel media tidak dikirim ke endpoint agen');

  const termsResponse = await page.goto('/terms.html');
  expect(termsResponse?.status()).toBe(200);
  await expect(page.locator('main')).toContainText('foto JPG/PNG/WebP terpilih di browser');
  await expect(page.locator('main')).toContainText('media tidak dikirim ke agen AI');
  await expect(page.locator('main')).toContainText('IndexedDB browser ini');
  await expect(page.locator('main')).toContainText('tidak disinkronkan atau dibagikan otomatis');
});

test('layout remains usable on a narrow mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Coba warna/i })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Aktifkan kamera' })).toBeVisible();
  await expect(page.locator('.studio-grid')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
});

test('mobile navigation opens and closes after choosing a section', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const menuButton = page.locator('.mobile-menu');
  const navigation = page.getByRole('navigation', { name: 'Navigasi utama' });

  await expect(menuButton).toBeVisible();
  await expect(navigation).toBeHidden();
  await menuButton.click();
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
  await expect(navigation).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  await expect(menuButton).toBeFocused();

  await menuButton.click();
  await navigation.getByRole('link', { name: 'Sebelum ke salon' }).click();
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#before-salon')).toBeInViewport();
  await expect(page.locator('#before-salon-title')).toBeFocused();
  await expect(page.locator('#before-salon')).toContainText('bukan janji hasil');
  await expect(page.getByRole('button', { name: /Konsultasi Luxury Hair Studio/i })).toHaveCount(0);
});


test('haircut and color controls update the selected reference without claiming a cut is applied', async ({ page }) => {
  await page.goto('/');
  const haircutsTab = page.getByRole('tab', { name: 'Referensi potongan' });
  const colorsTab = page.getByRole('tab', { name: 'Warna rambut' });
  await expect(colorsTab).toHaveAttribute('aria-selected', 'true');
  await haircutsTab.focus();
  await page.keyboard.press('ArrowRight');
  await expect(colorsTab).toBeFocused();
  await expect(colorsTab).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('button', { name: 'Pilih warna Copper' }).click();
  await expect(page.locator('.selection-summary')).toContainText('Copper');
  await haircutsTab.click();
  await expect(page.locator('#panel-haircuts .tab-description')).toContainText('Kartu ini referensi');
  await page.getByRole('button', { name: /Modern Pixie/i }).click();
  await expect(page.locator('.selection-summary')).toContainText('Modern Pixie');
  await expect(page.locator('.panel-footnote')).toContainText('tidak mengubah bentuk rambut');
  await page.getByRole('button', { name: 'Coba kejutan' }).click();
  await expect(page.locator('.surprise-message')).toBeVisible();
  const saveChoice = page.getByRole('button', { name: 'Simpan pilihan' });
  await saveChoice.click();
  await expect(saveChoice).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.locator('.surprise-message')).toHaveCount(0);
  await expect(saveChoice).toHaveAttribute('aria-pressed', 'false');
  await expect(colorsTab).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('button', { name: 'Pilih warna Chocolate' })).toHaveAttribute('aria-pressed', 'true');
});

test('salon category navigation is responsive without loading visual models', async ({ page }) => {
  const requests = [];
  page.on('request', request => requests.push(request.url()));
  await page.goto('/#salon-services');
  const startedAt = await page.evaluate(() => performance.now());
  await page.getByRole('link', { name: 'Buka modul Potong & styling' }).click();
  await expect(page.getByRole('heading', { name: 'Potong & styling' })).toBeVisible();
  const navigationMs = await page.evaluate(start => Math.round(performance.now() - start), startedAt);
  console.log(`Salon module first-open navigation: ${navigationMs} ms`);
  expect(navigationMs).toBeLessThan(5_000);
  expect(requests.some(url => /\/assets\/ServiceModule-[^/]+\.js/.test(url))).toBe(true);
  expect(requests.some(url => /vision_bundle|face_landmarker\.task|hair_segmenter\.tflite/i.test(url))).toBe(false);
});

test('service consultation and camera result save locally only after an explicit click', async ({ page, context }) => {
  await context.grantPermissions(['camera']);
  await page.route('**/api/service-agent', async route => {
    const body = route.request().postDataJSON();
    expect(body.serviceId).toBe('cut-styling');
    expect(body.consent).toBe(true);
    expect(body.goal).toBe('Saya ingin mempertahankan panjang rambut.');
    expect(body).not.toHaveProperty('photo');
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
      agentName: 'Rupa Hair Stylist',
      result: { title: 'Brief konsultasi', summary: 'Bawa referensi panjang dan tekstur rambut.', preparation: ['Pilih foto inspirasi'], stylistQuestions: ['Berapa lama styling bertahan?'], safetyNote: 'Konfirmasi langsung dengan stylist.', previewPlan: 'Referensi saja; potongan tidak diganti.' },
    }) });
  });

  await page.goto('/?service=cut-styling');
  await expect(page.getByText('Belum ada catatan tersimpan untuk kategori ini.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Simpan hasil sebagai referensi' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Ambil selfie' }).click();
  await page.getByRole('button', { name: 'Aktifkan kamera depan' }).click();
  await page.waitForFunction(() => (document.querySelector('.service-live-video')?.videoWidth ?? 0) > 0);
  await page.getByRole('button', { name: 'Ambil selfie/frame' }).click();
  await expect(page.locator('.service-result-canvas')).toBeVisible();
  await expect(page.locator('.service-vision-status')).toContainText('Foto hanya menjadi referensi konsultasi');
  await page.getByRole('button', { name: 'Simpan hasil sebagai referensi' }).click();
  await expect(page.locator('.service-reference-message')).toContainText('tersimpan di penyimpanan lokal');
  await expect(page.locator('.service-reference-card')).toHaveCount(1);
  await expect(page.locator('.service-reference-media img')).toBeVisible();

  const consent = page.getByLabel(/Saya setuju pilihan layanan dan teks tujuan/);
  await consent.check();
  await page.getByLabel('Apa yang ingin kamu capai atau tanyakan?').fill('Saya ingin mempertahankan panjang rambut.');
  await expect(consent).not.toBeChecked();
  await consent.check();
  await page.getByRole('button', { name: 'Minta saran agen' }).click();
  await expect(page.locator('.service-agent-result')).toContainText('Bawa referensi panjang dan tekstur rambut.');
  await page.getByRole('button', { name: 'Simpan hasil sebagai referensi' }).click();
  await expect(page.locator('.service-reference-card')).toHaveCount(2);
  await expect(page.locator('.service-reference-details').first()).toContainText('Brief konsultasi');

  const reportDownload = page.waitForEvent('download');
  await page.locator('.service-reference-actions').last().getByRole('button', { name: 'Unduh ringkasan' }).click();
  expect((await reportDownload).suggestedFilename()).toMatch(/^rupaai-referensi-cut-styling-/);

  await page.reload();
  await expect(page.locator('.service-reference-card')).toHaveCount(2);
  await expect(page.locator('.service-reference-media img')).toHaveCount(2);
  await expect(page.locator('.service-reference-media img').first()).toBeVisible();
  await expect(page.locator('.service-reference-details')).toContainText('Bawa referensi panjang dan tekstur rambut.');
  await page.getByRole('button', { name: 'Hapus referensi Precision trim' }).first().click();
  await expect(page.locator('.service-reference-card')).toHaveCount(1);
});

test('extensions and wigs shows an honest local checklist when the AI provider is unconfigured', async ({ page }) => {
  let requestCount = 0;
  await page.route('**/api/service-agent', async route => {
    requestCount += 1;
    const body = route.request().postDataJSON();
    expect(body.serviceId).toBe('extensions-wigs');
    expect(body.consent).toBe(true);
    expect(body).not.toHaveProperty('photo');
    await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({
      code: 'AI_PROVIDER_NOT_CONFIGURED',
      error: 'Agen AI belum dikonfigurasi. Aktifkan provider dengan secrets server-side sebelum peluncuran.',
    }) });
  });

  await page.goto('/?service=extensions-wigs');
  await expect(page.getByRole('heading', { name: 'Ekstensi, wig & hair systems' })).toBeVisible();
  await page.getByLabel('Apa yang ingin kamu capai atau tanyakan?').fill('Saya ingin volume tambahan yang mudah dirawat.');
  const consent = page.getByLabel(/Saya setuju pilihan layanan dan teks tujuan/);
  await consent.check();
  await page.getByRole('button', { name: 'Minta saran agen' }).click();

  const guidance = page.locator('.service-agent-result');
  await expect(guidance).toContainText('PANDUAN LOKAL · TANPA AI LIVE');
  await expect(guidance).toContainText('Checklist umum untuk Tambah panjang');
  await expect(guidance).toContainText('Tujuan yang Anda tulis tidak dianalisis oleh AI');
  await expect(guidance).toContainText('teknisi terlatih');
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(requestCount).toBe(1);

  await page.getByRole('button', { name: 'Simpan hasil sebagai referensi' }).click();
  await expect(page.locator('.service-reference-card')).toContainText('Panduan lokal · Rupa Hairpiece Specialist');
  await expect(page.locator('.service-reference-media img')).toHaveCount(0);
});
