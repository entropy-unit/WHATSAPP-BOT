'use strict';

let session = null;
let tokenExpiresAt = 0;
let refreshInFlight = null;

const LICENSE_URL = process.env.SAGI_LICENSE_API ||
  'https://sagi-whatsapp-bot.vercel.app/api/launcher-authorize';
const PREMIUM_URL = process.env.SAGI_PREMIUM_API ||
  'https://sagi-whatsapp-bot.vercel.app/api/premium';

function tokenExpiry(token) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return 0;
    const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    const exp = Number(claims.exp);
    return Number.isFinite(exp) && exp > 0 ? exp * 1000 : 0;
  } catch {
    return 0;
  }
}

function initializePremiumApi(auth) {
  if (!auth || !auth.phone || !auth.serial || !auth.deviceId) {
    throw new Error('Launcher session is incomplete (phone, serial, deviceId required)');
  }
  session = { ...auth };
  tokenExpiresAt = tokenExpiry(session.token);
  return true;
}

async function refreshToken(force = false) {
  if (!session) throw new Error('Premium API is not initialized');

  if (force) {
    session.token = '';
    tokenExpiresAt = 0;
  }
  if (session.token && tokenExpiresAt - Date.now() > 45000) return session.token;
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const response = await fetch(LICENSE_URL, {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({
        phone: session.phone,
        serial: session.serial,
        deviceId: session.deviceId
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success !== true || !data.token) {
      const error = new Error(data.message || 'Launcher authorization failed');
      error.status = response.status;
      error.code = 'LAUNCHER_AUTH_FAILED';
      throw error;
    }

    const expiry = tokenExpiry(data.token);
    if (!expiry || expiry <= Date.now()) {
      throw new Error('Authorization server returned an invalid or expired token');
    }
    session.token = data.token;
    tokenExpiresAt = expiry;
    return session.token;
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

function normalizePhone(value) {
  const phone = String(value || '').replace(/\D/g, '');
  return phone.length >= 8 && phone.length <= 15 ? phone : '';
}

function senderPhoneFromMessage(msg) {
  const key = msg && msg.key ? msg.key : {};
  const candidates = [
    key.participantAlt,
    key.remoteJidAlt,
    key.senderPn,
    key.participantPn,
    key.participant,
    key.remoteJid
  ];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    if (candidate.includes('@lid') || (candidate.includes('@') && !candidate.endsWith('@s.whatsapp.net') && !candidate.endsWith('@c.us'))) continue;
    const user = candidate.split('@')[0].split(':')[0];
    const phone = normalizePhone(user);
    if (phone) return phone;
  }
  return '';
}

function buildUrl(action, userPhone) {
  const url = new URL(PREMIUM_URL);
  if (action === 'status') {
    url.search = new URLSearchParams({
      action,
      phone: session.phone,
      serial: session.serial,
      userPhone
    }).toString();
  }
  return url;
}

async function sendRequest(action, userPhone, prompt, extra, token) {
  const headers = { accept: 'application/json', authorization: 'Bearer ' + token };
  const isStatus = action === 'status';
  const url = buildUrl(action, userPhone);
  const options = {
    method: isStatus ? 'GET' : 'POST',
    headers,
    cache: 'no-store',
    signal: AbortSignal.timeout(action === 'image' ? 150000 : 60000)
  };

  if (!isStatus) {
    headers['content-type'] = 'application/json';
    options.body = JSON.stringify({
      ...extra,
      action,
      phone: session.phone,
      serial: session.serial,
      userPhone,
      ...(prompt ? { prompt } : {})
    });
  }

  const response = await fetch(url.toString(), options);
  const data = await response.json().catch(() => ({}));
  return { response, data };
}

async function premiumRequest(action, userPhone, prompt = '', extra = {}) {
  if (!session) throw new Error('Premium API is not initialized');
  const allowed = new Set(['status', 'chat', 'image', 'activate']);
  if (!allowed.has(action)) throw new Error('Unsupported Premium action: ' + action);

  const normalizedUser = normalizePhone(userPhone || session.phone);
  if (!normalizedUser) throw new Error('A valid WhatsApp sender number could not be resolved');

  let token = await refreshToken();
  let result = await sendRequest(action, normalizedUser, prompt, extra, token);

  if (result.response.status === 401 &&
      /launcher authorization token required/i.test(String(result.data.message || ''))) {
    token = await refreshToken(true);
    result = await sendRequest(action, normalizedUser, prompt, extra, token);
  }

  if (!result.response.ok || result.data.success !== true) {
    const error = new Error(result.data.message ||
      'SAGA-SAGI API request failed (HTTP ' + result.response.status + ')');
    error.status = result.response.status;
    error.data = result.data;
    throw error;
  }
  return result.data;
}

async function validateLicenseSession() {
  // This endpoint validates the Main License and issues a fresh signed token.
  return refreshToken(true);
}

module.exports = {
  initializePremiumApi,
  premiumRequest,
  validateLicenseSession,
  senderPhoneFromMessage,
  normalizePhone
};
