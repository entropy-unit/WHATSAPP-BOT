const { box, sendReply, toFancy } = require('../../utils/stylish');
module.exports = {
  name: 'groups', aliases: ['listgroups'], category: 'owner', description: 'List joined groups', ownerOnly: true,
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    try {
      const groups = await sock.groupFetchAllParticipating();
      const groupArray = Object.values(groups);
      if (groupArray.length === 0) return sendReply(sock, msg, box('📋 GROUPS', 'No groups joined.'));
      
      let body = '';
      groupArray.forEach((g, i) => {
        body += `${i + 1}. *${g.subject}*\n`;
        body += `   └ \`${g.id.split('@')[0]}\`\n`;
      });
      await sendReply(sock, msg, box(`📋 ${toFancy('JOINED GROUPS')} (${groupArray.length})`, body));
    } catch (e) {
      await sendReply(sock, msg, `❌ Error: ${e.message}`);
    }
  },
};
