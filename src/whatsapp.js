import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState
} from "@whiskeysockets/baileys";
import P from "pino";
import qrcode from "qrcode-terminal";

const logger = P({ level: "silent" });
const AUTH_DIR = ".auth";

export async function startWhatsApp({ credentials, verifyLicense }) {
  let stopped = false;
  let socket;
  let reconnecting = false;

  async function connect() {
    if (stopped || reconnecting) return;
    reconnecting = true;
    try {
      // Authorization is checked before every socket creation/reconnection.
      await verifyLicense(credentials);
      const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
      const { version } = await fetchLatestBaileysVersion();
      socket = makeWASocket({
        version,
        auth: state,
        logger,
        printQRInTerminal: false,
        browser: ["SAGA-SAGI", "Chrome", "1.0.0"],
        connectTimeoutMs: 60000,
        defaultQueryTimeoutMs: 60000,
        markOnlineOnConnect: false,
        syncFullHistory: false
      });

      socket.ev.on("creds.update", saveCreds);
      socket.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
        if (qr && process.env.USE_PAIRING_CODE !== "true") {
          console.log("\\nScan this QR from WhatsApp > Linked devices:\\n");
          qrcode.generate(qr, { small: true });
        }
        if (connection === "open") {
          console.log("✅ WhatsApp connected. SAGA-SAGI bot is online.");
        }
        if (connection === "close" && !stopped) {
          const code = lastDisconnect?.error?.output?.statusCode;
          if (code === DisconnectReason.loggedOut) {
            console.error("WhatsApp session logged out. Remove .auth and restart to link again.");
            stopped = true;
            return;
          }
          console.log("Connection closed. Rechecking license before reconnect...");
          setTimeout(() => {
            reconnecting = false;
            connect().catch(fatal);
          }, 3000);
        }
      });

      if (process.env.USE_PAIRING_CODE === "true" && !state.creds.registered) {
        const number = credentials.phone;
        const code = await socket.requestPairingCode(number);
        console.log("WhatsApp pairing code:", code);
        console.log("Enter this code in WhatsApp > Linked devices > Link with phone number.");
      }
    } finally {
      reconnecting = false;
    }
  }

  function fatal(error) {
    console.error("🛑", error.message);
    stopped = true;
    try { socket?.end(undefined); } catch {}
    process.exitCode = 1;
  }

  await connect();
  return () => {
    stopped = true;
    try { socket?.end(undefined); } catch {}
  };
}
