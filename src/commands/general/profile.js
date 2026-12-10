const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'profile', aliases: ['whois', 'me'], category: 'general', description: 'Show user profile',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const target = ctx?.mentionedJid?.[0] || ctx?.participant || msg.key.participant || msg.key.remoteJid;
    try {
      const [status] = await sock.fetchStatus(target).catch(() => ['']);
      const pp = await sock.profilePictureUrl(target, 'image').catch(() => null);
      const body = `✦ 👤 Number : *${target.split('@')[0]}*\n✦ 💬 Status : *${status?.status || '—'}*`;
      if (pp) {
        await sock.sendMessage(jid, { image: { url: pp }, caption: box('👤 PROFILE', body, watermark(), 'heavy') }, { quoted: msg });
      } else {
        await sock.sendMessage(jid, { text: box('👤 PROFILE', body, watermark(), 'heavy') }, { quoted: msg });
      }
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
