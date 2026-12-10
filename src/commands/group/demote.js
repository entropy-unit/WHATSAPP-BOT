module.exports = {
  name: 'demote',
  category: 'group',
  description: 'Demote an admin to member',
  groupOnly: true,
  adminOnly: true,
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const targets = ctx?.mentionedJid?.length ? ctx.mentionedJid : (ctx?.participant ? [ctx.participant] : []);
    if (!targets.length) return sock.sendMessage(jid, { text: '❌ Mention or reply to an admin.' }, { quoted: msg });
    try {
      await sock.groupParticipantsUpdate(jid, targets, 'demote');
      await sock.sendMessage(jid, {
        text: `⬇️ Demoted: ${targets.map((t) => '@' + t.split('@')[0]).join(', ')}`,
        mentions: targets,
      }, { quoted: msg });
    } catch (e) {
      await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg });
    }
  },
};
