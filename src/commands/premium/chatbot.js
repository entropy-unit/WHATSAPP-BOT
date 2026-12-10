const axios = require('axios');
const { box, sendReply } = require('../../utils/stylish');
const db = require('../../utils/db');
const API_BASE = 'https://sagi-whatsapp-bot.vercel.app/api';

module.exports = {
  name: 'chatbot', category: 'premium', description: 'Premium AI Chatbot',
  async execute(sock, msg, args, ctx) {
    const jid = msg.key.remoteJid;
    // 🛑 Send the USER's phone (sender) to backend, not the bot's license phone
    const senderPhone = (msg.key.participant || jid).split('@')[0];
    const { phone: botPhone, serial } = ctx.auth || {};
    
    if (!botPhone || !serial) return sendReply(sock, msg, '❌ Bot license error.');

    const subCmd = (args[0] || '').toLowerCase();

    // ON / OFF
    if (subCmd === 'on' || subCmd === 'off') {
      const status = subCmd === 'on';
      db.set(`chatbot_${jid}`, status);
      return sendReply(sock, msg, box('🤖 CHATBOT', `Status: *${status ? 'ON 🟢' : 'OFF 🔴'}*`));
    }

    // SETUP
    if (subCmd === 'setup') {
      const name = args.slice(1).join(' ').trim();
      if (!name) return sendReply(sock, msg, 'Usage: .chatbot setup <YourName>');
      db.set(`chatbot_name_${jid}`, name);
      return sendReply(sock, msg, box('🤖 CHATBOT', `Setup complete. Persona: *${name}*`));
    }

    // SEND TO NUMBER
    if (args.length >= 2 && (args[0].startsWith('+') || /^\d+$/.test(args[0]))) {
      const target = args[0].replace('+', '');
      const prompt = args.slice(1).join(' ');
      try {
        await sendReply(sock, msg, `⏳ *Processing schedule for ${target}...*`);
        const { data } = await axios.post(`${API_BASE}/premium?action=chat`, {
          phone: botPhone, serial, userPhone: senderPhone, prompt, userName: db.get(`chatbot_name_${jid}`, 'SAGI')
        });
        if (data.success) {
          const targetJid = `${target}@s.whatsapp.net`;
          await sock.sendMessage(targetJid, { text: `📅 *Scheduled Message:*\n${data.answer}` });
          await sendReply(sock, msg, `✅ Message sent to *${target}* using DeepSeek AI.\nCredits left: *${data.credits}*`);
        } else {
          await sendReply(sock, msg, `❌ *Failed:* ${data.message}`);
        }
      } catch (e) { await sendReply(sock, msg, `❌ *Server Error:*\n_${e.response?.data?.message || e.message}_`); }
      return;
    }

    // DIRECT AI CHAT
    const prompt = args.join(' ');
    if (!prompt) return sendReply(sock, msg, box('🤖 CHATBOT', `Usage:\n.chatbot on/off\n.chatbot setup <name>\n.chatbot <question>`));

    try {
      const { data } = await axios.post(`${API_BASE}/premium?action=chat`, {
        phone: botPhone, serial, userPhone: senderPhone, prompt, userName: db.get(`chatbot_name_${jid}`, 'SAGI')
      });
      if (data.success) {
        await sendReply(sock, msg, box('🤖 CHATBOT', data.answer));
      } else {
        await sendReply(sock, msg, `❌ ${data.message}`);
      }
    } catch (e) { await sendReply(sock, msg, `❌ ${e.response?.data?.message || e.message}`); }
  }
};
