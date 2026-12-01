import makeWASocket, { DisconnectReason, fetchLatestBaileysVersion, useMultiFileAuthState } from "@whiskeysockets/baileys";
import P from "pino";
import qrcode from "qrcode-terminal";
import { handleMessage } from "./commands.js";

const logger = P({ level: process.env.LOG_LEVEL || "silent" });
const AUTH_DIR = ".auth";

export async function startWhatsApp({ credentials, verifyLicense }) {
  let stopped = false;
  let socket;
  let reconnectTimer;
  let reconnecting = false;

  async function connect() {
    if (stopped || reconnecting) return;
    reconnecting = true;
    try {
      // This check happens before every new WhatsApp socket is created.
      await verifyLicense(credentials);
      const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
      const { version } = await fetchLatestBaileysVersion();
      socket = makeWASocket({
        version, auth: state, logger,
        printQRInTerminal: false,
        browser: ["SAGA-SAGI", "Chrome", "0.2.0"],
        connectTimeoutMs: 60000,
        defaultQueryTimeoutMs: 60000,
        markOnlineOnConnect: false,
        syncFullHistory: false
      });
      socket.ev.on("creds.update", saveCreds);
      socket.ev.on("messages.upsert", async ({ messages, type }) => {
        if (type !== "notify") return;
        for (const message of messages) {
          try { await handleMessage(socket, message); }
          catch (error) { console.error("Message handler:", error.message); }
        }
      });
      socket.ev.on("connection.update", ({ connection, lastDisconnect, qr }) => {
        if (qr && process.env.USE_PAIRING_CODE !== "true") {
          console.log("\nScan this QR in WhatsApp > Linked devices:\n");
          qrcode.generate(qr, { small: true });
        }
        if (connection === "open") console.log("✅ WhatsApp connected. SAGA-SAGI is online.");
        if (connection === "close" && !stopped) {
          const code = lastDisconnect?.error?.output?.statusCode;
          if (code === DisconnectReason.loggedOut) {
            console.error("WhatsApp logged out. Remove .auth only if you want to link again.");
            stopped = true;
            return;
          }
          console.log("Connection closed. Rechecking license before reconnect...");
          reconnectTimer = setTimeout(() => {
            reconnecting = false;
            connect().catch(fatal);
          }, 4000);
        }
      });
      if (process.env.USE_PAIRING_CODE === "true" && !state.creds.registered) {
        const code = await socket.requestPairingCode(credentials.phone);
        console.log("\nWhatsApp pairing code:", code);
        console.log("Enter it in WhatsApp > Linked devices > Link with phone number.");
      }
    } finally { reconnecting = false; }
  }

  function fatal(error) {
    console.error("🛑 WhatsApp stopped:", error.message);
    stopped = true;
    clearTimeout(reconnectTimer);
    try { socket?.end(undefined); } catch {}
    process.exit(1);
  }

  await connect();
  return () => {
    stopped = true;
    clearTimeout(reconnectTimer);
    try { socket?.end(undefined); } catch {}
  };
}
