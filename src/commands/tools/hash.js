const crypto = require('crypto');
module.exports = {
  name: 'hash', aliases: ['md5', 'sha'], category: 'tools',
  description: 'Hash text (md5/sha256/sha512)',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const algo = (args[0] || 'sha256').toLowerCase();
    const text = args.slice(1).join(' ');
    if (!text) return sock.sendMessage(jid, { text: '❌ Usage: .hash sha256 <text>' }, { quoted: msg });
    try {
      const h = crypto.createHash(algo).update(text).digest('hex');
      await sock.sendMessage(jid, { text: `🔐 *${algo.toUpperCase()}:*\n\`\`\`${h}\`\`\`` }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
