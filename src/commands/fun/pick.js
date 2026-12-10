module.exports = {
  name: 'pick', aliases: ['choose'], category: 'fun',
  description: 'Pick one option randomly',
  async execute(sock, msg, args) {
    const items = args.join(' ').split('|').map(x => x.trim()).filter(Boolean);
    if (items.length < 2) return sock.sendMessage(msg.key.remoteJid, { text: '❌ Usage: .pick option1 | option2 | option3' }, { quoted: msg });
    const choice = items[Math.floor(Math.random()*items.length)];
    await sock.sendMessage(msg.key.remoteJid, { text: `🎯 *Choice:* ${choice}` }, { quoted: msg });
  },
};
