const db = require('../../utils/db');
const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'antidelete', aliases: ['ad'], category: 'security', description: 'Toggle anti-delete messages', ownerOnly: true,
  async execute(sock, msg) {
    const cur = db.get('antidelete', false);
    db.set('antidelete', !cur);
    await sock.sendMessage(msg.key.remoteJid, { text: box('🛡️ ANTIDELETE', `✦ Status: *${!cur ? 'ON' : 'OFF'}*`, watermark(), 'heavy') }, { quoted: msg });
  },
};
