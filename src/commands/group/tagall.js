const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'tagall', aliases: ['everyone', 'all'], category: 'group', description: 'Tag all members', groupOnly: true, adminOnly: true,
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const meta = await sock.groupMetadata(jid);
    const text = args.join(' ') || '📢 *Attention Everyone!*';
    const mentions = [];
    let out = `${text}\n\n`;
    for (const p of meta.participants) {
      mentions.push(p.id);
      out += `▸ @${p.id.split('@')[0]}\n`;
    }
    await sock.sendMessage(jid, { text: out, mentions }, { quoted: msg });
  },
};
