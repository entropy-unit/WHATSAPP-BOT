const q = ['What is your biggest fear?','What is your deepest secret?','Have you ever lied to your best friend?','What is your most embarrassing moment?','Who do you have a crush on?','What is your worst habit?','Have you ever cheated on a test?','What would you do with $1 million?','Who do you trust the most?','What is your wildest dream?'];
module.exports = {
  name: 'truth', category: 'fun',
  description: 'Truth question',
  async execute(sock, msg) {
    await sock.sendMessage(msg.key.remoteJid, { text: `🎯 *TRUTH:*\n\n${q[Math.floor(Math.random()*q.length)]}` }, { quoted: msg });
  },
};
