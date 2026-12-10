const crypto = require('crypto');
const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'password', aliases: ['pass', 'genpass'], category: 'tools',
  description: 'Generate strong password',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const len = Math.min(Math.max(parseInt(args[0]) || 16, 8), 64);
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let pass = '';
    const bytes = crypto.randomBytes(len);
    for (let i = 0; i < len; i++) pass += chars[bytes[i] % chars.length];
    const body = `✦ 🔐 Password : \`${pass}\`\n✦ 📏 Length   : *${len}*\n✦ ⚠️ Keep it safe!`;
    await sock.sendMessage(jid, { text: box('🔑 PASSWORD', body, watermark(), 'heavy') }, { quoted: msg });
  },
};
