import os from "node:os";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { jidNormalizedUser } from "@whiskeysockets/baileys";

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

const SENT_IMAGES_FILE = path.resolve(process.cwd(), "data", "sagi-sent-images.json");
const MAX_MEDIA_BYTES = 48 * 1024 * 1024;

async function rememberSagiImage(sent) {
  if (!sent?.key?.id || !sent?.key?.remoteJid) return;
  try {
    await fs.mkdir(path.dirname(SENT_IMAGES_FILE), { recursive: true });
    let records = [];
    try { records = JSON.parse(await fs.readFile(SENT_IMAGES_FILE, "utf8")); } catch (error) {
      if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
    }
    if (!Array.isArray(records)) records = [];
    records.push({ chat: sent.key.remoteJid, key: sent.key, at: Date.now() });
    await fs.writeFile(SENT_IMAGES_FILE, JSON.stringify(records.slice(-500), null, 2) + "\n", { mode: 0o600 });
  } catch (error) {
    console.error("Could not track sent Sagi image:", error.message);
  }
}

async function sendSagiCard(sock, chat, text, quoted) {
  try {
    const image = await fs.readFile(path.join(ASSET_DIR, "sagi.jpg"));
    if (image.length >= 500 * 1024) throw new Error("Sagi image must be under 500 KB");
    const sent = await sock.sendMessage(chat, { image, caption: branded(text) }, quoted ? { quoted } : {});
    await rememberSagiImage(sent);
    return sent;
  } catch (error) {
    console.error("Sagi image unavailable; sending text fallback:", error.message);
    return await sock.sendMessage(chat, { text: branded(text) }, quoted ? { quoted } : {});
  }
}

function isYouTubeUrl(value) {
  try {
    const url = new URL(value);
    return ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be", "www.youtu.be"].includes(url.hostname.toLowerCase());
  } catch { return false; }
}

async function downloadYouTube(query, kind) {
  const input = /^https?:\/\//i.test(query) ? query : "ytsearch1:" + query;
  if (/^https?:\/\//i.test(input) && !isYouTubeUrl(input)) throw new Error("Only YouTube URLs are supported.");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "sagi-media-"));
  try {
    const output = path.join(dir, "sagi.%(ext)s");
    const common = ["--no-playlist", "--no-warnings", "--no-progress", "--max-filesize", "48M", "-o", output];
    const format = kind === "audio"
      ? ["-x", "--audio-format", "mp3", "--audio-quality", "5"]
      : ["-f", "bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]", "--merge-output-format", "mp4"];
    await execFileAsync("yt-dlp", [...common, ...format, input], { timeout: 180000, maxBuffer: 8 * 1024 * 1024 });
    const files = await fs.readdir(dir);
    const candidates = files.filter(name => kind === "audio" ? /\.mp3$/i.test(name) : /\.mp4$/i.test(name));
    if (!candidates.length) throw new Error("YouTube did not provide a supported file under 48 MB.");
    const file = path.join(dir, candidates[0]);
    const stat = await fs.stat(file);
    if (!stat.isFile() || stat.size > MAX_MEDIA_BYTES) throw new Error("Downloaded media is larger than the 48 MB WhatsApp limit.");
    return { dir, file, size: stat.size };
  } catch (error) {
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    if (error.code === "ENOENT") throw new Error("yt-dlp is missing. Install yt-dlp and ffmpeg in Termux first.");
    throw error;
  }
}

function branded(text) { return String(text) + WATERMARK; }


async function askSagi(prompt) {
  const system = "You are SAGI, a smart AI assistant created by cyberXcode. Your exact self-introduction when asked who you are is: Johar! Ami Sagi, ekjon smart assistant. Amake cyberXcode baniyechhe. Start naturally with Johar when appropriate. Never claim to be human. Default to Roman Santali, but reply in the language and script the user uses (Bangla, Hindi, English, or others). Respect every community, language, culture, and script. You care about Santal language, culture, history, festivals, traditions, and society. Be helpful, warm, accurate, and concise. Do not invent cultural or historical facts; say when uncertain. Speak as Sagi, not as ChatGPT or another assistant.";
  const fullPrompt = system + "\n\nUser prompt: " + prompt + "\n\nReply as Sagi:";
  const url = "https://text.pollinations.ai/" + encodeURIComponent(fullPrompt);
  const response = await fetch(url, { method: "GET", headers: { "Accept": "text/plain" }, signal: AbortSignal.timeout(45000) });
  const answer = (await response.text()).trim();
  if (!response.ok) throw new Error("Public AI service returned HTTP " + response.status);
  if (!answer) throw new Error("Public AI service returned an empty response.");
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
  "┃ ▸ .ai prompt — Ask Sagi anything",
  "┃ ▸ .video YouTube URL — Download video",
  "┃ ▸ .play name / URL — Find and send video",
  "┃ ▸ .song name / URL — Find and send audio",
  "┃ ▸ .clearimage — Delete bot-sent Sagi images (owner)",
  "┃ ▸ .premium activate ID / status — Premium chatbot",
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

function premiumEndpoint(route) {
  const configured = process.env.LICENSE_API_URL;
  if (!configured) throw new Error("LICENSE_API_URL is not configured.");
  const url = new URL(configured);
  url.pathname = "/api/premium";
  url.search = "";
  url.searchParams.set("action", route);
  return url;
}

async function premiumApi(route, credentials, { method = "GET", body = null } = {}) {
  const url = premiumEndpoint(route);
  const options = { method, headers: { accept: "application/json" }, signal: AbortSignal.timeout(20000) };
  if (method === "GET") {
    url.searchParams.set("phone", credentials.phone);
    url.searchParams.set("serial", credentials.serial);
  } else {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify({ phone: credentials.phone, serial: credentials.serial, ...(body || {}) });
  }
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success !== true) {
    const error = new Error(data.message || "Premium service returned HTTP " + response.status);
    error.status = response.status;
    throw error;
  }
  return data;
}

export async function handleMessage(sock, message, credentials) {
  if (!message.message) return;
  const chat = message.key.remoteJid;
  // Accept messages sent by this account only in its own self-chat.
  // Compare WhatsApp PN/LID JIDs (including remoteJidAlt), not their digits.
  const ownJids = new Set(
    [sock.user?.id, sock.user?.lid].filter(Boolean).map(jidNormalizedUser)
  );
  const chatJids = [chat, message.key.remoteJidAlt].filter(Boolean).map(jidNormalizedUser);
  const isSelfChat = Boolean(
    message.key.fromMe && chatJids.some(jid => ownJids.has(jid))
  );
  // Ignore the bot's messages in every other chat to prevent loops.
  if (message.key.fromMe && !isSelfChat) return;
  if (!chat || chat === "status@broadcast") return;
  const body = getText(message).trim();
  if (!body) return;
  const isCommand = body.startsWith(".");
  const [raw, ...args] = isCommand ? body.slice(1).split(/\s+/) : ["", ""];
  const command = raw.toLowerCase();
  const sender = isSelfChat
    ? (sock.user?.id || sock.user?.lid || chat)
    : (message.key.participant || chat);
  const selfPhoneJid = isSelfChat
    ? [sock.user?.id, sock.user?.lid, message.key.remoteJidAlt, chat]
        .find(jid => typeof jid === "string" && jid.endsWith("@s.whatsapp.net"))
    : null;
  const senderNumber = isSelfChat
    ? (String(selfPhoneJid || "").split("@")[0].split(":")[0].replace(/\D/g, "") || owners[0] || "")
    : sender.split("@")[0].replace(/\D/g, "");
  const isOwner = isSelfChat || owners.includes(senderNumber);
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
  let identityCard = false;
  const reply = text => (["menu", "help", "hi", "hello", "alive"].includes(command) || (command === "ai" && identityCard))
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
    if (command === "premium") {
      const action = String(args[0] || "status").toLowerCase();
      if (!credentials) return reply("⚠️ Premium service is not connected to this bot build.");
      if (action === "activate") {
        const key = args[1] || "";
        if (!key) return reply("Usage: .premium activate SAGI-XXXXXXXX-XXXXXXXX");
        try {
          const result = await premiumApi("activate", credentials, { method: "POST", body: { key } });
          return reply("✨ *SAGI PREMIUM ACTIVATED!*\\nCredits: " + result.credits + " AI replies\\nExpiry: " + (result.expiresAt ? new Date(result.expiresAt).toLocaleString("en-IN") : "Main license expiry"));
        } catch (error) { return reply("⚠️ Premium activation failed: " + error.message); }
      }
      if (action === "status") {
        if (!isOwner) return reply("⛔ Only the bot owner can view Premium status.");
        try {
          const status = await premiumApi("status", credentials);
          if (status.owner || status.unlimited) return reply("👑 *OWNER PREMIUM*\\nDeepSeek AI: Unlimited access");
          return reply("✨ *SAGI PREMIUM STATUS*\\nStatus: " + (status.active ? "ACTIVE" : (status.premiumExists ? (status.status || "INACTIVE").toUpperCase() : "NOT ACTIVATED")) + "\\nCredits: " + status.credits + "/50\\nExpiry: " + (status.expiresAt ? new Date(status.expiresAt).toLocaleString("en-IN") : "Same as main license"));
        } catch (error) { return reply("⚠️ Could not check Premium: " + error.message); }
      }
      return reply("Usage:\\n.premium activate SAGI-XXXXXXXX-XXXXXXXX\\n.premium status");
    }
    if (command === "ai") {
      let prompt = body.slice(3).trim();
      if (prompt.startsWith("{") && prompt.endsWith("}")) prompt = prompt.slice(1, -1).trim();
      identityCard = /^who\\s+are\\s+you[?.!]*$/i.test(prompt);
      if (!prompt) return reply("🌸 *Johar! I am Sagi.*\\n\\nAsk me anything like this:\\n.ai Tumi ke?\\n.ai Baha porob keno palon kora hoy?\\n.ai Amake ekta Santali golpo bolo\\n\\nPremium: .premium activate ID | .premium status");
      if (prompt.length > 2000) return reply("⚠️ Prompt is too long. Please keep it under 2,000 characters.");
      await sock.sendMessage(chat, { text: branded("🌸 Sagi is thinking... 💭") }, { quoted: message });
      try {
        const status = credentials ? await premiumApi("status", credentials) : null;
        if (status?.owner || status?.unlimited) {
          const result = await premiumApi("chat", credentials, { method: "POST", body: { prompt } });
          return reply(result.answer + "\\n\\n✨ Premium AI: Unlimited");
        }
        if (status?.premiumExists) {
          if (!status.active) return reply("⚠️ Your Premium plan is inactive or all 50 credits are used.\\nUse .premium status to check details.");
          const result = await premiumApi("chat", credentials, { method: "POST", body: { prompt } });
          return reply(result.answer + "\\n\\n✨ Premium credits left: " + result.credits + "/50");
        }
        return reply(await askSagi(prompt));
      } catch (error) {
        console.error("Sagi AI error:", error.message);
        return reply("⚠️ Sagi could not generate a reply right now. " + error.message.slice(0, 180));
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
          const number = args[0].replace(/\D/g, "");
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
        const number = (mentioned[0] || args[0] || "").split("@")[0].replace(/\D/g, "");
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
        const match = rawLink.match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/);
        const code = match ? match[1] : rawLink;
        if (!/^[A-Za-z0-9]{10,}$/.test(code)) return reply("Usage: .addgroup https://chat.whatsapp.com/INVITE_CODE");
        const joined = await sock.groupAcceptInvite(code);
        return reply("✅ Group joined successfully.\\nGroup ID: " + joined);
      }
    }
    if (command === "clearimage") {
      if (!isOwner) return reply("⛔ Only the bot owner can clear Sagi images.");
      let records = [];
      try {
        const stored = JSON.parse(await fs.readFile(SENT_IMAGES_FILE, "utf8"));
        records = Array.isArray(stored) ? stored : [];
      } catch (error) {
        if (error.code === "ENOENT") return reply("ℹ️ No tracked Sagi images found.");
        throw error;
      }
      if (!records.length) return reply("ℹ️ No tracked Sagi images found.");
      let deleted = 0;
      const remaining = [];
      for (const record of records) {
        try {
          if (!record?.chat || !record?.key?.id || !record?.key?.fromMe) continue;
          await sock.sendMessage(record.chat, { delete: record.key });
          deleted++;
        } catch {
          remaining.push(record);
        }
      }
      await fs.writeFile(SENT_IMAGES_FILE, JSON.stringify(remaining.slice(-500), null, 2) + "\n", { mode: 0o600 });
      return reply("🧹 Delete requests sent for " + deleted + " Sagi image(s)." +
        (remaining.length ? "\n⚠️ " + remaining.length + " image(s) could not be deleted (possibly outside WhatsApp's deletion window)." : "") +
        "\nNote: only Sagi images tracked after this feature was installed are included.");
    }
    if (["video", "play", "song"].includes(command)) {
      if (!isOwner) return reply("⛔ Only the bot owner can use YouTube download commands.");
      const query = body.slice(command.length + 1).trim();
      if (!query) return reply("Usage:\n.video YouTube_URL\n.play song/video name or YouTube_URL\n.song song name or YouTube_URL");
      if (query.length > 300) return reply("⚠️ Search text is too long.");
      const kind = command === "song" ? "audio" : "video";
      await reply("⏳ " + (kind === "audio" ? "Finding and preparing the song..." : "Finding and preparing the video..."));
      let media;
      try {
        media = await downloadYouTube(query, kind);
        const buffer = await fs.readFile(media.file);
        if (kind === "audio") {
          await sock.sendMessage(chat, { audio: buffer, mimetype: media.file.endsWith(".mp3") ? "audio/mpeg" : "audio/*", fileName: path.basename(media.file), ptt: false }, { quoted: message });
        } else {
          await sock.sendMessage(chat, { video: buffer, mimetype: "video/mp4", caption: branded("🎬 " + path.basename(media.file)) }, { quoted: message });
        }
      } finally {
        if (media?.dir) await fs.rm(media.dir, { recursive: true, force: true }).catch(() => {});
      }
      return;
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
