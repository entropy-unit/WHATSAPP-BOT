const loader = require('../../core/loader');
module.exports = {
  name: 'reload', aliases: ['rl'], category: 'owner', description: 'Reload all commands', ownerOnly: true,
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    try {
      loader.loadCommands();
      await sock.sendMessage(jid, { text: `♻️ *Reloaded* ${loader.commands.size} commands` }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
