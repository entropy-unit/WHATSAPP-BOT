const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'groupinfo', aliases: ['ginfo'], category: 'group',
  description: 'Show group info', groupOnly: true,
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    try {
      const m = await sock.groupMetadata(jid);
      const admins = m.participants.filter(p => p.admin).length;
      const body = `✦ 📛 Name     : *${m.subject}*\n✦ 🆔 ID       : \`${m.id}\`\n✦ 👥 Members  : *${m.participants.length}*\n✦ 👑 Admins   : *${admins}*\n✦ 📅 Created  : *${new Date(m.creation*1000).toLocaleDateString()}*\n✦ 👤 Owner    : *${m.owner?.split('@')[0] || '—'}*\n✦ 📝 Desc     : ${(m.desc || '—').slice(0, 100)}`;
      await sock.sendMessage(jid, { text: box('👥 GROUP INFO', body, watermark(), 'heavy') }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
