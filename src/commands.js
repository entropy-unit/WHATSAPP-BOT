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
  "┃ 📦 *Working commands* : 22",
  "┗━━━━━━━━━━━━━━━━━━━━┛",
  "",
  "╭───「 👑 *OWNER / UPDATE* 」───⬣",
  "┃ ▸ .update — Update bot from GitHub",
  "┃ ▸ .owner — Owner details",
  "╰──────────────────────⬣",
  "",
  "╭───「 🌸 *SAGI / BASIC* 」───⬣",
  "┃ ▸ .hi / .hello — Johar greeting",
  "┃ ▸ .menu / .help — Show this menu",
  "┃ ▸ .alive — Online status",
  "┃ ▸ .about — About SAGA-SAGI",
  "┃ ▸ .support — Support details",
  "╰──────────────────────⬣",
  "",
  "╭───「 ⚙️ *UTILITY* 」───⬣",
  "┃ ▸ .ping — Response test",
  "┃ ▸ .time — Current time",
  "┃ ▸ .date — Current date",
  "┃ ▸ .status / .uptime — Runtime details",
  "╰──────────────────────⬣",
  "",
  "╭───「 🛡️ *GROUP ADMIN* 」───⬣",
  "┃ ▸ .groupinfo — Group information",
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
  if (!body.startsWith(".")) return;
  const [raw, ...args] = body.slice(1).split(/\s+/);
  const command = raw.toLowerCase();
  const sender = message.key.participant || chat;
  const senderNumber = sender.split("@")[0].replace(/\D/g, "");
  const isOwner = owners.includes(senderNumber);
  const isGroup = chat.endsWith("@g.us");
  const reply = text => ["menu", "help", "hi", "hello", "alive"].includes(command)
    ? sendSagiCard(sock, chat, text, message)
    : sock.sendMessage(chat, { text: branded(text) }, { quoted: message });

  try {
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
        return reply("🔄 *GITHUB UPDATE RESULT*\\n" + result.slice(0, 2500) + "\\n\\nIf files changed, stop the bot with Ctrl+C and run npm start again.");
      } catch (error) {
        const detail = (error.stderr || error.message || "Unknown update error").toString().trim();
        return reply("⚠️ *UPDATE FAILED*\\n" + detail.slice(0, 1500) + "\\n\\nCheck that this folder is a Git clone with the origin remote configured, then run git pull manually.");
      }
    }
    if (command === "ping") return reply("Pong! 🟢 SAGA-SAGI is responding.");
    if (command === "time") return reply("🕒 " + new Date().toLocaleTimeString("en-IN", { timeZone: process.env.TIME_ZONE || "Asia/Kolkata" }));
    if (command === "date") return reply("📅 " + new Date().toLocaleDateString("en-IN", { timeZone: process.env.TIME_ZONE || "Asia/Kolkata", dateStyle: "full" }));
    if (command === "about") return reply("*SAGA-SAGI AI*\nCommunity-focused WhatsApp assistant by cyberXcode.\nVersion 0.2.0");
    if (command === "owner") return reply("👨‍💻 Owner: cyberXcode\nInstagram: https://instagram.com/cyberix.code\nTelegram: https://t.me/cyberixcode");
    if (command === "support") return reply("📩 Support\nTelegram: https://t.me/cyberixcode\nEmail: cyberix.code@gmail.com");
    if (["status", "uptime"].includes(command)) return reply("🟢 *BOT STATUS*\nUptime: " + duration(Date.now() - startedAt) + "\nPlatform: " + os.platform() + "\nNode: " + process.version + "\nMemory: " + Math.round(process.memoryUsage().rss / 1048576) + " MB");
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
