module.exports = {
  name: 'flip', aliases: ['coin'], category: 'fun',
  description: 'Flip a coin',
  async execute(sock, msg) {
    const r = Math.random() < 0.5 ? '🪙 *HEADS*' : '🪙 *TAILS*';
    await sock.sendMessage(msg.key.remoteJid, { text: r }, { quoted: msg });
  },
};
