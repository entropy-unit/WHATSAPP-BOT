module.exports = {
  name: 'setname', aliases: ['setgcname'], category: 'group',
  description: 'Set group name', groupOnly: true, adminOnly: true,
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const name = args.join(' ').trim();
    if (!name) return sock.sendMessage(jid, { text: '❌ Usage: .setname <new name>' }, { quoted: msg });
    try {
      await sock.groupUpdateSubject(jid, name);
      await sock.sendMessage(jid, { text: `✅ Group renamed to: *${name}*` }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
