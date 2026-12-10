const M = {a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'.--.',q:'--.-',r:'.-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.'};
const R = Object.fromEntries(Object.entries(M).map(([k,v])=>[v,k]));
module.exports = {
  name: 'morse', category: 'tools',
  description: 'Text <-> morse code',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const text = args.join(' ').toLowerCase();
    if (!text) return sock.sendMessage(jid, { text: '❌ Usage: .morse <text>' }, { quoted: msg });
    const out = text.split('').map(c => M[c] || (c === ' ' ? '/' : c)).join(' ');
    await sock.sendMessage(jid, { text: `📡 *Morse:*\n\`\`\`${out}\`\`\`` }, { quoted: msg });
  },
};
