module.exports = {
  name: 'ocr', category: 'media', description: 'Extract text from image',
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    await sock.sendMessage(jid, { text: '⚠️ OCR requires tesseract.js.\nRun: npm install tesseract.js\nThen implement OCR logic.' }, { quoted: msg });
  },
};
