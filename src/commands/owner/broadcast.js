module.exports = {
  name: 'broadcast',
  aliases: ['bc'],
  category: 'owner',
  description: 'Broadcast message to all groups',
  ownerOnly: true,
  async execute(sock, msg, args) {
    const text = args.join(' ').trim();
    if (!text) return sock.sendMessage(msg.key.remoteJid, { text: '❌ Usage: .broadcast <message>' }, { quoted: msg });
    const chats = await sock.groupFetchAllParticipating();
    const groups = Object.values(chats || {});
    let sent = 0;
    for (const g of groups) {
      try { await sock.sendMessage(g.id, { text: `📢 *BROADCAST*\n\n${text}` }); sent++; } catch {}
    }
    await sock.sendMessage(msg.key.remoteJid, { text: `✅ Sent to ${sent}/${groups.length} groups` }, { quoted: msg });
  },
};
