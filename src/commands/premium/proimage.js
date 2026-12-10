const { box, sendReply } = require('../../utils/stylish');
const { premiumRequest, senderPhoneFromMessage } = require('../../services/premium-api');

module.exports = {
  name: 'proimage', category: 'premium', description: 'Generate ultra-realistic image',
  async execute(sock, msg, args, ctx) {
    const jid = msg.key.remoteJid;
    // 🛑 Send the USER's phone
    const senderPhone = senderPhoneFromMessage(msg);
    const { phone: botPhone, serial } = ctx.auth || {};
    const userPrompt = args.join(' ').trim();

    if (!userPrompt) return sendReply(sock, msg, '❌ Usage: .proimage <description>');
    try { await sock.sendMessage(jid, { react: { text: '🎨', key: msg.key } }); } catch {}

    const systemPrompt = `Create an extraordinarily beautiful, ultra-photorealistic cinematic photograph of ${userPrompt}.
VISUAL QUALITY: Ultra-realistic 8K UHD, extreme photorealism, professional full-frame DSLR photography, cinematic masterpiece, exceptionally intricate details, lifelike textures, natural skin pores, realistic hair strands, physically accurate materials, sharp subject details, premium photography quality.
LIGHTING & SHADOWS: Masterful cinematic lighting, dramatic chiaroscuro lighting, natural golden-hour illumination, soft directional key light, subtle rim lighting, realistic light reflections, volumetric light rays, atmospheric light scattering, deep natural shadows, delicate highlights, realistic ambient occlusion.
BACKGROUND & ATMOSPHERE: Beautiful atmospheric environment, sophisticated deep-color background, naturally layered scenery, cinematic environmental details, dreamy foreground elements, realistic environmental reflections, soft creamy bokeh, beautifully blurred background, shallow depth of field, natural visual separation.
COLOR GRADING: Professional Hollywood film color grading, rich teal and orange tones, deep midnight blue, warm golden highlights, sophisticated color contrast, rich blacks, balanced saturation, HDR tonal range, natural color transitions.
CAMERA & PHOTOGRAPHY: Shot on a professional full-frame cinema camera, 85mm portrait lens, f/1.4 aperture, realistic optical depth, precise focus on the subject, natural perspective, professional exposure, cinematic composition, premium editorial photography.
DETAIL ENHANCEMENT: Micro-texture details, realistic facial anatomy, natural expressions, physically accurate lighting, intricate environmental details, realistic reflections, subtle film grain, high dynamic range, extraordinary clarity, lifelike photographic realism.
ARTISTIC DIRECTION: Atmospheric, emotionally captivating, visually immersive, elegant cinematic storytelling, luxury editorial aesthetic, sophisticated visual composition, masterpiece-level photography.
IMPORTANT: The result must look like an actual photograph captured by a professional photographer, NOT a painting, NOT a cartoon, NOT an illustration, NOT CGI, NOT a 3D render. No text, no logos, no watermark.`;

    try {
      const data = await premiumRequest('image', senderPhone, systemPrompt);
      if (data.image?.base64) {
        const imageBuffer = Buffer.from(data.image.base64, 'base64');
        await sendReply(sock, msg, box('🎨 PRO IMAGE', 'Your image has been generated successfully.'));
        await sock.sendMessage(jid, {
          image: imageBuffer,
          mimetype: data.image.mimeType || 'image/png',
          caption: '🎨 *Generated via SAGA-SAGI AI*'
        }, { quoted: msg });
        try { await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } }); } catch {}
      } else if (data.answer) {
        await sendReply(sock, msg, box('🤖 SAGA-SAGI AI', data.answer));
      } else {
        throw new Error(data.message || 'Image generation returned no image data');
      }
    } catch (e) {
      try { await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } }); } catch {}
      await sendReply(sock, msg, `❌ *Image Error:*\n_${e.response?.data?.message || e.message}_`);
    }
  }
};
