module.exports = {
  name: 'link', aliases: ['grouplink', 'invitelink'], category: 'group',
  description: 'Get group invite link', groupOnly: true, adminOnly: true,
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    try {
      const code = await sock.groupInviteCode(jid);
      await sock.sendMessage(jid, { text: `🔗 *Group Link:*\nhttps://chat.whatsapp.com/${code}` }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
