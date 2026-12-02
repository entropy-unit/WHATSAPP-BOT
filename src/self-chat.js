import { jidNormalizedUser } from "@whiskeysockets/baileys";

function normalizeJid(value) {
  return typeof value === "string" && value ? jidNormalizedUser(value) : "";
}

export function isOwnSelfChatMessage(message, ownJids = []) {
  if (message?.key?.fromMe !== true) return false;
  const own = new Set(ownJids.map(normalizeJid).filter(Boolean));
  if (!own.size) return false;
  return [message.key.remoteJid, message.key.remoteJidAlt]
    .map(normalizeJid)
    .some(jid => jid && own.has(jid));
}

export function getSelfChatPhoneNumber(message, ownJids = [], fallbackNumbers = []) {
  const own = new Set(ownJids.map(normalizeJid).filter(Boolean));
  const phoneJid = [message?.key?.remoteJid, message?.key?.remoteJidAlt, ...ownJids]
    .find(jid => {
      const normalized = normalizeJid(jid);
      return normalized.endsWith("@s.whatsapp.net") && own.has(normalized);
    });
  const number = phoneJid ? normalizeJid(phoneJid).split("@")[0] : "";
  return number.replace(/\D/g, "") || fallbackNumbers[0] || "";
}
