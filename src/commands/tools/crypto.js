const fetch = require('node-fetch');
const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'crypto', aliases: ['price'], category: 'tools',
  description: 'Get crypto price',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const coin = (args[0] || 'bitcoin').toLowerCase();
    try {
      const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${coin}&vs_currencies=usd&include_24hr_change=true`).then(r => r.json());
      if (!r[coin]) return sock.sendMessage(jid, { text: `❌ Coin "${coin}" not found` }, { quoted: msg });
      const p = r[coin];
      const ch = (p.usd_24h_change || 0).toFixed(2);
      const emoji = ch >= 0 ? '📈' : '📉';
      const body = `✦ 🪙 Coin  : *${coin.toUpperCase()}*\n✦ 💵 Price : *$${p.usd.toLocaleString()}*\n✦ ${emoji} 24h  : *${ch}%*`;
      await sock.sendMessage(jid, { text: box('💰 CRYPTO', body, watermark(), 'heavy') }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
