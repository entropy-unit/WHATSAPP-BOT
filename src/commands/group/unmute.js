module.exports = {
  name: 'unmute',
  aliases: ['open'],
  category: 'group',
  description: 'Unmute group (everyone can send)',
  groupOnly: true,
  adminOnly: true,
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    try {
      await sock.groupSettingUpdate(jid, 'not_announcement');
      await sock.sendMessage(jid, { text: '🔊 Group unmuted (everyone can send).' }, { quoted: msg });
    } catch (e) {
      await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg });
    }
  },
};
