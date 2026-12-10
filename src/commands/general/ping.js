const { formatUptime } = require('../../utils/format');
const { box, sendReply } = require('../../utils/stylish');
module.exports = {
  name: 'ping', aliases: ['p'], category: 'general', description: 'Check bot latency',
  async execute(sock, msg, args, ctx) {
    const t1 = Date.now();
    const lat = Date.now() - t1;
    const body = 
      `⚡ *Latency*  : ${lat}ms\n` +
      `⏱️ *Uptime*   : ${formatUptime(Date.now() - ctx.startTime)}\n` +
      `💚 *Status*   : Online\n` +
      `🚀 *Speed*    : Super Fast`;
    await sendReply(sock, msg, box('🏓 PONG', body));
  },
};
