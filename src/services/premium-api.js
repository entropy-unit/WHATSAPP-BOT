let session = null;
let tokenExpiresAt = 0;
let refreshInFlight = null;

const LICENSE_URL = process.env.SAGI_LICENSE_API ||
  "https://sagi-whatsapp-bot.vercel.app/api/launcher-authorize";
const PREMIUM_URL = process.env.SAGI_PREMIUM_API ||
  "https://sagi-whatsapp-bot.vercel.app/api/premium";

function getTokenExpiry(token) {
  try {
    const parts = String(token || "").split(".");
    if (parts.length !== 3) return 0;
    const claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    const exp = Number(claims.exp);
    return Number.isFinite(exp) && exp > 0 ? exp * 1000 : 0;
  } catch {
    return 0;
  }
}

async function refreshToken(force = false) {
  if (!session) throw new Error("SAGA-SAGI license session is not initialized");

  if (force) {
    session.token = "";
    tokenExpiresAt = 0;
  }
  if (session.token && tokenExpiresAt - Date.now() > 60_000) {
    return session.token;
  }
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const response = await fetch(LICENSE_URL, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        phone: session.phone,
        serial: session.serial,
        deviceId: session.deviceId
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success !== true || !data.token) {
      const error = new Error(data.message || "License token refresh failed");
      error.status = response.status;
      throw error;
    }

    const expiresAt = getTokenExpiry(data.token);
    if (!expiresAt || expiresAt <= Date.now()) {
      throw new Error("Authorization server returned an invalid or expired token");
    }

    session.token = data.token;
    tokenExpiresAt = expiresAt;
    return session.token;
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

export function initializePremiumApi(auth) {
  session = { ...auth };
  tokenExpiresAt = getTokenExpiry(session.token);
}

function buildPremiumRequest(action, userPhone, prompt, token) {
  const headers = {
    accept: "application/json",
    authorization: "Bearer " + token
  };
  const url = new URL(PREMIUM_URL);

  const options = {
    method: action === "status" ? "GET" : "POST",
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(action === "image" ? 150_000 : 60_000)
  };

  if (action === "status") {
    url.search = new URLSearchParams({
      action,
      phone: session.phone,
      serial: session.serial,
      userPhone: String(userPhone || "")
    }).toString();
  } else {
    headers["content-type"] = "application/json";
    options.body = JSON.stringify({
      action,
      phone: session.phone,
      serial: session.serial,
      userPhone,
      prompt
    });
  }

  return { url: url.toString(), options };
}

async function sendPremiumRequest(action, userPhone, prompt, token) {
  const request = buildPremiumRequest(action, userPhone, prompt, token);
  const response = await fetch(request.url, request.options);
  const data = await response.json().catch(() => ({}));
  return { response, data };
}

export async function premiumRequest(action, userPhone, prompt = "") {
  if (!session) throw new Error("Premium API is not initialized");

  let token = await refreshToken();
  let result = await sendPremiumRequest(action, userPhone, prompt, token);

  // A request can race token expiry after the local pre-check. Refresh once
  // when the backend explicitly rejects launcher authorization, then retry.
  if (result.response.status === 401 &&
      /launcher authorization token required/i.test(String(result.data?.message || ""))) {
    token = await refreshToken(true);
    result = await sendPremiumRequest(action, userPhone, prompt, token);
  }

  if (!result.response.ok || result.data.success !== true) {
    throw new Error(result.data.message ||
      "SAGA-SAGI API request failed (HTTP " + result.response.status + ")");
  }
  return result.data;
}

export async function validateLicenseSession() {
  // Force a fresh server check so revoked/expired main licenses are detected
  // even while the currently cached launcher token has not yet expired.
  return refreshToken(true);
}
