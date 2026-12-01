const assert = require('node:assert/strict');
const { afterEach, beforeEach, test } = require('node:test');
const handler = require('../api/ai.js');

const reservationId = 'c0d0ab9e-6071-49f4-a580-882bcc781534';
const originalFetch = global.fetch;
const originalEnv = {
  AI_FEATURES_ENABLED: process.env.AI_FEATURES_ENABLED,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY
};
let calls;
let settlements;
let authStatus;
let adminStatus;
let quotaResponse;
let openAiResponse;
let openAiError;
let settlementFailures;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

function request(body = {}) {
  return {
    method: 'POST',
    headers: { authorization: 'Bearer test-user-token' },
    body: {
      supabaseUrl: handler.SUPABASE_ORIGIN,
      publishableKey: 'sb_publishable_test',
      mode: 'support',
      messages: [{ role: 'user', content: 'Gợi ý tiêu đề cho cảnh này.' }],
      ...body
    }
  };
}

function responseRecorder() {
  return {
    statusCode: 0,
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

beforeEach(() => {
  process.env.AI_FEATURES_ENABLED = 'true';
  process.env.OPENAI_API_KEY = 'test-openai-key';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';
  calls = [];
  settlements = [];
  authStatus = 200;
  adminStatus = false;
  quotaResponse = jsonResponse(reservationId);
  openAiResponse = jsonResponse({ output_text: JSON.stringify({ reply: 'Gợi ý dựng.', suggestion: null }) });
  openAiError = null;
  settlementFailures = 0;
  global.fetch = async (input, options = {}) => {
    const url = String(input);
    calls.push({ url, options });
    if (url.endsWith('/auth/v1/user')) return jsonResponse({ id: 'user-123' }, authStatus);
    if (url.endsWith('/rpc/is_current_user_admin')) return jsonResponse(adminStatus);
    if (url.endsWith('/rpc/reserve_ai_quota')) return quotaResponse;
    if (url.endsWith('/rpc/settle_ai_quota')) {
      settlements.push(JSON.parse(options.body));
      if (settlementFailures > 0) {
        settlementFailures--;
        return jsonResponse({ message: 'settlement unavailable' }, 503);
      }
      return jsonResponse(true);
    }
    if (url === 'https://api.openai.com/v1/responses') {
      if (openAiError) throw openAiError;
      return openAiResponse;
    }
    throw new Error(`Unexpected request: ${url}`);
  };
});

afterEach(() => {
  global.fetch = originalFetch;
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

async function invoke(body) {
  const response = responseRecorder();
  await handler(request(body), response);
  return response;
}

test('settles quota as successful after a valid AI response', async () => {
  const response = await invoke();

  assert.equal(response.statusCode, 200);
  assert.deepEqual(settlements, [{ p_reservation_id: reservationId, p_succeeded: true }]);
  const settlementCall = calls.find((call) => call.url.endsWith('/rpc/settle_ai_quota'));
  assert.equal(settlementCall.options.headers.apikey, 'test-service-role-key');
});

test('refunds quota when the provider returns an error', async () => {
  openAiResponse = jsonResponse({ error: 'unavailable' }, 500);

  const response = await invoke();

  assert.equal(response.statusCode, 502);
  assert.deepEqual(settlements, [{ p_reservation_id: reservationId, p_succeeded: false }]);
});

test('refunds quota when the provider times out', async () => {
  openAiError = Object.assign(new Error('timeout'), { name: 'TimeoutError' });

  const response = await invoke();

  assert.equal(response.statusCode, 504);
  assert.deepEqual(settlements, [{ p_reservation_id: reservationId, p_succeeded: false }]);
});

test('refunds quota when the provider returns invalid structured output', async () => {
  openAiResponse = jsonResponse({ output_text: 'not-json' });

  const response = await invoke();

  assert.equal(response.statusCode, 502);
  assert.deepEqual(settlements, [{ p_reservation_id: reservationId, p_succeeded: false }]);
});

test('does not reserve quota for invalid requests or unauthenticated users', async () => {
  const invalid = await invoke({ messages: [] });
  assert.equal(invalid.statusCode, 400);
  assert.equal(calls.some((call) => call.url.endsWith('/rpc/reserve_ai_quota')), false);

  authStatus = 401;
  const unauthenticated = await invoke();
  assert.equal(unauthenticated.statusCode, 401);
  assert.equal(calls.some((call) => call.url.endsWith('/rpc/reserve_ai_quota')), false);
});

test('reports exhausted quota without calling the provider', async () => {
  quotaResponse = jsonResponse({ message: 'Daily AI request limit reached.' }, 400);

  const response = await invoke();

  assert.equal(response.statusCode, 429);
  assert.equal(calls.some((call) => call.url === 'https://api.openai.com/v1/responses'), false);
  assert.deepEqual(settlements, []);
});

test('does not reserve quota when admin-only generation is unauthorized', async () => {
  const response = await invoke({
    mode: 'generate',
    brief: 'Tạo video sinh nhật',
    category: 'studio',
    aspectRatio: '9:16',
    sceneCount: 3
  });

  assert.equal(response.statusCode, 403);
  assert.equal(calls.some((call) => call.url.endsWith('/rpc/reserve_ai_quota')), false);
});

test('does not call quota or provider when the server settlement key is missing', async () => {
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;

  const response = await invoke();

  assert.equal(response.statusCode, 503);
  assert.equal(calls.some((call) => call.url.endsWith('/rpc/reserve_ai_quota')), false);
});

test('reports when quota refund cannot be confirmed after retrying', async () => {
  openAiResponse = jsonResponse({ error: 'unavailable' }, 500);
  settlementFailures = 2;

  const response = await invoke();

  assert.equal(response.statusCode, 502);
  assert.match(response.body.error, /quota có thể vẫn bị tính/);
  assert.equal(settlements.length, 2);
});
