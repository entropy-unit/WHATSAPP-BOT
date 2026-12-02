function premiumEndpoint(route) {
  const configured = process.env.LICENSE_API_URL;
  if (!configured) throw new Error("LICENSE_API_URL is not configured.");
  const url = new URL(configured);
  url.pathname = "/api/premium";
  url.search = "";
  url.searchParams.set("action", route);
  return url;
}

export async function premiumApi(route, credentials, { method = "GET", body = null } = {}) {
  const url = premiumEndpoint(route);
  const options = { method, headers: { accept: "application/json" }, signal: AbortSignal.timeout(20000) };
  if (method === "GET") {
    url.searchParams.set("phone", credentials.phone);
    url.searchParams.set("serial", credentials.serial);
  } else {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify({ phone: credentials.phone, serial: credentials.serial, ...(body || {}) });
  }
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success !== true) {
    const error = new Error(data.message || "Premium service returned HTTP " + response.status);
    error.status = response.status;
    throw error;
  }
  return data;
}
