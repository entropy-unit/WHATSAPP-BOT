const axios = require('axios');
const { box, sendReply } = require('../../utils/stylish');
const { premiumRequest, senderPhoneFromMessage, normalizePhone } = require('../../services/premium-api');
const API_BASE = 'https://sagi-whatsapp-bot.vercel.app/api';

module.exports = {
  name: 'premium', category: 'premium', description: 'Premium system', ownerOnly: false,
  async execute(sock, msg, args, ctx) {
    const jid = msg.key.remoteJid;
    const subCmd = (args[0] || 'status').toLowerCase();
    const { phone, serial, owner } = ctx.auth || {};

    if (!phone || !serial) return sendReply(sock, msg, '❌ License error. Restart bot.');

    
    if (subCmd === 'active') {
      const key = args[1];
      const targetPhone = args[2] ? normalizePhone(args[2]) : normalizePhone(phone);
      if (!key) return sendReply(sock, msg, box('❌ PREMIUM', `Usage: *.premium active <code>*\nThe key activates the current licensed phone number.`));
      if (owner) {
        const senderPhone = senderPhoneFromMessage(msg);
        if (senderPhone === normalizePhone(phone)) {
          return sendReply(sock, msg, box('👑 OWNER', 'Owner account already has unlimited access. No Premium key is required.'));
        }
        return sendReply(sock, msg, 'ℹ️ This bot is using the Owner license. To activate a Premium key, the recipient must use their own valid Main License session.');
      }
      if (!targetPhone || targetPhone !== normalizePhone(phone)) return sendReply(sock, msg, '❌ Premium keys can only be activated for the phone number attached to this main license.');
      
      try {
        const { data } = await axios.post(`${API_BASE}/premium?action=activate`, {
          phone, 
          serial, 
          key, 
          targetPhone
        });
        
        if (data.success) {
          await sendReply(sock, msg, box('✅ PREMIUM ACTIVE', `🎉 *Activated for:* ${targetPhone}\n💎 *Credits:* ${data.credits}\n📅 *Valid till:* ${data.expiresAt ? new Date(data.expiresAt).toLocaleDateString() : 'Lifetime'}`));
          
          // Welcome Message (ইমেজসহ)
          try {
            const targetJid = `${targetPhone.replace(/\D/g, '')}@s.whatsapp.net`;
            const fs = require('fs');
            const path = require('path');
            const imgPath = path.join(process.cwd(), 'assets', 'premium.jpg');
            const welcomeText = `╭━━━「 🎉 *WELCOME TO PREMIUM* 」━━━╮\n┃\n┃  🌟 *Congratulations!*\n┃  Your Premium access is now active.\n┃\n┃  💎 *Credits* : ${data.credits}\n┃  📅 *Valid*   : ${data.expiresAt ? new Date(data.expiresAt).toLocaleDateString() : 'Lifetime'}\n┃\n┃  🚀 *Unlocked Commands:*\n┃  ▸ .chatbot\n┃  ▸ .proimage\n┃\n╰━━━━━━━━━━━━━━━━━━━━━━━━━╯\n\n_Enjoy the ultimate SAGI experience!_\n\n✦ ⋆ ✦ ⋆ ✦ ⋆ ✦ ⋆ ✦ ⋆ ✦ ⋆ ✦\n   💧 *CyberXCode*  💧\n   _📸 instagram.com/cyberix.code_\n✦ ⋆ ✦ ⋆ ✦ ⋆ ✦ ⋆ ✦ ⋆ ✦ ⋆ ✦`;
            
            if (fs.existsSync(imgPath)) {
              await sock.sendMessage(targetJid, { image: fs.readFileSync(imgPath), caption: welcomeText });
            } else {
              await sock.sendMessage(targetJid, { text: welcomeText });
            }
          } catch (err) { console.log('❌ Welcome msg failed:', err.message); }
          
        } else {
          await sendReply(sock, msg, `❌ *Failed:* ${data.message}`);
        }
      } catch (e) { 
        const errorMsg = e.response?.data?.message || e.message;
        await sendReply(sock, msg, `❌ *Server Error:*\n_${errorMsg}_`); 
      }
      return;
    }


    if (subCmd === 'status') {
      try {
        const senderPhone = senderPhoneFromMessage(msg);
        const data = await premiumRequest('status', senderPhone);
        let body = '';
        if (data.owner) {
          body = `👑 *Tier:* OWNER\n⚡ *Status:* Unlimited Access`;
        } else if (data.active) {
          body = `💎 *Tier:* PREMIUM\n🔋 *Credits:* ${data.credits} left\n📅 *Expires:* ${data.expiresAt ? new Date(data.expiresAt).toLocaleDateString() : 'Lifetime'}`;
        } else {
          body = `🌐 *Tier:* NORMAL USER\n⚠️ *Note:* No active premium.`;
        }
        return sendReply(sock, msg, box('💎 PREMIUM STATUS', body));
      } catch (e) {
        return sendReply(sock, msg, `❌ *Server Error:*\n_${e.message}_`);
      }
    }
  }
};
