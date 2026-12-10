const db = require('../../utils/db');
const { box, sendReply, toFancy } = require('../../utils/stylish');
module.exports = {
  name: 'mode', aliases: ['public', 'private'], category: 'owner', description: 'Set bot mode (public/private)', ownerOnly: true,
  async execute(sock, msg, args, ctx) {
    const jid = msg.key.remoteJid;
    const cmd = ctx.command.name.toLowerCase();
    let mode = cmd === 'public' ? 'public' : cmd === 'private' ? 'private' : (args[0] || '').toLowerCase();

    if (mode !== 'public' && mode !== 'private') {
      return sendReply(sock, msg, box('⚙️ BOT MODE', `Current: *${db.get('bot_mode', 'public')}*\n\nUsage: .mode public / .mode private`));
    }

    db.set('bot_mode', mode);
    await sendReply(sock, msg, box('⚙️ BOT MODE', `Status updated to: *${mode.toUpperCase()}*\n\n${mode === 'private' ? '🔒 Only Owner commands will work.' : '🌍 Everyone can use commands.'}`));
  },
};
