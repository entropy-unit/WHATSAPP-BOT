const map = {a:'🅰️',b:'🅱️',c:'🌙',d:'🌛',e:'📧',f:'🎏',g:'🎮',h:'🏠',i:'ℹ️',j:'🎷',k:'🔑',l:'🦁',m:'Ⓜ️',n:'📝',o:'⭕',p:'🅿️',q:'👸',r:'🤖',s:'💫',t:'🌴',u:'⛎',v:'✌️',w:'🌊',x:'❌',y:'💴',z:'💤'};
module.exports = {
  name: 'emojify', category: 'fun',
  description: 'Convert text to emojis',
  async execute(sock, msg, args) {
    const text = args.join(' ').toLowerCase();
    if (!text) return sock.sendMessage(msg.key.remoteJid, { text: '❌ Usage: .emojify hello' }, { quoted: msg });
    const out = text.split('').map(c => map[c] || c).join('');
    await sock.sendMessage(msg.key.remoteJid, { text: out }, { quoted: msg });
  },
};
