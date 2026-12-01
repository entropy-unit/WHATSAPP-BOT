import os from "node:os";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const startedAt = Date.now();
const owners = (process.env.BOT_OWNER_NUMBERS || "").split(",").map(v => v.replace(/\D/g, "")).filter(Boolean);
function getText(m) {
  const x = m.message || {};
  return x.conversation || x.extendedTextMessage?.text || x.imageMessage?.caption || x.videoMessage?.caption || "";
}
function duration(ms) {
  const s = Math.floor(ms / 1000);
  return [Math.floor(s / 86400) + "d", Math.floor(s % 86400 / 3600) + "h", Math.floor(s % 3600 / 60) + "m", s % 60 + "s"].join(" ");
}
const WATERMARK = "\n\n╭━━━〔 📸 *CYBERXCODE* 〕━━━╮\n│ @cyberix.code\n│ https://instagram.com/cyberix.code\n╰━━━━━━━━━━━━━━━━━━━━━━╯";
const ASSET_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../assets");
const AUTOREPLY_FILE = path.resolve(process.cwd(), "data", "autoreplies.json");
const BOT_SETTINGS_FILE = path.resolve(process.cwd(), "data", "botsettings.json");
const cooldowns = new Map();
async function loadBotSettings() {
  try {
    const value = JSON.parse(await fs.readFile(BOT_SETTINGS_FILE, "utf8"));
    return {
      mode: value.mode === "private" ? "private" : "public",
      cooldownSeconds: Number.isInteger(value.cooldownSeconds) ? Math.max(0, Math.min(60, value.cooldownSeconds)) : 3,
      bannedUsers: Array.isArray(value.bannedUsers) ? value.bannedUsers : [],
      bannedGroups: Array.isArray(value.bannedGroups) ? value.bannedGroups : []
    };
  } catch (error) {
    if (error.code !== "ENOENT") console.error("Bot settings could not be read:", error.message);
    return { mode: "public", cooldownSeconds: 3, bannedUsers: [], bannedGroups: [] };
  }
}
async function saveBotSettings(settings) {
  await fs.mkdir(path.dirname(BOT_SETTINGS_FILE), { recursive: true });
  const temp = BOT_SETTINGS_FILE + ".tmp";
  await fs.writeFile(temp, JSON.stringify(settings, null, 2) + "\n", { mode: 0o600 });
  await fs.rename(temp, BOT_SETTINGS_FILE);
}

async function loadAutoReplies() {
  try {
    const data = JSON.parse(await fs.readFile(AUTOREPLY_FILE, "utf8"));
    return {
      enabled: data.enabled !== false,
      replies: Array.isArray(data.replies) ? data.replies.filter(x => x && typeof x.trigger === "string" && typeof x.response === "string") : []
    };
  } catch (error) {
    if (error.code !== "ENOENT") console.error("Auto-reply data could not be read:", error.message);
    return { enabled: true, replies: [] };
  }
}
async function saveAutoReplies(data) {
  await fs.mkdir(path.dirname(AUTOREPLY_FILE), { recursive: true });
  const temp = AUTOREPLY_FILE + ".tmp";
  await fs.writeFile(temp, JSON.stringify(data, null, 2) + "\n", { mode: 0o600 });
  await fs.rename(temp, AUTOREPLY_FILE);
}

async function sendSagiCard(sock, chat, text, quoted) {
  try {
    const image = await fs.readFile(path.join(ASSET_DIR, "sagi.jpg"));
    if (image.length >= 500 * 1024) throw new Error("Sagi image must be under 500 KB");
    return await sock.sendMessage(chat, { image, caption: branded(text) }, quoted ? { quoted } : {});
  } catch (error) {
    console.error("Sagi image unavailable; sending text fallback:", error.message);
    return await sock.sendMessage(chat, { text: branded(text) }, quoted ? { quoted } : {});
  }
}
function branded(text) { return String(text) + WATERMARK; }


async function askSagi(prompt) {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error("AI_NOT_CONFIGURED");
  const response = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: { "Authorization": "Bearer " + apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "deepseek-chat",
      temperature: 0.7,
      max_tokens: 900,
      messages: [
        { role: "system", content: "You are SAGI, the friendly digital companion of SAGA-SAGI AI, created by cyberXcode. Start naturally with Johar when appropriate. Never claim to be human. Your default language is Roman Santali, but reply in the language and script the user uses (including Bangla, Hindi, English, and others). Respect all communities, languages, cultures, and scripts. You care about Santal language, culture, history, festivals, traditions, and society. Be helpful, warm, accurate, and concise. Do not invent cultural or historical facts; clearly say when uncertain. Speak as Sagi, not as ChatGPT or another assistant." },
        { role: "user", content: prompt }
      ]
    }),
    signal: AbortSignal.timeout(45000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error?.message || "AI provider request failed (" + response.status + ")");
  const answer = data.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new Error("AI provider returned an empty response.");
  return answer.slice(0, 6000);
}

const menu = [
  "╭━━━━━━━━━━━━━━━━━━━━━━⬣",
  "┃    🌸 *S A G I  A I* 🌸",
  "┃  _Preserving Our Roots_",
  "┃  _Empowering Our Future_",
  "╰━━━━━━━━━━━━━━━━━━━━━━⬣",
  "",
  "┏━━━━━━━━━━━━━━━━━━━━┓",
  "┃ 👑 *Owner*  : CyberXCode",
  "┃ ⚙️ *Prefix* : .",
  "┃ 📦 *Working commands* : 51",
  "┗━━━━━━━━━━━━━━━━━━━━┛",
  "",
  "╭───「 👑 *OWNER / UPDATE* 」───⬣",
  "┃ ▸ .update — Update bot from GitHub",
  "┃ ▸ .owner — Owner details",
  "┃ ▸ .groups — List joined groups (owner)",
  "┃ ▸ .leave — Bot leaves current group (owner)",
  "┃ ▸ .block / .unblock — Block controls (owner)",
  "┃ ▸ .setstatus — Change WhatsApp profile status (owner)",
  "┃ ▸ .addgroup link — Join by invite link (owner)",
  "┃ ▸ .banuser / .unbanuser — Bot access control",
  "┃ ▸ .bangroup / .unbangroup — Group access control",
  "┃ ▸ .public / .private — Bot access mode",
  "┃ ▸ .cooldown seconds — Set command delay",
  "┃ ▸ .botstatus — Mode and cooldown status",
  "╰──────────────────────⬣",
  "",
  "╭───「 🌸 *SAGI / BASIC* 」───⬣",
  "┃ ▸ .ai {prompt} — Ask Sagi anything",
  "┃ ▸ .hi / .hello — Johar greeting",
  "┃ ▸ .menu / .help — Show this menu",
  "┃ ▸ .alive — Online status",
  "┃ ▸ .about — About SAGA-SAGI",
  "┃ ▸ .support — Support details",
  "┃ ▸ .setreply / .delreply — Custom replies",
  "┃ ▸ .listreply / .autoreply — Reply settings",
  "┃ ▸ .jid — Chat and sender ID",
  "╰──────────────────────⬣",
  "",
  "╭───「 ⚙️ *UTILITY* 」───⬣",
  "┃ ▸ .ping — Response test",
  "┃ ▸ .time — Current time",
  "┃ ▸ .date — Current date",
  "┃ ▸ .status / .uptime — Runtime details",
  "┃ ▸ .coin / .roll — Random games",
  "┃ ▸ .choose A | B — Pick an option",
  "╰──────────────────────⬣",
  "",
  "╭───「 🛡️ *GROUP ADMIN* 」───⬣",
  "┃ ▸ .groupinfo — Group information",
  "┃ ▸ .admins — List group admins",
  "┃ ▸ .hidetag — Mention everyone silently",
  "┃ ▸ .invite / .revoke — Group invite link",
  "┃ ▸ .setname / .setdesc — Edit group details",
  "┃ ▸ .tagall — Mention all members",
  "┃ ▸ .kick @user — Remove member",
  "┃ ▸ .add number — Add member",
  "┃ ▸ .promote @user — Make group admin",
  "┃ ▸ .demote @user — Remove admin",
  "┃ ▸ .open — Allow members to chat",
  "┃ ▸ .close — Only admins can chat",
  "╰──────────────────────⬣",
  "",
  "✨ *Created by CyberXCode*",
  "> 📸 *Follow us:* https://instagram.com/cyberix.code",
  "",
  "_Roman Santali is Sagi's default language._",
  "_Bangla, Hindi, English and every language are welcome._"
].join("\n");

export async function handleMessage(sock, message) {
  if (!message.message || message.key.fromMe) return;
  const chat = message.key.remoteJid;
  if (!chat || chat === "status@broadcast") return;
  const body = getText(message).trim();
  if (!body) return;
  const isCommand = body.startsWith(".");
  const [raw, ...args] = isCommand ? body.slice(1).split(/\s+/) : ["", ""];
  const command = raw.toLowerCase();
  const sender = message.key.participant || chat;
  const senderNumber = sender.split("@")[0].replace(/\D/g, "");
  const isOwner = owners.includes(senderNumber);
  const isGroup = chat.endsWith("@g.us");
  const botSettings = await loadBotSettings();
  if (botSettings.bannedGroups.includes(chat) || botSettings.bannedUsers.includes(senderNumber)) return;
  if (botSettings.mode === "private" && !isOwner) return;
  if (!isOwner && isCommand && botSettings.cooldownSeconds > 0) {
    const now = Date.now();
    const last = cooldowns.get(senderNumber) || 0;
    const wait = botSettings.cooldownSeconds * 1000 - (now - last);
    if (wait > 0) return;
    cooldowns.set(senderNumber, now);
  }
  const reply = text => ["menu", "help", "hi", "hello", "alive", "ai"].includes(command)
    ? sendSagiCard(sock, chat, text, message)
    : sock.sendMessage(chat, { text: branded(text) }, { quoted: message });

  try {
    if (!isCommand) {
      const settings = await loadAutoReplies();
      if (!settings.enabled) return;
      const matched = settings.replies.find(item => item.trigger.trim().toLocaleLowerCase() === body.toLocaleLowerCase());
      if (matched) return reply(matched.response);
      return;
    }
    if (command === "autoreply") {
      if (!isOwner) return reply("⛔ Only the bot owner can manage custom auto-replies.");
      const action = (args[0] || "").toLowerCase();
      if (!["on", "off"].includes(action)) return reply("Usage: .autoreply on  OR  .autoreply off");
      const settings = await loadAutoReplies();
      settings.enabled = action === "on";
      await saveAutoReplies(settings);
      return reply(settings.enabled ? "✅ Custom auto-reply is now ON." : "⏸️ Custom auto-reply is now OFF.");
    }
    if (command === "setreply") {
      if (!isOwner) return reply("⛔ Only the bot owner can create custom auto-replies.");
      const rawRule = body.slice(".setreply".length).trim();
      const separator = rawRule.indexOf("|");
      if (separator < 1 || !rawRule.slice(separator + 1).trim()) return reply("Usage: .setreply trigger | response\\nExample: .setreply hi | Johar! 🙏");
      const trigger = rawRule.slice(0, separator).trim();
      const response = rawRule.slice(separator + 1).trim();
      if (trigger.startsWith(".") || trigger.length > 100 || response.length > 1500) return reply("⚠️ Trigger must be 1–100 characters (not a command); reply must be 1–1500 characters.");
      const settings = await loadAutoReplies();
      const index = settings.replies.findIndex(item => item.trigger.toLocaleLowerCase() === trigger.toLocaleLowerCase());
      if (index >= 0) settings.replies[index] = { trigger, response };
      else {
        if (settings.replies.length >= 50) return reply("⚠️ Maximum 50 custom auto-replies reached. Delete one first.");
        settings.replies.push({ trigger, response });
      }
      await saveAutoReplies(settings);
      return reply("✅ Custom reply saved.\\nTrigger: " + trigger + "\\nReply: " + response);
    }
    if (command === "delreply") {
      if (!isOwner) return reply("⛔ Only the bot owner can delete custom auto-replies.");
      const trigger = body.slice(".delreply".length).trim();
      if (!trigger) return reply("Usage: .delreply trigger");
      const settings = await loadAutoReplies();
      const before = settings.replies.length;
      settings.replies = settings.replies.filter(item => item.trigger.toLocaleLowerCase() !== trigger.toLocaleLowerCase());
      if (settings.replies.length === before) return reply("ℹ️ No auto-reply found for: " + trigger);
      await saveAutoReplies(settings);
      return reply("🗑️ Custom reply deleted: " + trigger);
    }
    if (command === "listreply") {
      if (!isOwner) return reply("⛔ Only the bot owner can view the custom auto-reply list.");
      const settings = await loadAutoReplies();
      if (!settings.replies.length) return reply("No custom auto-replies saved yet.\\nUse: .setreply trigger | response");
      const lines = settings.replies.map((item, index) => (index + 1) + ". " + item.trigger + " → " + item.response);
      return reply("📋 *CUSTOM AUTO-REPLIES* (" + settings.replies.length + "/50)\\nStatus: " + (settings.enabled ? "ON" : "OFF") + "\\n\\n" + lines.join("\\n"));
    }
    if (command === "ai") {
      let prompt = body.slice(3).trim();
      if (prompt.startsWith("{") && prompt.endsWith("}")) prompt = prompt.slice(1, -1).trim();
      if (!prompt) return reply("🌸 *Johar! I am Sagi.*\\n\\nAsk me anything like this:\\n.ai Tumi ke?\\n.ai Baha porob keno palon kora hoy?\\n.ai Amake ekta Santali golpo bolo\\n\\nRoman Santali is my default language. You can write in Bangla, Hindi, English, or another language too.");
      if (prompt.length > 2000) return reply("⚠️ Prompt is too long. Please keep it under 2,000 characters.");
      if (!process.env.DEEPSEEK_API_KEY) return reply("⚙️ Sagi AI is not configured yet. The owner must add DEEPSEEK_API_KEY to the bot environment, then restart the bot.");
      await sock.sendMessage(chat, { text: branded("🌸 Sagi is thinking... 💭") }, { quoted: message });
      try {
        const answer = await askSagi(prompt);
        return reply(answer);
      } catch (error) {
        console.error("Sagi AI error:", error.message);
        return reply("⚠️ Sagi could not generate a reply right now. Please try again shortly.");
      }
    }
    if (["hi", "hello"].includes(command)) return reply("╭━━━〔 🌀 *SAGI SAYS JOHAR* 〕━━━╮\n│ *Johar! 🙏*\n│ Roman Santali is my default language.\n│ Bangla, Hindi, English, and other languages are welcome too. 💚\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯");
    if (command === "alive") return reply("╭━━━〔 💚 *SAGI ONLINE KANA* 〕━━━╮\n│ Status: *ONLINE* ✅\n│ *Johar! 🙏* Ready to help.\n│ Roman Santali first; every language welcome. ✨\n╰━━━━━━━━━━━━━━━━━━━━━━╯");
    if (["menu", "help"].includes(command)) return reply(menu);
    if (command === "update") {
      if (!isOwner) return reply("⛔ Only the bot owner can run .update.");
      try {
        const { stdout, stderr } = await execFileAsync("git", ["pull", "--ff-only", "origin", "main"], {
          cwd: process.cwd(),
          timeout: 60000,
          maxBuffer: 1024 * 1024
        });
        const result = (stdout || stderr || "GitHub update checked.").trim();
        return reply("🔄 *GITHUB UPDATE RESULT*\n" + result.slice(0, 2500) + "\n\nIf files changed, stop the bot with Ctrl+C and run npm start again.");
      } catch (error) {
        const detail = (error.stderr || error.message || "Unknown update error").toString().trim();
        return reply("⚠️ *UPDATE FAILED*\n" + detail.slice(0, 1500) + "\n\nCheck that this folder is a Git clone with the origin remote configured, then run git pull manually.");
      }
    }
    if (["groups", "leave", "block", "unblock", "setstatus"].includes(command)) {
      if (!isOwner) return reply("⛔ This is an owner-only command.");
      if (command === "groups") {
        const groups = await sock.groupFetchAllParticipating();
        const entries = Object.values(groups || {});
        if (!entries.length) return reply("ℹ️ Bot has not joined any groups.");
        const lines = entries.map((g, i) => (i + 1) + ". " + g.subject + " — " + g.id);
        return reply("📚 *BOT GROUP LIST* (" + entries.length + ")\\n" + lines.join("\\n"));
      }
      if (command === "leave") {
        if (!isGroup) return reply("Use .leave inside the group the bot should leave.");
        await reply("👋 Bot is leaving this group now.");
        await sock.groupLeave(chat);
        return;
      }
      if (command === "setstatus") {
        const status = body.slice(".setstatus".length).trim();
        if (!status || status.length > 139) return reply("Usage: .setstatus Your status (max 139 characters)");
        await sock.updateProfileStatus(status);
        return reply("✅ WhatsApp profile status updated.");
      }
      if (command === "block" || command === "unblock") {
        let targets = message.message.extendedTextMessage?.contextInfo?.mentionedJid || [];
        if (!targets.length && args[0]) {
          const number = args[0].replace(/\\D/g, "");
          if (number.length < 7 || number.length > 15) return reply("Usage: .block 919XXXXXXXXX or tag a user.");
          targets = [number + "@s.whatsapp.net"];
        }
        if (!targets.length) return reply("Usage: ." + command + " 919XXXXXXXXX or tag a user.");
        for (const target of targets) {
          await sock.updateBlockStatus(target, command === "block" ? "block" : "unblock");
        }
        return reply("✅ " + targets.length + " contact(s) " + (command === "block" ? "blocked." : "unblocked."));
      }
    }
    if (["public", "private", "cooldown", "banuser", "unbanuser", "bangroup", "unbangroup", "addgroup", "botstatus"].includes(command)) {
      if (!isOwner) return reply("⛔ Owner-only command.");
      if (command === "public" || command === "private") {
        botSettings.mode = command;
        await saveBotSettings(botSettings);
        return reply(command === "public" ? "🌐 Public mode ON. Users can use the bot." : "🔒 Private mode ON. Only the owner can use the bot.");
      }
      if (command === "cooldown") {
        const seconds = Number(args[0]);
        if (!Number.isInteger(seconds) || seconds < 0 || seconds > 60) return reply("Usage: .cooldown 0-60\\n0 disables cooldown; recommended 3-5 seconds.");
        botSettings.cooldownSeconds = seconds;
        await saveBotSettings(botSettings);
        return reply("⏳ Command cooldown set to " + seconds + " second(s).");
      }
      if (command === "botstatus") {
        return reply("🤖 *SAGI CONTROL STATUS*\\nMode: " + botSettings.mode.toUpperCase() + "\\nCooldown: " + botSettings.cooldownSeconds + "s\\nBanned users: " + botSettings.bannedUsers.length + "\\nBanned groups: " + botSettings.bannedGroups.length);
      }
      if (command === "banuser" || command === "unbanuser") {
        const mentioned = message.message.extendedTextMessage?.contextInfo?.mentionedJid || [];
        const number = (mentioned[0] || args[0] || "").split("@")[0].replace(/\\D/g, "");
        if (number.length < 7 || number.length > 15) return reply("Usage: ." + command + " 919XXXXXXXXX (or tag a user)");
        if (number === senderNumber || owners.includes(number)) return reply("⛔ You cannot ban the bot owner.");
        const set = new Set(botSettings.bannedUsers);
        if (command === "banuser") set.add(number); else set.delete(number);
        botSettings.bannedUsers = [...set];
        await saveBotSettings(botSettings);
        return reply(command === "banuser" ? "🚫 User blocked from using this bot." : "✅ User access restored.");
      }
      if (command === "bangroup" || command === "unbangroup") {
        const target = isGroup && !args[0] ? chat : args[0];
        if (!target || !target.endsWith("@g.us")) return reply("Use this inside the target group, or provide its full group JID.");
        const set = new Set(botSettings.bannedGroups);
        if (command === "bangroup") set.add(target); else set.delete(target);
        botSettings.bannedGroups = [...set];
        await saveBotSettings(botSettings);
        return reply(command === "bangroup" ? "🚫 This group is blocked from using the bot." : "✅ Group access restored.");
      }
      if (command === "addgroup") {
        const rawLink = args[0] || "";
        const match = rawLink.match(/chat\\.whatsapp\\.com\\/([A-Za-z0-9]+)/);
        const code = match ? match[1] : rawLink;
        if (!/^[A-Za-z0-9]{10,}$/.test(code)) return reply("Usage: .addgroup https://chat.whatsapp.com/INVITE_CODE");
        const joined = await sock.groupAcceptInvite(code);
        return reply("✅ Group joined successfully.\\nGroup ID: " + joined);
      }
    }
    if (command === "ping") return reply("Pong! 🟢 SAGA-SAGI is responding.");
    if (command === "time") return reply("🕒 " + new Date().toLocaleTimeString("en-IN", { timeZone: process.env.TIME_ZONE || "Asia/Kolkata" }));
    if (command === "date") return reply("📅 " + new Date().toLocaleDateString("en-IN", { timeZone: process.env.TIME_ZONE || "Asia/Kolkata", dateStyle: "full" }));
    if (command === "about") return reply("*SAGA-SAGI AI*\nCommunity-focused WhatsApp assistant by cyberXcode.\nVersion 0.2.0");
    if (command === "owner") return reply("👨‍💻 Owner: cyberXcode\nInstagram: https://instagram.com/cyberix.code\nTelegram: https://t.me/cyberixcode");
    if (command === "support") return reply("📩 Support\nTelegram: https://t.me/cyberixcode\nEmail: cyberix.code@gmail.com");
    if (["status", "uptime"].includes(command)) return reply("🟢 *BOT STATUS*\nUptime: " + duration(Date.now() - startedAt) + "\nPlatform: " + os.platform() + "\nNode: " + process.version + "\nMemory: " + Math.round(process.memoryUsage().rss / 1048576) + " MB");
    if (command === "jid") {
      return reply("🆔 *CHAT ID*\n" + chat + "\n👤 *Your number:* " + senderNumber);
    }
    if (command === "coin") {
      return reply("🪙 Coin toss: *" + (Math.random() < 0.5 ? "HEADS" : "TAILS") + "*");
    }
    if (command === "roll") {
      const sides = Math.max(2, Math.min(1000, Number(args[0]) || 6));
      return reply("🎲 You rolled: *" + (Math.floor(Math.random() * sides) + 1) + "* (1–" + sides + ")");
    }
    if (command === "choose") {
      const choices = body.slice(".choose".length).split("|").map(x => x.trim()).filter(Boolean);
      if (choices.length < 2) return reply("Usage: .choose option 1 | option 2 | option 3");
      return reply("🤔 Sagi chooses: *" + choices[Math.floor(Math.random() * choices.length)] + "*");
    }
    if (command === "groupinfo") {
      if (!isGroup) return reply("Groups only.");
      const meta = await sock.groupMetadata(chat);
      return reply("👥 *GROUP INFO*\nName: " + meta.subject + "\nMembers: " + meta.participants.length + "\nDescription: " + (meta.desc || "None"));
    }
    if (command === "tagall") {
      if (!isGroup) return reply("Groups only.");
      const meta = await sock.groupMetadata(chat);
      return sock.sendMessage(chat, { text: branded("📢 " + (args.join(" ") || "Attention everyone!")), mentions: meta.participants.map(p => p.id) }, { quoted: message });
    }
    if (["admins", "hidetag", "invite", "revoke", "setname", "setdesc"].includes(command)) {
      if (!isGroup) return reply("⛔ This command works in groups only.");
      const meta = await sock.groupMetadata(chat);
      const actor = meta.participants.find(p => p.id === sender || p.id.split(":")[0] === sender.split(":")[0]);
      if (!isOwner && !actor?.admin) return reply("⛔ Only group admins can use this command.");
      const bot = meta.participants.find(p => p.id === sock.user.id || p.id.split(":")[0] === sock.user.id.split(":")[0]);
      if (command === "admins") {
        const admins = meta.participants.filter(p => p.admin).map(p => "• @" + p.id.split("@")[0]);
        return sock.sendMessage(chat, { text: branded("🛡️ *GROUP ADMINS*\\n" + (admins.join("\\n") || "No admins found.")), mentions: meta.participants.filter(p => p.admin).map(p => p.id) }, { quoted: message });
      }
      if (!bot?.admin) return reply("⛔ Make the bot a group admin first.");
      if (command === "hidetag") {
        const text = args.join(" ").trim() || "Attention everyone!";
        return sock.sendMessage(chat, { text: branded("📢 " + text), mentions: meta.participants.map(p => p.id) }, { quoted: message });
      }
      if (command === "invite") {
        const code = await sock.groupInviteCode(chat);
        return reply("🔗 Group invite link:\\nhttps://chat.whatsapp.com/" + code);
      }
      if (command === "revoke") {
        const code = await sock.groupRevokeInvite(chat);
        return reply("🔒 Group invite link reset.\\nNew code: " + code);
      }
      if (command === "setname") {
        const name = body.slice(".setname".length).trim();
        if (!name || name.length > 100) return reply("Usage: .setname New group name (max 100 characters)");
        await sock.groupUpdateSubject(chat, name);
        return reply("✅ Group name updated.");
      }
      if (command === "setdesc") {
        const description = body.slice(".setdesc".length).trim();
        if (!description || description.length > 2048) return reply("Usage: .setdesc Your group description (max 2048 characters)");
        await sock.groupUpdateDescription(chat, description);
        return reply("✅ Group description updated.");
      }
    }
    if (["kick", "add", "promote", "demote", "open", "close"].includes(command)) {
      if (!isGroup) return reply("Groups only.");
      const meta = await sock.groupMetadata(chat);
      const member = meta.participants.find(p => p.id === sender);
      if (!isOwner && !member?.admin) return reply("⛔ Only group admins can use this command.");
      const bot = meta.participants.find(p => p.id === sock.user.id);
      if (!bot?.admin) return reply("⛔ Make the bot a group admin first.");
      if (command === "open" || command === "close") {
        await sock.groupSettingUpdate(chat, command === "open" ? "not_announcement" : "announcement");
        return reply(command === "open" ? "🔓 Group opened." : "🔒 Group closed for members.");
      }
      let targets = message.message.extendedTextMessage?.contextInfo?.mentionedJid || [];
      if (!targets.length && command === "add" && args[0]) targets = [args[0].replace(/\D/g, "") + "@s.whatsapp.net"];
      if (!targets.length) return reply("Tag a member or provide a phone number.");
      const result = await sock.groupParticipantsUpdate(chat, targets, command === "kick" ? "remove" : command);
      return reply("✅ " + command + " request sent. " + JSON.stringify(result).slice(0, 500));
    }
  } catch (error) {
    console.error("Command error:", error.message);
    return reply("⚠️ Command failed: " + error.message);
  }
}
