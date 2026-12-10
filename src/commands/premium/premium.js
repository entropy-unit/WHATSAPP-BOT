const axios = require('axios');
const { box, sendReply } = require('../../utils/stylish');
const API_BASE = 'https://sagi-whatsapp-bot.vercel.app/api';

module.exports = {
  name: 'premium', category: 'premium', description: 'Premium system', ownerOnly: true,
  async execute(sock, msg, args, ctx) {
    const jid = msg.key.remoteJid;
    const subCmd = (args[0] || 'status').toLowerCase();
    const { phone, serial } = ctx.auth || {};

    if (!phone || !serial) return sendReply(sock, msg, '❌ License error. Restart bot.');

    
    if (subCmd === 'active') {
      const key = args[1];
      const targetPhone = args[2];
      if (!key || !targetPhone) return sendReply(sock, msg, box('❌ PREMIUM', `Usage: *.premium active <code> <whatsapp_number>*`));
      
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
        const { data } = await axios.get(`${API_BASE}/premium`, { params: { action: 'status', phone, serial } });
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
        const errMsg = e.response?.data?.message || e.message;
        await sendReply(sock, msg, `❌ *Server Error:*\n_${errMsg}_`); 
      }
      return;
    }
  }
};
