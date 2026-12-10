const db = require('../../utils/db');
module.exports = {
  name: 'antilink', category: 'security', description: 'Toggle anti-link', groupOnly: true, adminOnly: true,
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const mode = (args[0] || '').toLowerCase();
    const cur = db.get(`antilink_${jid}`, false);
    if (mode === 'on') { db.set(`antilink_${jid}`, true); return sock.sendMessage(jid, { text: '✅ Anti-link ON' }, { quoted: msg }); }
    if (mode === 'off') { db.set(`antilink_${jid}`, false); return sock.sendMessage(jid, { text: '❌ Anti-link OFF' }, { quoted: msg }); }
    await sock.sendMessage(jid, { text: `🔗 Anti-link is currently *${cur ? 'ON' : 'OFF'}*\nUse .antilink on/off` }, { quoted: msg });
  },
};
