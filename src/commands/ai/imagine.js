'use strict';

const { sendReply, box } = require('../../utils/stylish');
const { premiumRequest, senderPhoneFromMessage } = require('../../services/premium-api');

module.exports = {
  name: 'imagine',
  aliases: ['img'],
  category: 'ai',
  description: 'Generate an AI image through the secure SAGA-SAGI backend',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const prompt = args.join(' ').trim();
    if (!prompt) {
      return sendReply(sock, msg, '❌ Usage: .imagine <image description>');
    }

    const userPhone = senderPhoneFromMessage(msg);
    if (!userPhone) {
      return sendReply(sock, msg, '❌ Could not identify your WhatsApp phone number. Try again from a phone-number JID.');
    }

    try {
      await sock.sendMessage(jid, { react: { text: '🎨', key: msg.key } });
      const result = await premiumRequest('image', userPhone, prompt);

      if (result.image && result.image.base64) {
        await sock.sendMessage(jid, {
          image: Buffer.from(result.image.base64, 'base64'),
          mimetype: result.image.mimeType || 'image/png',
          caption: '🌸 *SAGA-SAGI AI Image*\\n' + (result.revisedPrompt || prompt).slice(0, 900)
        }, { quoted: msg });
      } else if (result.answer) {
        await sendReply(sock, msg, box('🤖 SAGA-SAGI AI', result.answer));
      } else {
        throw new Error('The image service returned no image data.');
      }
      try { await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } }); } catch {}
    } catch (error) {
      try { await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } }); } catch {}
      await sendReply(sock, msg, '❌ *Image Error:*\\n_' + error.message + '_');
    }
  }
};
