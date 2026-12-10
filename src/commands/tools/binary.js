module.exports = {
  name: 'binary', aliases: ['bin'], category: 'tools',
  description: 'Text <-> binary',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const mode = (args[0] || '').toLowerCase();
    const text = args.slice(1).join(' ');
    if (!text) return sock.sendMessage(jid, { text: '❌ Usage:\n.encode <text>\n.decode <binary>' }, { quoted: msg });
    try {
      if (mode === 'decode' || mode === 'd') {
        const out = text.split(' ').map(b => String.fromCharCode(parseInt(b, 2))).join('');
        await sock.sendMessage(jid, { text: `📥 *Decoded:* ${out}` }, { quoted: msg });
      } else {
        const out = text.split('').map(c => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' ');
        await sock.sendMessage(jid, { text: `📤 *Binary:*\n\`\`\`${out}\`\`\`` }, { quoted: msg });
      }
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
