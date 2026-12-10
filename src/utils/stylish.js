const path = require('path');

const BRAND = {
  name: 'SAGI AI',
  tagline: 'Preserving Our Roots · Empowering Our Future',
  org: 'ENTROPY UNIT',
  author: 'cyberXCode',
  instagram: 'cyberix.code',
  github: 'entropy-unit',
  website: 'sagi-whatsapp-bot.vercel.app',
  version: '1.0.0',
};

function toFancy(text) {
  const map = {
    'A':'𝐀','B':'𝐁','C':'𝐂','D':'𝐃','E':'𝐄','F':'𝐅','G':'𝐆','H':'𝐇','I':'𝐈','J':'𝐉','K':'𝐊','L':'𝐋','M':'𝐌','N':'𝐍','O':'𝐎','P':'𝐏','Q':'𝐐','R':'𝐑','S':'𝐒','T':'𝐓','U':'𝐔','V':'𝐕','W':'𝐖','X':'𝐗','Y':'𝐘','Z':'𝐙',
    'a':'𝐚','b':'𝐛','c':'𝐜','d':'𝐝','e':'𝐞','f':'𝐟','g':'𝐠','h':'𝐡','i':'𝐢','j':'𝐣','k':'𝐤','l':'𝐥','m':'𝐦','n':'𝐧','o':'𝐨','p':'𝐩','q':'𝐪','r':'𝐫','s':'𝐬','t':'𝐭','u':'𝐮','v':'𝐯','w':'𝐰','x':'𝐱','y':'𝐲','z':'𝐳',
    '0':'𝟎','1':'𝟏','2':'𝟐','3':'𝟑','4':'𝟒','5':'𝟓','6':'𝟔','7':'𝟕','8':'𝟖','9':'𝟗'
  };
  return text.split('').map(c => map[c] || c).join('');
}

function header() {
  return (
    `╔═══════════════════════════════════════╗\n` +
    `║                                       ║\n` +
    `║   🌸✨  *S A G I   A I*  ✨🌸\n` +
    `║                                       ║\n` +
    `║   🏔️  _Preserving Our Roots_           \n` +
    `║   🚀  _Empowering Our Future_          \n` +
    `║                                       ║\n` +
    `║   💠 _Powered by CyberXCode_           \n` +
    `║                                       ║\n` +
    `╚═══════════════════════════════════════╝`
  );
}

function box(title, body) {
  const top = `╭──────────「 ${title} 」\n│\n`;
  let out = top;
  for (const l of String(body).split('\n')) {
    out += `│  ${l}\n`;
  }
  out += `│\n╰─────────────────────────────────`;
  return out;
}

// ✅ NEW WATERMARK DESIGN
function watermark() {
  return (
    `\n✦ ⋆ ✦ ⋆ ✦ ⋆ ✦ ⋆ ✦ ⋆ ✦ ⋆ ✦\n` +
    `   💧 *${toFancy('CyberXCode')}*  💧\n` +
    `   _📸 instagram.com/${BRAND.instagram}_\n` +
    `✦ ⋆ ✦ ⋆ ✦ ⋆ ✦ ⋆ ✦ ⋆ ✦ ⋆ ✦`
  );
}

async function sendReply(sock, msg, text, customWm = true) {
  const finalText = customWm ? `${text}\n${watermark()}` : text;
  return sock.sendMessage(msg.key.remoteJid, { text: finalText }, { 
    quoted: msg,
    contextInfo: {
      forwardingScore: 999,
      isForwarded: true,
      forwardedNewsletterMessageInfo: {
        newsletterName: 'cyberXCode',
        newsletterJid: '120363200000000000@newsletter'
      }
    }
  });
}

function category(emoji, name, items) {
  let out = `╭──────────「 ${emoji} *${name.toUpperCase()}* ✨ 」\n│\n`;
  for (const it of items) {
    const cmdStr = `*.${it.name}*`.padEnd(18, ' ');
    out += `│  ▸ ${cmdStr} » _${it.desc}_\n`;
  }
  out += `│\n╰─────────────────────────────────\n`;
  return out;
}

function botImagePath() {
  return path.join(__dirname, '..', '..', 'assets', 'bot_image.jpg');
}

module.exports = { BRAND, toFancy, header, box, watermark, category, botImagePath, sendReply };
