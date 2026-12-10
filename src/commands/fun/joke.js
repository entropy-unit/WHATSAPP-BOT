const jokes = [
  "Why don't scientists trust atoms? Because they make up everything!",
  "I'm reading a book about anti-gravity. It's impossible to put down!",
  "Why did the scarecrow win an award? He was outstanding in his field!",
  "I told my wife she was drawing her eyebrows too high. She looked surprised.",
  "Why don't programmers like nature? It has too many bugs.",
  "What do you call a fake noodle? An impasta!",
];
module.exports = {
  name: 'joke',
  aliases: ['jokes'],
  category: 'fun',
  description: 'Random joke',
  async execute(sock, msg) {
    const j = jokes[Math.floor(Math.random() * jokes.length)];
    await sock.sendMessage(msg.key.remoteJid, { text: `😂 ${j}` }, { quoted: msg });
  },
};
