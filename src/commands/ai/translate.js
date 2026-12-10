const fetch = require('node-fetch');
const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'translate', aliases: ['tr'], category: 'ai', description: 'Translate text (.tr <lang> <text>)',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    if (args.length < 2) return sock.sendMessage(jid, { text: '❌ Usage: .tr en আমি ভালো আছি' }, { quoted: msg });
    const lang = args[0];
    const text = args.slice(1).join(' ');
    try {
      const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${lang}&dt=t&q=${encodeURIComponent(text)}`).then(r => r.json());
      const out = r[0].map(x => x[0]).join('');
      await sock.sendMessage(jid, { text: box('🌐 TRANSLATE', `✦ 📝 Original: ${text}\n✦ 🌍 Target  : *${lang}*\n\n✦ ✅ ${out}`, watermark(), 'heavy') }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
