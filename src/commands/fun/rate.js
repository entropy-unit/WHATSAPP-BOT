module.exports = {
  name: 'rate', category: 'fun',
  description: 'Rate something (0-10)',
  async execute(sock, msg, args) {
    const t = args.join(' ') || 'you';
    const score = Math.floor(Math.random() * 11);
    const stars = '⭐'.repeat(score) + '☆'.repeat(10-score);
    await sock.sendMessage(msg.key.remoteJid, { text: `📊 *Rating* \`${t}\`\n${stars}\n*${score}/10*` }, { quoted: msg });
  },
};
