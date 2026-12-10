module.exports = {
  name: 'mute',
  aliases: ['close'],
  category: 'group',
  description: 'Mute group (only admins can send)',
  groupOnly: true,
  adminOnly: true,
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    try {
      await sock.groupSettingUpdate(jid, 'announcement');
      await sock.sendMessage(jid, { text: '🔇 Group muted (only admins can send).' }, { quoted: msg });
    } catch (e) {
      await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg });
    }
  },
};
