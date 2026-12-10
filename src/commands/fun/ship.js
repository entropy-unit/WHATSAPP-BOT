const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'ship', aliases: ['love'], category: 'fun',
  description: 'Ship two people',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const mentions = ctx?.mentionedJid || [];
    let a, b;
    if (mentions.length >= 2) {
      a = mentions[0].split('@')[0];
      b = mentions[1].split('@')[0];
    } else if (args.length >= 2) { a = args[0]; b = args[1]; }
    else return sock.sendMessage(jid, { text: '❌ Mention 2 users or: .ship Alice Bob' }, { quoted: msg });
    const pct = Math.floor(Math.random() * 101);
    const bar = '█'.repeat(Math.floor(pct/10)) + '░'.repeat(10 - Math.floor(pct/10));
    const emoji = pct >= 80 ? '💕' : pct >= 50 ? '💖' : pct >= 20 ? '💔' : '💀';
    const body = `✦ 👤 A : *${a}*\n✦ 👤 B : *${b}*\n\n✦ ${emoji} *${pct}%* match\n✦ ${bar}`;
    await sock.sendMessage(jid, { text: box('💘 SHIP', body, watermark(), 'heavy') }, { quoted: msg });
  },
};
