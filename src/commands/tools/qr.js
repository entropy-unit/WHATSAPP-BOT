const QRCode = require('qrcode');
module.exports = {
  name: 'qr', aliases: ['qrcode'], category: 'tools',
  description: 'Generate QR code',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const text = args.join(' ').trim();
    if (!text) return sock.sendMessage(jid, { text: '❌ Usage: .qr <text>' }, { quoted: msg });
    try {
      const buffer = await QRCode.toBuffer(text, { width: 512, margin: 2 });
      await sock.sendMessage(jid, { image: buffer, caption: `📱 QR: ${text.slice(0, 50)}` }, { quoted: msg });
    } catch (e) { await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg }); }
  },
};
