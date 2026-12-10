const chalk = require('chalk');
const { getCommand, loadCommands } = require('./loader');
const { sendReply } = require('../utils/stylish');
const db = require('../utils/db');

const DEFAULT_PREFIX = process.env.CMD_PREFIX || '.';
const ALLOW_SELF = process.env.ALLOW_SELF === 'true';
const startTime = Date.now();

function extractText(msg) {
  if (!msg || !msg.message) return '';
  let m = msg.message;
  if (m.ephemeralMessage)           m = m.ephemeralMessage.message;
  if (m.viewOnceMessage)            m = m.viewOnceMessage.message;
  if (m.viewOnceMessageV2)          m = m.viewOnceMessageV2.message;
  if (m.documentWithCaptionMessage) m = m.documentWithCaptionMessage.message;
  if (m.protocolMessage)            return '';
  if (m.senderKeyDistributionMessage) return '';
  return (
    m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || 
    m.videoMessage?.caption || m.buttonsResponseMessage?.selectedDisplayText || 
    m.listResponseMessage?.title || m.templateButtonReplyMessage?.selectedDisplayText || ''
  );
}

function getSender(msg) {
  const jid = msg.key.participant || msg.key.remoteJid || '';
  return jid.split('@')[0].split(':')[0];
}

function makeOwnerCheck(auth) {
  const ownerPhone = (auth && auth.phone ? auth.phone : '').replace(/\D/g, '');
  return function isOwner(msg) {
    if (msg.key.fromMe && ALLOW_SELF) return true;
    if (!ownerPhone) return false;
    const sender = getSender(msg);
    return sender === ownerPhone || sender.includes(ownerPhone);
  };
}

async function react(sock, msg, emoji) {
  try { await sock.sendMessage(msg.key.remoteJid, { react: { text: emoji, key: msg.key } }); } catch {}
}

async function isGroupAdmin(sock, msg, groupId) {
  try {
    const meta   = await sock.groupMetadata(groupId);
    const sender = msg.key.participant || '';
    const p      = meta.participants.find((x) => x.id === sender);
    return !!(p && (p.admin === 'admin' || p.admin === 'superadmin'));
  } catch { return false; }
}

async function handleMessage(sock, msg, auth = {}) {
  try {
    if (!msg.message) return;
    if (msg.key.fromMe && !ALLOW_SELF) return;

    const jid = msg.key.remoteJid; // ✅ jid is now declared at the top
    const PREFIX = db.get('custom_prefix', DEFAULT_PREFIX);
    const text = extractText(msg);
    if (!text) return;

    // ─── CHATBOT AUTO-REPLY ───
    if (!text.startsWith(PREFIX)) {
      const chatbotOn = db.get(`chatbot_${jid}`, false);
      if (chatbotOn && !msg.key.fromMe) {
        try {
          const axios = require('axios');
          const API_BASE = 'https://sagi-whatsapp-bot.vercel.app/api';
          const botPhone = auth.phone;
          const serial = auth.serial;
          const userPhone = getSender(msg);
          
          if (botPhone && serial) {
            console.log(chalk.cyan('[chatbot] Auto-replying...'));
            const { data } = await axios.post(`${API_BASE}/premium?action=chat`, {
              phone: botPhone, serial, userPhone, prompt: text, userName: db.get(`chatbot_name_${jid}`, 'SAGI')
            });
            if (data.success) {
               await sock.sendMessage(jid, { text: data.answer }, { quoted: msg });
            }
          }
        } catch (e) {
          console.error('[chatbot] Auto-reply failed:', e.message);
        }
      }
      return; 
    }

    const tokens = text.slice(PREFIX.length).trim().split(/\s+/);
    const name   = (tokens.shift() || '').toLowerCase();
    if (!name) return;

    const cmd = getCommand(name);
    const isGroup = jid.endsWith('@g.us');
    const ownerCheck = makeOwnerCheck(auth);

    if (!cmd) {
      await react(sock, msg, '❓');
      return sendReply(sock, msg, `❓ Unknown command: *${PREFIX}${name}*\nType *${PREFIX}menu* for all commands.`);
    }

    const botMode = db.get('bot_mode', 'public');
    if (botMode === 'private' && !ownerCheck(msg)) {
      return react(sock, msg, '🔒');
    }

    if (cmd.ownerOnly && !ownerCheck(msg)) {
      await react(sock, msg, '🚫');
      return sendReply(sock, msg, '⛔ *Owner Only!*\n_This command is restricted to the bot owner (CyberXCode). You cannot use it._');
    }
    if (cmd.groupOnly && !isGroup) {
      await react(sock, msg, '🚫');
      return sendReply(sock, msg, '⛔ *Group only command.*');
    }
    if (cmd.adminOnly) {
      if (!isGroup) {
        await react(sock, msg, '🚫');
        return sendReply(sock, msg, '⛔ *Group only command.*');
      }
      const ok = (await isGroupAdmin(sock, msg, jid)) || ownerCheck(msg);
      if (!ok) {
        await react(sock, msg, '🚫');
        return sendReply(sock, msg, '⛔ *Admin only command.*');
      }
    }

    await react(sock, msg, '👀');

    const ctx = {
      args: tokens, text: tokens.join(' '), prefix: PREFIX, command: cmd,
      isGroup, isOwner: ownerCheck(msg), startTime, loadCommands, auth, sock, msg,
    };

    await cmd.execute(sock, msg, tokens, ctx);
    await react(sock, msg, '✅');
  } catch (err) {
    console.error('[handler] ERROR:', err);
    try {
      await react(sock, msg, '❌');
      await sendReply(sock, msg, `❌ *Error:* ${err.message || 'Unknown'}`);
    } catch {}
  }
}

module.exports = { handleMessage, PREFIX: DEFAULT_PREFIX, isGroupAdmin, extractText, startTime };
