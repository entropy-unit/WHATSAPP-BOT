module.exports = {
  name: 'tag', aliases: ['silenttag'], category: 'group',
  description: 'Silent tag all members', groupOnly: true, adminOnly: true,
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const meta = await sock.groupMetadata(jid);
    const mentions = meta.participants.map(p => p.id);
    const text = args.join(' ') || '📢';
    await sock.sendMessage(jid, { text: `${text}\n\n${mentions.map(m=>'@'+m.split('@')[0]).join(' ')}`, mentions }, { quoted: msg });
  },
};
