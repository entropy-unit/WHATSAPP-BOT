const db = require('../../utils/db');
module.exports = {
  name: 'autoreply', aliases: ['ar'], category: 'automation', description: 'Set auto-reply', ownerOnly: true,
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const text = args.join(' ');
    if (!text) return sock.sendMessage(jid, { text: '❌ Usage: .autoreply <text> (or .autoreply off)' }, { quoted: msg });
    if (text === 'off') { db.set('autoreply', null); return sock.sendMessage(jid, { text: '❌ Auto-reply OFF' }, { quoted: msg }); }
    db.set('autoreply', text);
    await sock.sendMessage(jid, { text: `✅ Auto-reply set:\n_"${text}"_` }, { quoted: msg });
  },
};
