const { box, sendReply, BRAND, toFancy } = require('../../utils/stylish');
module.exports = {
  name: 'owner', aliases: ['creator', 'author'], category: 'general', description: 'Contact owner',
  async execute(sock, msg) {
    const body = `✦ 👤 Name  : *${BRAND.author}*\n✦ 📷 IG    : *@${BRAND.instagram}*\n✦ 🐙 GH    : *${BRAND.github}*\n✦ 🌐 Web   : *${BRAND.website}*`;
    await sendReply(sock, msg, box('👑 ' + toFancy('BOT OWNER'), body, 'heavy'));
  },
};
