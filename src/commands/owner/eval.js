module.exports = {
  name: 'eval', aliases: ['ev'], category: 'owner', description: 'Evaluate JavaScript', ownerOnly: true,
  async execute(sock, msg, args, ctx) {
    const jid = msg.key.remoteJid;
    const code = args.join(' ');
    if (!code) return sock.sendMessage(jid, { text: '❌ Usage: .eval <code>' }, { quoted: msg });
    try {
      let r = await eval(`(async()=>{${code}})()`);
      if (typeof r !== 'string') r = require('util').inspect(r, { depth: 2 });
      await sock.sendMessage(jid, { text: `\`\`\`${String(r).slice(0, 3000)}\`\`\`` }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: `❌ ${e.message}` }, { quoted: msg }); }
  },
};
