import { jidNormalizedUser } from "@whiskeysockets/baileys";

function normalizeJid(value) {
  if (typeof value !== "string" || !value) return "";
  try { return jidNormalizedUser(value); } catch { return ""; }
}

export function isOwnSelfChatMessage(message, ownJids = []) {
  if (message?.key?.fromMe !== true) return false;
  const own = new Set(ownJids.map(normalizeJid).filter(Boolean));
  if (!own.size) return false;
  const chatJids = [message.key?.remoteJid, message.key?.remoteJidAlt]
    .map(normalizeJid).filter(Boolean);
  return chatJids.some(jid => own.has(jid));
}

export function getSelfChatPhoneNumber(jids = []) {
  for (const jid of jids) {
    if (typeof jid !== "string" || !jid.endsWith("@s.whatsapp.net")) continue;
    const number = jid.split("@")[0].split(":")[0].replace(/\D/g, "");
    if (number) return number;
  }
  return "";
}
