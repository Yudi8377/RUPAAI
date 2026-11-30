import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestServiceSpecialist } from './serviceAgentClient';
import { salonAgentModules } from './salonAgents';

afterEach(() => vi.unstubAllGlobals());

describe('service specialist client', () => {
  it('sends only consented service text and simulation mode to the same-origin API', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      agentName: 'Rupa Hair Stylist',
      result: { title: 'Konsultasi', summary: 'Siapkan referensi.', preparation: [], stylistQuestions: [], safetyNote: 'Konfirmasi langsung.', previewPlan: 'Referensi saja.' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await requestServiceSpecialist({ serviceId: 'cut-styling', offering: 'Bob', goal: 'Ingin mudah dirawat', mode: 'capture', consent: true });

    expect(result.source).toBe('provider');
    expect(fetchMock).toHaveBeenCalledWith('/api/service-agent', expect.objectContaining({
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
    }));
    const options = fetchMock.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(String(options.body));
    expect(body).toEqual({ serviceId: 'cut-styling', offering: 'Bob', goal: 'Ingin mudah dirawat', mode: 'capture', consent: true });
    expect(body).not.toHaveProperty('photo');
    expect(body).not.toHaveProperty('frame');
  });

  it('returns a clearly labeled local checklist for every category when the provider is not configured', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify({
      code: 'AI_PROVIDER_NOT_CONFIGURED',
      error: 'Agen AI belum dikonfigurasi.',
    }), { status: 503, headers: { 'Content-Type': 'application/json' } })));
    vi.stubGlobal('fetch', fetchMock);

    for (const module of salonAgentModules) {
      const result = await requestServiceSpecialist({
        serviceId: module.id,
        offering: module.options[0] || module.title,
        goal: 'Kasus uji lokal',
        mode: 'photo',
        consent: true,
      });
      expect(result.source).toBe('local-fallback');
      expect(result.agentName).toBe(module.agentName);
      expect(result.result.title).toBe('Checklist konsultasi lokal');
      expect(result.result.summary).toContain('tidak dianalisis oleh AI');
      expect(result.result.safetyNote).toBe(module.safetyNote);
      expect(result.result.previewPlan).toBe(module.simulationNote);
    }
    expect(fetchMock).toHaveBeenCalledTimes(salonAgentModules.length);
    const extensions = salonAgentModules.find(module => module.id === 'extensions-wigs');
    const extensionGuidance = await requestServiceSpecialist({
      serviceId: 'extensions-wigs', offering: 'Tambah panjang', goal: '', mode: 'photo', consent: true,
    });
    expect(extensionGuidance.result.summary).toContain('Tambah panjang');
    expect(extensionGuidance.result.safetyNote).toBe(extensions?.safetyNote);
  });

  it('shows a clear message if the serverless API is unavailable in a local Vite preview', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<!doctype html>', {
      status: 404, headers: { 'Content-Type': 'text/html' },
    })));
    await expect(requestServiceSpecialist({ serviceId: 'makeup', offering: 'Natural', goal: '', mode: 'live', consent: true }))
      .rejects.toThrow(/API Vercel/);
  });
});
