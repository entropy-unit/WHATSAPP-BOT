const fetch = require('node-fetch');
const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'weather', aliases: ['w'], category: 'tools',
  description: 'Get weather for a city',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const city = args.join(' ').trim();
    if (!city) return sock.sendMessage(jid, { text: '❌ Usage: .weather <city>' }, { quoted: msg });
    try {
      const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`).then(r => r.json());
      if (!geo.results?.[0]) return sock.sendMessage(jid, { text: '❌ City not found' }, { quoted: msg });
      const { latitude, longitude, name, country } = geo.results[0];
      const w = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`).then(r => r.json());
      const c = w.current_weather;
      const body = `✦ 🌍 City     : *${name}, ${country}*\n✦ 🌡️ Temp     : *${c.temperature}°C*\n✦ 💨 Wind     : *${c.windspeed} km/h*\n✦ 🧭 Direction: *${c.winddirection}°*\n✦ ⏰ Time     : *${c.time}*`;
      await sock.sendMessage(jid, { text: box('🌤️ WEATHER', body, watermark(), 'heavy') }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
