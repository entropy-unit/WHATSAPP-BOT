import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason
} from "@whiskeysockets/baileys";
import qrcode from "qrcode-terminal";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { handleMessage } from "./handler.js";
import { initializePremiumApi, validateLicenseSession } from "../services/premium-api.js";

let reconnecting = false;
let welcomeSent = false;
let activeSocket = null;
let licenseBlocked = false;
let licenseCheckTimer = null;

function ownJid(sock) {
  const id = String(sock.user?.id || "");
  const number = id.split("@")[0].split(":")[0].replace(/\D/g, "");
  return number ? number + "@s.whatsapp.net" : "";
}

export async function startConnection(auth) {
  initializePremiumApi(auth);
  const authDir = join(process.cwd(), ".auth");
  await mkdir(authDir, { recursive: true });

  async function connect() {
    const { state, saveCreds } = await useMultiFileAuthState(authDir);
    const sock = makeWASocket({
      auth: state,
      printQRInTerminal: false,
      browser: ["SAGA-SAGI", "Chrome", "1.0.0"],
      markOnlineOnConnect: true,
      syncFullHistory: false
    });
    activeSocket = sock;
    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;
      if (qr && auth.loginMethod === "qr") {
        console.log("\nScan this QR code with WhatsApp → Linked devices:");
        qrcode.generate(qr, { small: true });
      }
      if (connection === "open") {
        reconnecting = false;
        console.log("\n✅ SAGA-SAGI WhatsApp connected.");

        if (licenseCheckTimer) clearInterval(licenseCheckTimer);
        licenseCheckTimer = setInterval(async () => {
          if (licenseBlocked) return;
          try {
            await validateLicenseSession();
          } catch (error) {
            console.error("Periodic license check failed:", error.message);
            // A server/network outage is not proof that the license is invalid.
            // Retry on the next interval; stop only on an explicit auth rejection.
            if ([400, 401, 403].includes(Number(error.status))) {
              licenseBlocked = true;
              clearInterval(licenseCheckTimer);
              licenseCheckTimer = null;
              console.error("Main license is invalid, expired, or revoked. WhatsApp is stopping; .auth data is preserved.");
              sock.end(new Error("Main license is no longer valid"));
            }
          }
        }, 4 * 60 * 1000);
        if (!welcomeSent) {
          welcomeSent = true;
          const self = ownJid(sock);
          if (self) {
            await sock.sendMessage(self, {
              text: "🌿 Johar! SAGA-SAGI AI is online and ready."
            }).catch((error) => console.error("Welcome message failed:", error.message));
          }
        }
      }
      if (connection === "close") {
        if (licenseCheckTimer) {
          clearInterval(licenseCheckTimer);
          licenseCheckTimer = null;
        }
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const loggedOut = statusCode === DisconnectReason.loggedOut;
        console.error("WhatsApp connection closed:", statusCode || "unknown");
        if (licenseBlocked) return;
        if (loggedOut) {
          console.error("WhatsApp logged out. Existing .auth data was kept; relink the device to reconnect.");
          return;
        }
        if (!reconnecting) {
          reconnecting = true;
          setTimeout(() => {
            reconnecting = false;
            connect().catch((error) => console.error("Reconnect failed:", error.message));
          }, 3000);
        }
      }
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;
      for (const message of messages || []) {
        try {
          await handleMessage(sock, message);
        } catch (error) {
          console.error("Message handler error:", error.message);
        }
      }
    });

    if (!state.creds.registered && auth.loginMethod === "pairing") {
      const code = await sock.requestPairingCode(auth.phone);
      console.log("\n🔐 WhatsApp Pairing Code: " + code);
      console.log("Open WhatsApp → Linked devices → Link with phone number.");
    }
    return sock;
  }

  await connect();
  return activeSocket;
}
