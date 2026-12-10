const db = require('../../utils/db');
module.exports = {
  name: 'unwarn', category: 'group',
  description: 'Remove one warning', groupOnly: true, adminOnly: true,
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const target = ctx?.mentionedJid?.[0] || ctx?.participant;
    if (!target) return sock.sendMessage(jid, { text: '❌ Mention or reply' }, { quoted: msg });
    const key = `warn_${jid}_${target}`;
    const count = Math.max((db.get(key, 0)) - 1, 0);
    db.set(key, count);
    await sock.sendMessage(jid, { text: `✅ Warning removed. @${target.split('@')[0]} now has ${count}/3`, mentions: [target] }, { quoted: msg });
  },
};
