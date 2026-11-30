import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

type FakeRequest = {
  url: string;
  method: string;
  mode: string;
};

type FakeResponse = {
  ok: boolean;
  type: string;
  body: string;
  clone: () => FakeResponse;
};

type FetchEvent = {
  request: FakeRequest;
  respondWith: (response: Promise<FakeResponse>) => void;
};

const APP_ORIGIN = 'https://rupaai.test';
const workerSource = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');

function response(body: string, ok = true): FakeResponse {
  return {
    ok,
    type: 'basic',
    body,
    clone() {
      return response(body, ok);
    },
  };
}

function createServiceWorkerHarness() {
  const listeners = new Map<string, (event: any) => void>();
  const entries = new Map<string, FakeResponse>();
  const fetchMock = vi.fn<(request: FakeRequest) => Promise<FakeResponse>>();
  const deletedCaches: string[] = [];

  const keyFor = (request: string | FakeRequest) => typeof request === 'string'
    ? new URL(request, APP_ORIGIN).href
    : request.url;

  const cache = {
    addAll: async (paths: string[]) => {
      for (const path of paths) entries.set(keyFor(path), response(`app-shell:${path}`));
    },
    match: async (request: string | FakeRequest) => entries.get(keyFor(request)),
    put: async (request: string | FakeRequest, value: FakeResponse) => {
      entries.set(keyFor(request), value);
    },
  };

  const sandbox = {
    URL,
    self: {
      location: { origin: APP_ORIGIN },
      clients: { claim: async () => undefined },
      skipWaiting: async () => undefined,
      addEventListener: (name: string, listener: (event: any) => void) => listeners.set(name, listener),
    },
    caches: {
      open: async () => cache,
      keys: async () => ['rupaai-shell-v1', 'rupaai-shell-v2', 'rupaai-shell-v3', 'rupaai-shell-v4', 'another-app-cache'],
      delete: async (name: string) => { deletedCaches.push(name); return true; },
    },
    fetch: (request: FakeRequest) => fetchMock(request),
  };

  runInNewContext(workerSource, sandbox, { filename: 'public/sw.js' });

  async function install() {
    const pending: Promise<unknown>[] = [];
    listeners.get('install')?.({ waitUntil: (promise: Promise<unknown>) => pending.push(promise) });
    await Promise.all(pending);
  }

  async function activate() {
    const pending: Promise<unknown>[] = [];
    listeners.get('activate')?.({ waitUntil: (promise: Promise<unknown>) => pending.push(promise) });
    await Promise.all(pending);
  }

  async function request(request: FakeRequest): Promise<FakeResponse | undefined> {
    let pending: Promise<FakeResponse> | undefined;
    listeners.get('fetch')?.({ request, respondWith: (promise: Promise<FakeResponse>) => { pending = promise; } } satisfies FetchEvent);
    return pending;
  }

  return { cache, deletedCaches, entries, fetchMock, install, activate, request };
}

describe('service-worker cache behavior', () => {
  it('keeps the cached home page intact after visiting a legal page and serves it offline', async () => {
    const worker = createServiceWorkerHarness();
    await worker.install();
    worker.fetchMock.mockResolvedValue(response('privacy-policy'));

    const legalPage = await worker.request({
      url: `${APP_ORIGIN}/privacy.html`,
      method: 'GET',
      mode: 'navigate',
    });

    expect(legalPage?.body).toBe('privacy-policy');
    expect((await worker.cache.match('/'))?.body).toBe('app-shell:/');
    expect((await worker.cache.match({ url: `${APP_ORIGIN}/privacy.html`, method: 'GET', mode: 'navigate' }))?.body).toBe('privacy-policy');

    worker.fetchMock.mockRejectedValue(new Error('offline'));
    const offlineHome = await worker.request({
      url: `${APP_ORIGIN}/?source=offline`,
      method: 'GET',
      mode: 'navigate',
    });

    expect(offlineHome?.body).toBe('app-shell:/');
  });

  it('pre-caches editorial artwork and legal pages for offline use', async () => {
    const worker = createServiceWorkerHarness();
    await worker.install();

    expect((await worker.cache.match('/images/rupaai-editorial-portrait.png'))?.body)
      .toBe('app-shell:/images/rupaai-editorial-portrait.png');
    expect((await worker.cache.match('/privacy.html'))?.body).toBe('app-shell:/privacy.html');
    expect((await worker.cache.match('/terms.html'))?.body).toBe('app-shell:/terms.html');
  });

  it('caches same-origin app assets but does not persist API responses', async () => {
    const worker = createServiceWorkerHarness();
    await worker.install();
    worker.fetchMock.mockImplementation(async request => response(`network:${new URL(request.url).pathname}`));

    const asset = { url: `${APP_ORIGIN}/assets/main.js`, method: 'GET', mode: 'cors' };
    const api = { url: `${APP_ORIGIN}/api/profile`, method: 'GET', mode: 'cors' };

    expect((await worker.request(asset))?.body).toBe('network:/assets/main.js');
    expect((await worker.cache.match(asset))?.body).toBe('network:/assets/main.js');
    expect((await worker.request(api))?.body).toBe('network:/api/profile');
    expect(await worker.cache.match(api)).toBeUndefined();
  });

  it('removes stale RUPAAI caches without deleting other applications’ caches', async () => {
    const worker = createServiceWorkerHarness();
    await worker.activate();

    expect(worker.deletedCaches).toEqual(['rupaai-shell-v1', 'rupaai-shell-v2', 'rupaai-shell-v3']);
  });

  it('leaves cross-origin requests and non-GET requests untouched', async () => {
    const worker = createServiceWorkerHarness();
    await worker.install();
    worker.fetchMock.mockResolvedValue(response('network'));

    const crossOrigin = await worker.request({
      url: 'https://example.com/assets/vendor.js',
      method: 'GET',
      mode: 'cors',
    });
    const post = await worker.request({
      url: `${APP_ORIGIN}/api/upload`,
      method: 'POST',
      mode: 'cors',
    });

    expect(crossOrigin).toBeUndefined();
    expect(post).toBeUndefined();
    expect(worker.fetchMock).not.toHaveBeenCalled();
  });
});
