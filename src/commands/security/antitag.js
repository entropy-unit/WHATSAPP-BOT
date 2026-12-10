const db = require('../../utils/db');
const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'antitag', aliases: ['at'], category: 'security', description: 'Toggle anti-tag in group', groupOnly: true, adminOnly: true,
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    const cur = db.get(`antitag_${jid}`, false);
    db.set(`antitag_${jid}`, !cur);
    await sock.sendMessage(jid, { text: box('🛡️ ANTITAG', `✦ Status: *${!cur ? 'ON' : 'OFF'}*`, watermark(), 'heavy') }, { quoted: msg });
  },
};
