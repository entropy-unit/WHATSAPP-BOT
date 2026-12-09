let session = null;
let tokenExpiresAt = 0;

const LICENSE_URL = process.env.SAGI_LICENSE_API ||
  "https://sagi-whatsapp-bot.vercel.app/api/launcher-authorize";
const PREMIUM_URL = process.env.SAGI_PREMIUM_API ||
  "https://sagi-whatsapp-bot.vercel.app/api/premium";

async function refreshToken() {
  if (!session) throw new Error("SAGA-SAGI license session is not initialized");
  if (session.token && tokenExpiresAt - Date.now() > 60_000) return session.token;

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
    throw new Error(data.message || "License token refresh failed");
  }
  session.token = data.token;
  tokenExpiresAt = Number(data.expiresIn)
    ? Date.now() + Number(data.expiresIn) * 1000
    : Date.now() + 4 * 60_000;
  return session.token;
}

export function initializePremiumApi(auth) {
  session = { ...auth };
  tokenExpiresAt = Date.now() + 4 * 60_000;
}

export async function premiumRequest(action, userPhone, prompt = "") {
  if (!session) throw new Error("Premium API is not initialized");
  const token = await refreshToken();
  const headers = {
    accept: "application/json",
    authorization: "Bearer " + token
  };
  let url = PREMIUM_URL;
  const options = {
    method: action === "status" ? "GET" : "POST",
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(action === "image" ? 150_000 : 60_000)
  };
  if (action === "status") {
    const query = new URLSearchParams({
      action,
      phone: session.phone,
      serial: session.serial,
      userPhone: String(userPhone || "")
    });
    url += "?" + query.toString();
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
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success !== true) {
    throw new Error(data.message || "SAGA-SAGI API request failed (HTTP " + response.status + ")");
  }
  return data;
}

export async function validateLicenseSession() {
  return refreshToken();
}
