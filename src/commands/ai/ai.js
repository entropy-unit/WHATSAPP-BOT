const fetch = require('node-fetch');
const { box, sendReply } = require('../../utils/stylish');
const { SYSTEM_PROMPT, identityFooter } = require('../../utils/ai-identity');

const rateMap = new Map();
function rateOK(userId) {
  const now = Date.now();
  const arr = (rateMap.get(userId) || []).filter((t) => now - t < 60000);
  if (arr.length >= 6) return false;
  arr.push(now);
  rateMap.set(userId, arr);
  return true;
}

async function askPollinations(prompt) {
  const system = encodeURIComponent(SYSTEM_PROMPT);
  const q = encodeURIComponent(prompt);
  const url = `https://text.pollinations.ai/${q}?model=openai&system=${system}`;
  
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const text = await r.text();
    if (!text || text.trim().length < 2) throw new Error('Empty response');
    if (text.includes('"error"')) throw new Error('API Error');
    return text.trim();
  } catch (e) {
    clearTimeout(timer);
    throw e;
  }
}

module.exports = {
  name: 'ai', aliases: ['ask', 'sagi', 'chat'], category: 'ai', description: 'Ask SAGA-SAGI AI',
  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const q = args.join(' ').trim();
    if (!q) return sendReply(sock, msg, box('🤖 SAGA-SAGI AI', `*Usage:* .ai <question>\n*Example:* .ai introduce yourself`));

    const userId = (msg.key.participant || jid).split('@')[0];
    if (!rateOK(userId)) return sock.sendMessage(jid, { text: '⏳ *Slow down!* Max 6 AI requests per minute.' }, { quoted: msg });

    try { await sock.sendMessage(jid, { react: { text: '🤖', key: msg.key } }); } catch {}

    try {
      const text = await askPollinations(q);
      const body = text + identityFooter();
      await sendReply(sock, msg, box('🤖 SAGA-SAGI AI', body));
      try { await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } }); } catch {}
    } catch (e) {
      try { await sock.sendMessage(jid, { react: { text: '❌', key: msg.key } }); } catch {}
      await sock.sendMessage(jid, { text: `❌ *AI Error:*\n_\`${e.message}\`_` }, { quoted: msg });
    }
  },
};
