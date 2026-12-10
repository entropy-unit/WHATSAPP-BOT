module.exports = {
  name: 'restart',
  aliases: ['reboot'],
  category: 'owner',
  description: 'Restart the bot',
  ownerOnly: true,
  async execute(sock, msg) {
    await sock.sendMessage(msg.key.remoteJid, { text: '🔄 Restarting...' }, { quoted: msg });
    setTimeout(() => process.exit(0), 1000);
  },
};
