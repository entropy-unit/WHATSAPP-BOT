module.exports = {
  name: 'setbio', category: 'owner', description: 'Set bot bio', ownerOnly: true,
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const bio = args.join(' ').trim();
    if (!bio) return sock.sendMessage(jid, { text: '❌ Usage: .setbio <text>' }, { quoted: msg });
    try {
      await sock.updateProfileStatus(bio);
      await sock.sendMessage(jid, { text: `✅ Bio updated to: *${bio}*` }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
