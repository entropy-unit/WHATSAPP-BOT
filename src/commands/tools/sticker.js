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
  name: 'sticker',
  aliases: ['s', 'stiker'],
  category: 'tools',
  description: 'Convert image/video to sticker (reply to media)',
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    const m = msg.message;
    const ctxInfo = m.extendedTextMessage?.contextInfo;
    const quoted = ctxInfo?.quotedMessage;
    const media = quoted || m;
    const isImage = !!(media.imageMessage);
    const isVideo = !!(media.videoMessage);

    if (!isImage && !isVideo) {
      return sock.sendMessage(jid, { text: '❌ Reply to an image or video with .sticker' }, { quoted: msg });
    }

    const source = quoted
      ? { key: { ...msg.key, id: ctxInfo.stanzaId, participant: ctxInfo.participant }, message: quoted }
      : msg;

    const tmpIn  = path.join(os.tmpdir(), 'in_'  + crypto.randomBytes(4).toString('hex'));
    const tmpOut = path.join(os.tmpdir(), 'out_' + crypto.randomBytes(4).toString('hex') + '.webp');

    try {
      const downloadMediaMessage = await getDownloader();
      const buffer = await downloadMediaMessage(source, 'buffer', {});
      fs.writeFileSync(tmpIn, buffer);

      const filt = 'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000';
      const cmd = isVideo
        ? `ffmpeg -y -i "${tmpIn}" -vf "${filt},fps=15" -c:v libwebp -lossless 0 -q:v 60 -loop 0 -an -t 5 "${tmpOut}"`
        : `ffmpeg -y -i "${tmpIn}" -vf "${filt}" -c:v libwebp "${tmpOut}"`;

      await new Promise((res, rej) => exec(cmd, { timeout: 30000 }, (e, so, se) => e ? rej(new Error(se || e.message)) : res()));

      await sock.sendMessage(jid, { sticker: fs.readFileSync(tmpOut) }, { quoted: msg });
    } catch (e) {
      await sock.sendMessage(jid, { text: '❌ Sticker failed: ' + e.message }, { quoted: msg });
    } finally {
      try { fs.unlinkSync(tmpIn); } catch {}
      try { fs.unlinkSync(tmpOut); } catch {}
    }
  },
};
