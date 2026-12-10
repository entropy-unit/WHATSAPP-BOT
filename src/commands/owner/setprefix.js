const db = require('../../utils/db');
const { box, sendReply } = require('../../utils/stylish');
module.exports = {
  name: 'setprefix', aliases: ['prefix'], category: 'owner', description: 'Change command prefix', ownerOnly: true,
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const newPrefix = args[0];
    if (!newPrefix || newPrefix.length > 2) {
      return sendReply(sock, msg, box('⚙️ PREFIX', `Current: *${db.get('custom_prefix', process.env.CMD_PREFIX || '.')}*\n\nUsage: .setprefix <symbol>`));
    }
    db.set('custom_prefix', newPrefix);
    await sendReply(sock, msg, box('⚙️ PREFIX', `Prefix updated to: *${newPrefix}*`));
  },
};
