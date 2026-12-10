const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

// Try to load sharp (native or WASM fallback)
let sharp;
try {
  sharp = require('sharp');
} catch (e) {
  try {
    sharp = require('@img/sharp-wasm32/sharp.node');
  } catch (e2) {
    sharp = null;
  }
}

async function getDownloader() {
  const mod = await import('@whiskeysockets/baileys');
  return mod.downloadMediaMessage;
}

module.exports = {
  name: 'blur', category: 'media', description: 'Blur an image (reply to image)',
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    if (!sharp) {
      return sock.sendMessage(jid, { text: '❌ Image processing not available on this device.\nInstall: npm install @img/sharp-wasm32 --force' }, { quoted: msg });
    }
    const ctxInfo = msg.message?.extendedTextMessage?.contextInfo;
    const quoted = ctxInfo?.quotedMessage;
    if (!quoted?.imageMessage) return sock.sendMessage(jid, { text: '❌ Reply to an image' }, { quoted: msg });
    try {
      const downloadMediaMessage = await getDownloader();
      const src = { key: { ...msg.key, id: ctxInfo.stanzaId, participant: ctxInfo.participant }, message: quoted };
      const buf = await downloadMediaMessage(src, 'buffer', {});
      const blurred = await sharp(buf).blur(15).toBuffer();
      await sock.sendMessage(jid, { image: blurred, caption: '🌫️ Blurred' }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
