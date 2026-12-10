const { formatUptime } = require('../../utils/format');
module.exports = {
  name: 'uptime',
  aliases: ['up'],
  category: 'general',
  description: 'Show bot uptime',
  async execute(sock, msg, args, ctx) {
    await sock.sendMessage(msg.key.remoteJid, {
      text: `⏱️ *Uptime:* ${formatUptime(Date.now() - ctx.startTime)}`,
    }, { quoted: msg });
  },
};
