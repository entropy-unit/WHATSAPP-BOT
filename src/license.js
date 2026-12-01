import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { paint } from "./ui.js";

const rl = readline.createInterface({ input, output });

export async function collectCredentials() {
  console.log(paint("cyan", "  ┌──────────────────────────────────────────┐"));
  console.log(paint("cyan", "  │") + paint("bold", "       🔑 ENTER YOUR LICENSE DETAILS       ") + paint("cyan", "│"));
  console.log(paint("cyan", "  └──────────────────────────────────────────┘"));
  const phone = (await rl.question(paint("brightCyan", "  📞 Phone number (country code, digits only): "))).replace(/\D/g, "");
  const serial = (await rl.question(paint("brightMagenta", "  🔐 License serial: "))).trim();
  if (phone.length < 8 || phone.length > 15 || !serial) {
    throw new Error("A valid phone number and license serial are required.");
  }
  return { phone, serial };
}

export function closeCredentialPrompt() {
  rl.close();
}

export async function verifyLicense(credentials) {
  const endpoint = process.env.LICENSE_API_URL;
  if (!endpoint) throw new Error("LICENSE_API_URL is not configured.");
  const url = new URL(endpoint);
  url.searchParams.set("phone", credentials.phone);
  url.searchParams.set("serial", credentials.serial);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, {
      headers: { accept: "application/json" },
      signal: controller.signal
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success !== true) {
      throw new Error(data.message || "License rejected (HTTP " + response.status + ").");
    }
    return data;
  } catch (error) {
    throw new Error("License verification failed: " + error.message + ". Startup blocked.");
  } finally {
    clearTimeout(timeout);
  }
}
