module.exports = {
  name: 'getid',
  aliases: ['id', 'chatid'],
  category: 'general',
  description: 'Get current chat ID',
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    const sender = msg.key.participant || jid;
    const txt = `🆔 *Chat ID:* \`${jid}\`\n👤 *Sender:* \`${sender}\``;
    await sock.sendMessage(jid, { text: txt }, { quoted: msg });
  },
};
