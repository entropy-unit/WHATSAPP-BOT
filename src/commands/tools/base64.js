module.exports = {
  name: 'base64', aliases: ['b64'], category: 'tools',
  description: 'Encode/decode base64',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const mode = (args[0] || '').toLowerCase();
    const text = args.slice(1).join(' ');
    if (!text) return sock.sendMessage(jid, { text: '❌ Usage:\n.encode <text>\n.decode <base64>' }, { quoted: msg });
    try {
      if (mode === 'decode' || mode === 'd') {
        const out = Buffer.from(text, 'base64').toString('utf8');
        await sock.sendMessage(jid, { text: `📥 *Decoded:*\n\`\`\`${out}\`\`\`` }, { quoted: msg });
      } else {
        const out = Buffer.from(text).toString('base64');
        await sock.sendMessage(jid, { text: `📤 *Encoded:*\n\`\`\`${out}\`\`\`` }, { quoted: msg });
      }
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
