const db = require('../../utils/db');
const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'autoread', aliases: ['ar'], category: 'automation', description: 'Toggle auto read messages', ownerOnly: true,
  async execute(sock, msg) {
    const cur = db.get('autoread', false);
    db.set('autoread', !cur);
    await sock.sendMessage(msg.key.remoteJid, { text: box('📖 AUTOREAD', `✦ Status: *${!cur ? 'ON' : 'OFF'}*`, watermark(), 'heavy') }, { quoted: msg });
  },
};
