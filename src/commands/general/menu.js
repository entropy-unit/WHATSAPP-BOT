const fs = require('fs');
const loader = require('../../core/loader');
const { formatUptime } = require('../../utils/format');
const { header, sendReply, botImagePath, toFancy } = require('../../utils/stylish');

const CAT_META = { general: '🌸', tools: '🔧', group: '👥', fun: '🎮', owner: '👑', downloader: '📥', media: '🎨', ai: '🤖', security: '🛡️', automation: '⚙️', database: '🗄️' };
const ORDER = ['owner', 'general', 'ai', 'downloader', 'tools', 'group', 'fun'];

const CMD_EMOJI = {
  menu: '📜', help: '📜', ping: '🏓', alive: '💚', info: 'ℹ️', uptime: '⏱️', test: '🧪', stats: '📊', profile: '👤', speed: '🚀',
  ai: '🧠', ask: '🧠', sagi: '🧠', chat: '💬', whoami: '🤖', translate: '🌐',
  song: '🎵', play: '🎵', video: '🎬', ytv: '🎬', tiktok: '📱', instagram: '📸', yta: '🎧',
  sticker: '🎨', toimg: '🖼️', blur: '🌫️', ocr: '🔍',
  calc: '🧮', weather: '🌤️', crypto: '💰', currency: '💱', wiki: '📚', qr: '📱',
  password: '🔐', uuid: '🆔', ip: '🌐', shorturl: '✂️', base64: '🔠', hash: '🔒', binary: '💻', morse: '📡', reverse: '🔄', tts: '🎙️',
  kick: '👢', promote: '👑', demote: '⬇️', mute: '🔇', unmute: '🔊', tagall: '📢', tag: '🏷️',
  link: '🔗', revoke: '♻️', setname: '📝', setdesc: '📝', warn: '⚠️', unwarn: '✅', resetwarn: '🔄', groupinfo: '👥', poll: '📊', hidetag: '👻',
  '8ball': '🎱', quote: '💬', fact: '🧠', joke: '😂', ship: '💘', rate: '⭐',
  roll: '🎲', flip: '🪙', truth: '🎯', dare: '🔥', pick: '🎯', emojify: '😀', meme: '😂',
  restart: '🔄', broadcast: '📡', block: '🚫', unblock: '✅', setbio: '📝', setstatus: '📸',
  eval: '💻', exec: '💻', reload: '♻️', update: '🔄',
  autoread: '📖', antidelete: '🛡️', antitag: '🏷️', antilink: '🔗', autoreply: '💬', premium: '💎'
};

function getCmdEmoji(name) {
  return CMD_EMOJI[name.toLowerCase()] || '▫️';
}

function buildMenu(ctx) {
  const p = ctx.prefix;
  const uptime = formatUptime(Date.now() - ctx.startTime);
  const total = (loader.commands && loader.commands.size) || 0;

  let out = header() + '\n\n';
  
  // Compact Status Box
  out += `╭───────────────────────────────────────╮\n`;
  out += `│  👑  *Owner*      : CyberXCode\n`;
  out += `│  ⚡  *Prefix*     : \`${p}\`\n`;
  out += `│  📦  *Commands*   : ${total}\n`;
  out += `│  ⏱️  *Uptime*     : ${uptime}\n`;
  out += `│  💎  *Tier*       : Premium\n`;
  out += `╰───────────────────────────────────────╯\n\n`;

  out += `  ✧･ﾟ: *✧･ﾟ:* ━━━━ 🌸 ━━━━ *:･ﾟ✧*:･ﾟ✧\n\n`;

  const catMap = (loader.categories && loader.categories) || new Map();
  const catKeys = [...ORDER.filter((c) => catMap.has(c)), ...[...catMap.keys()].filter((c) => !ORDER.includes(c))];

  for (const cat of catKeys) {
    const emoji = CAT_META[cat] || '📁';
    const items = (catMap.get(cat) || []);
    
    out += `╭──────────「 ${emoji} *${cat.toUpperCase()}* 」\n│\n`;
    for (const c of items) {
      const cmdEmoji = getCmdEmoji(c.name);
      // Keep it stylish but compact to fit in one message
      const cmdStr = `*.${c.name}*`.padEnd(15, ' ');
      out += `│  ▸ ${cmdEmoji} ${cmdStr} » _${c.description}_\n`;
    }
    out += `│\n╰─────────────────────────────────\n\n`;
  }

  out += `  ✧･ﾟ: *✧･ﾟ:* ━━━━ 🌸 ━━━━ *:･ﾟ✧*:･ﾟ✧\n\n`;
  
  // Watermark Footer
  out += `╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮\n`;
  out += `│  🌸 *${toFancy('CyberXCode')}*  ✨  💎 *Premium Bot*\n`;
  out += `│  📸  https://instagram.com/cyberix.code\n`;
  out += `│  💬  _Official Support_\n`;
  out += `╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯\n\n`;
  out += `🇮🇳 *Santali* · *বাংলা* · *हिन्दी* · *English*\n`;
  out += `_🗣️ Sagi speaks the language you speak_\n\n`;
  out += `💫 _Made with 💖 by CyberXCode_`;

  return out;
}

module.exports = {
  name: 'menu', aliases: ['help', 'commands', 'list', 'h'], category: 'general', description: 'Show all commands',
  async execute(sock, msg, args, ctx) {
    const jid = msg.key.remoteJid;
    
    // Subcommand help
    if (args.length > 0) {
      const target = args[0].toLowerCase().replace(/^\./, '');
      const cmd = loader.getCommand(target);
      if (!cmd) return sendReply(sock, msg, `❓ Command *.${target}* not found.`);
      
      const aliases = cmd.aliases?.length ? cmd.aliases.map((a) => ctx.prefix + a).join(', ') : 'None';
      const perms = [cmd.ownerOnly && '👑 Owner', cmd.adminOnly && '🛡️ Admin', cmd.groupOnly && '👥 Group'].filter(Boolean).join(' · ') || '🌐 Everyone';
      
      let body = `╭──────────「 ℹ️ *${toFancy(cmd.name)}* 」\n│\n`;
      body += `│  📌 *Name*    : ${cmd.name}\n`;
      body += `│  🔗 *Aliases* : ${aliases}\n`;
      body += `│  📂 *Cat*     : ${cmd.category}\n`;
      body += `│  📝 *Desc*    : ${cmd.description || '—'}\n`;
      body += `│  🔐 *Access*  : ${perms}\n`;
      body += `│\n╰─────────────────────────────────`;
        
      return sendReply(sock, msg, body);
    }

    const menuText = buildMenu(ctx);
    const img = botImagePath();

    if (fs.existsSync(img)) {
      try {
        await sock.sendMessage(jid, { image: fs.readFileSync(img), caption: `🌸 *${toFancy('SAGI AI')}* 🌸\n_Preserving Our Roots · Empowering Our Future_\n_Powered by CyberXCode_` }, { quoted: msg });
      } catch {}
    }

    // Send as ONE SINGLE message (No chunking)
    await sendReply(sock, msg, menuText, false);
  },
};
