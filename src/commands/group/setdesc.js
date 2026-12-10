module.exports = {
  name: 'setdesc', aliases: ['setgcdesc'], category: 'group',
  description: 'Set group description', groupOnly: true, adminOnly: true,
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const desc = args.join(' ').trim();
    if (!desc) return sock.sendMessage(jid, { text: '❌ Usage: .setdesc <description>' }, { quoted: msg });
    try {
      await sock.groupUpdateDescription(jid, desc);
      await sock.sendMessage(jid, { text: `✅ Description updated` }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
