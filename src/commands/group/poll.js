module.exports = {
  name: 'poll', category: 'group',
  description: 'Create a poll', groupOnly: true, adminOnly: true,
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const parts = args.join(' ').split('|').map(x=>x.trim());
    if (parts.length < 3) return sock.sendMessage(jid, { text: '❌ Usage: .poll Question | Option1 | Option2' }, { quoted: msg });
    const [question, ...options] = parts;
    try {
      await sock.sendMessage(jid, {
        poll: { name: question, values: options, selectableCount: 1 },
      });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
