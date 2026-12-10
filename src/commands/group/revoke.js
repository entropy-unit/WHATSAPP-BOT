module.exports = {
  name: 'revoke', aliases: ['resetlink'], category: 'group',
  description: 'Revoke group link', groupOnly: true, adminOnly: true,
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    try {
      await sock.groupRevokeInvite(jid);
      const code = await sock.groupInviteCode(jid);
      await sock.sendMessage(jid, { text: `♻️ *New Link:*\nhttps://chat.whatsapp.com/${code}` }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
