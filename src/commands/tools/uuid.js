const crypto = require('crypto');
module.exports = {
  name: 'uuid', aliases: ['id'], category: 'tools',
  description: 'Generate UUID',
  async execute(sock, msg, args) {
    const n = Math.min(parseInt(args[0]) || 1, 10);
    const out = Array.from({ length: n }, () => crypto.randomUUID()).join('\n');
    await sock.sendMessage(msg.key.remoteJid, { text: `🆔 *UUID${n>1?'s':''}:*\n\`\`\`${out}\`\`\`` }, { quoted: msg });
  },
};
