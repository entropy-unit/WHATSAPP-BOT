import os from "node:os";
import { startedAt, duration } from "./shared.js";

export async function handleUtility(ctx) {
  const { command, reply, chat, senderNumber, args, body } = ctx;
  if (!["ping", "time", "date", "about", "owner", "support", "status", "uptime", "jid", "coin", "roll", "choose"].includes(command)) return false;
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
    return true;
}
