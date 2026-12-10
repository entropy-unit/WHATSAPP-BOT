'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const originalFetch = global.fetch;

const {
  initializePremiumApi,
  premiumRequest,
  senderPhoneFromMessage
} = require('../src/services/premium-api');

function makeToken(expiryMs = Date.now() + 5 * 60 * 1000) {
  const payload = Buffer.from(JSON.stringify({
    exp: Math.floor(expiryMs / 1000)
  })).toString('base64url');
  return 'eyJhbGciOiJFZERTQSJ9.' + payload + '.test-signature';
}

function response(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' }
  });
}

function init(token = makeToken()) {
  initializePremiumApi({
    phone: '1234567890',
    serial: 'SAGI-TEST-123',
    deviceId: 'a'.repeat(32),
    token
  });
}

test('Premium status sends the signed Bearer token and actual sender phone', async () => {
  const token = makeToken();
  init(token);
  let captured;
  global.fetch = async (url, options) => {
    captured = { url: String(url), options };
    return response({ success: true, active: true, credits: 12 });
  };

  const result = await premiumRequest('status', '9876543210');
  assert.equal(result.active, true);
  assert.match(captured.url, /userPhone=9876543210/);
  assert.equal(captured.options.headers.authorization, 'Bearer ' + token);
  assert.equal(captured.options.method, 'GET');
});

test('expired launcher token is refreshed before Premium request', async () => {
  init(makeToken(Date.now() + 1000));
  const refreshed = makeToken(Date.now() + 5 * 60 * 1000);
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url).includes('/api/launcher-authorize')) {
      return response({ success: true, token: refreshed });
    }
    return response({ success: true, answer: 'Johar!' });
  };

  const result = await premiumRequest('chat', '9876543210', 'Johar');
  assert.equal(result.answer, 'Johar!');
  assert.equal(calls.length, 2);
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[1].options.headers.authorization, 'Bearer ' + refreshed);
  assert.equal(JSON.parse(calls[1].options.body).prompt, 'Johar');
});

test('one rejected launcher token is refreshed and retried once', async () => {
  init(makeToken());
  const refreshed = makeToken(Date.now() + 5 * 60 * 1000);
  let premiumCalls = 0;
  global.fetch = async (url, options) => {
    if (String(url).includes('/api/launcher-authorize')) {
      return response({ success: true, token: refreshed });
    }
    premiumCalls += 1;
    if (premiumCalls === 1) {
      return response({ success: false, message: 'Valid launcher authorization token required' }, 401);
    }
    assert.equal(options.headers.authorization, 'Bearer ' + refreshed);
    return response({ success: true, answer: 'retry-ok' });
  };

  const result = await premiumRequest('chat', '9876543210', 'hello');
  assert.equal(result.answer, 'retry-ok');
  assert.equal(premiumCalls, 2);
});

test('sender phone resolver prefers PN alternate and rejects LID identifiers', () => {
  assert.equal(senderPhoneFromMessage({
    key: {
      participant: '123456789012345@lid',
      participantAlt: '919876543210@s.whatsapp.net',
      remoteJid: '123456789012345@g.us'
    }
  }), '919876543210');

  assert.equal(senderPhoneFromMessage({
    key: { remoteJid: '123456789012345@lid' }
  }), '');
});

test.afterEach(() => {
  global.fetch = originalFetch;
});
