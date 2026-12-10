const answers = [
  'Yes, definitely!', 'No way!', 'Absolutely!', 'Absolutely not.',
  'Maybe...', 'Ask again later.', 'Signs point to yes.', 'Very doubtful.',
  'Without a doubt!', "Don't count on it.", 'Most likely.', 'My reply is no.',
];
module.exports = {
  name: '8ball',
  aliases: ['8b'],
  category: 'fun',
  description: 'Magic 8-ball answer',
  async execute(sock, msg, args) {
    if (!args.length) return sock.sendMessage(msg.key.remoteJid, { text: '❌ Ask a question: .8ball Will I win?' }, { quoted: msg });
    const ans = answers[Math.floor(Math.random() * answers.length)];
    await sock.sendMessage(msg.key.remoteJid, { text: `🎱 *Q:* ${args.join(' ')}\n🎯 *A:* ${ans}` }, { quoted: msg });
  },
};
