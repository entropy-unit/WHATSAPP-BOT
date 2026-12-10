const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'test',
  aliases: ['t'],
  category: 'general',
  description: 'Test if bot responds',
  async execute(sock, msg, args, ctx) {
    const jid = msg.key.remoteJid;
    const info = [
      `✦ 🤖 Bot      : *SAGI*`,
      `✦ 📨 fromMe   : *${msg.key.fromMe}*`,
      `✦ 🆔 Chat ID  : *${jid}*`,
      `✦ 👤 Sender   : *${(msg.key.participant || jid).split('@')[0]}*`,
      `✦ 🔧 ALLOW_SELF: *${process.env.ALLOW_SELF || 'unset'}*`,
      `✦ ⏱️ Uptime   : *${Math.floor((Date.now() - ctx.startTime) / 1000)}s*`,
    ].join('\n');
    await sock.sendMessage(jid, {
      text: box('🧪 TEST', info, watermark(), 'heavy'),
    }, { quoted: msg });
  },
};
