const { box, watermark } = require('../../utils/stylish');
const { formatUptime } = require('../../utils/format');
module.exports = {
  name: 'stats', category: 'general', description: 'Bot statistics',
  async execute(sock, msg, args, ctx) {
    const count = require('../../core/loader').commands.size;
    const mem = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
    const body = `✦ 📚 Commands : *${count}*\n✦ ⏱️ Uptime   : *${formatUptime(Date.now() - ctx.startTime)}*\n✦ 🧠 Memory   : *${mem} MB*\n✦ 🖥️ Node     : *${process.version}*\n✦ 🔧 Platform : *${process.platform}*\n✦ 📦 PID      : *${process.pid}*`;
    await sock.sendMessage(msg.key.remoteJid, { text: box('📊 STATS', body, watermark(), 'heavy') }, { quoted: msg });
  },
};
