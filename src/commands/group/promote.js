module.exports = {
  name: 'promote',
  category: 'group',
  description: 'Promote a member to admin',
  groupOnly: true,
  adminOnly: true,
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const targets = ctx?.mentionedJid?.length ? ctx.mentionedJid : (ctx?.participant ? [ctx.participant] : []);
    if (!targets.length) return sock.sendMessage(jid, { text: '❌ Mention or reply to a member.' }, { quoted: msg });
    try {
      await sock.groupParticipantsUpdate(jid, targets, 'promote');
      await sock.sendMessage(jid, {
        text: `👑 Promoted: ${targets.map((t) => '@' + t.split('@')[0]).join(', ')}`,
        mentions: targets,
      }, { quoted: msg });
    } catch (e) {
      await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg });
    }
  },
};
