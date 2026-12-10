const fetch = require('node-fetch');
const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'wiki', aliases: ['wikipedia'], category: 'tools',
  description: 'Wikipedia summary',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const q = args.join(' ').trim();
    if (!q) return sock.sendMessage(jid, { text: '❌ Usage: .wiki <topic>' }, { quoted: msg });
    try {
      const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q)}`).then(r => r.json());
      if (!r.extract) return sock.sendMessage(jid, { text: '❌ No article found' }, { quoted: msg });
      const extract = r.extract.length > 600 ? r.extract.slice(0, 600) + '...' : r.extract;
      const body = `✦ 📖 ${r.title}\n\n${extract}`;
      await sock.sendMessage(jid, { text: box('📚 WIKIPEDIA', body, watermark(), 'heavy') }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
