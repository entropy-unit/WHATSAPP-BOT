module.exports = {
  name: 'hidetag', aliases: ['ht'], category: 'group',
  description: 'Hidden tag all', groupOnly: true, adminOnly: true,
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const meta = await sock.groupMetadata(jid);
    const mentions = meta.participants.map(p => p.id);
    const text = args.join(' ') || '👀';
    await sock.sendMessage(jid, { text, mentions }, { quoted: msg });
  },
};
