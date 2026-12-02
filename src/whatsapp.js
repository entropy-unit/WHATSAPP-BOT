import makeWASocket, { DisconnectReason, fetchLatestBaileysVersion, jidNormalizedUser, useMultiFileAuthState } from "@whiskeysockets/baileys";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import P from "pino";
import path from "node:path";
import fs from "node:fs/promises";
import qrcode from "qrcode-terminal";
import { handleMessage } from "./commands.js";
import { paint } from "./ui.js";

const logger = P({ level: process.env.LOG_LEVEL || "silent" });
const AUTH_DIR = ".auth";
const INSTAGRAM_URL = "https://instagram.com/cyberix.code";

async function resetInvalidSession() {
  const authPath = path.resolve(AUTH_DIR);
  const backupPath = path.resolve(`.auth-backup-${new Date().toISOString().replace(/[:.]/g, "-")}`);

  console.error("\n🛑 SAVED WHATSAPP SESSION REJECTED (401)");
  console.error("WhatsApp no longer accepts the login credentials stored by this bot.");
  console.error("This affects only the bot's linked-device session. Your WhatsApp account and chats are safe.");
  console.error("📁 Session folder: " + authPath);
  console.error("\n📋 WHAT YOU MUST DO");
  console.error("1. The bot will safely move the old .auth folder to a backup.");
  console.error("2. After this process stops, run: cd ~/WHATSAPP-BOT && npm start");
  console.error("3. Choose [1] QR Code OR [2] Pairing Code.");
  console.error("4. Link the account again from WhatsApp > Linked devices.");
  console.error("\n🔄 BACKING UP THE OLD SESSION...");

  try {
    await fs.rename(authPath, backupPath);
    console.error("✅ Backup created: " + backupPath);
    console.error("   The old session was moved, not permanently deleted.");
  } catch (error) {
    if (error.code === "ENOENT") {
      console.error("ℹ️ No .auth folder exists, so there was nothing to back up.");
    } else {
      console.error("⚠️ Automatic backup failed: " + error.message);
      console.error("   The original .auth folder has NOT been intentionally deleted.");
      console.error("   If needed, follow the manual recovery command in README.md.");
    }
  }

  console.error("\n📷 QR: WhatsApp > Linked devices > Link a device.");
  console.error("🔢 Pairing: WhatsApp > Linked devices > Link with phone number.");
  console.error("⏹️ The bot will now stop automatically. Start it again after reading the steps above.");
}

async function chooseLoginMethod() {
  const rl = readline.createInterface({ input, output });
  try {
    while (true) {
      console.log("");
      console.log(paint("cyan", "  ╔══════════════════════════════════════════╗"));
      console.log(paint("cyan", "  ║") + paint("bold", "          📲 WHATSAPP LINKING              ") + paint("cyan", "║"));
      console.log(paint("cyan", "  ╚══════════════════════════════════════════╝"));
      console.log(paint("green", "    [1] 📷 QR CODE") + paint("dim", " — Scan using Linked devices"));
      console.log(paint("brightMagenta", "    [2] 🔢 PAIRING CODE") + paint("dim", " — Link with phone number"));
      const choice = (await rl.question(paint("yellow", "\n  👉 Choose login method (1/2): "))).trim();
      if (choice === "1") return { method: "qr" };
      if (choice === "2") {
        const phone = (await rl.question(paint("brightCyan", "  📞 WhatsApp number (country code, digits only): "))).replace(/\D/g, "");
        if (phone.length >= 8 && phone.length <= 15) return { method: "pairing", phone };
        console.log(paint("red", "  ⚠️ Invalid phone number. Include country code and digits only."));
        continue;
      }
      console.log(paint("red", "  ⚠️ Invalid option. Please enter 1 or 2."));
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

  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  const login = state.creds.registered ? { method: "existing" } : await chooseLoginMethod();
  if (login.method === "existing") {
    console.log(paint("green", "\n  🔗 Saved WhatsApp session found. Reconnecting..."));
  }

  async function connect() {
    if (stopped || reconnecting) return;
    reconnecting = true;
    try {
      await verifyLicense(credentials);
      const { version } = await fetchLatestBaileysVersion();
      const messageStore = new Map();
      socket = makeWASocket({
        version, auth: state, logger,
        printQRInTerminal: false,
        browser: ["SAGA-SAGI", "Chrome", "0.2.0"],
        connectTimeoutMs: 60000,
        defaultQueryTimeoutMs: 60000,
        markOnlineOnConnect: false,
        syncFullHistory: false,
        emitOwnEvents: true,
        getMessage: async (key) => messageStore.get(`${jidNormalizedUser(key.remoteJid || "")}:${key.id || ""}`)
      });
      socket.ev.on("creds.update", saveCreds);
      const processedMessageIds = new Set();
      socket.ev.on("messages.upsert", async ({ messages, type }) => {
        if (type !== "notify" && type !== "append") return;
        for (const message of messages) {
          const remoteJid = message.key?.remoteJid || "";
          const messageId = message.key?.id ? remoteJid + ":" + message.key.id : "";
          if (message.message && message.key?.id) {
            messageStore.set(`${jidNormalizedUser(remoteJid)}:${message.key.id}`, message.message);
            if (messageStore.size > 5000) messageStore.delete(messageStore.keys().next().value);
          }
          const ownJids = new Set(
            [socket.user?.id, socket.user?.lid, state.creds.me?.id, state.creds.me?.lid]
              .filter(Boolean).map(jidNormalizedUser)
          );
          const chatJids = [remoteJid, message.key?.remoteJidAlt]
            .filter(Boolean).map(jidNormalizedUser);
          const isSelfChatCommand = Boolean(
            message.key?.fromMe &&
            chatJids.some(jid => ownJids.has(jid)) &&
            message.message
          );
          if (message.key?.fromMe) {
            console.log("[SELF-MESSAGE]", JSON.stringify({
              type,
              isLidChat: remoteJid.endsWith("@lid"),
              hasAlternateJid: Boolean(message.key?.remoteJidAlt),
              ownIdentityMatched: isSelfChatCommand,
              hasMessagePayload: Boolean(message.message)
            }));
          }

          // Baileys emits messages sent from this same account in the "append"
          // stream. Only process those in the account's own self-chat.
          if (type === "append" && !isSelfChatCommand) continue;
          if (message.key?.fromMe && !isSelfChatCommand) continue;

          if (messageId && processedMessageIds.has(messageId)) continue;
          if (messageId) {
            processedMessageIds.add(messageId);
            if (processedMessageIds.size > 2000) {
              processedMessageIds.delete(processedMessageIds.values().next().value);
            }
          }

          const messageText = message.message?.conversation ||
            message.message?.extendedTextMessage?.text ||
            message.message?.imageMessage?.caption ||
            message.message?.videoMessage?.caption ||
            "";
          const shouldReact = !message.key?.fromMe ||
            (isSelfChatCommand && String(messageText).trim().startsWith("."));

          if (shouldReact && remoteJid && message.key?.id && message.message) {
            try {
              await socket.sendMessage(remoteJid, {
                react: { text: "💚", key: message.key }
              });
            } catch (error) {
              console.error("Message reaction:", error.message);
            }
          }

          try { await handleMessage(socket, message, credentials); }
          catch (error) { console.error("Message handler:", error.message); }
        }
      });
      socket.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
        if (qr && login.method === "qr") {
          console.log(paint("brightCyan", "\n  📷 SCAN THIS QR"));
          console.log(paint("white", "  WhatsApp > Linked devices > Link a device\n"));
          qrcode.generate(qr, { small: true });
        }
        if (connection === "open") {
          console.log("");
          console.log(paint("green", "  ╔════════════════════════════════════════════════════╗"));
          console.log(paint("green", "  ║       ✅ WHATSAPP CONNECTED — SAGI IS ONLINE       ║"));
          console.log(paint("green", "  ╚════════════════════════════════════════════════════╝"));
          console.log(paint("brightCyan", "  Johar! 🙏 Sagi WhatsApp re online kana."));
          console.log(paint("white", "  Roman Santali is Sagi's default language; every language is welcome. 🌀"));
          console.log(paint("yellow", "  Please type .help / .menu / .hi to see my full menu."));
          console.log(paint("magenta", "  📸 Instagram watermark: @cyberix.code"));
          console.log(paint("cyan", "  🔗 " + INSTAGRAM_URL));
          console.log(paint("cyan", "  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n"));
          const welcomeMessage = [
            "╭━━━〔 🌀 *SAGA-SAGI AI* 〕━━━╮",
            "│ 💚 *SAGI ONLINE KANA!*",
            "╰━━━━━━━━━━━━━━━━━━━━━━╯",
            "",
            "*Johar! 🙏*",
            "Roman Santali is Sagi's default language.",
            "You can also write in Bangla, Hindi, English, or your own language.",
            "Sagi respects every language, community, and script.",
            "",
            "✨ Type .help / .menu / .hi / .alive",
            "",
            "📸 *CYBERXCODE WATERMARK*",
            "│ @cyberix.code",
            "🔗 " + INSTAGRAM_URL,
            "╰━━━━━━━━━━━━━━━━━━━━━━╯"
          ].join("\n");
          try {
            const selfJid = socket.user?.id;
            if (selfJid) {
              try {
                const image = await fs.readFile(path.resolve("assets/sagi.jpg"));
                if (image.length >= 500 * 1024) throw new Error("Sagi image must be under 500 KB");
                await socket.sendMessage(selfJid, { image, caption: welcomeMessage });
              } catch (imageError) {
                console.error(paint("yellow", "  ⚠️ Sagi image unavailable; sending text welcome: " + imageError.message));
                await socket.sendMessage(selfJid, { text: welcomeMessage });
              }
              console.log(paint("green", "  ✉️ Online welcome sent to your own WhatsApp chat."));
            } else {
              console.error(paint("yellow", "  ⚠️ Could not find your WhatsApp JID; self-message was not sent."));
            }
          } catch (error) {
            console.error(paint("yellow", "  ⚠️ WhatsApp connected, but the self-welcome message failed: " + error.message));
          }
        }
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
        console.log(paint("brightMagenta", "\n  🔢 YOUR WHATSAPP PAIRING CODE"));
        console.log(paint("bold", paint("yellow", "  " + code)));
        console.log(paint("white", "  WhatsApp > Linked devices > Link with phone number."));
        console.log(paint("dim", "  Do not share this code with anyone.\n"));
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
