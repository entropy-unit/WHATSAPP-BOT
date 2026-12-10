const d = ['Send a selfie right now!','Call the 3rd person in your contacts.','Sing the chorus of any song in voice note.','Post your last gallery photo.','Type with your nose for 1 minute.','Do 20 pushups and send proof.','Send "I love you" to your crush.','Write a poem about the person above you.','Say the alphabet backwards in 30s.','Tell a secret about yourself.'];
module.exports = {
  name: 'dare', category: 'fun',
  description: 'Dare challenge',
  async execute(sock, msg) {
    await sock.sendMessage(msg.key.remoteJid, { text: `🔥 *DARE:*\n\n${d[Math.floor(Math.random()*d.length)]}` }, { quoted: msg });
  },
};
