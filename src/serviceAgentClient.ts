import { getSalonAgentModule } from './salonAgents';

export type SpecialistSource = 'provider' | 'local-fallback';

export type SpecialistRequest = {
  serviceId: string;
  offering: string;
  goal: string;
  mode: 'live' | 'capture' | 'photo';
  consent: boolean;
};

export type SpecialistResult = {
  source: SpecialistSource;
  agentName: string;
  result: {
    title: string;
    summary: string;
    preparation: string[];
    stylistQuestions: string[];
    safetyNote: string;
    previewPlan: string;
  };
};

type SpecialistPayload = Omit<SpecialistResult, 'source'>;
type SpecialistErrorPayload = Partial<SpecialistPayload> & { error?: string; code?: string };

function localFallback(input: SpecialistRequest): SpecialistResult {
  const module = getSalonAgentModule(input.serviceId);
  if (!module) throw new Error('Modul layanan tidak dikenal.');
  const offering = input.offering.trim() || module.title;

  return {
    source: 'local-fallback',
    agentName: module.agentName,
    result: {
      title: 'Checklist konsultasi lokal',
      summary: `Checklist umum untuk ${offering}. ${module.summary} Tujuan yang Anda tulis tidak dianalisis oleh AI; gunakan sebagai catatan untuk konsultasi langsung.`,
      preparation: [
        `Tentukan hasil yang diharapkan dan batas perubahan untuk ${offering}.`,
        'Catat riwayat layanan, bahan, produk, atau sensitivitas yang relevan untuk dibahas langsung dengan penyedia.',
        'Konfirmasikan teknik, durasi, harga, perawatan lanjutan, dan kualifikasi penyedia sebelum menyetujui layanan.',
      ],
      stylistQuestions: [
        `Apakah ${offering} sesuai dengan tujuan dan kondisi saya? Apa alternatifnya?`,
        'Teknik, bahan/peralatan, risiko, atau sensitivitas apa yang perlu saya ketahui?',
        'Bagaimana perawatan lanjutan, jadwal maintenance, dan kapan sebaiknya layanan ditunda atau dihentikan?',
      ],
      safetyNote: module.safetyNote,
      previewPlan: module.simulationNote,
    },
  };
}

export async function requestServiceSpecialist(input: SpecialistRequest): Promise<SpecialistResult> {
  const response = await fetch('/api/service-agent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    cache: 'no-store',
    body: JSON.stringify(input),
  });
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Endpoint agen belum tersedia pada preview lokal. Deploy API Vercel dan konfigurasi kredensial AI di environment server-side.');
  }
  const payload = await response.json().catch(() => null) as SpecialistErrorPayload | null;
  const providerNotConfigured = payload?.code === 'AI_PROVIDER_NOT_CONFIGURED'
    || (response.status === 503 && /^Agen AI belum dikonfigurasi\b/i.test(payload?.error || ''));
  if (providerNotConfigured) return localFallback(input);
  if (!response.ok) {
    throw new Error(payload?.error || `Agen layanan belum tersedia (HTTP ${response.status}).`);
  }
  if (!payload?.agentName || !payload.result?.summary) {
    throw new Error('Respons agen tidak lengkap. Coba lagi nanti.');
  }
  return { source: 'provider', agentName: payload.agentName, result: payload.result } as SpecialistResult;
}
