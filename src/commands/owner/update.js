const { exec } = require('child_process');
const { box, watermark } = require('../../utils/stylish');
module.exports = {
  name: 'update', category: 'owner', description: 'Update bot from GitHub', ownerOnly: true,
  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    await sock.sendMessage(jid, { text: box('🔄 UPDATE', `✦ Checking GitHub for updates...`, 'heavy') }, { quoted: msg });
    
    exec('git pull', { timeout: 60000 }, (err, stdout, stderr) => {
      if (err) {
        return sock.sendMessage(jid, { text: `❌ *Update failed*\n\`${stderr || err.message}\`` }, { quoted: msg });
      }
      if (stdout.includes('Already up to date.') || stdout.includes('Already up-to-date.')) {
        return sock.sendMessage(jid, { text: box('✅ UPDATE', `✦ Bot is already up-to-date!\n✦ No new changes.`, 'heavy') }, { quoted: msg });
      }
      
      const successMsg = `✅ *Bot Updated Successfully!*\n\n\`\`\`\n${stdout.trim().slice(0, 1000)}\n\`\`\`\n\n🔄 *Please restart the bot manually:*\nTermux: \`npm start\``;
      sock.sendMessage(jid, { text: successMsg }, { quoted: msg });
      
      // Optional: Exit process so user can restart
      setTimeout(() => process.exit(0), 5000);
    });
  },
};
