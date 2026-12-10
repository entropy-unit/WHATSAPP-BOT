const { box, watermark, BRAND } = require('../../utils/stylish');
module.exports = {
  name: 'donate', aliases: ['support'], category: 'general', description: 'Support the developer',
  async execute(sock, msg) {
    const body = `✦ 💖 Support SAGI Bot\n✦ 👤 Owner : *${BRAND.author}*\n✦ 📷 IG    : *@${BRAND.instagram}*\n✦ 🌐 Web   : *${BRAND.website}*\n\n🙏 Thanks for using SAGI!`;
    await sock.sendMessage(msg.key.remoteJid, { text: box('💝 DONATE', body, watermark(), 'heavy') }, { quoted: msg });
  },
};
