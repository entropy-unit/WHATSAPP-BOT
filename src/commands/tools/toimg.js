const fs   = require('fs');
const path = require('path');
const os   = require('os');
const { exec } = require('child_process');
const crypto = require('crypto');

async function getDownloader() {
  const mod = await import('@whiskeysockets/baileys');
  return mod.downloadMediaMessage;
}

module.exports = {
  name: 'toimg',
  aliases: ['toimage'],
  category: 'tools',
  description: 'Convert sticker to image',
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    const m = msg.message;
    const ctxInfo = m.extendedTextMessage?.contextInfo;
    const quoted = ctxInfo?.quotedMessage;
    const stickerMsg = (quoted && quoted.stickerMessage) ? quoted : (m.stickerMessage ? msg : null);
    if (!stickerMsg) return sock.sendMessage(jid, { text: '❌ Reply to a sticker with .toimg' }, { quoted: msg });

    const tmpIn  = path.join(os.tmpdir(), 'in_'  + crypto.randomBytes(4).toString('hex') + '.webp');
    const tmpOut = path.join(os.tmpdir(), 'out_' + crypto.randomBytes(4).toString('hex') + '.png');

    try {
      const downloadMediaMessage = await getDownloader();
      const buffer = await downloadMediaMessage(stickerMsg, 'buffer', {});
      fs.writeFileSync(tmpIn, buffer);
      await new Promise((res, rej) => exec(`ffmpeg -y -i "${tmpIn}" "${tmpOut}"`, { timeout: 20000 }, (e, so, se) => e ? rej(new Error(se || e.message)) : res()));
      await sock.sendMessage(jid, { image: fs.readFileSync(tmpOut), caption: '✅ Converted from sticker' }, { quoted: msg });
    } catch (e) {
      await sock.sendMessage(jid, { text: '❌ Failed: ' + e.message }, { quoted: msg });
    } finally {
      try { fs.unlinkSync(tmpIn); } catch {}
      try { fs.unlinkSync(tmpOut); } catch {}
    }
  },
};
