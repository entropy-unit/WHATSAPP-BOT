const db = require('../../utils/db');
module.exports = {
  name: 'autostatus', aliases: ['autoview'], category: 'automation', description: 'Auto-view statuses', ownerOnly: true,
  async execute(sock, msg, args) {
    const cur = db.get('autostatus', false);
    db.set('autostatus', !cur);
    await sock.sendMessage(msg.key.remoteJid, { text: `👁️ Auto-view statuses ${!cur ? 'ON' : 'OFF'}` }, { quoted: msg });
  },
};
