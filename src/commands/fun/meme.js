const fetch = require('node-fetch');
const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'meme', category: 'fun',
  description: 'Random meme',
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    try {
      const r = await fetch('https://meme-api.com/gimme').then(r => r.json());
      await sock.sendMessage(jid, { image: { url: r.url }, caption: `😂 *${r.title}*\n🔗 r/${r.subreddit}` }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
