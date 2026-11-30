export type SpecialistRequest = {
  serviceId: string;
  offering: string;
  goal: string;
  mode: 'live' | 'capture' | 'photo';
  consent: boolean;
};

export type SpecialistResult = {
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
  const payload = await response.json().catch(() => null) as Partial<SpecialistResult> & { error?: string } | null;
  if (!response.ok) {
    throw new Error(payload?.error || `Agen layanan belum tersedia (HTTP ${response.status}).`);
  }
  if (!payload?.agentName || !payload.result?.summary) {
    throw new Error('Respons agen tidak lengkap. Coba lagi nanti.');
  }
  return payload as SpecialistResult;
}
