const fetch = require('node-fetch');
const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'summarize', aliases: ['sum'], category: 'ai', description: 'Summarize text using AI',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const text = args.join(' ');
    if (!text) return sock.sendMessage(jid, { text: '❌ Usage: .summarize <long text>' }, { quoted: msg });
    const key = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY;
    if (!key) return sock.sendMessage(jid, { text: '❌ AI not configured' }, { quoted: msg });
    try {
      const base = process.env.AI_BASE_URL || 'https://api.deepseek.com/v1';
      const model = process.env.AI_MODEL || 'deepseek-chat';
      const r = await fetch(`${base}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
        body: JSON.stringify({ model, messages: [{ role: 'system', content: 'Summarize in 3 bullets.' }, { role: 'user', content: text }] }),
      }).then(r => r.json());
      const ans = r.choices?.[0]?.message?.content || 'No response';
      await sock.sendMessage(jid, { text: box('📝 SUMMARY', ans.slice(0, 3000), watermark(), 'heavy') }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
