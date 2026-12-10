const db = require('../../utils/db');
module.exports = {
  name: 'warn', category: 'group',
  description: 'Warn a member', groupOnly: true, adminOnly: true,
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const target = ctx?.mentionedJid?.[0] || ctx?.participant;
    if (!target) return sock.sendMessage(jid, { text: '❌ Mention or reply to a user' }, { quoted: msg });
    const key = `warn_${jid}_${target}`;
    const count = (db.get(key, 0)) + 1;
    db.set(key, count);
    const reason = args.join(' ') || 'No reason';
    await sock.sendMessage(jid, { text: `⚠️ *Warning ${count}/3*\n👤 User: @${target.split('@')[0]}\n📝 Reason: ${reason}`, mentions: [target] }, { quoted: msg });
    if (count >= 3) {
      try {
        await sock.groupParticipantsUpdate(jid, [target], 'remove');
        await sock.sendMessage(jid, { text: `🚫 @${target.split('@')[0]} kicked (3 warnings)`, mentions: [target] });
        db.set(key, 0);
      } catch {}
    }
  },
};
