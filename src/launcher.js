import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { createHash, randomUUID, createPublicKey, verify } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { startConnection } from "./core/connection.js";

const API_URL = (process.env.SAGI_LICENSE_API || "https://sagi-whatsapp-bot.vercel.app/api/launcher-authorize").replace(/\/$/, "");
const ISSUER = "https://sagi-whatsapp-bot.vercel.app";
const AUDIENCE = "saga-sagi-whatsapp-launcher";

// Replace this with the PUBLIC key generated for the backend.
// Never put the private key in this project or in GitHub.
const PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEArDzvzWwjYwa+9U603Pgxg+F7MY1BNMg5Hyk9KTBKYeA=
-----END PUBLIC KEY-----`;

const themes = [
  { c: "\x1b[36m", a: "╔══════════════════════════════════════╗\n║              S A G I                 ║\n╚══════════════════════════════════════╝" },
  { c: "\x1b[35m", a: "   ███████╗  █████╗   ██████╗ ██╗\n   ██╔════╝ ██╔══██╗ ██╔════╝ ██║\n   ███████╗ ███████║ ██║  ███╗██║\n   ╚════██║ ██╔══██║ ██║   ██║██║\n   ███████║ ██║  ██║ ╚██████╔╝██║\n   ╚══════╝ ╚═╝  ╚═╝  ╚═════╝ ╚═╝" },
  { c: "\x1b[32m", a: "╭──────────────────────────────────────╮\n│   ✦ S A G I  •  C Y B E R X C O D E  │\n╰──────────────────────────────────────╯" },
  { c: "\x1b[33m", a: "Ｓ Ａ Ｇ Ｉ\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" }
];
const reset = "\x1b[0m", bold = "\x1b[1m", dim = "\x1b[2m";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hash = (v) => createHash("sha256").update(String(v)).digest("hex");
const b64url = (v) => Buffer.from(v).toString("base64url");
const fail = (message) => { console.log("\n\x1b[31m✖ " + message + reset); };

async function getDeviceId() {
  const dir = join(homedir(), ".sagi-whatsapp-bot");
  const file = join(dir, "device-id");
  await mkdir(dir, { recursive: true });
  try {
    const existing = (await readFile(file, "utf8")).trim();
    if (/^[A-Za-z0-9._:-]{16,128}$/.test(existing)) return existing;
  } catch {}
  const id = "sagi-" + randomUUID();
  await writeFile(file, id, { mode: 0o600 });
  return id;
}

function verifyToken(token, phone, deviceId) {
  if (!PUBLIC_KEY_PEM.includes("BEGIN PUBLIC KEY") || PUBLIC_KEY_PEM.includes("PASTE_LAUNCHER")) {
    throw new Error("Launcher public key is not configured. Add the public key first.");
  }
  const parts = String(token || "").split(".");
  if (parts.length !== 3) throw new Error("Invalid authorization token.");
  const input = parts[0] + "." + parts[1];
  const signature = Buffer.from(parts[2], "base64url");
  const key = createPublicKey(PUBLIC_KEY_PEM);
  if (!verify(null, Buffer.from(input), key, signature)) throw new Error("Server signature verification failed.");
  const claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  const now = Math.floor(Date.now() / 1000);
  if (claims.iss !== ISSUER || claims.aud !== AUDIENCE) throw new Error("Token issuer or audience mismatch.");
  if (claims.exp <= now || claims.iat > now + 30) throw new Error("Authorization token expired or not yet valid.");
  if (claims.sub !== hash(phone) || claims.did !== hash(deviceId)) throw new Error("Token is not bound to this phone/device.");
  return claims;
}

async function authorize(phone, serial, deviceId) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "content-type": "application/json", "accept": "application/json" },
      body: JSON.stringify({ phone, serial, deviceId }),
      signal: controller.signal,
      cache: "no-store"
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success !== true || !data.token) {
      throw new Error(data.message || "License authorization failed (HTTP " + response.status + ").");
    }
    const claims = verifyToken(data.token, phone, deviceId);
    return { user: data.user || {}, claims, token: data.token };
  } finally {
    clearTimeout(timeout);
  }
}

async function ask(rl, label) {
  const value = (await rl.question(label)).trim();
  return value;
}

export async function launch() {
  const theme = themes[Math.floor(Math.random() * themes.length)];
  console.clear?.();
  console.log(theme.c + bold + theme.a + reset);
  console.log(dim + "                 the whatsapp bot" + reset);
  console.log("\n  " + dim + "by cyberXcode  •  Secure Launcher" + reset);
  console.log("  " + "─".repeat(38));
  const rl = readline.createInterface({ input: stdin, output: stdout });
  try {
    console.log("\n" + bold + "  LICENSE LOGIN" + reset);
    const phone = (await ask(rl, "  Phone number (with country code): ")).replace(/\D/g, "");
    const serial = await ask(rl, "  License serial: ");
    if (phone.length < 8 || phone.length > 15 || serial.length < 4 || serial.length > 80) {
      throw new Error("Please enter a valid phone number and license serial.");
    }
    const deviceId = await getDeviceId();
    console.log("\n  \x1b[36m◌ Checking license with SAGA-SAGI server...\x1b[0m");
    const result = await authorize(phone, serial, deviceId);
    console.log("\n  \x1b[32m✔ LICENSE VERIFIED\x1b[0m");
    console.log("  Account : " + String(result.user.name || "SAGA-SAGI User"));
    console.log("  Plan    : " + String(result.user.plan || result.claims.plan || "Standard"));
    console.log("  Secure device binding : active");
    await sleep(650);
    console.log("\n" + bold + "  WHATSAPP LOGIN METHOD" + reset);
    console.log("  [1] QR Code");
    console.log("  [2] Pairing Code");
    const choice = await ask(rl, "\n  Select 1 or 2: ");
    if (!["1", "2"].includes(choice)) throw new Error("Invalid choice. Run npm start and select 1 or 2.");
    rl.close();
    console.log("\n  \x1b[33m✔ Login method selected: " + (choice === "1" ? "QR Code" : "Pairing Code") + reset);
    await startConnection({
      phone, serial, deviceId, token: result.token,
      loginMethod: choice === "1" ? "qr" : "pairing"
    });
  } catch (error) {
    fail(error.name === "AbortError" ? "Server request timed out. Check your internet and try again." : error.message);
    console.log(dim + "  WhatsApp connection remains locked. Your saved session files are not touched." + reset);
    process.exitCode = 1;
  } finally {
    rl.close();
  }
}
