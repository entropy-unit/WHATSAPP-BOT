const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { box, watermark } = require('../../utils/stylish');

module.exports = {
  name: 'song', aliases: ['playaudio', 'music', 'yta'], category: 'downloader',
  description: 'Download YouTube audio (no API)',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const query = args.join(' ').trim();
    if (!query) return sock.sendMessage(jid, { text: '❌ Usage: .song <song name or URL>' }, { quoted: msg });

    try { await sock.sendMessage(jid, { react: { text: '🔍', key: msg.key } }); } catch {}
    
    const tmpFile = path.join(os.tmpdir(), `sagi_${crypto.randomBytes(4).toString('hex')}.mp3`);
    const url = query.startsWith('http') ? query : `ytsearch1:${query}`;

    try {
      await new Promise((resolve, reject) => {
        const cmd = `yt-dlp -x --audio-format mp3 --audio-quality 128K -o "${tmpFile}" "${url}" --no-playlist 2>&1`;
        exec(cmd, { timeout: 120000, maxBuffer: 1024 * 1024 * 10 }, (err, stdout, stderr) => {
          if (err) return reject(new Error(stderr || stdout || err.message));
          resolve();
        });
      });

      const buffer = fs.readFileSync(tmpFile);
      const sizeMB = (buffer.length / 1024 / 1024).toFixed(2);
      
      await sock.sendMessage(jid, {
        audio: buffer, mimetype: 'audio/mp4', ptt: false,
        fileName: `song_${Date.now()}.mp3`,
        caption: box('🎵 SONG', `✦ 📦 Size : *${sizeMB} MB*\n✦ 🔗 Source : ${query.startsWith('http') ? 'Direct URL' : 'YouTube'}`, watermark(), 'heavy'),
      }, { quoted: msg });

      try { fs.unlinkSync(tmpFile); } catch {}
      try { await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } }); } catch {}
    } catch (e) {
      try { await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } }); } catch {}
      await sock.sendMessage(jid, { text: `❌ *Download failed*\n_Make sure yt-dlp is installed._\n\`${e.message.slice(0, 200)}\`` }, { quoted: msg });
    }
  },
};
