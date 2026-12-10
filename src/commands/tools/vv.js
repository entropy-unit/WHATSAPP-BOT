async function getDownloader() {
  const mod = await import('@whiskeysockets/baileys');
  return mod.downloadMediaMessage;
}

module.exports = {
  name: 'vv',
  aliases: ['viewonce'],
  category: 'tools',
  description: 'Reveal a view-once message',
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    const ctxInfo = msg.message?.extendedTextMessage?.contextInfo;
    const quoted  = ctxInfo?.quotedMessage;
    if (!quoted) return sock.sendMessage(jid, { text: '❌ Reply to a view-once message.' }, { quoted: msg });
    const media = quoted.imageMessage || quoted.videoMessage;
    if (!media || !media.viewOnce) return sock.sendMessage(jid, { text: '❌ Not a view-once message.' }, { quoted: msg });

    try {
      const downloadMediaMessage = await getDownloader();
      const qMsg = {
        key: { ...msg.key, id: ctxInfo.stanzaId, participant: ctxInfo.participant },
        message: quoted,
      };
      const buffer = await downloadMediaMessage(qMsg, 'buffer', {});
      if (quoted.imageMessage) {
        await sock.sendMessage(jid, { image: buffer, caption: '👁️ Revealed' }, { quoted: msg });
      } else {
        await sock.sendMessage(jid, { video: buffer, caption: '👁️ Revealed' }, { quoted: msg });
      }
    } catch (e) {
      await sock.sendMessage(jid, { text: '❌ ' + e.message }, { quoted: msg });
    }
  },
};
