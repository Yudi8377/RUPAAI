import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Camera, CameraOff, Check, CircleHelp, Download, Image, LoaderCircle, RefreshCw, ShieldCheck, Sparkles, Upload, Video, WandSparkles } from 'lucide-react';
import { clearHairOverlay, createHairSegmenter, renderHairColor, renderHairPhotoColor, segmentHairPhoto, type HairPhotoMask } from './hairVision';
import { clearMakeupCanvas, createFaceLandmarker, detectFaceGeometry, drawMakeupLayer, type FaceGeometry, type MakeupPalette, type MakeupProduct } from './makeupVision';
import { requestServiceSpecialist, type SpecialistResult } from './serviceAgentClient';
import type { SalonAgentModule } from './salonAgents';

type CameraMode = 'live' | 'capture' | 'photo';
type VisionStatus = 'idle' | 'loading' | 'ready' | 'reference' | 'no-face' | 'error';

const hairColorChoices = [
  { name: 'Chocolate', value: '#5a3829' },
  { name: 'Mocha', value: '#714c3c' },
  { name: 'Copper', value: '#bd6841' },
  { name: 'Honey blonde', value: '#d5ae6b' },
  { name: 'Rose brown', value: '#aa6e72' },
  { name: 'Burgundy', value: '#6e294b' },
];
const makeupPalettes: Record<string, MakeupPalette> = {
  Natural: { base: '#e3c4ad', contour: '#896d5c', blush: '#e88a72', eyes: '#8c7367', brows: '#5a3829', lips: '#bd7771', highlight: '#e5c69b', intensity: 0.52 },
  'Rose glow': { base: '#e3c4ad', contour: '#896d5c', blush: '#c96872', eyes: '#9b687b', brows: '#5a3829', lips: '#a84f70', highlight: '#f2dfc9', intensity: 0.58 },
  'Soft glam': { base: '#c99572', contour: '#87543d', blush: '#c46b4c', eyes: '#a66d43', brows: '#38251f', lips: '#925a4f', highlight: '#c08b61', intensity: 0.66 },
  Evening: { base: '#a76f51', contour: '#5e382b', blush: '#a84f70', eyes: '#68415d', brows: '#292321', lips: '#813d58', highlight: '#e5c69b', intensity: 0.72 },
};
makeupPalettes['Bridal trial'] = { ...makeupPalettes['Soft glam'], intensity: 0.62 };
const makeupProducts: MakeupProduct[] = ['base', 'contour', 'blush', 'eyes', 'brows', 'lips', 'highlight'];
const maxPhotoBytes = 10 * 1024 * 1024;
const maxPhotoEdge = 1280;
const cameraModes: { id: CameraMode; title: string; description: string }[] = [
  { id: 'live', title: 'Live camera', description: 'Lihat preview lokal langsung.' },
  { id: 'capture', title: 'Ambil selfie', description: 'Ambil satu frame untuk dibahas.' },
  { id: 'photo', title: 'Pilih foto', description: 'Unggah foto dari perangkat.' },
];

type ServiceModuleProps = {
  module: SalonAgentModule;
  onBack: () => void;
};

function paletteForOption(option: string, previewKind: SalonAgentModule['previewKind']): MakeupPalette {
  if (previewKind === 'brows') {
    const browColors: Record<string, string> = {
      'Natural brow': '#5a3829', 'Defined brow': '#38251f', 'Brow tint': '#865339',
      'Lash lift': '#292321', 'Lash extension': '#292321',
    };
    return { ...makeupPalettes.Natural, brows: browColors[option] ?? makeupPalettes.Natural.brows, intensity: 0.72 };
  }
  return makeupPalettes[option] ?? makeupPalettes.Natural;
}

function previewProducts(kind: SalonAgentModule['previewKind']): MakeupProduct[] {
  if (kind === 'brows') return ['brows'];
  return makeupProducts;
}

function sourceCanvasFromImage(image: HTMLImageElement): HTMLCanvasElement {
  const scale = Math.min(1, maxPhotoEdge / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Browser tidak dapat menyiapkan foto ini.');
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, width, height);
  return canvas;
}

export default function ServiceModule({ module, onBack }: ServiceModuleProps) {
  const [mode, setMode] = useState<CameraMode>('live');
  const [facingMode, setFacingMode] = useState(module.cameraFacing);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [visionStatus, setVisionStatus] = useState<VisionStatus>('idle');
  const [visionError, setVisionError] = useState('');
  const [sourceCanvas, setSourceCanvas] = useState<HTMLCanvasElement | null>(null);
  const [sourceName, setSourceName] = useState('');
  const [photoStatus, setPhotoStatus] = useState<VisionStatus>('idle');
  const [photoError, setPhotoError] = useState('');
  const [selectedOffering, setSelectedOffering] = useState(module.options[0] ?? module.title);
  const [selectedHairColor, setSelectedHairColor] = useState(hairColorChoices[0].value);
  const [consent, setConsent] = useState(false);
  const [goal, setGoal] = useState('');
  const [agentBusy, setAgentBusy] = useState(false);
  const [agentError, setAgentError] = useState('');
  const [agentResult, setAgentResult] = useState<SpecialistResult | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const resultCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const selectedHairColorRef = useRef(selectedHairColor);
  const selectedOfferingRef = useRef(selectedOffering);
  const hairMaskCacheRef = useRef<{ source: HTMLCanvasElement; mask: HairPhotoMask } | null>(null);
  const faceGeometryCacheRef = useRef<{ source: HTMLCanvasElement; geometry: FaceGeometry } | null>(null);
  const photoRequestIdRef = useRef(0);
  const embeddedPreview = window.self !== window.top;
  const canRenderLive = module.previewKind === 'hair-color' || module.previewKind === 'makeup' || module.previewKind === 'brows';

  useEffect(() => {
    selectedHairColorRef.current = selectedHairColor;
  }, [selectedHairColor]);
  useEffect(() => {
    selectedOfferingRef.current = selectedOffering;
    setConsent(false);
    setAgentError('');
    setAgentResult(null);
  }, [selectedOffering]);
  useEffect(() => {
    document.title = `${module.title} · RUPAAI`;
    return () => { document.title = 'RUPAAI'; };
  }, [module.title]);
  useEffect(() => () => {
    photoRequestIdRef.current += 1;
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
  }, []);

  function stopCamera() {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  }

  async function startCamera() {
    if (cameraStarting || cameraOn) return;
    setCameraError('');
    setVisionError('');
    setCameraStarting(true);
    try {
      if (!window.isSecureContext) throw new Error('Kamera memerlukan HTTPS atau localhost.');
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Browser atau kebijakan sandbox ini tidak menyediakan akses kamera.');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (!videoRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play().catch(() => undefined);
      setCameraOn(true);
    } catch (error) {
      const errorName = error instanceof DOMException ? error.name : '';
      if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
        setCameraError('Izin kamera ditolak atau dibatasi kebijakan sandbox. Periksa izin browser atau buka preview di tab baru.');
      } else {
        setCameraError(error instanceof Error ? error.message : 'Kamera belum dapat diakses. Gunakan foto atau coba lagi.');
      }
    } finally {
      setCameraStarting(false);
    }
  }

  function changeMode(next: CameraMode) {
    if (next === mode) return;
    if (next === 'photo') stopCamera();
    setCameraError('');
    setConsent(false);
    setAgentError('');
    setAgentResult(null);
    setMode(next);
  }

  function chooseFacing() {
    const next = facingMode === 'user' ? 'environment' : 'user';
    stopCamera();
    setFacingMode(next);
  }

  function chooseOffering(option: string) {
    setSelectedOffering(option);
    setConsent(false);
    setAgentError('');
    setAgentResult(null);
    if (module.previewKind === 'hair-color') {
      const color = hairColorChoices.find(choice => choice.name.toLowerCase() === option.toLowerCase());
      if (color) setSelectedHairColor(color.value);
    }
  }

  function setSource(source: HTMLCanvasElement, name: string) {
    photoRequestIdRef.current += 1;
    hairMaskCacheRef.current = null;
    faceGeometryCacheRef.current = null;
    setSourceCanvas(source);
    setSourceName(name);
    setPhotoError('');
    setPhotoStatus('idle');
  }

  function captureFrame() {
    const video = videoRef.current;
    if (!video || !cameraOn || !video.videoWidth || !video.videoHeight) {
      setCameraError('Hubungkan kamera dan tunggu sampai gambar siap sebelum mengambil selfie.');
      return;
    }
    const scale = Math.min(1, maxPhotoEdge / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) {
      setCameraError('Browser tidak dapat mengambil frame kamera.');
      return;
    }
    if (facingMode === 'user') {
      context.translate(width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0, width, height);
    setSource(canvas, `Selfie ${new Date().toLocaleTimeString()}`);
    setCameraError('');
  }

  function handlePhotoSelection(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    clearPhoto();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError('Pilih foto JPG, PNG, atau WebP. HEIC dan SVG belum didukung.');
      setPhotoStatus('error');
      return;
    }
    if (file.size > maxPhotoBytes) {
      setPhotoError('Ukuran foto maksimal 10 MB.');
      setPhotoStatus('error');
      return;
    }
    const requestId = ++photoRequestIdRef.current;
    const url = URL.createObjectURL(file);
    const image = new window.Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      if (requestId !== photoRequestIdRef.current) return;
      try {
        setSource(sourceCanvasFromImage(image), file.name);
      } catch (error) {
        setPhotoError(error instanceof Error ? error.message : 'Foto tidak dapat diproses.');
        setPhotoStatus('error');
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      if (requestId !== photoRequestIdRef.current) return;
      setPhotoError('Foto tidak dapat dibuka. Pilih JPG, PNG, atau WebP lain.');
      setPhotoStatus('error');
    };
    image.src = url;
  }

  function clearPhoto() {
    photoRequestIdRef.current += 1;
    hairMaskCacheRef.current = null;
    faceGeometryCacheRef.current = null;
    setSourceCanvas(null);
    setSourceName('');
    setPhotoError('');
    setPhotoStatus('idle');
    if (fileInputRef.current) fileInputRef.current.value = '';
    clearMakeupCanvas(resultCanvasRef.current);
    clearHairOverlay(resultCanvasRef.current);
  }

  function downloadPreview() {
    const canvas = resultCanvasRef.current;
    if (!canvas || !canvas.width || !canvas.height) return;
    const link = document.createElement('a');
    link.download = `rupaai-${module.id}-preview.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  async function askSpecialist(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!consent || agentBusy) return;
    setAgentBusy(true);
    setAgentError('');
    setAgentResult(null);
    try {
      const result = await requestServiceSpecialist({
        serviceId: module.id,
        offering: selectedOfferingRef.current,
        goal: goal.trim(),
        mode,
        consent: true,
      });
      setAgentResult(result);
    } catch (error) {
      setAgentError(error instanceof Error ? error.message : 'Agen spesialis belum dapat dihubungi.');
    } finally {
      setAgentBusy(false);
    }
  }

  useEffect(() => {
    const source = sourceCanvas;
    const output = resultCanvasRef.current;
    if (!source || !output) return;
    let cancelled = false;
    let hairSegmenter: Awaited<ReturnType<typeof createHairSegmenter>> | null = null;
    let faceLandmarker: Awaited<ReturnType<typeof createFaceLandmarker>> | null = null;
    const requestId = photoRequestIdRef.current;
    output.width = source.width;
    output.height = source.height;
    output.getContext('2d')?.drawImage(source, 0, 0);
    setPhotoError('');

    const render = async () => {
      if (module.previewKind === 'hair-color') {
        setPhotoStatus('loading');
        let mask = hairMaskCacheRef.current?.source === source ? hairMaskCacheRef.current.mask : null;
        if (!mask) {
          hairSegmenter = await createHairSegmenter('IMAGE');
          if (cancelled || requestId !== photoRequestIdRef.current) return;
          mask = segmentHairPhoto(hairSegmenter, source);
          hairSegmenter.close();
          hairSegmenter = null;
          hairMaskCacheRef.current = { source, mask };
        }
        if (cancelled || requestId !== photoRequestIdRef.current) return;
        renderHairPhotoColor(mask, source, output, selectedHairColor);
        setPhotoStatus('ready');
        return;
      }
      if (module.previewKind === 'makeup' || module.previewKind === 'brows') {
        setPhotoStatus('loading');
        let geometry = faceGeometryCacheRef.current?.source === source ? faceGeometryCacheRef.current.geometry : null;
        if (!geometry) {
          faceLandmarker = await createFaceLandmarker('IMAGE');
          if (cancelled || requestId !== photoRequestIdRef.current) return;
          geometry = detectFaceGeometry(faceLandmarker, source);
          faceLandmarker.close();
          faceLandmarker = null;
          if (!geometry) {
            setPhotoStatus('no-face');
            setPhotoError('Wajah belum terdeteksi. Coba foto yang terang dan menghadap kamera.');
            return;
          }
          faceGeometryCacheRef.current = { source, geometry };
        }
        if (cancelled || requestId !== photoRequestIdRef.current) return;
        const context = output.getContext('2d');
        if (!context) throw new Error('Browser tidak dapat menggambar overlay rias.');
        drawMakeupLayer(context, output.width, output.height, geometry, paletteForOption(selectedOffering, module.previewKind), previewProducts(module.previewKind));
        setPhotoStatus('ready');
        return;
      }
      setPhotoStatus('reference');
    };

    render().catch(error => {
      if (cancelled || requestId !== photoRequestIdRef.current) return;
      setPhotoError(error instanceof Error ? error.message : 'Model visual belum dapat dijalankan. Foto tetap tersimpan lokal.');
      setPhotoStatus('error');
    });
    return () => {
      cancelled = true;
      hairSegmenter?.close();
      faceLandmarker?.close();
    };
  }, [module.previewKind, selectedHairColor, selectedOffering, sourceCanvas]);

  useEffect(() => {
    const video = videoRef.current;
    const overlay = overlayRef.current;
    if (!cameraOn || mode === 'photo' || !video || !overlay) {
      clearHairOverlay(overlay);
      clearMakeupCanvas(overlay);
      if (!cameraOn) setVisionStatus('idle');
      return;
    }
    if (!canRenderLive) {
      setVisionStatus('reference');
      return;
    }

    let cancelled = false;
    let animation = 0;
    let lastInference = 0;
    let hairSegmenter: Awaited<ReturnType<typeof createHairSegmenter>> | null = null;
    let faceLandmarker: Awaited<ReturnType<typeof createFaceLandmarker>> | null = null;
    setVisionStatus('loading');
    setVisionError('');

    const tick = (now: number) => {
      if (cancelled) return;
      if (now - lastInference >= 150 && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth && video.videoHeight) {
        lastInference = now;
        try {
          if (module.previewKind === 'hair-color' && hairSegmenter) {
            renderHairColor(hairSegmenter, video, overlay, selectedHairColorRef.current, now);
            setVisionStatus('ready');
          } else if ((module.previewKind === 'makeup' || module.previewKind === 'brows') && faceLandmarker) {
            const geometry = detectFaceGeometry(faceLandmarker, video);
            const context = overlay.getContext('2d');
            if (!context) throw new Error('Browser tidak dapat menggambar overlay kamera.');
            if (overlay.width !== video.videoWidth || overlay.height !== video.videoHeight) {
              overlay.width = video.videoWidth;
              overlay.height = video.videoHeight;
            }
            context.clearRect(0, 0, overlay.width, overlay.height);
            if (geometry) {
              drawMakeupLayer(context, overlay.width, overlay.height, geometry, paletteForOption(selectedOfferingRef.current, module.previewKind), previewProducts(module.previewKind));
              setVisionStatus('ready');
            } else {
              setVisionStatus('no-face');
            }
          }
        } catch (error) {
          setVisionError(error instanceof Error ? error.message : 'Preview kamera tidak dapat dibuat.');
          setVisionStatus('error');
          clearHairOverlay(overlay);
          clearMakeupCanvas(overlay);
          return;
        }
      }
      animation = requestAnimationFrame(tick);
    };

    const startVision = async () => {
      try {
        if (module.previewKind === 'hair-color') hairSegmenter = await createHairSegmenter('VIDEO');
        else faceLandmarker = await createFaceLandmarker('VIDEO');
        if (cancelled) {
          hairSegmenter?.close();
          faceLandmarker?.close();
          return;
        }
        animation = requestAnimationFrame(tick);
      } catch (error) {
        if (cancelled) return;
        setVisionError(error instanceof Error ? error.message : 'Model preview tidak dapat dimuat.');
        setVisionStatus('error');
      }
    };
    void startVision();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animation);
      hairSegmenter?.close();
      faceLandmarker?.close();
      clearHairOverlay(overlay);
      clearMakeupCanvas(overlay);
    };
  }, [cameraOn, canRenderLive, mode, module.previewKind]);

  const statusMessage = (() => {
    if (visionStatus === 'loading') return 'Memuat model visual ke perangkat…';
    if (visionStatus === 'ready') return 'Overlay lokal aktif; hasil bersifat eksperimental.';
    if (visionStatus === 'no-face') return 'Wajah belum terdeteksi. Atur posisi dan pencahayaan lalu coba lagi.';
    if (visionStatus === 'error') return visionError || 'Model visual belum tersedia; kamera tetap bisa menjadi referensi.';
    if (visionStatus === 'reference') return module.simulationNote;
    return 'Kamera mati sampai Anda menekan tombol mulai.';
  })();

  return <main className="service-module-page">
    <header className="service-module-topbar">
      <button type="button" className="service-back-button" onClick={onBack}><ArrowLeft size={17}/> Kembali ke layanan</button>
      <a className="service-module-brand" href="/" aria-label="RUPAAI beranda">RUPA<span>AI</span></a>
      <span className="service-module-step">MODUL {module.number} / 14</span>
    </header>

    <section className="service-module-intro">
      <div className="service-module-heading">
        <div className="eyebrow"><span className="eyebrow-line"/> AI SERVICE SPECIALIST</div>
        <p className="service-module-kicker">{module.number} · {module.title}</p>
        <h1>{module.title}</h1>
        <p>{module.summary}</p>
        <div className="service-agent-badge"><Sparkles size={15}/><span><strong>{module.agentName}</strong><small>{module.agentRole}</small></span></div>
      </div>
      <div className="service-module-scope"><ShieldCheck size={18}/><p>{module.safetyNote}</p></div>
    </section>

    <div className="service-module-grid">
      <section className="service-simulation-panel" aria-labelledby="service-simulation-title">
        <div className="service-panel-title">
          <div><span className="panel-tag">01 / SIMULASI</span><h2 id="service-simulation-title">Coba sebelum ke salon.</h2></div>
          <span className="service-local-pill"><span/> MEDIA LOKAL</span>
        </div>
        <div className="service-mode-options" role="group" aria-label="Pilih mode simulasi">
          {cameraModes.map(option => <button key={option.id} type="button" aria-pressed={mode === option.id} className={mode === option.id ? 'is-selected' : ''} onClick={() => changeMode(option.id)}><strong>{option.title}</strong><small>{option.description}</small></button>)}
        </div>

        {mode === 'photo' ? <div className="service-preview-stage service-photo-stage">
          {sourceCanvas ? <p className="service-stage-label"><Image size={14}/>{sourceName}</p> : <div className="service-camera-empty"><div className="service-camera-icon"><Upload size={22}/></div><strong>Pilih foto referensi</strong><p>JPG, PNG, atau WebP · maksimal 10 MB. Foto diproses di perangkat.</p><button className="button button-light" type="button" onClick={() => fileInputRef.current?.click()}><Image size={16}/> Pilih foto</button></div>}
        </div> : <div className="service-preview-stage">
          <video ref={videoRef} className={`service-live-video${facingMode === 'user' ? ' is-mirrored' : ''}${cameraOn ? ' is-on' : ''}`} autoPlay muted playsInline aria-label={`Kamera untuk ${module.cameraTarget}`}/>
          <canvas ref={overlayRef} className={`service-live-overlay${cameraOn && visionStatus === 'ready' ? ' is-on' : ''}${facingMode === 'user' ? ' is-mirrored' : ''}`} aria-hidden="true"/>
          {!cameraOn && <div className="service-camera-empty"><div className="service-camera-icon"><Camera size={22}/></div><strong>Kamera belum aktif</strong><p>Gunakan {module.cameraTarget.toLowerCase()} sebagai referensi. Kamera baru diminta setelah Anda menekan tombol.</p><button type="button" className="button button-light" onClick={() => { void startCamera(); }} disabled={cameraStarting}><Video size={16}/>{cameraStarting ? 'Menghubungkan…' : `Aktifkan kamera ${facingMode === 'user' ? 'depan' : 'belakang'}`}</button></div>}
          {cameraOn && <div className="service-camera-chip"><span/> KAMERA AKTIF · {module.cameraTarget.toUpperCase()}</div>}
          {cameraOn && mode === 'capture' && <button type="button" className="service-capture-button" onClick={captureFrame}><Camera size={17}/> Ambil selfie/frame</button>}
          {cameraOn && <button type="button" className="service-stop-camera" onClick={stopCamera}><CameraOff size={15}/> Matikan kamera</button>}
          {module.cameraFacing === 'environment' && <button type="button" className="service-facing-toggle" onClick={chooseFacing}>Ganti ke kamera {facingMode === 'user' ? 'belakang' : 'depan'}</button>}
        </div>}

        {cameraError && mode !== 'photo' && <p className="service-inline-error" role="alert">{cameraError}</p>}
        {cameraError && embeddedPreview && mode !== 'photo' && <a className="service-open-tab" href={window.location.href} target="_blank" rel="noopener noreferrer"><ArrowUpRight size={14}/> Buka modul di tab baru</a>}
        {cameraOn && mode === 'live' && <p className={`service-vision-status ${visionStatus === 'error' ? 'is-error' : ''}`} role="status">{statusMessage}</p>}

        {module.previewKind === 'hair-color' && <div className="service-shade-picker" role="group" aria-label="Pilih shade simulasi warna rambut">
          <span>Shade visual (eksperimen)</span><div>{hairColorChoices.map(color => <button key={color.value} type="button" aria-label={`Pilih ${color.name}`} aria-pressed={selectedHairColor === color.value} className={selectedHairColor === color.value ? 'is-selected' : ''} onClick={() => setSelectedHairColor(color.value)}><span style={{ background: color.value }}/>{color.name}</button>)}</div>
        </div>}
        {(module.previewKind === 'makeup' || module.previewKind === 'brows') && <div className="service-shade-picker" role="group" aria-label="Pilih referensi tampilan wajah">
          <span>{module.previewKind === 'brows' ? 'Gaya alis' : 'Preset overlay makeup'}</span><div>{module.options.map(option => <button key={option} type="button" aria-pressed={selectedOffering === option} className={selectedOffering === option ? 'is-selected' : ''} onClick={() => chooseOffering(option)}><span className="service-makeup-dot"/>{option}</button>)}</div>
        </div>}

        {sourceCanvas && <div className="service-result-wrap">
          <div className="service-result-heading"><span><Sparkles size={14}/> {mode === 'photo' ? 'HASIL FOTO' : 'HASIL FRAME'}</span><span>{sourceName}</span></div>
          <canvas ref={resultCanvasRef} className="service-result-canvas" aria-label={`Preview lokal untuk ${module.title}`}/>
          <p className={`service-vision-status ${photoStatus === 'error' || photoStatus === 'no-face' ? 'is-error' : ''}`} role={photoStatus === 'error' || photoStatus === 'no-face' ? 'alert' : 'status'}>
            {photoStatus === 'loading' ? <><LoaderCircle size={14} className="service-spinner"/> Memproses lokal…</> : photoStatus === 'ready' ? 'Overlay lokal selesai · bukan jaminan hasil salon.' : photoStatus === 'reference' ? 'Foto hanya menjadi referensi konsultasi; tidak ada hasil perawatan yang direkayasa.' : photoStatus === 'no-face' || photoStatus === 'error' ? (photoError || 'Overlay belum tersedia.') : 'Menyiapkan preview…'}
          </p>
          <div className="service-result-actions"><button type="button" className="button button-outline" onClick={clearPhoto}><RefreshCw size={14}/> Hapus preview</button><button type="button" className="button button-dark" onClick={downloadPreview} disabled={photoStatus === 'loading' || photoStatus === 'idle' || photoStatus === 'error' || photoStatus === 'no-face'}><Download size={14}/> Simpan preview</button></div>
        </div>}

        {mode === 'photo' && sourceCanvas && <button type="button" className="button button-outline service-replace-photo" onClick={() => fileInputRef.current?.click()}><Upload size={15}/> Ganti foto</button>}
        <input ref={fileInputRef} className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" aria-label={`Pilih foto untuk modul ${module.title}`} onChange={handlePhotoSelection}/>
        <p className="service-simulation-note"><CircleHelp size={14}/>{module.simulationNote}</p>
      </section>

      <aside className="service-agent-panel" aria-labelledby="service-agent-title">
        <div className="service-panel-title"><div><span className="panel-tag">02 / AGEN SPESIALIS</span><h2 id="service-agent-title">Rancang konsultasi.</h2></div><WandSparkles size={18}/></div>
        <p className="service-agent-intro">Pilih layanan dan tujuan yang ingin dibahas dengan <strong>{module.agentName}</strong>.</p>
        <div className="service-offering-picker" role="group" aria-label="Pilih layanan">
          {module.options.map(option => <button key={option} type="button" aria-pressed={selectedOffering === option} className={selectedOffering === option ? 'is-selected' : ''} onClick={() => chooseOffering(option)}>{selectedOffering === option && <Check size={13}/>}<span>{option}</span></button>)}
        </div>
        <form className="service-agent-form" onSubmit={event => { void askSpecialist(event); }}>
          <label htmlFor={`service-goal-${module.id}`}>Apa yang ingin kamu capai atau tanyakan?</label>
          <textarea id={`service-goal-${module.id}`} maxLength={600} rows={4} value={goal} onChange={event => { setGoal(event.currentTarget.value); setConsent(false); setAgentError(''); setAgentResult(null); }} placeholder="Contoh: saya ingin warna yang hangat dan mudah dirawat…"/>
          <label className="service-agent-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.currentTarget.checked)}/><span>Saya setuju teks pilihan layanan dan tujuan saya dikirim ke AI provider bila sudah dikonfigurasi. Foto/video tidak dikirim.</span></label>
          <button type="submit" className="button button-gold service-agent-submit" disabled={!consent || agentBusy}><Sparkles size={15}/>{agentBusy ? 'Agen sedang menyusun…' : 'Minta saran agen'}</button>
        </form>
        {agentError && <p className="service-agent-error" role="alert">{agentError}</p>}
        {agentResult && <div className="service-agent-result" aria-live="polite">
          <div className="service-agent-result-head"><Sparkles size={15}/><span><small>JAWABAN SPESIALIS</small><strong>{agentResult.agentName} · {agentResult.result.title}</strong></span></div>
          <p>{agentResult.result.summary}</p>
          {agentResult.result.preparation.length > 0 && <div><strong>Persiapan</strong><ul>{agentResult.result.preparation.map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
          {agentResult.result.stylistQuestions.length > 0 && <div><strong>Tanyakan kepada penyedia</strong><ul>{agentResult.result.stylistQuestions.map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
          <p className="service-agent-preview-plan"><strong>Rencana preview:</strong> {agentResult.result.previewPlan}</p>
          <p className="service-agent-safety">{agentResult.result.safetyNote}</p>
        </div>}
        <p className="service-agent-privacy"><ShieldCheck size={14}/> Gambar tetap di perangkat. Agen menerima teks tujuan/layanan hanya setelah persetujuan dan setelah provider dikonfigurasi.</p>
      </aside>
    </div>

    <footer className="service-module-footer"><p><strong>Catatan penting.</strong> Ini alat persiapan konsultasi, bukan layanan salon, diagnosis, pemesanan, atau jaminan hasil. Harga, ketersediaan, kualifikasi, keamanan bahan, dan layanan harus dikonfirmasi langsung kepada penyedia.</p><button type="button" className="service-back-button" onClick={onBack}><ArrowLeft size={16}/> Kembali ke semua layanan</button></footer>
  </main>;
}
