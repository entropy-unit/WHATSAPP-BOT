module.exports = {
  name: 'kick',
  aliases: ['remove'],
  category: 'group',
  description: 'Remove a member (admin)',
  groupOnly: true,
  adminOnly: true,
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const targets = ctx?.mentionedJid?.length ? ctx.mentionedJid : (ctx?.participant ? [ctx.participant] : []);
    if (!targets.length) return sock.sendMessage(jid, { text: '❌ Reply to a message or mention someone.' }, { quoted: msg });
    try {
      await sock.groupParticipantsUpdate(jid, targets, 'remove');
      await sock.sendMessage(jid, {
        text: `✅ Removed: ${targets.map((t) => '@' + t.split('@')[0]).join(', ')}`,
        mentions: targets,
      }, { quoted: msg });
    } catch (e) {
      await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg });
    }
  },
};
