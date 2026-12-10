module.exports = {
  name: 'calc', aliases: ['calculate', 'math'], category: 'fun',
  description: 'Calculate math expression',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const expr = args.join(' ').trim();
    if (!expr) return sock.sendMessage(jid, { text: '❌ Usage: .calc 2+2*10' }, { quoted: msg });
    if (!/^[\d\s+\-*/().%^]+$/.test(expr)) return sock.sendMessage(jid, { text: '❌ Only numbers and + - * / ( ) . % allowed' }, { quoted: msg });
    try {
      const r = Function('"use strict";return (' + expr + ')')();
      await sock.sendMessage(jid, { text: `🧮 *${expr}* = *${r}*` }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ Invalid expression' }, { quoted: msg }); }
  },
};
