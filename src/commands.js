import os from "node:os";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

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
  "🌀 *SAGA-SAGI AI — COMMAND MENU*",
  "",
  "*BASIC*",
  ".hi / .hello — Greeting",
  ".menu / .help — Commands",
  ".alive — Check Sagi status",
  ".ping — Response test",
  ".time — Current time",
  ".date — Current date",
  ".about — About bot",
  ".owner — Owner contact",
  ".status / .uptime — Runtime status",
  ".support — Support",
  "",
  "*GROUP ADMIN*",
  ".kick @user — Remove member",
  ".add 91xxxxxxxxxx — Add member",
  ".promote @user — Promote admin",
  ".demote @user — Demote admin",
  ".tagall — Mention group members",
  ".groupinfo — Group information",
  ".open / .close — Group message permissions"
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
