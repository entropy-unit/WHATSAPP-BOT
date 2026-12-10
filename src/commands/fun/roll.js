module.exports = {
  name: 'roll', aliases: ['dice'], category: 'fun',
  description: 'Roll a dice',
  async execute(sock, msg, args) {
    const sides = parseInt(args[0]) || 6;
    const n = Math.floor(Math.random() * sides) + 1;
    const faces = ['⚀','⚁','⚂','⚃','⚄','⚅'];
    const face = sides === 6 ? faces[n-1] : '🎲';
    await sock.sendMessage(msg.key.remoteJid, { text: `${face} *You rolled ${n}* (1-${sides})` }, { quoted: msg });
  },
};
