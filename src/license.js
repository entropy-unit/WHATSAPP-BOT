import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const API_URL = process.env.LICENSE_API_URL;
const rl = readline.createInterface({ input, output });

export async function collectCredentials() {
  const phone = (await rl.question("Registered phone number (country code, digits only): ")).replace(/\\D/g, "");
  const serial = (await rl.question("License serial: ")).trim();
  if (phone.length < 8 || phone.length > 15 || !serial) {
    throw new Error("A valid phone number and serial are required.");
  }
  return { phone, serial };
}

export async function verifyLicense(credentials) {
  if (!API_URL) throw new Error("LICENSE_API_URL is not configured.");
  const url = new URL(API_URL);
  url.searchParams.set("phone", credentials.phone);
  url.searchParams.set("serial", credentials.serial);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { accept: "application/json", "user-agent": "SAGA-SAGI-Bot/0.1" },
      signal: controller.signal
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success !== true) {
      throw new Error(data.message || `License rejected (HTTP ${response.status}).`);
    }
    return data;
  } catch (error) {
    throw new Error(`License verification failed: ${error.message}. Bot startup is blocked.`);
  } finally {
    clearTimeout(timeout);
  }
}

export function closeCredentialPrompt() {
  rl.close();
}
