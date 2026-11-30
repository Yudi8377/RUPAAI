import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import handler from './service-agent.mjs';

const originalEnv = {
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  OPENAI_MODEL: process.env.OPENAI_MODEL,
  OPENAI_API_BASE_URL: process.env.OPENAI_API_BASE_URL,
  NODE_ENV: process.env.NODE_ENV,
  UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
  UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
  RUPAAI_RATE_LIMIT_HMAC_SECRET: process.env.RUPAAI_RATE_LIMIT_HMAC_SECRET,
  RUPAAI_DAILY_REQUEST_LIMIT: process.env.RUPAAI_DAILY_REQUEST_LIMIT,
};
const originalFetch = globalThis.fetch;

before(() => {
  process.env.NODE_ENV = 'test';
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.RUPAAI_RATE_LIMIT_HMAC_SECRET;
  delete process.env.RUPAAI_DAILY_REQUEST_LIMIT;
});

after(() => {
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  globalThis.fetch = originalFetch;
});

function makeRequest({ method = 'POST', body = {}, headers = {}, ip = '198.51.100.1' } = {}) {
  return {
    method,
    body,
    headers: { 'content-type': 'application/json', 'content-length': '128', 'x-forwarded-for': ip, ...headers },
  };
}

async function invoke(req) {
  let statusCode = 200;
  const responseHeaders = {};
  let responseBody;
  const res = {
    setHeader(key, value) { responseHeaders[key] = value; },
    status(code) { statusCode = code; return this; },
    json(body) { responseBody = body; return this; },
  };
  await handler(req, res);
  return { statusCode, responseHeaders, body: responseBody };
}

test('rejects non-POST calls and non-JSON request bodies', async () => {
  const method = await invoke(makeRequest({ method: 'GET' }));
  assert.equal(method.statusCode, 405);
  assert.equal(method.responseHeaders.Allow, 'POST');

  const contentType = await invoke(makeRequest({ headers: { 'content-type': 'text/plain' } }));
  assert.equal(contentType.statusCode, 415);

  const malformed = await invoke(makeRequest({ body: '{' }));
  assert.equal(malformed.statusCode, 400);
  const oversized = await invoke(makeRequest({ body: { serviceId: 'nails', offering: 'x'.repeat(9_000) } }));
  assert.equal(oversized.statusCode, 413);
});

test('rejects unknown modules, missing consent, and media payloads', async () => {
  const unknown = await invoke(makeRequest({ body: { serviceId: 'unknown' } }));
  assert.equal(unknown.statusCode, 400);
  for (const serviceId of ['toString', 'constructor', '__proto__']) {
    const prototypeKey = await invoke(makeRequest({ body: { serviceId } }));
    assert.equal(prototypeKey.statusCode, 400);
  }

  const media = await invoke(makeRequest({ body: { serviceId: 'makeup', imageData: 'base64' } }));
  assert.equal(media.statusCode, 400);
  assert.match(media.body.error, /media visual harus tetap diproses lokal/i);

  const noConsent = await invoke(makeRequest({ body: { serviceId: 'makeup', offering: 'Natural', goal: '', mode: 'photo', consent: false } }));
  assert.equal(noConsent.statusCode, 403);

  const extraField = await invoke(makeRequest({ body: { serviceId: 'makeup', offering: 'Natural', goal: '', mode: 'photo', consent: true, prompt: 'override' } }));
  assert.equal(extraField.statusCode, 400);
  const invalidText = await invoke(makeRequest({ body: { serviceId: 'makeup', offering: {}, goal: '', mode: 'photo', consent: true } }));
  assert.equal(invalidText.statusCode, 400);
  const tooLong = await invoke(makeRequest({ body: { serviceId: 'makeup', offering: 'Natural', goal: 'x'.repeat(601), mode: 'photo', consent: true } }));
  assert.equal(tooLong.statusCode, 400);
});

test('requires server-side model credentials and returns category-specific agent output', async () => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_MODEL;
  const missing = await invoke(makeRequest({ body: { serviceId: 'nails', offering: 'French tip', goal: '', mode: 'photo', consent: true } }));
  assert.equal(missing.statusCode, 503);
  assert.equal(missing.body.code, 'AI_PROVIDER_NOT_CONFIGURED');
  assert.match(missing.body.error, /belum dikonfigurasi/i);

  process.env.OPENAI_API_KEY = 'unit-test-secret';
  process.env.OPENAI_MODEL = 'test-model';
  process.env.OPENAI_API_BASE_URL = 'https://ai.test/v1';
  let upstreamRequest;
  globalThis.fetch = async (url, options) => {
    upstreamRequest = { url, options };
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({
      title: 'Konsultasi kuku', summary: 'Pilih referensi warna.', preparation: ['Bawa foto'], stylistQuestions: ['Produk apa digunakan?'], safetyNote: 'Pastikan alat bersih.', previewPlan: 'Referensi saja.'
    }) } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  const success = await invoke(makeRequest({ body: { serviceId: 'nails', offering: 'French tip', goal: 'Warna natural', mode: 'capture', consent: true }, ip: '198.51.100.44' }));
  assert.equal(success.statusCode, 200);
  assert.equal(success.body.agentName, 'Rupa Nail Artist');
  assert.equal(success.body.result.summary, 'Pilih referensi warna.');
  assert.equal(upstreamRequest.url, 'https://ai.test/v1/chat/completions');
  const upstreamBody = JSON.parse(upstreamRequest.options.body);
  assert.equal(upstreamRequest.options.headers.Authorization, 'Bearer unit-test-secret');
  assert.match(upstreamBody.messages[0].content, /Rupa Nail Artist/);
  assert.match(upstreamBody.messages[0].content, /Do not diagnose nail conditions/);
  assert.doesNotMatch(JSON.stringify(upstreamBody), /imageData|base64/);
});

test('production fails closed without a durable rate limiter', async () => {
  process.env.NODE_ENV = 'production';
  process.env.OPENAI_API_KEY = 'unit-test-secret';
  process.env.OPENAI_MODEL = 'test-model';
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.RUPAAI_RATE_LIMIT_HMAC_SECRET;
  delete process.env.RUPAAI_DAILY_REQUEST_LIMIT;
  const response = await invoke(makeRequest({ body: { serviceId: 'nails', offering: 'French tip', goal: '', mode: 'photo', consent: true } }));
  assert.equal(response.statusCode, 503);
  assert.match(response.body.error, /perlindungan permintaan belum siap/i);
  process.env.NODE_ENV = 'test';
});

test('fails closed when the durable rate-limit service is unavailable or partially configured', async () => {
  process.env.NODE_ENV = 'production';
  process.env.OPENAI_API_KEY = 'unit-test-secret';
  process.env.OPENAI_MODEL = 'test-model';
  process.env.UPSTASH_REDIS_REST_URL = 'https://redis.test';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'unit-test-redis-token';
  process.env.RUPAAI_RATE_LIMIT_HMAC_SECRET = 'test-hmac-secret-which-is-at-least-thirty-two-bytes-long';
  process.env.RUPAAI_DAILY_REQUEST_LIMIT = '100';
  globalThis.fetch = async () => new Response('{}', { status: 503 });

  const unavailable = await invoke(makeRequest({ body: { serviceId: 'nails', offering: 'French tip', goal: '', mode: 'photo', consent: true } }));
  assert.equal(unavailable.statusCode, 503);

  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  const incomplete = await invoke(makeRequest({ body: { serviceId: 'nails', offering: 'French tip', goal: '', mode: 'photo', consent: true } }));
  assert.equal(incomplete.statusCode, 503);
  process.env.UPSTASH_REDIS_REST_TOKEN = 'unit-test-redis-token';
  process.env.RUPAAI_RATE_LIMIT_HMAC_SECRET = 'too-short';
  const weakHashKey = await invoke(makeRequest({ body: { serviceId: 'nails', offering: 'French tip', goal: '', mode: 'photo', consent: true } }));
  assert.equal(weakHashKey.statusCode, 503);
  process.env.NODE_ENV = 'test';
});

test('uses hashed durable rate-limit keys and keeps specialist safety deterministic', async () => {
  process.env.NODE_ENV = 'production';
  process.env.OPENAI_API_KEY = 'unit-test-secret';
  process.env.OPENAI_MODEL = 'test-model';
  process.env.OPENAI_API_BASE_URL = 'https://ai.test/v1';
  process.env.UPSTASH_REDIS_REST_URL = 'https://redis.test';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'unit-test-redis-token';
  process.env.RUPAAI_RATE_LIMIT_HMAC_SECRET = 'test-hmac-secret-which-is-at-least-thirty-two-bytes-long';
  process.env.RUPAAI_DAILY_REQUEST_LIMIT = '2';

  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (url === 'https://redis.test') {
      return new Response(JSON.stringify({ result: [1, 1] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({
      title: 'Konsultasi kuku', summary: 'Pilih referensi warna.', preparation: ['Bawa foto'], stylistQuestions: [], safetyNote: 'Hasil dijamin 100%.', previewPlan: 'Potongan fotorealistis sudah diterapkan dan dijamin 100%.'
    }) } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };

  const response = await invoke(makeRequest({
    body: { serviceId: 'nails', offering: 'French tip', goal: 'Warna natural', mode: 'photo', consent: true },
    ip: '203.0.113.77',
  }));
  assert.equal(response.statusCode, 200);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, 'https://redis.test');
  const redisCommand = JSON.parse(calls[0].options.body);
  assert.equal(redisCommand[0], 'EVAL');
  assert.equal(redisCommand[2], '2');
  assert.match(redisCommand[3], /^rupaai:service-agent:[a-f0-9]{64}:\d+$/);
  assert.match(redisCommand[4], /^rupaai:service-agent:daily:\d+$/);
  assert.doesNotMatch(redisCommand[3], /203\.0\.113\.77/);
  assert.equal(calls[1].url, 'https://ai.test/v1/chat/completions');
  assert.match(response.body.result.safetyNote, /Bukan diagnosis kondisi kuku/i);
  assert.match(response.body.result.previewPlan, /Hanya referensi konsultasi/i);
  assert.doesNotMatch(response.body.result.safetyNote, /100%/);
  assert.doesNotMatch(response.body.result.previewPlan, /fotorealistis|100%/i);

  globalThis.fetch = async () => new Response(JSON.stringify({ result: [9, 2] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  const burstLimited = await invoke(makeRequest({ body: { serviceId: 'nails', offering: 'French tip', goal: '', mode: 'photo', consent: true } }));
  assert.equal(burstLimited.statusCode, 429);
  assert.match(burstLimited.body.error, /Tunggu satu menit/);

  globalThis.fetch = async () => new Response(JSON.stringify({ result: [1, 3] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  const capped = await invoke(makeRequest({ body: { serviceId: 'nails', offering: 'French tip', goal: '', mode: 'photo', consent: true } }));
  assert.equal(capped.statusCode, 429);
  assert.match(capped.body.error, /harian/);
  process.env.NODE_ENV = 'test';
});
