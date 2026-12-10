const { sendReply } = require('../../utils/stylish');
module.exports = {
  name: 'leave', category: 'owner', description: 'Leave current group', groupOnly: true, ownerOnly: true,
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    await sendReply(sock, msg, '👋 *Goodbye!* SAGI is leaving this group.');
    setTimeout(async () => {
      try { await sock.groupLeave(jid); } catch (e) { console.log(e); }
    }, 1500);
  },
};
