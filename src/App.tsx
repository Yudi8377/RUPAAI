import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { clearHairOverlay, createHairSegmenter, renderHairColor, renderHairPhotoColor, segmentHairPhoto, type HairPhotoMask } from './hairVision';
import { clearMakeupCanvas, createFaceLandmarker, DEMO_FACE_GEOMETRY, detectFaceGeometry, renderMakeupOnPhoto, type FaceGeometry, type MakeupPalette, type MakeupProduct } from './makeupVision';
import { Aperture, ArrowUpRight, Check, CircleHelp, Download, Heart, Image, Menu, Palette, RefreshCw, Scissors, ShieldCheck, Shuffle, Sparkles, Trash2, Video, VideoOff, WandSparkles, X } from 'lucide-react';
import { getSalonAgentModule, salonAgentModules } from './salonAgents';

const loadServiceModule = () => import('./ServiceModule');
const ServiceModule = lazy(loadServiceModule);
const prefetchServiceModule = () => { void loadServiceModule().catch(() => undefined); };

type Look = { id: string; name: string; note: string; tone: string };
type PreviewSource = 'camera' | 'photo';
type StudioTab = 'haircuts' | 'colors' | 'makeup';
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform?: string }> };
const looks: Look[] = [
  { id: 'bob', name: 'French Bob', note: 'Rapi · berkarakter', tone: 'bob' },
  { id: 'layers', name: 'Soft Layers', note: 'Lembut · natural', tone: 'layers' },
  { id: 'pixie', name: 'Modern Pixie', note: 'Ringkas · ekspresif', tone: 'pixie' },
  { id: 'waves', name: 'Hollywood Waves', note: 'Bergelombang · glamor', tone: 'waves' },
  { id: 'curly', name: 'Defined Curls', note: 'Keriting · bertekstur', tone: 'curly' },
  { id: 'long', name: 'Long & Sleek', note: 'Panjang · polished', tone: 'long' },
];
const colors = [
  { name: 'Espresso', value: '#30221e' }, { name: 'Soft Black', value: '#1d1b1a' },
  { name: 'Chocolate', value: '#5a3829' }, { name: 'Mocha', value: '#714c3c' },
  { name: 'Chestnut', value: '#8b5133' }, { name: 'Auburn', value: '#793c2d' },
  { name: 'Copper', value: '#bd6841' }, { name: 'Honey Blonde', value: '#d5ae6b' },
  { name: 'Beige Blonde', value: '#d6c4a2' }, { name: 'Ash Blonde', value: '#b4a48c' },
  { name: 'Rose Brown', value: '#aa6e72' }, { name: 'Burgundy', value: '#6e294b' },
  { name: 'Midnight Blue', value: '#343b57' },
];
const surprisePairs = [
  { color: '#714c3c', look: 'layers', title: 'Mocha Layers', note: 'Hangat dan effortless' },
  { color: '#bd6841', look: 'waves', title: 'Copper Waves', note: 'Berani dengan kilau tembaga' },
  { color: '#d5ae6b', look: 'bob', title: 'Honey Bob', note: 'Cerah dengan bentuk yang rapi' },
  { color: '#aa6e72', look: 'pixie', title: 'Rose Pixie', note: 'Modern dengan sentuhan rose' },
  { color: '#6e294b', look: 'curly', title: 'Burgundy Curls', note: 'Warna kaya untuk tekstur ikal' },
  { color: '#793c2d', look: 'long', title: 'Auburn Lengths', note: 'Klasik dengan nuansa merah hangat' },
];
const makeupProductLabels: Record<MakeupProduct, string> = {
  base: 'Tint dasar', contour: 'Kontur', blush: 'Blush', eyes: 'Mata', brows: 'Alis', lips: 'Bibir', highlight: 'Highlight',
};
const makeupColors: Record<MakeupProduct, { name: string; value: string }[]> = {
  base: [
    { name: 'Porcelain', value: '#f2ddcf' }, { name: 'Light neutral', value: '#e3c4ad' },
    { name: 'Medium warm', value: '#c99572' }, { name: 'Tan', value: '#a76f51' }, { name: 'Deep', value: '#704832' },
  ],
  contour: [
    { name: 'Taupe', value: '#896d5c' }, { name: 'Warm bronze', value: '#87543d' }, { name: 'Deep cocoa', value: '#5e382b' },
  ],
  blush: [
    { name: 'Peach', value: '#e88a72' }, { name: 'Rose', value: '#c96872' }, { name: 'Berry', value: '#a84f70' }, { name: 'Terracotta', value: '#c46b4c' },
  ],
  eyes: [
    { name: 'Soft taupe', value: '#8c7367' }, { name: 'Bronze', value: '#a66d43' }, { name: 'Mauve', value: '#9b687b' }, { name: 'Plum', value: '#68415d' },
  ],
  brows: [
    { name: 'Espresso', value: '#38251f' }, { name: 'Chocolate', value: '#5a3829' }, { name: 'Soft black', value: '#292321' }, { name: 'Chestnut', value: '#865339' },
  ],
  lips: [
    { name: 'Nude rose', value: '#bd7771' }, { name: 'Classic red', value: '#b54449' }, { name: 'Coral', value: '#d26a57' }, { name: 'Berry', value: '#813d58' }, { name: 'Mocha', value: '#925a4f' },
  ],
  highlight: [
    { name: 'Champagne', value: '#e5c69b' }, { name: 'Pearl', value: '#f2dfc9' }, { name: 'Bronze glow', value: '#c08b61' },
  ],
};
const makeupPresets: { id: string; name: string; note: string; palette: MakeupPalette }[] = [
  { id: 'natural', name: 'Natural', note: 'Warna lembut sehari-hari', palette: { base: '#e3c4ad', contour: '#896d5c', blush: '#e88a72', eyes: '#8c7367', brows: '#5a3829', lips: '#bd7771', highlight: '#e5c69b', intensity: 0.52 } },
  { id: 'rose', name: 'Rose glow', note: 'Nuansa rose yang segar', palette: { base: '#e3c4ad', contour: '#896d5c', blush: '#c96872', eyes: '#9b687b', brows: '#5a3829', lips: '#a84f70', highlight: '#f2dfc9', intensity: 0.58 } },
  { id: 'bronze', name: 'Soft glam', note: 'Bronze dan definisi lembut', palette: { base: '#c99572', contour: '#87543d', blush: '#c46b4c', eyes: '#a66d43', brows: '#38251f', lips: '#925a4f', highlight: '#c08b61', intensity: 0.66 } },
  { id: 'evening', name: 'Evening', note: 'Warna lebih tegas untuk acara', palette: { base: '#a76f51', contour: '#5e382b', blush: '#a84f70', eyes: '#68415d', brows: '#292321', lips: '#813d58', highlight: '#e5c69b', intensity: 0.72 } },
];
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const MAX_PHOTO_EDGE = 1280;
export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const photoImageRef = useRef<HTMLCanvasElement | null>(null);
  const photoCanvasRef = useRef<HTMLCanvasElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const photoUrlRef = useRef<string | null>(null);
  const demoPhotoRequestRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const activeColorRef = useRef(colors[2].value);
  const [sourceMode, setSourceMode] = useState<PreviewSource>('camera');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFileName, setPhotoFileName] = useState('');
  const [photoIsDemo, setPhotoIsDemo] = useState(false);
  const [photoLoaded, setPhotoLoaded] = useState(false);
  const [photoDimensions, setPhotoDimensions] = useState<{ width: number; height: number } | null>(null);
  const [photoMask, setPhotoMask] = useState<HairPhotoMask | null>(null);
  const [photoStatus, setPhotoStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [photoError, setPhotoError] = useState('');
  const [faceGeometry, setFaceGeometry] = useState<FaceGeometry | null>(null);
  const [makeupStatus, setMakeupStatus] = useState<'idle' | 'loading' | 'ready' | 'error' | 'no-face'>('idle');
  const [makeupError, setMakeupError] = useState('');
  const [makeupProduct, setMakeupProduct] = useState<MakeupProduct>('lips');
  const [makeupPresetId, setMakeupPresetId] = useState('natural');
  const [makeupPalette, setMakeupPalette] = useState<MakeupPalette>(makeupPresets[0].palette);
  const [surpriseMessage, setSurpriseMessage] = useState('');
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [visionStatus, setVisionStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [visionError, setVisionError] = useState('');
  const [activeLook, setActiveLook] = useState('layers');
  const [activeColor, setActiveColor] = useState(colors[2].value);
  const [tab, setTab] = useState<StudioTab>('colors');
  const [saved, setSaved] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installHelp, setInstallHelp] = useState(false);
  const [appInstalled, setAppInstalled] = useState(window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
  const [activeServiceId, setActiveServiceId] = useState(() => new URLSearchParams(window.location.search).get('service'));

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
  }, []);
  useEffect(() => {
    const onPopState = () => setActiveServiceId(new URLSearchParams(window.location.search).get('service'));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => { event.preventDefault(); setInstallPrompt(event as InstallPromptEvent); };
    const onInstalled = () => { setAppInstalled(true); setInstallPrompt(null); setInstallHelp(false); };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onBeforeInstall); window.removeEventListener('appinstalled', onInstalled); };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setMobileMenuOpen(false);
      mobileMenuButtonRef.current?.focus();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!installHelp) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const getFocusableElements = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ));
    getFocusableElements()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setInstallHelp(false);
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = getFocusableElements();
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus();
    };
  }, [installHelp]);

  async function handleInstallApp() {
    const promptEvent = installPrompt;
    if (!promptEvent) { setInstallHelp(true); return; }

    // beforeinstallprompt is a one-shot event. Clear it even when the user dismisses it.
    setInstallPrompt(null);
    try {
      await promptEvent.prompt();
      await promptEvent.userChoice;
    } catch {
      setInstallHelp(true);
    }
  }
  useEffect(() => {
    activeColorRef.current = activeColor;
    if (visionStatus === 'ready' && videoRef.current && overlayRef.current) {
      // The animation loop reads this ref, so color changes do not reload the model.
    }
  }, [activeColor, visionStatus]);

  useEffect(() => {
    if (!cameraOn) {
      setVisionStatus('idle');
      clearHairOverlay(overlayRef.current);
      return;
    }
    let cancelled = false;
    let frame = 0;
    let lastInference = 0;
    let segmenter: Awaited<ReturnType<typeof createHairSegmenter>> | null = null;
    setVisionError('');
    setVisionStatus('loading');
    createHairSegmenter().then(instance => {
      if (cancelled) { instance.close(); return; }
      segmenter = instance;
      setVisionStatus('ready');
      const tick = (now: number) => {
        if (cancelled) return;
        if (now - lastInference >= 140 && videoRef.current && overlayRef.current && segmenter) {
          lastInference = now;
          try {
            renderHairColor(segmenter, videoRef.current, overlayRef.current, activeColorRef.current, now);
          } catch (error) {
            setVisionError(error instanceof Error ? error.message : 'Proses segmentasi rambut gagal. Mulai ulang kamera untuk mencoba lagi.');
            setVisionStatus('error');
            clearHairOverlay(overlayRef.current);
            return;
          }
        }
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }).catch(error => {
      if (!cancelled) {
        setVisionError(error instanceof Error ? error.message : 'Model AI gagal dimuat. Periksa koneksi internet lalu coba lagi.');
        setVisionStatus('error');
      }
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      segmenter?.close();
      clearHairOverlay(overlayRef.current);
    };
  }, [cameraOn]);

  useEffect(() => {
    if (!photoLoaded || !photoImageRef.current) return;
    const imageCanvas = photoImageRef.current;
    const outputCanvas = photoCanvasRef.current;
    if (!outputCanvas) return;
    outputCanvas.width = imageCanvas.width;
    outputCanvas.height = imageCanvas.height;
    outputCanvas.getContext('2d')?.drawImage(imageCanvas, 0, 0);
  }, [photoLoaded, photoUrl, sourceMode]);

  useEffect(() => {
    const imageCanvas = photoImageRef.current;
    if (!photoUrl || !photoLoaded || !imageCanvas) return;
    let cancelled = false;
    let segmenter: Awaited<ReturnType<typeof createHairSegmenter>> | null = null;
    setPhotoMask(null);
    setPhotoError('');
    setPhotoStatus('loading');

    createHairSegmenter('IMAGE').then(instance => {
      if (cancelled) { instance.close(); return; }
      segmenter = instance;
      const mask = segmentHairPhoto(instance, imageCanvas);
      if (cancelled) return;
      instance.close();
      segmenter = null;
      setPhotoMask(mask);
      setPhotoStatus('ready');
    }).catch(error => {
      if (cancelled) return;
      setPhotoError(error instanceof Error ? error.message : 'Foto tidak dapat diproses. Coba gambar JPG, PNG, atau WebP lain.');
      setPhotoStatus('error');
    });

    return () => {
      cancelled = true;
      segmenter?.close();
      clearHairOverlay(photoCanvasRef.current);
    };
  }, [photoLoaded, photoUrl]);

  useEffect(() => {
    if (sourceMode !== 'photo' || tab !== 'makeup' || !photoUrl || !photoLoaded) return;
    if (faceGeometry) {
      setMakeupStatus('ready');
      return;
    }
    if (photoIsDemo) {
      setFaceGeometry(DEMO_FACE_GEOMETRY);
      setMakeupError('');
      setMakeupStatus('ready');
      return;
    }

    const imageCanvas = photoImageRef.current;
    if (!imageCanvas) return;
    let cancelled = false;
    let landmarker: Awaited<ReturnType<typeof createFaceLandmarker>> | null = null;
    setMakeupError('');
    setMakeupStatus('loading');
    createFaceLandmarker('IMAGE').then(instance => {
      if (cancelled) { instance.close(); return; }
      landmarker = instance;
      const geometry = detectFaceGeometry(instance, imageCanvas);
      instance.close();
      landmarker = null;
      if (cancelled) return;
      if (!geometry) {
        setMakeupError('Wajah belum terdeteksi. Coba foto menghadap depan, terang, dan tanpa filter berat.');
        setMakeupStatus('no-face');
        return;
      }
      setFaceGeometry(geometry);
      setMakeupStatus('ready');
    }).catch(error => {
      if (cancelled) return;
      setMakeupError(error instanceof Error ? error.message : 'Model wajah belum tersedia. Coba foto demo atau periksa koneksi.');
      setMakeupStatus('error');
    });

    return () => {
      cancelled = true;
      landmarker?.close();
    };
  }, [faceGeometry, photoIsDemo, photoLoaded, photoUrl, sourceMode, tab]);

  useEffect(() => {
    if (sourceMode !== 'photo' || !photoLoaded) return;
    const imageCanvas = photoImageRef.current;
    const outputCanvas = photoCanvasRef.current;
    if (!imageCanvas || !outputCanvas) return;
    outputCanvas.width = imageCanvas.width;
    outputCanvas.height = imageCanvas.height;
    if (photoStatus === 'ready' && photoMask) {
      try {
        renderHairPhotoColor(photoMask, imageCanvas, outputCanvas, activeColor);
      } catch {
        setPhotoError('Pratinjau warna rambut gagal dibuat. Foto tetap tersedia untuk rias wajah.');
        setPhotoStatus('error');
        outputCanvas.getContext('2d')?.drawImage(imageCanvas, 0, 0);
      }
    } else {
      outputCanvas.getContext('2d')?.drawImage(imageCanvas, 0, 0);
    }
    if (makeupStatus === 'ready' && faceGeometry) {
      try {
        renderMakeupOnPhoto(outputCanvas, faceGeometry, makeupPalette);
      } catch {
        setMakeupError('Efek rias wajah tidak dapat digambar pada foto ini. Coba foto demo atau browser lain.');
        setMakeupStatus('error');
      }
    }
  }, [activeColor, faceGeometry, makeupPalette, makeupStatus, photoLoaded, photoMask, photoStatus, sourceMode]);

  useEffect(() => {
    if (videoRef.current && streamRef.current) videoRef.current.srcObject = streamRef.current;
  }, [cameraOn, sourceMode]);

  function cameraAccessMessage(error: unknown): string {
    const errorName = error instanceof DOMException ? error.name : '';
    if (!window.isSecureContext) {
      return 'Kamera memerlukan koneksi HTTPS. Jika pratinjau dibuka dari sandbox, coba buka tautan di tab baru atau gunakan foto/demo.';
    }
    if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
      return 'Izin kamera ditolak atau dibatasi kebijakan sandbox. Buka pratinjau di tab baru, izinkan kamera pada browser, atau gunakan foto/demo tanpa kamera.';
    }
    if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
      return 'Browser tidak menemukan kamera pada perangkat ini. Gunakan foto dari perangkat atau foto demo.';
    }
    if (errorName === 'NotReadableError' || errorName === 'TrackStartError') {
      return 'Kamera sedang dipakai aplikasi lain atau diblokir sistem operasi. Tutup aplikasi yang memakai kamera lalu coba lagi, atau gunakan foto/demo.';
    }
    if (errorName === 'SecurityError') {
      return 'Kebijakan keamanan browser atau sandbox memblokir kamera. Coba buka pratinjau di tab baru atau gunakan foto/demo.';
    }
    return 'Kamera belum dapat diakses. Periksa izin browser, koneksi HTTPS, dan apakah kamera sedang dipakai aplikasi lain. Jika berada di sandbox, coba foto/demo.';
  }

  async function startCamera() {
    if (cameraStarting || cameraOn) return;
    setCameraError('');
    setCameraStarting(true);
    try {
      if (!window.isSecureContext) {
        setCameraError('Kamera hanya tersedia melalui HTTPS atau localhost. Jika preview dibuka di sandbox, gunakan foto/demo atau buka di tab baru.');
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Browser atau kebijakan sandbox ini tidak menyediakan akses kamera. Gunakan foto/demo atau coba browser HTTPS yang mendukung kamera.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      // A permission prompt can outlive the page or component that initiated it.
      // Do not leave the newly granted camera running if its video target is gone.
      if (!videoRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = stream;
      const handleTrackEnded = () => {
        // Ignore stale streams if a newer camera session has already started.
        if (streamRef.current !== stream) return;
        streamRef.current = null;
        if (videoRef.current) videoRef.current.srcObject = null;
        setCameraOn(false);
        setCameraError('Koneksi kamera terputus. Periksa perangkat kamera lalu hubungkan kembali.');
      };
      stream.getVideoTracks().forEach(track => {
        track.addEventListener('ended', handleTrackEnded, { once: true });
      });
      videoRef.current.srcObject = stream;
      setCameraOn(true);
    } catch (error) {
      setCameraError(cameraAccessMessage(error));
    } finally {
      setCameraStarting(false);
    }
  }
  function stopCamera() {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  }
  function handleSourceModeChange(mode: PreviewSource) {
    if (mode === sourceMode) return;
    if (mode === 'photo') stopCamera();
    demoPhotoRequestRef.current += 1;
    setCameraError('');
    setSourceMode(mode);
  }

  function loadPhotoFromObjectUrl(url: string, fileName: string, isDemo = false) {
    if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
    photoUrlRef.current = url;
    photoImageRef.current = null;
    setPhotoUrl(url);
    setPhotoFileName(fileName);
    setPhotoIsDemo(isDemo);
    setPhotoLoaded(false);
    setPhotoDimensions(null);
    setPhotoMask(null);
    setFaceGeometry(null);
    setMakeupStatus('idle');
    setMakeupError('');
    setPhotoError('');
    setPhotoStatus('loading');

    const image = new window.Image();
    image.onload = () => {
      if (photoUrlRef.current !== url) return;
      if (!image.naturalWidth || !image.naturalHeight) {
        setPhotoError('Foto tidak memiliki ukuran yang dapat diproses. Coba pilih file lain.');
        setPhotoStatus('error');
        return;
      }
      const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      const source = document.createElement('canvas');
      source.width = width;
      source.height = height;
      const context = source.getContext('2d');
      if (!context) {
        setPhotoError('Browser tidak dapat menyiapkan foto ini. Coba browser lain.');
        setPhotoStatus('error');
        return;
      }
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, 0, 0, width, height);
      photoImageRef.current = source;
      setPhotoDimensions({ width, height });
      setPhotoLoaded(true);
    };
    image.onerror = () => {
      if (photoUrlRef.current !== url) return;
      setPhotoError('Foto tidak dapat dibuka. Coba JPG, PNG, atau WebP lain.');
      setPhotoStatus('error');
    };
    image.src = url;
  }

  function handlePhotoSelection(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    demoPhotoRequestRef.current += 1;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      clearUploadedPhoto();
      setPhotoError('Pilih foto JPG, PNG, atau WebP. Format HEIC dan SVG belum didukung.');
      setPhotoStatus('error');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      clearUploadedPhoto();
      setPhotoError('Ukuran foto maksimal 10 MB. Pilih versi yang lebih kecil.');
      setPhotoStatus('error');
      return;
    }

    loadPhotoFromObjectUrl(URL.createObjectURL(file), file.name);
  }

  async function loadDemoPhoto() {
    stopCamera();
    setCameraError('');
    setSourceMode('photo');
    const requestId = ++demoPhotoRequestRef.current;
    try {
      const response = await fetch('/images/rupaai-editorial-portrait.png', { cache: 'force-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const demoBlob = await response.blob();
      if (requestId !== demoPhotoRequestRef.current) return;
      loadPhotoFromObjectUrl(URL.createObjectURL(demoBlob), 'Potret demo RUPAAI', true);
    } catch {
      if (requestId !== demoPhotoRequestRef.current) return;
      setPhotoError('Foto demo belum tersedia. Pilih foto JPG, PNG, atau WebP dari perangkat.');
      if (!photoUrlRef.current) setPhotoStatus('error');
    }
  }

  function clearUploadedPhoto() {
    demoPhotoRequestRef.current += 1;
    if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
    photoUrlRef.current = null;
    photoImageRef.current = null;
    setPhotoUrl('');
    setPhotoFileName('');
    setPhotoIsDemo(false);
    setPhotoLoaded(false);
    setPhotoDimensions(null);
    setPhotoMask(null);
    setFaceGeometry(null);
    setMakeupStatus('idle');
    setMakeupError('');
    setPhotoError('');
    setPhotoStatus('idle');
    if (photoInputRef.current) photoInputRef.current.value = '';
    clearHairOverlay(photoCanvasRef.current);
    clearMakeupCanvas(photoCanvasRef.current);
  }

  function createSurpriseLook() {
    const currentPair = surprisePairs.find(pair => pair.color === activeColor && pair.look === activeLook);
    const choices = surprisePairs.filter(pair => pair !== currentPair);
    const choice = choices[Math.floor(Math.random() * choices.length)] ?? surprisePairs[0];
    setActiveColor(choice.color);
    setActiveLook(choice.look);
    setTab('colors');
    setSaved(false);
    setSurpriseMessage(`${choice.title} · ${choice.note}`);
  }

  function capturePreview() {
    if (sourceMode === 'photo') {
      const canvas = photoCanvasRef.current;
      if (!canvas || !photoLoaded || (photoStatus !== 'ready' && makeupStatus !== 'ready')) {
        setPhotoError('Tunggu sampai pratinjau warna rambut atau rias wajah selesai sebelum menyimpan.');
        return;
      }
      const link = document.createElement('a');
      link.download = 'rupaai-photo-preview.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      return;
    }

    const video = videoRef.current;
    if (!video || !cameraOn || video.videoWidth === 0) {
      setCameraError('Aktifkan kamera terlebih dahulu untuk mengambil pratinjau.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.translate(canvas.width, 0); ctx.scale(-1, 1); ctx.drawImage(video, 0, 0);
    if (overlayRef.current && visionStatus === 'ready') {
      // The live video is mirrored; mirror the color mask as well or export will be misaligned.
      ctx.save();
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.globalCompositeOperation = 'color';
      ctx.drawImage(overlayRef.current, 0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
    const link = document.createElement('a');
    link.download = 'rupaai-camera-preview.png'; link.href = canvas.toDataURL('image/png'); link.click();
  }
  const selected = looks.find(item => item.id === activeLook) ?? looks[1];
  const selectedColor = colors.find(item => item.value === activeColor) ?? colors[2];
  const isEmbeddedPreview = window.self !== window.top;
  const selectedMakeupPreset = makeupPresets.find(item => item.id === makeupPresetId);
  const selectionLabel = tab === 'colors'
    ? selectedColor.name
    : tab === 'haircuts'
      ? `${selected.name} · referensi`
      : `${selectedMakeupPreset?.name ?? 'Custom look'} · rias wajah`;

  function selectColor(value: string) {
    setActiveColor(value);
    setSaved(false);
    setSurpriseMessage('');
  }

  function selectLook(id: string) {
    setActiveLook(id);
    setSaved(false);
    setSurpriseMessage('');
  }

  function selectMakeupPreset(id: string) {
    const preset = makeupPresets.find(item => item.id === id);
    if (!preset) return;
    setMakeupPresetId(preset.id);
    setMakeupPalette(preset.palette);
    setSaved(false);
  }

  function selectMakeupColor(value: string) {
    setMakeupPalette(current => ({ ...current, [makeupProduct]: value }));
    setMakeupPresetId('custom');
    setSaved(false);
  }

  function updateMakeupIntensity(value: number) {
    setMakeupPalette(current => ({ ...current, intensity: value }));
    setMakeupPresetId('custom');
    setSaved(false);
  }

  function resetMakeup() {
    setMakeupPresetId('natural');
    setMakeupPalette(makeupPresets[0].palette);
    setMakeupProduct('lips');
  }

  function navigateToService(serviceId: string | null) {
    stopCamera();
    const nextUrl = new URL(window.location.href);
    if (serviceId) {
      nextUrl.searchParams.set('service', serviceId);
      nextUrl.hash = '';
    } else {
      nextUrl.searchParams.delete('service');
      nextUrl.hash = 'salon-services';
    }
    window.history.pushState({}, '', nextUrl);
    setActiveServiceId(serviceId);
    setMobileMenuOpen(false);
    if (serviceId) window.scrollTo({ top: 0, behavior: 'auto' });
    else window.requestAnimationFrame(() => document.getElementById('salon-services')?.scrollIntoView({ behavior: 'smooth' }));
  }

  function handlePrimaryNavigationClick(sectionId: string) {
    setMobileMenuOpen(false);
    window.requestAnimationFrame(() => {
      document.getElementById(`${sectionId}-title`)?.focus({ preventScroll: true });
    });
  }

  function handleTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, currentTab: StudioTab) {
    const tabs: StudioTab[] = ['colors', 'makeup', 'haircuts'];
    let nextIndex = tabs.indexOf(currentTab);
    if (event.key === 'ArrowRight') nextIndex = (nextIndex + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') nextIndex = (nextIndex + tabs.length - 1) % tabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = tabs.length - 1;
    else return;

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    setTab(nextTab);
    document.getElementById(`tab-${nextTab}`)?.focus();
  }

  if (activeServiceId) {
    const serviceModule = getSalonAgentModule(activeServiceId);
    if (serviceModule) {
      return <Suspense fallback={<main className="service-not-found" role="status" aria-live="polite"><h1>Memuat modul layanan…</h1><p>Menyiapkan konsultasi tanpa memuat model visual sebelum diperlukan.</p></main>}>
        <ServiceModule key={serviceModule.id} module={serviceModule} onBack={() => navigateToService(null)} />
      </Suspense>;
    }
    return <main className="service-not-found"><h1>Modul layanan tidak ditemukan.</h1><button type="button" className="button button-outline" onClick={() => navigateToService(null)}>Kembali ke layanan</button></main>;
  }

  return <main className="app-shell">
    <header className="topbar">
      <a className="brand" href="#" aria-label="RUPAAI beranda"><span className="brand-mark"><Aperture size={20}/></span><span>RUPA<span className="brand-ai">AI</span></span></a>
      <nav id="primary-navigation" className={'desktop-nav' + (mobileMenuOpen ? ' mobile-open' : '')} aria-label="Navigasi utama">
        <a className="nav-active" href="#simulator" onClick={() => handlePrimaryNavigationClick('simulator')}>Pratinjau</a>
        <a href="#before-salon" onClick={() => handlePrimaryNavigationClick('before-salon')}>Sebelum ke salon</a>
        <a href="#salon-services" onClick={() => handlePrimaryNavigationClick('salon-services')}>Layanan salon</a>
        <a href="#how-it-works" onClick={() => handlePrimaryNavigationClick('how-it-works')}>Cara Kerja</a>
      </nav>
      <div className="top-actions"><span className="live-pill"><span/> SIMULATOR FIRST</span>{installPrompt && !appInstalled && <button className="install-cta" onClick={handleInstallApp} aria-label="Pasang aplikasi RUPAAI">Pasang aplikasi</button>}<button ref={mobileMenuButtonRef} type="button" className="icon-button mobile-menu" aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'} aria-expanded={mobileMenuOpen} aria-controls="primary-navigation" onClick={() => setMobileMenuOpen(open => !open)}>{mobileMenuOpen ? <X size={19}/> : <Menu size={19}/>}</button></div>
    </header>

    <section className="simulator-section" id="simulator" aria-labelledby="simulator-title">
      <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> PRATINJAU RAMBUT LANGSUNG</div><h2 id="simulator-title" tabIndex={-1}>Coba warna rambutmu.</h2><p>Pilih warna, gunakan kamera atau foto, lalu simpan pratinjau di perangkat.</p></div><div className="privacy-note"><ShieldCheck size={17}/><span><strong>Privasi diutamakan</strong><small>Kamera dan foto diproses lokal.</small></span></div></div>
      <div className="studio-grid">
        <div className="camera-panel">
          <div className="camera-panel-head"><span><span className="status-dot"/> PRATINJAU WARNA</span><span className="panel-tag">01 / SUMBER</span></div>
          <div className="source-switch" role="group" aria-label="Pilih sumber pratinjau">
            <button type="button" aria-pressed={sourceMode === 'camera'} className={sourceMode === 'camera' ? 'source-selected' : ''} onClick={() => handleSourceModeChange('camera')}><Video size={15}/> Kamera</button>
            <button type="button" aria-pressed={sourceMode === 'photo'} className={sourceMode === 'photo' ? 'source-selected' : ''} onClick={() => handleSourceModeChange('photo')}><Image size={15}/> Foto dari perangkat</button>
          </div>
          <div className={'camera-stage' + (sourceMode === 'photo' ? ' photo-mode' : '')}>
            {sourceMode === 'camera' && <>
              <video ref={videoRef} autoPlay muted playsInline className={cameraOn ? 'camera-video is-on' : 'camera-video'} aria-label="Pratinjau kamera Anda"/>
              <canvas ref={overlayRef} className={cameraOn && visionStatus === 'ready' ? 'hair-overlay is-on' : 'hair-overlay'} aria-hidden="true"/>
              {!cameraOn && <div className="camera-placeholder"><div className="camera-orbit"><Video size={29}/></div><strong>Tempatkan dirimu di tengah frame</strong><p>Kamera aktif setelah kamu memilih tombol. Jika sandbox memblokir izin, coba foto demo atau foto perangkat.</p><button type="button" className="button button-light" onClick={startCamera} disabled={cameraStarting}><Video size={16}/> {cameraStarting ? 'Menghubungkan kamera…' : 'Aktifkan kamera'}</button><button type="button" className="button button-outline" onClick={() => { void loadDemoPhoto(); }}><Image size={15}/> Coba foto demo</button></div>}
              {cameraOn && <div className="camera-overlay"><span className="corner corner-tl"/><span className="corner corner-tr"/><span className="corner corner-bl"/><span className="corner corner-br"/><span className="tracking-label"><span/> CAMERA CONNECTED</span></div>}
              {cameraOn && <div className="quick-color-rail" role="group" aria-label="Pilih warna rambut">
                <span className="quick-color-label" aria-live="polite">WARNA · {selectedColor.name}</span>
                <div className="quick-color-options">{colors.map(color => <button key={color.value} type="button" className={'quick-color-option ' + (activeColor === color.value ? 'is-selected' : '')} title={color.name} aria-label={'Pilih warna ' + color.name} aria-pressed={activeColor === color.value} onClick={() => selectColor(color.value)}><span style={{background:color.value}}/></button>)}</div>
              </div>}
            </>}
            {sourceMode === 'photo' && <>
              <canvas
                ref={photoCanvasRef}
                className={'photo-output' + (photoLoaded ? ' is-visible' : '')}
                style={photoDimensions ? { aspectRatio: `${photoDimensions.width} / ${photoDimensions.height}` } : undefined}
                aria-label={photoFileName ? `Foto lokal ${photoFileName} dengan pratinjau warna` : 'Pratinjau foto lokal'}
              />
              {!photoUrl && <div className="photo-upload-prompt"><div className="camera-orbit"><Image size={27}/></div><strong>Pilih foto rambutmu</strong><p>JPG, PNG, atau WebP · maksimal 10 MB.<br/>Foto tetap di perangkat dan tidak diunggah.</p><div className="photo-upload-actions"><button className="button button-light" type="button" onClick={() => photoInputRef.current?.click()}><Image size={16}/> Pilih foto</button><button className="button button-outline" type="button" onClick={() => { void loadDemoPhoto(); }}><Sparkles size={15}/> Gunakan foto demo</button></div></div>}
              {photoUrl && photoStatus === 'loading' && <div className="photo-status" role="status"><span className="loading-orbit"><Sparkles size={18}/></span><strong>Menyiapkan pratinjau…</strong><small>Memproses foto lokal di perangkat ini.</small></div>}
              {photoUrl && photoStatus === 'error' && makeupStatus !== 'ready' && !photoIsDemo && <div className="photo-status photo-status-error" role="alert"><strong>Warna rambut belum tersedia</strong><small>{photoError || 'Coba foto lain atau periksa koneksi model.'}</small></div>}
              {photoUrl && (photoStatus === 'ready' || photoIsDemo || makeupStatus === 'ready') && <div className="photo-caption"><Image size={13}/><span>{photoIsDemo ? 'Foto demo · contoh editorial · lokal' : `${photoFileName} · diproses lokal`}</span></div>}
            </>}
            <div className="stage-bottom"><span><span className="stage-dot"/> {sourceMode === 'photo' ? (photoUrl ? 'Foto di perangkat' : 'Menunggu foto') : (cameraOn ? 'Kamera aktif' : 'Menunggu kamera')}</span><span>{sourceMode === 'photo' ? 'FOTO · LOKAL' : 'HD · MIRROR VIEW'}</span></div>
          </div>
          {sourceMode === 'camera' && cameraError && <p className="error-message" role="alert">{cameraError}</p>}
          {sourceMode === 'photo' && photoError && (!photoUrl || photoStatus !== 'error') && <p className="error-message" role="alert">{photoError}</p>}
          {sourceMode === 'photo' && photoStatus === 'error' && (photoIsDemo || makeupStatus === 'ready') && <p className="vision-status vision-warning" role="status">Pratinjau warna rambut tidak tersedia; foto tetap bisa digunakan untuk rias. {photoError}</p>}
          {sourceMode === 'camera' && cameraOn && visionStatus === 'loading' && <p className="vision-status" role="status">Memuat model segmentasi rambut di perangkat ini…</p>}
          {sourceMode === 'camera' && cameraOn && visionStatus === 'ready' && <p className="vision-status" role="status">Segmentasi rambut siap · pilih warna untuk melihat pratinjau.</p>}
          {sourceMode === 'camera' && cameraOn && visionStatus === 'error' && <p className="vision-status vision-warning" role="status">Model AI belum tersedia. Kamera tetap bisa digunakan; coba lagi saat koneksi stabil. {visionError}</p>}
          <div className="camera-controls">
            {sourceMode === 'camera' && !cameraOn && cameraError && isEmbeddedPreview && <a className="button button-outline" href={window.location.href} target="_blank" rel="noopener noreferrer"><ArrowUpRight size={15}/> Buka pratinjau di tab baru</a>}
            {sourceMode === 'camera' && cameraOn && <button type="button" className="button button-outline" onClick={stopCamera}><VideoOff size={16}/> Matikan kamera</button>}
            {sourceMode === 'photo' && photoUrl && <button type="button" className="button button-outline" onClick={() => photoInputRef.current?.click()}><Image size={15}/> Ganti foto</button>}
            {sourceMode === 'photo' && photoUrl && <button type="button" className="button button-outline" onClick={clearUploadedPhoto}><Trash2 size={15}/> Hapus foto</button>}
            <button type="button" className="button button-dark" onClick={capturePreview} disabled={sourceMode === 'camera' ? !cameraOn : (!photoLoaded || (photoStatus !== 'ready' && makeupStatus !== 'ready'))}><Download size={16}/> {sourceMode === 'photo' ? 'Simpan foto' : 'Simpan frame'}</button>
          </div>
          <input ref={photoInputRef} className="visually-hidden" type="file" tabIndex={-1} accept="image/jpeg,image/png,image/webp" aria-label="Pilih foto rambut untuk pratinjau" onChange={handlePhotoSelection}/>
          <p className="camera-disclaimer"><CircleHelp size={14}/> Pilih warna rambut dari kamera atau foto lokal. Untuk mask lebih rapi, gunakan cahaya depan merata, pastikan rambut terlihat jelas, dan hindari backlight/sorot kuat. Foto tidak diunggah; kartu potongan tetap berupa referensi dan belum mengubah bentuk rambut.</p>
        </div>

        <div className="look-panel">
          <div className="look-panel-head"><div><span className="panel-tag">02 / PERSONALISASI</span><h3>Rancang look pilihanmu.</h3></div><div className="look-panel-actions"><button type="button" className="surprise-button" onClick={createSurpriseLook}><Shuffle size={14}/> Coba kejutan</button><button type="button" className="reset-button" onClick={() => {selectLook('layers');selectColor(colors[2].value);resetMakeup();setTab('colors');}}><RefreshCw size={14}/> Reset</button></div></div>
          <div className="tab-switch" role="tablist" aria-label="Studio kecantikan">
            <button id="tab-colors" type="button" role="tab" aria-label="Warna rambut" aria-selected={tab === 'colors'} aria-controls="panel-colors" tabIndex={tab === 'colors' ? 0 : -1} className={tab === 'colors' ? 'tab-active' : ''} onClick={() => setTab('colors')} onKeyDown={event => handleTabKeyDown(event, 'colors')}><Palette size={15}/> Warna</button>
            <button id="tab-makeup" type="button" role="tab" aria-selected={tab === 'makeup'} aria-controls="panel-makeup" tabIndex={tab === 'makeup' ? 0 : -1} className={tab === 'makeup' ? 'tab-active' : ''} onClick={() => setTab('makeup')} onKeyDown={event => handleTabKeyDown(event, 'makeup')}><Sparkles size={15}/> Rias wajah</button>
            <button id="tab-haircuts" type="button" role="tab" aria-label="Referensi potongan" aria-selected={tab === 'haircuts'} aria-controls="panel-haircuts" tabIndex={tab === 'haircuts' ? 0 : -1} className={tab === 'haircuts' ? 'tab-active' : ''} onClick={() => setTab('haircuts')} onKeyDown={event => handleTabKeyDown(event, 'haircuts')}><Scissors size={15}/> Potongan</button>
          </div>
          <div id="panel-haircuts" role="tabpanel" aria-labelledby="tab-haircuts" tabIndex={0} hidden={tab !== 'haircuts'}>
            <p className="tab-description">Kartu ini referensi untuk stylist; bentuk rambut pada foto maupun kamera tidak berubah.</p>
            <div className="look-list">{looks.map(look => <button key={look.id} type="button" aria-pressed={activeLook === look.id} className={'look-option ' + (activeLook === look.id ? 'look-selected' : '')} onClick={() => selectLook(look.id)}><span className={'hair-thumb hair-' + look.tone} style={{'--hair-color': activeColor} as React.CSSProperties}><span/></span><span className="look-info"><strong>{look.name}</strong><small>{look.note}</small></span>{activeLook === look.id ? <span className="selected-check"><Check size={14}/></span> : <ArrowUpRight size={15} className="look-arrow"/>}</button>)}</div>
          </div>
          <div id="panel-colors" role="tabpanel" aria-labelledby="tab-colors" tabIndex={0} hidden={tab !== 'colors'}>
            <p className="tab-description">Pilih warna untuk kamera atau foto setelah mask rambut selesai dibuat.</p>
            <div className="color-grid">{colors.map(color => <button key={color.value} className={'color-option ' + (activeColor === color.value ? 'color-selected' : '')} onClick={() => selectColor(color.value)} aria-label={'Pilih warna ' + color.name} aria-pressed={activeColor === color.value}><span className="color-dot" style={{background:color.value}}/><span>{color.name}</span>{activeColor === color.value && <Check size={14}/>}</button>)}</div>
          </div>
          <div id="panel-makeup" role="tabpanel" aria-labelledby="tab-makeup" tabIndex={0} hidden={tab !== 'makeup'}>
            <p className="tab-description">Eksplorasi tint dasar, kontur, blush, mata, alis, bibir, dan highlight. Shade dipilih manual—RUPAAI tidak menebak warna kulit.</p>
            {sourceMode === 'camera' && <p className="makeup-notice">Rias wajah live belum diaktifkan. Untuk sandbox, pilih foto demo; untuk foto pribadi, pindah ke mode foto dan pilih gambar.</p>}
            {!photoUrl && <div className="makeup-empty-state"><strong>Mulai dengan potret</strong><p>Demo editorial tersedia tanpa kamera atau unduhan model wajah. Foto sendiri diproses lokal.</p><div className="photo-upload-actions"><button type="button" className="button button-outline" onClick={() => { void loadDemoPhoto(); }}><Sparkles size={15}/> Coba foto demo</button><button type="button" className="button button-dark" onClick={() => { handleSourceModeChange('photo'); photoInputRef.current?.click(); }}><Image size={15}/> Pilih foto</button></div></div>}
            {photoUrl && makeupStatus === 'loading' && <p className="makeup-status" role="status">Mendeteksi area wajah di perangkat…</p>}
            {photoUrl && (makeupStatus === 'error' || makeupStatus === 'no-face') && <div className="makeup-error" role="alert"><span>{makeupError}</span><button type="button" className="text-button" onClick={() => { void loadDemoPhoto(); }}>Coba foto demo</button></div>}
            {photoUrl && makeupStatus === 'ready' && <p className="makeup-status makeup-status-ready" role="status">{photoIsDemo ? 'Mode demo editorial · landmark contoh, bukan analisis wajah.' : 'Wajah terdeteksi · foto diproses lokal.'}</p>}
            <div className="makeup-presets" role="group" aria-label="Preset rias wajah">
              {makeupPresets.map(preset => <button key={preset.id} type="button" className={'makeup-preset ' + (makeupPresetId === preset.id ? 'is-selected' : '')} aria-pressed={makeupPresetId === preset.id} onClick={() => selectMakeupPreset(preset.id)}><span className="preset-swatch" style={{background:`linear-gradient(135deg, ${preset.palette.eyes}, ${preset.palette.blush}, ${preset.palette.lips})`}}/><strong>{preset.name}</strong><small>{preset.note}</small></button>)}
            </div>
            <div className="makeup-product-list" role="group" aria-label="Pilih produk rias">
              {(Object.keys(makeupProductLabels) as MakeupProduct[]).map(product => <button key={product} type="button" className={makeupProduct === product ? 'is-selected' : ''} aria-pressed={makeupProduct === product} onClick={() => setMakeupProduct(product)}>{makeupProductLabels[product]}</button>)}
            </div>
            <p className="makeup-section-label">Warna · {makeupProductLabels[makeupProduct]}</p>
            <div className="makeup-color-grid" role="group" aria-label={`Pilihan warna ${makeupProductLabels[makeupProduct]}`}>
              {makeupColors[makeupProduct].map(color => <button key={color.value} type="button" className={makeupPalette[makeupProduct] === color.value ? 'is-selected' : ''} aria-label={`Pilih ${color.name} untuk ${makeupProductLabels[makeupProduct]}`} aria-pressed={makeupPalette[makeupProduct] === color.value} onClick={() => selectMakeupColor(color.value)}><span style={{background:color.value}}/><small>{color.name}</small></button>)}
            </div>
            <label className="makeup-intensity" htmlFor="makeup-intensity"><span>Intensitas rias</span><strong>{Math.round(makeupPalette.intensity * 100)}%</strong></label>
            <input id="makeup-intensity" className="makeup-range" type="range" min="0.15" max="0.9" step="0.05" value={makeupPalette.intensity} onChange={event => updateMakeupIntensity(Number(event.currentTarget.value))}/>
          </div>
          <div className="selection-summary"><div className="summary-swatch" style={{background:tab === 'makeup' ? makeupPalette[makeupProduct] : activeColor}}/><div><small>PILIHAN SAAT INI</small><strong>{selectionLabel}</strong></div><button type="button" aria-label="Simpan pilihan" aria-pressed={saved} className={'favorite-button ' + (saved ? 'is-saved' : '')} onClick={() => setSaved(!saved)}><Heart size={17} fill={saved ? 'currentColor' : 'none'}/></button></div>
          {saved && <p className="saved-message" role="status">Pilihan tersimpan untuk sesi ini di perangkat Anda.</p>}
          {surpriseMessage && <p className="surprise-message" role="status"><Sparkles size={15}/><span><strong>Kejutan untukmu</strong><small>{surpriseMessage}</small></span></p>}
          <a className="button button-gold full-button" href="#how-it-works" onClick={() => handlePrimaryNavigationClick('how-it-works')}><WandSparkles size={16}/> Cara menggunakan pratinjau <ArrowUpRight size={16}/></a>
          <p className="panel-footnote">{tab === 'makeup' ? 'Rias wajah adalah overlay 2D eksperimental pada foto; mode demo memakai landmark contoh. Kamera live untuk rias belum diaktifkan.' : 'Pratinjau warna muncul di kamera atau foto setelah segmentasi rambut siap. Referensi potongan tidak mengubah bentuk rambut.'}</p>
        </div>
      </div>
    </section>

    <section className="hero">
      <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line"/> THE FUTURE OF HAIR DISCOVERY</div>
        <h1>Rambut baru.<br/><em>Versi terbaikmu.</em></h1>
        <p className="hero-description">Pratinjau warna rambut dan pilih referensi potongan sebelum berkonsultasi. Gunakan kamera opsional atau foto lokal; gambar diproses di perangkatmu.</p>
        <div className="hero-actions"><a className="button button-light" href="#simulator" onClick={() => handlePrimaryNavigationClick('simulator')}><Sparkles size={16}/> Kembali ke pratinjau <ArrowUpRight size={16}/></a><span className="no-install"><ShieldCheck size={15}/> Tanpa instalasi</span></div>
        <div className="hero-proof"><div className="proof-avatars" aria-hidden="true"><span><ShieldCheck size={13}/></span></div><p><strong>Mulai tanpa akun.</strong><br/>Kamera opsional; foto dan frame diproses lokal.</p></div>
      </div>
      <div className="hero-art hero-art-photo">
        <div className="hero-photo-frame"><img src="/images/rupaai-editorial-portrait.png" alt="Potret editorial rambut bergelombang sebagai inspirasi gaya, bukan hasil simulasi" loading="lazy"/><span className="hero-photo-caption">INSPIRASI EDITORIAL · BUKAN TRY-ON</span></div>
        <div className="floating-chip"><span className="chip-swatch"></span><span><small>IDE WARNA</small><strong>Warm Chestnut</strong></span><Check size={15}/></div>
      </div>
    </section>

    <section className="luxury-section" id="before-salon" aria-labelledby="before-salon-title"><div className="luxury-copy"><div className="eyebrow"><Scissors size={14}/> SEBELUM BERKONSULTASI</div><h2 id="before-salon-title" tabIndex={-1}>Bawa referensi ke stylist.</h2><p className="luxury-lead">Pratinjau sebagai inspirasi — bukan janji hasil.</p><p>Gunakan pilihan warna dan kartu gaya untuk menjelaskan preferensimu kepada penata rambut. Kondisi rambut, pencahayaan, dan teknik pewarnaan memengaruhi hasil nyata; mintalah saran profesional sebelum mengambil keputusan.</p><a className="button button-gold" href="#how-it-works" onClick={() => handlePrimaryNavigationClick('how-it-works')}>Lihat cara kerja <ArrowUpRight size={16}/></a></div><div className="luxury-features"><div className="lux-feature"><span>01</span><div><strong>Pratinjau warna</strong><p>Simulasi visual dipengaruhi kamera, pencahayaan, dan kondisi rambut.</p></div></div><div className="lux-feature"><span>02</span><div><strong>Kartu gaya</strong><p>Potongan rambut adalah referensi; bentuk rambut pada foto tidak berubah.</p></div></div><div className="lux-feature"><span>03</span><div><strong>Diskusikan dengan stylist</strong><p>Bawa inspirasi ini dan tanyakan apa yang cocok untuk rambutmu.</p></div></div></div></section>

    <section className="salon-services-section" id="salon-services" aria-labelledby="salon-services-title">
      <div className="salon-services-heading"><div className="eyebrow"><span className="eyebrow-line"/> SALON SERVICE GUIDE</div><h2 id="salon-services-title" tabIndex={-1}>Kenali ragam layanan salon.</h2><p>Peta 14 kategori layanan yang umum dijumpai di berbagai pasar—bukan daftar wajib/komplet atau menu, harga, dan booking salon tertentu.</p></div>
      <div className="salon-service-grid">{salonAgentModules.map(service => <a className="salon-service-card" key={service.id} href={`/?service=${service.id}`} aria-label={`Buka modul ${service.title}`} onPointerEnter={prefetchServiceModule} onFocus={prefetchServiceModule} onClick={event => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); navigateToService(service.id); }}><span className="service-number">{service.number}</span><strong>{service.title}</strong><span className="salon-service-examples">{service.examples}</span><span className="service-toggle" aria-hidden="true"><ArrowUpRight size={15}/></span><span className="salon-service-agent"><Sparkles size={12}/> {service.agentName}</span></a>)}</div>
      <p className="salon-service-disclaimer"><ShieldCheck size={15}/> Cakupan salon berbeda menurut negara dan penyedia; tidak semua layanan tersedia di setiap tempat. Verifikasi harga, durasi, kualifikasi/izin, kebersihan alat, alergi, dan uji patch/strand langsung dengan salon. Tindakan medis atau estetika invasif tidak termasuk panduan ini.</p>
    </section>

    <section className="steps-section" id="how-it-works" aria-labelledby="steps-title"><div className="eyebrow"><span className="eyebrow-line"/> SIMPLE BY DESIGN</div><h2 id="steps-title" tabIndex={-1}>Gaya baru, <em>tanpa risiko.</em></h2><div className="steps-grid"><article><span>01</span><Image size={20}/><h3>Pilih kamera atau foto</h3><p>Kamera opsional; pilih foto JPG, PNG, atau WebP hingga 10 MB dari perangkat.</p></article><article><span>02</span><Sparkles size={20}/><h3>Eksplorasi warna &amp; referensi</h3><p>Coba palet warna setelah segmentasi siap dan pilih kartu gaya yang kamu suka.</p></article><article><span>03</span><Scissors size={20}/><h3>Bawa ke stylist</h3><p>Simpan PNG pratinjau dan gunakan pilihanmu sebagai bahan konsultasi.</p></article></div></section>

    <footer className="footer"><a className="brand" href="/"><span className="brand-mark"><Aperture size={18}/></span><span>RUPA<span className="brand-ai">AI</span></span></a><span>Your Look. Your Style. Your AI.</span><nav className="footer-links" aria-label="Informasi dan bantuan"><a href="/privacy.html">Kebijakan Privasi</a><a href="/terms.html">Ketentuan Penggunaan</a><a href="/licenses.html">Lisensi pihak ketiga</a><button type="button" className="footer-help" onClick={() => setInstallHelp(true)}>Cara memasang</button></nav><span>© 2026 RUPAAI · Pratinjau prototipe.</span></footer>

    {installHelp && <div className="modal-backdrop" role="presentation" onClick={() => setInstallHelp(false)}><section ref={dialogRef} className="studio-modal" role="dialog" aria-modal="true" aria-labelledby="install-title" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setInstallHelp(false)} aria-label="Tutup">×</button><div className="modal-icon"><Aperture size={22}/></div><div className="eyebrow">RUPAAI DI PERANGKATMU</div><h2 id="install-title">Pasang untuk akses lebih cepat.</h2><p>Gunakan koneksi HTTPS. Di Android/Chrome pilih menu ⋮ lalu “Install app” atau “Tambahkan ke layar utama”. Di iPhone/iPad, buka melalui Safari, tekan Bagikan, lalu “Add to Home Screen”. Di desktop, gunakan ikon instalasi di bilah alamat jika tersedia.</p><p className="panel-footnote">Akses kamera tetap membutuhkan izin. Model AI diunduh saat diperlukan dan pengalaman offline penuh belum tersedia.</p><button className="button button-dark full-button" onClick={() => setInstallHelp(false)}>Mengerti <Check size={16}/></button></section></div>}
  </main>;
}
