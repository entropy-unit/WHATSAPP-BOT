const { box, watermark, BRAND } = require('../../utils/stylish');
const { AI_IDENTITY } = require('../../utils/ai-identity');

module.exports = {
  name: 'whoami',
  aliases: ['aboutai', 'sagiinfo'],
  category: 'ai',
  description: 'About SAGA-SAGI AI',
  async execute(sock, msg) {
    const body =
      `✦ 🏷️ Name      : *${AI_IDENTITY.name}*\n` +
      `✦ ✨ Tagline   : _${AI_IDENTITY.tagline}_\n` +
      `✦ 💠 Made by   : *${AI_IDENTITY.org}* / *${AI_IDENTITY.author}*\n` +
      `✦ 📷 Instagram : *@${AI_IDENTITY.instagram}*\n` +
      `✦ 🌐 Website   : *${AI_IDENTITY.website}*\n` +
      `✦ 📝 Blog      : *${AI_IDENTITY.blog}*\n` +
      `✦ 🐙 GitHub    : *${AI_IDENTITY.github}*\n` +
      `✦ 📧 Email     : *${AI_IDENTITY.email}*\n\n` +
      `✦ 🗣️ Languages : Santali · Bengali · Hindi · English\n` +
      `✦ 🎭 Modes     : Bachha · Poribar · Bondhu\n` +
      `✦ 🎯 Mission   : Preserve culture · Empower language · Build AI for everyone`;
    await sock.sendMessage(msg.key.remoteJid, {
      text: box('🤖 SAGA-SAGI AI', body, watermark(), 'heavy'),
    }, { quoted: msg });
  },
};
