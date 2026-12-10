// =====================================================
//  SAGI — WhatsApp Connection (CLEAN REBUILD)
// =====================================================
const { Boom }    = require('@hapi/boom');
const pino        = require('pino');
const qrcode      = require('qrcode-terminal');
const chalk       = require('chalk');
const readline    = require('readline');
const fs          = require('fs');
const path        = require('path');
const { initializePremiumApi, validateLicenseSession } = require('../services/premium-api');
const { handleMessage } = require('./handler');
const db          = require('../utils/db');

let baileys;
let retries = 0;
let licenseTimer = null;
let botStartTime = 0; // Set when connection opens
let welcomeSent = false;
let licenseRejected = false;
let licenseCheckRunning = false;
let lockAcquired = false;

const AUTH_DIR    = process.env.AUTH_DIR || '.auth';
const MAX_RETRIES = Number(process.env.RECONNECT_MAX_ATTEMPTS) || 10;
const BASE_DELAY  = Number(process.env.RECONNECT_BASE_DELAY_MS) || 2000;
const MAX_DELAY   = Number(process.env.RECONNECT_MAX_DELAY_MS) || 60000;
const ALLOW_SELF  = process.env.ALLOW_SELF !== 'false';
const LIC_INTERVAL = Number(process.env.LICENSE_CHECK_INTERVAL_MS) || 300000;

// ─── Message cache for antidelete ───
const messageCache = new Map();

function ensureAuthDir() {
  if (!fs.existsSync(AUTH_DIR)) fs.mkdirSync(AUTH_DIR, { recursive: true });
}

async function loadBaileys() {
  if (baileys) return baileys;
  console.log(chalk.gray('  📦 Loading Baileys (ESM)...'));
  const mod = await import('@whiskeysockets/baileys');
  baileys = {
    makeWASocket: mod.default,
    useMultiFileAuthState: mod.useMultiFileAuthState,
    DisconnectReason: mod.DisconnectReason,
    Browsers: mod.Browsers,
    fetchLatestBaileysVersion: mod.fetchLatestBaileysVersion,
  };
  return baileys;
}

const LOCK = path.join(process.cwd(), '.bot.lock');
function acquireLock() {
  if (lockAcquired) return;
  if (fs.existsSync(LOCK)) {
    try {
      const pid = parseInt(fs.readFileSync(LOCK, 'utf8').trim(), 10);
      if (!isNaN(pid) && pid !== process.pid) {
        try {
          process.kill(pid, 0);
          console.log(chalk.red(`\n  ⛔ Another instance running (PID ${pid}). Kill: kill ${pid}`));
          process.exit(1);
        } catch { /* dead process, continue */ }
      }
      fs.unlinkSync(LOCK);
    } catch {}
  }
  fs.writeFileSync(LOCK, String(process.pid));
  lockAcquired = true;
  const cleanup = () => { try { fs.unlinkSync(LOCK); } catch {} };
  process.on('exit', cleanup);
  process.on('SIGINT', () => { cleanup(); process.exit(0); });
  process.on('SIGTERM', () => { cleanup(); process.exit(0); });
  process.on('uncaughtException', (e) => { console.error(e); cleanup(); process.exit(1); });
}

function stopForInvalidLicense(sock, message) {
  if (licenseRejected) return;
  licenseRejected = true;
  if (licenseTimer) { clearInterval(licenseTimer); licenseTimer = null; }
  console.log(chalk.red('\n  ⛔ Main license rejected: ' + message));
  try {
    const selfJid = sock.user?.id;
    if (selfJid) sock.sendMessage(selfJid, { text: '⛔ *SAGA-SAGI BOT STOPPED*\nYour main license is invalid, expired, or revoked. Your saved .auth session has been kept.' });
  } catch {}
  try { sock.end(new Error('Main license rejected')); } catch {}
  setTimeout(() => process.exit(1), 1500);
}

function startLicenseWatch(sock) {
  if (licenseTimer) clearInterval(licenseTimer);
  console.log(chalk.gray('[license] Main License revalidation every ' + Math.round(LIC_INTERVAL / 1000) + 's'));

  licenseTimer = setInterval(async () => {
    if (licenseCheckRunning || licenseRejected) return;
    licenseCheckRunning = true;
    try {
      await validateLicenseSession();
      console.log(chalk.green('[license] Main License valid; launcher token refreshed.'));
    } catch (error) {
      const status = Number(error.status || 0);
      if (status === 400 || status === 401 || status === 403) {
        stopForInvalidLicense(sock, error.message);
      } else {
        // Temporary network/provider failures must not force a WhatsApp logout.
        console.log(chalk.yellow('[license] Temporary validation failure; will retry: ' + error.message));
      }
    } finally {
      licenseCheckRunning = false;
    }
  }, LIC_INTERVAL);
}
function askPhone() {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(chalk.yellowBright('\n  📞 WhatsApp number: '), (n) => {
      rl.close();
      resolve(n.trim().replace(/\D/g, ''));
    });
  });
}

// ─── Safe timestamp extraction ───
function getTimestampMs(msg) {
  try {
    const ts = msg.messageTimestamp;
    if (!ts) return Date.now();
    // Baileys can return Long objects, numbers, or strings
    if (typeof ts === 'number') return ts * 1000;
    if (typeof ts === 'string') return parseInt(ts, 10) * 1000;
    if (ts.toNumber) return ts.toNumber() * 1000;
    if (ts.low !== undefined) return ts.low * 1000;
    return Date.now();
  } catch { return Date.now(); }
}

async function startConnection(method = 'qr', auth = {}) {
  initializePremiumApi(auth);
  acquireLock();
  ensureAuthDir();

  const {
    makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    Browsers,
    fetchLatestBaileysVersion,
  } = await loadBaileys();

  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  const { version } = await fetchLatestBaileysVersion();

  console.log(chalk.gray(`\n  📦 Baileys v${version.join('.')}`));
  if (auth.phone) {
    const p = auth.phone;
    console.log(chalk.gray(`  🛡️  License holder: ${p.slice(0, 3)}****${p.slice(-3)}`));
    console.log(chalk.gray(`  🔧 ALLOW_SELF: ${ALLOW_SELF}`));
  }

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    browser: Browsers.ubuntu('Chrome'),
    printQRInTerminal: false,
    generateHighQualityLinkPreview: true,
    syncFullHistory: false,
    markOnlineOnConnect: true,
    mobile: false,
    defaultQueryTimeoutMs: 60000,
    connectTimeoutMs: 60000,
    keepAliveIntervalMs: 30000,
    shouldSyncHistoryMessage: () => false,
    getMessage: async () => undefined,
  });

  sock.ev.on('creds.update', saveCreds);

  if (method === 'pairing' && !sock.authState.creds.registered) {
    const phone = await askPhone();
    if (!phone || phone.length < 10) {
      console.log(chalk.red('  ✖ Invalid phone. Aborting.'));
      process.exit(1);
    }
    try {
      await new Promise((r) => setTimeout(r, 1500));
      const code = await sock.requestPairingCode(phone);
      console.log(chalk.greenBright.bold(`\n  📱 Pairing Code: ${code}`));
      console.log(chalk.gray('  WhatsApp → Linked Devices → Link with phone number\n'));
    } catch (e) {
      console.log(chalk.red('  ✖ Pairing failed: ' + e.message));
    }
  }

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr && method === 'qr') {
      console.log(chalk.cyanBright('\n  📷 Scan this QR with WhatsApp:\n'));
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'open') {
      retries = 0;
      botStartTime = Date.now();
      console.log(chalk.greenBright.bold('\n  ✅ WhatsApp connected!'));
      console.log(chalk.gray(`     Bot JID: ${sock.user?.id || 'unknown'}`));
      console.log(chalk.gray(`     botStartTime set to: ${new Date(botStartTime).toISOString()}\n`));
      try {
        await validateLicenseSession();
      } catch (error) {
        const status = Number(error.status || 0);
        if (status === 400 || status === 401 || status === 403) {
          stopForInvalidLicense(sock, error.message);
          return;
        }
        console.log(chalk.yellow('[license] Initial live recheck unavailable; periodic retry remains active: ' + error.message));
      }
      startLicenseWatch(sock);
      if (!welcomeSent) {
        welcomeSent = true;
        const selfJid = sock.user?.id;
        if (selfJid) {
          try {
            await sock.sendMessage(selfJid, {
              text: '🌸 *Johar! SAGA-SAGI is online.*\nYour licensed WhatsApp assistant is connected.\n\nType *.help* or *.menu* to explore commands.\n\n💜 Powered by cyberXCode · @cyberix.code'
            });
          } catch (error) {
            console.log(chalk.yellow('[welcome] Could not send self-chat welcome: ' + error.message));
          }
        }
      }
    }

    if (connection === 'close') {
      const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
      console.log(chalk.red(`\n  ✖ Closed. Code: ${code}`));
      if (licenseTimer) { clearInterval(licenseTimer); licenseTimer = null; }
      if (licenseRejected) return;

      if (code === 515) {
        console.log(chalk.yellow('\n  🔄 515: Restart requested — reconnecting...'));
        setTimeout(() => startConnection(method, auth, true).catch(console.error), 3000);
        return;
      }
      if (code === DisconnectReason.loggedOut) {
        console.log(chalk.red('  ❌ WhatsApp logged out. The saved .auth folder was kept; re-linking may be required.'));
        process.exit(1);
      }
      if (retries >= MAX_RETRIES) {
        console.log(chalk.red(`\n  ❌ Max retries (${MAX_RETRIES}) reached.`));
        process.exit(1);
      }
      const delay = Math.min(BASE_DELAY * Math.pow(2, retries), MAX_DELAY);
      retries++;
      console.log(chalk.yellow(`  🔄 Reconnect in ${delay}ms (${retries}/${MAX_RETRIES})...`));
      setTimeout(() => startConnection(method, auth, true).catch(console.error), delay);
    }
  });

  // ═══════════════════════════════════════════
  //  MESSAGE HANDLER — CRITICAL BLOCK
  // ═══════════════════════════════════════════
  // ═══════════════════════════════════════════
  //  MESSAGE HANDLER — STRICT NEW-ONLY MODE
  //  Only messages sent AFTER bot start are processed
  // ═══════════════════════════════════════════
  // ═══════════════════════════════════════════
  //  MESSAGE HANDLER — STRICT NEW-ONLY MODE
  //  Only messages sent AFTER bot start are processed
  // ═══════════════════════════════════════════
  sock.ev.on('messages.upsert', async (upsert) => {
    console.log(chalk.magenta(`\n[UPSERT] type=${upsert.type} count=${upsert.messages.length}`));

    // ⛔ Skip history sync — WhatsApp sends old messages as type='append'
    if (upsert.type !== 'notify') {
      console.log(chalk.gray(`[UPSERT] ⏭️ Skipped entire batch (type="${upsert.type}" is not "notify")`));
      return;
    }

    for (const msg of upsert.messages) {
      const from   = msg.key.remoteJid || '';
      const fromMe = msg.key.fromMe;
      const txt    =
        msg.message?.conversation ||
        msg.message?.extendedTextMessage?.text ||
        msg.message?.imageMessage?.caption ||
        msg.message?.videoMessage?.caption ||
        '(non-text)';

      const msgTime = getTimestampMs(msg);
      const ageSec = Math.round((Date.now() - msgTime) / 1000);

      console.log(chalk.cyan(`[MSG] from=${from} fromMe=${fromMe} age=${ageSec}s text="${txt}"`));

      // ⛔ STRICT: Only messages sent AFTER botStartTime (5s tolerance for clock skew)
      if (msgTime < (botStartTime - 5000)) {
        const beforeSec = Math.round((botStartTime - msgTime) / 1000);
        console.log(chalk.gray(`[MSG] ⏭️ Ignored (sent ${beforeSec}s BEFORE bot started)`));
        continue;
      }

      if (fromMe && !ALLOW_SELF) {
        console.log(chalk.gray('[MSG] ⏭️ Skipped (fromMe, ALLOW_SELF=false)'));
        continue;
      }

      // Cache for antidelete
      if (msg.message) {
        messageCache.set(msg.key.id, msg);
        if (messageCache.size > 200) messageCache.delete(messageCache.keys().next().value);
      }

      // Autoread
      if (db.get('autoread', false) && !fromMe) {
        try { await sock.readMessages([msg.key]); } catch {}
      }

      // Antitag detection
      if (from.endsWith('@g.us') && db.get('antitag_' + from, false) && !fromMe) {
        const mentions = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
        if (mentions.length > 5) {
          try { await sock.sendMessage(from, { text: '⚠️ *Mass tagging detected!*', mentions: [msg.key.participant] }); } catch {}
        }
      }

      // ─── Send to command handler ───
      console.log(chalk.yellow(`[MSG] ✅ → handleMessage()`));
      await handleMessage(sock, msg, auth);
    }
  });

  // ─── Antidelete ───
  sock.ev.on('messages.update', async (updates) => {
    if (!db.get('antidelete', false)) return;
    for (const { key, update } of updates) {
      if (update.message === null && messageCache.has(key.id)) {
        const deletedMsg = messageCache.get(key.id);
        const sender = key.participant || key.remoteJid;
        try {
          await sock.sendMessage(key.remoteJid, {
            text: `🚫 *Deleted Message Detected!*\n👤 From: @${sender.split('@')[0]}`,
            mentions: [sender],
          });
        } catch {}
      }
    }
  });

  return sock;
}

module.exports = startConnection;
