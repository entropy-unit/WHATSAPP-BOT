const db = require('../../utils/db');
module.exports = {
  name: 'autotype', category: 'automation', description: 'Toggle auto typing indicator', ownerOnly: true,
  async execute(sock, msg, args) {
    const cur = db.get('autotype', false);
    db.set('autotype', !cur);
    await sock.sendMessage(msg.key.remoteJid, { text: `⌨️ Auto-type ${!cur ? 'ON' : 'OFF'}` }, { quoted: msg });
  },
};
