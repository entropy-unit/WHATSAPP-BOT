const fetch = require('node-fetch');
const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'ip', aliases: ['iplookup', 'geoip'], category: 'tools',
  description: 'IP address lookup',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const ip = args[0] || '';
    try {
      const url = ip ? `https://ipapi.co/${ip}/json/` : 'https://ipapi.co/json/';
      const r = await fetch(url).then(r => r.json());
      if (r.error) return sock.sendMessage(jid, { text: '❌ ' + r.reason }, { quoted: msg });
      const body = `✦ 🌐 IP       : *${r.ip}*\n✦ 🌍 Country  : *${r.country_name} (${r.country})*\n✦ 🏙️ City     : *${r.city || '—'}*\n✦ 📍 Region   : *${r.region || '—'}*\n✦ 🕐 Timezone : *${r.timezone || '—'}*\n✦ 📡 ISP      : *${r.org || '—'}*`;
      await sock.sendMessage(jid, { text: box('🌐 IP LOOKUP', body, watermark(), 'heavy') }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
