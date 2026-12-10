const { formatUptime } = require('../../utils/format');
const { box, sendReply } = require('../../utils/stylish');
module.exports = {
  name: 'alive', aliases: ['status', 'bot'], category: 'general', description: 'Check if bot is alive',
  async execute(sock, msg, args, ctx) {
    const num = (sock.user?.id || '').split(':')[0] || '—';
    const mem = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
    const body = 
      `🤖 *Bot Name* : SAGI AI\n` +
      `📱 *Number*   : ${num}\n` +
      `⏱️ *Uptime*   : ${formatUptime(Date.now() - ctx.startTime)}\n` +
      `🧠 *Memory*   : ${mem} MB\n` +
      `🖥️ *Platform* : ${process.platform}\n` +
      `💎 *Version*  : 1.0.0 (Premium)`;
    await sendReply(sock, msg, box('✅ SYSTEM ALIVE', body));
  },
};
