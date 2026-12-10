const { box, sendReply, BRAND, toFancy } = require('../../utils/stylish');
module.exports = {
  name: 'info', aliases: ['botinfo', 'about'], category: 'general', description: 'Bot information',
  async execute(sock, msg) {
    const count = require('../../core/loader').commands.size;
    const body = `✦ 🏷️ Name     : *${BRAND.name}*\n✦ 📦 Version  : *${BRAND.version}*\n✦ 🎨 Build    : *Premium*\n✦ 📊 Commands : *${count}*\n✦ 👨‍💻 Author   : *${BRAND.author}*`;
    await sendReply(sock, msg, box('ℹ️ ' + toFancy('BOT INFO'), body, 'heavy'));
  },
};
