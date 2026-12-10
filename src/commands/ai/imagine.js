const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'imagine', aliases: ['img'], category: 'ai', description: 'AI image generation',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const prompt = args.join(' ');
    if (!prompt) return sock.sendMessage(jid, { text: '❌ Usage: .imagine <prompt>' }, { quoted: msg });
    const key = process.env.OPENAI_API_KEY;
    if (!key) return sock.sendMessage(jid, { text: '❌ AI image generation requires OPENAI_API_KEY' }, { quoted: msg });
    try {
      const fetch = require('node-fetch');
      const r = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
        body: JSON.stringify({ model: 'dall-e-3', prompt, n: 1, size: '1024x1024' }),
      }).then(r => r.json());
      if (r.error) return sock.sendMessage(jid, { text: '❌ ' + r.error.message }, { quoted: msg });
      await sock.sendMessage(jid, { image: { url: r.data[0].url }, caption: `🎨 ${prompt}` }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
