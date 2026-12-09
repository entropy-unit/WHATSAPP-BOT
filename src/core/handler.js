import { config } from "../../config.js";
import { premiumRequest } from "../services/premium-api.js";

const recent = new Map();
const PREFIX = config.prefix || ".";

function getText(message) {
  const content = message?.message || {};
  return content.conversation ||
    content.extendedTextMessage?.text ||
    content.imageMessage?.caption ||
    content.videoMessage?.caption ||
    content.documentMessage?.caption ||
    content.buttonsResponseMessage?.selectedButtonId ||
    content.listResponseMessage?.singleSelectReply?.selectedRowId ||
    "";
}

function phoneFromJid(jid) {
  if (typeof jid !== "string") return "";
  const [left, server] = jid.split("@");
  if (!left || !server) return "";
  if (server !== "s.whatsapp.net" && server !== "c.us") return "";
  const digits = left.split(":")[0].replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 ? digits : "";
}

function getSender(message) {
  const key = message?.key || {};
  for (const jid of [key.participantAlt, key.remoteJidAlt, key.participant, key.remoteJid]) {
    const phone = phoneFromJid(jid);
    if (phone) return phone;
  }
  return "";
}

async function reply(sock, jid, quoted, text) {
  return sock.sendMessage(jid, { text: String(text).slice(0, 6000) }, { quoted });
}

export async function handleMessage(sock, message) {
  if (!message?.message || message.key?.remoteJid === "status@broadcast") return;
  const jid = message.key?.remoteJid;
  if (!jid || (jid.endsWith("@g.us") && !message.key?.participant)) return;

  const raw = getText(message).trim();
  if (!raw.startsWith(PREFIX)) return;

  const sender = getSender(message);
  if (!sender) {
    await reply(sock, jid, message, "I could not verify the sender's WhatsApp number. Please send this command in a private chat.");
    return;
  }

  const now = Date.now();
  const last = recent.get(sender) || 0;
  if (now - last < 1800) return;
  recent.set(sender, now);
  if (recent.size > 1000) {
    for (const [phone, time] of recent) if (now - time > 60_000) recent.delete(phone);
  }

  const commandLine = raw.slice(PREFIX.length).trim();
  const space = commandLine.indexOf(" ");
  const command = (space < 0 ? commandLine : commandLine.slice(0, space)).toLowerCase();
  const argument = space < 0 ? "" : commandLine.slice(space + 1).trim();

  if (command === "help" || command === "menu") {
    return reply(sock, jid, message,
      "🌿 SAGA-SAGI Commands\n\n" +
      PREFIX + "ai <your question> — AI chat\n" +
      PREFIX + "imagine <image prompt> — Premium image generation\n" +
      PREFIX + "premium — Premium status\n" +
      PREFIX + "help — Show this menu");
  }

  if (command === "premium") {
    try {
      const status = await premiumRequest("status", sender);
      const label = status.owner ? "Owner — Unlimited" :
        status.active ? "Premium Active" : "No active Premium";
      return reply(sock, jid, message,
        "🌟 Premium Status: " + label +
        (status.credits == null ? "" : "\nCredits: " + status.credits) +
        (status.expiresAt ? "\nExpires: " + new Date(status.expiresAt).toLocaleString() : ""));
    } catch (error) {
      return reply(sock, jid, message, "Premium status error: " + error.message);
    }
  }

  if (command === "ai") {
    if (!argument) return reply(sock, jid, message, "Usage: " + PREFIX + "ai <your question>");
    try {
      await sock.sendPresenceUpdate("composing", jid);
      const result = await premiumRequest("chat", sender, argument);
      return reply(sock, jid, message,
        result.answer + (result.credits == null ? "" : "\n\n✨ Credits left: " + result.credits));
    } catch (error) {
      return reply(sock, jid, message, "Sagi AI: " + error.message);
    } finally {
      await sock.sendPresenceUpdate("paused", jid).catch(() => {});
    }
  }

  if (["imagine", "img", "image"].includes(command)) {
    if (!argument) return reply(sock, jid, message, "Usage: " + PREFIX + "imagine <describe your image>");
    try {
      await sock.sendPresenceUpdate("composing", jid);
      await reply(sock, jid, message, "🎨 Sagi is creating your image. Please wait...");
      const result = await premiumRequest("image", sender, argument);
      const image = result.image?.base64;
      if (!image) throw new Error("Image data was missing from the server response");
      const buffer = Buffer.from(image, "base64");
      await sock.sendMessage(jid, {
        image: buffer,
        mimetype: result.image.mimeType || "image/png",
        caption: "🌿 Created by SAGA-SAGI AI" +
          (result.credits == null ? "" : "\n✨ Credits left: " + result.credits)
      }, { quoted: message });
    } catch (error) {
      return reply(sock, jid, message, "Image generation failed: " + error.message);
    } finally {
      await sock.sendPresenceUpdate("paused", jid).catch(() => {});
    }
  }
}
