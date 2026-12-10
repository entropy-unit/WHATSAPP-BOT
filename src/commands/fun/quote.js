const quotes = [
  { t: 'The only way to do great work is to love what you do.', a: 'Steve Jobs' },
  { t: "Innovation distinguishes between a leader and a follower.", a: 'Steve Jobs' },
  { t: "Life is what happens when you're busy making other plans.", a: 'John Lennon' },
  { t: 'The future belongs to those who believe in the beauty of their dreams.', a: 'Eleanor Roosevelt' },
  { t: 'It is during our darkest moments that we must focus to see the light.', a: 'Aristotle' },
];
module.exports = {
  name: 'quote',
  aliases: ['quotes'],
  category: 'fun',
  description: 'Random quote',
  async execute(sock, msg) {
    const q = quotes[Math.floor(Math.random() * quotes.length)];
    await sock.sendMessage(msg.key.remoteJid, { text: `💬 "${q.t}"\n\n— *${q.a}*` }, { quoted: msg });
  },
};
