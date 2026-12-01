import makeWASocket, { DisconnectReason, fetchLatestBaileysVersion, useMultiFileAuthState } from "@whiskeysockets/baileys";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import P from "pino";
import path from "node:path";
import fs from "node:fs/promises";
import qrcode from "qrcode-terminal";
import { handleMessage } from "./commands.js";

const logger = P({ level: process.env.LOG_LEVEL || "silent" });
const AUTH_DIR = ".auth";

async function resetInvalidSession() {
  const authPath = path.resolve(AUTH_DIR);
  const backupPath = path.resolve(`.auth-backup-${new Date().toISOString().replace(/[:.]/g, "-")}`);

  console.error("\\n🛑 WhatsApp session is invalid (logged out).");
  console.error("📁 Session folder: " + authPath);

  try {
    await fs.rename(authPath, backupPath);
    console.error("✅ Old session safely backed up to: " + backupPath);
  } catch (error) {
    if (error.code === "ENOENT") {
      console.error("ℹ️ No old session folder found; nothing to back up.");
    } else {
      console.error("⚠️ Could not back up the old session: " + error.message);
      console.error("The old session folder has NOT been deleted.");
    }
  }

  console.error("\\n🔁 Restart the bot with: npm start");
  console.error("Then choose [1] QR Code or [2] Pairing Code.");
  console.error("QR: WhatsApp > Linked devices > Link a device.");
  console.error("Pairing: WhatsApp > Linked devices > Link with phone number.");
  console.error("\\n⏹️ Bot will now stop automatically. Your WhatsApp account and chats are not deleted.");
}

async function chooseLoginMethod() {
  const rl = readline.createInterface({ input, output });
  try {
    while (true) {
      console.log("\nChoose WhatsApp login method:");
      console.log("  [1] QR Code");
      console.log("  [2] Pairing Code");
      const choice = (await rl.question("Select 1 or 2: ")).trim();
      if (choice === "1") return { method: "qr" };
      if (choice === "2") {
        const phone = (await rl.question("WhatsApp phone number (country code, digits only): ")).replace(/\D/g, "");
        if (phone.length >= 8 && phone.length <= 15) return { method: "pairing", phone };
        console.log("Invalid phone number. Include country code and digits only.");
        continue;
      }
      console.log("Invalid option. Please enter 1 or 2.");
    }
  } finally {
    rl.close();
  }
}

export async function startWhatsApp({ credentials, verifyLicense }) {
  let stopped = false;
  let socket;
  let reconnectTimer;
  let reconnecting = false;

  // Load the saved session once. Existing linked sessions do not need a new login choice.
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  const login = state.creds.registered ? { method: "existing" } : await chooseLoginMethod();

  async function connect() {
    if (stopped || reconnecting) return;
    reconnecting = true;
    try {
      // License is checked before every new WhatsApp socket is created.
      await verifyLicense(credentials);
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
      socket.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
        if (qr && login.method === "qr") {
          console.log("\nScan this QR in WhatsApp > Linked devices:\n");
          qrcode.generate(qr, { small: true });
        }
        if (connection === "open") console.log("✅ WhatsApp connected. SAGA-SAGI is online.");
        if (connection === "close" && !stopped) {
          const code = lastDisconnect?.error?.output?.statusCode;
          if (code) console.error("Disconnect code:", code, "| Reason:", lastDisconnect?.error?.message || "Unknown");
          if (code === DisconnectReason.loggedOut) {
            stopped = true;
            clearTimeout(reconnectTimer);
            try { socket?.end(undefined); } catch {}
            await resetInvalidSession();
            process.exit(1);
          }
          console.log("Connection closed. Rechecking license before reconnect...");
          reconnectTimer = setTimeout(() => {
            reconnecting = false;
            connect().catch(fatal);
          }, 4000);
        }
      });

      if (login.method === "pairing" && !state.creds.registered) {
        const code = await socket.requestPairingCode(login.phone);
        console.log("\nWhatsApp pairing code:", code);
        console.log("Enter it in WhatsApp > Linked devices > Link with phone number.");
      }
    } finally {
      reconnecting = false;
    }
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
