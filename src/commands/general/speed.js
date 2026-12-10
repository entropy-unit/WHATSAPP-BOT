const fetch = require('node-fetch');
const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'speed', aliases: ['net'], category: 'general', description: 'Test network speed',
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    const t1 = Date.now();
    try {
      await fetch('https://www.google.com', { timeout: 10000 });
      const ping = Date.now() - t1;
      const body = `✦ 📡 Ping to Google : *${ping}ms*\n✦ 💚 Status        : *${ping < 500 ? 'Excellent' : ping < 1000 ? 'Good' : 'Slow'}*`;
      await sock.sendMessage(jid, { text: box('🚀 SPEED', body, watermark(), 'heavy') }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
