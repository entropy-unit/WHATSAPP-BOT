const fetch = require('node-fetch');
const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'currency', aliases: ['forex', 'fx'], category: 'tools',
  description: 'Convert currency (e.g. .currency 100 usd inr)',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    if (args.length < 3) return sock.sendMessage(jid, { text: '❌ Usage: .currency 100 USD INR' }, { quoted: msg });
    const [amt, from, to] = args;
    try {
      const r = await fetch(`https://open.er-api.com/v6/latest/${from.toUpperCase()}`).then(r => r.json());
      if (!r.rates || !r.rates[to.toUpperCase()]) return sock.sendMessage(jid, { text: '❌ Invalid currency code' }, { quoted: msg });
      const rate = r.rates[to.toUpperCase()];
      const conv = (parseFloat(amt) * rate).toFixed(2);
      const body = `✦ 💵 From : *${amt} ${from.toUpperCase()}*\n✦ 💰 To   : *${conv} ${to.toUpperCase()}*\n✦ 📊 Rate : *1 ${from.toUpperCase()} = ${rate} ${to.toUpperCase()}*`;
      await sock.sendMessage(jid, { text: box('💱 CURRENCY', body, watermark(), 'heavy') }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
