const db = require('../../utils/db');
module.exports = {
  name: 'resetwarn', category: 'group',
  description: 'Reset all warnings for user', groupOnly: true, adminOnly: true,
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const target = ctx?.mentionedJid?.[0] || ctx?.participant;
    if (!target) return sock.sendMessage(jid, { text: '❌ Mention or reply' }, { quoted: msg });
    db.set(`warn_${jid}_${target}`, 0);
    await sock.sendMessage(jid, { text: `♻️ Warnings reset for @${target.split('@')[0]}`, mentions: [target] }, { quoted: msg });
  },
};
