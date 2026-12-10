module.exports = {
  name: 'reverse', aliases: ['rev'], category: 'tools',
  description: 'Reverse text',
  async execute(sock, msg, args) {
    const t = args.join(' ');
    if (!t) return sock.sendMessage(msg.key.remoteJid, { text: '❌ Usage: .reverse <text>' }, { quoted: msg });
    await sock.sendMessage(msg.key.remoteJid, { text: `🔄 *Reversed:* ${t.split('').reverse().join('')}` }, { quoted: msg });
  },
};
