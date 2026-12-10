const fetch = require('node-fetch');
module.exports = {
  name: 'shorturl', aliases: ['short', 'tiny'], category: 'tools',
  description: 'Shorten a URL',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const url = args[0];
    if (!url || !url.startsWith('http')) return sock.sendMessage(jid, { text: '❌ Usage: .shorturl https://example.com/very/long/path' }, { quoted: msg });
    try {
      const short = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`).then(r => r.text());
      await sock.sendMessage(jid, { text: `🔗 *Original:* ${url}\n✂️ *Short:* ${short}` }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
