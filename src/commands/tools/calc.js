module.exports = {
  name: 'toolcalc',
  aliases: ['tcalc'],
  category: 'tools',
  description: 'Calculate a math expression (tools category)',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const expr = args.join(' ').trim();
    if (!expr) return sock.sendMessage(jid, { text: '❌ Usage: .calc <expression>\nExample: .calc 2+2*10' }, { quoted: msg });
    if (!/^[\d\s+\-*/().%^]+$/.test(expr)) {
      return sock.sendMessage(jid, { text: '❌ Only numbers and + - * / ( ) . % are allowed.' }, { quoted: msg });
    }
    try {
      const result = Function('"use strict";return (' + expr + ')')();
      await sock.sendMessage(jid, { text: `🧮 *Expression:* \`${expr}\`\n✅ *Result:* *${result}*` }, { quoted: msg });
    } catch (e) {
      await sock.sendMessage(jid, { text: '❌ Invalid expression: ' + e.message }, { quoted: msg });
    }
  },
};
