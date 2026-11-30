import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestServiceSpecialist } from './serviceAgentClient';

afterEach(() => vi.unstubAllGlobals());

describe('service specialist client', () => {
  it('sends only consented service text and simulation mode to the same-origin API', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      agentName: 'Rupa Hair Stylist',
      result: { title: 'Konsultasi', summary: 'Siapkan referensi.', preparation: [], stylistQuestions: [], safetyNote: 'Konfirmasi langsung.', previewPlan: 'Referensi saja.' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchMock);

    await requestServiceSpecialist({ serviceId: 'cut-styling', offering: 'Bob', goal: 'Ingin mudah dirawat', mode: 'capture', consent: true });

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

  it('shows a clear message if the serverless API is unavailable in a local Vite preview', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<!doctype html>', {
      status: 404, headers: { 'Content-Type': 'text/html' },
    })));
    await expect(requestServiceSpecialist({ serviceId: 'makeup', offering: 'Natural', goal: '', mode: 'live', consent: true }))
      .rejects.toThrow(/API Vercel/);
  });
});
