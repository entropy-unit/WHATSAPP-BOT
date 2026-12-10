module.exports = {
  name: 'setstatus', category: 'owner', description: 'Post WhatsApp status text', ownerOnly: true,
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const text = args.join(' ').trim();
    if (!text) return sock.sendMessage(jid, { text: '❌ Usage: .setstatus <text>' }, { quoted: msg });
    try {
      await sock.sendMessage('status@broadcast', { text });
      await sock.sendMessage(jid, { text: `✅ Status posted` }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
