const db = require('../../utils/db');
module.exports = {
  name: 'report', aliases: ['bug'], category: 'general', description: 'Report a bug',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const text = args.join(' ');
    if (!text) return sock.sendMessage(jid, { text: '❌ Usage: .report <bug description>' }, { quoted: msg });
    const reports = db.get('reports', []);
    reports.push({ from: jid, text, at: new Date().toISOString() });
    db.set('reports', reports);
    await sock.sendMessage(jid, { text: `✅ Report saved (#${reports.length})` }, { quoted: msg });
  },
};
