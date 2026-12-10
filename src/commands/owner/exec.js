const { execSync } = require('child_process');
module.exports = {
  name: 'exec', category: 'owner', description: 'Execute shell command', ownerOnly: true,
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const cmd = args.join(' ');
    if (!cmd) return sock.sendMessage(jid, { text: '❌ Usage: .exec <shell command>' }, { quoted: msg });
    try {
      const out = execSync(cmd, { timeout: 15000, encoding: 'utf8' });
      await sock.sendMessage(jid, { text: `\`\`\`${(out || 'done').slice(0, 3000)}\`\`\`` }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: `❌ ${e.message.slice(0,500)}` }, { quoted: msg }); }
  },
};
