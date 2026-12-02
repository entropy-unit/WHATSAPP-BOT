import os from "node:os";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

export const execFileAsync = promisify(execFile);

export const startedAt = Date.now();
export const owners = (process.env.BOT_OWNER_NUMBERS || "").split(",").map(v => v.replace(/\D/g, "")).filter(Boolean);
export function getText(m) {
  const x = m.message || {};
  return x.conversation || x.extendedTextMessage?.text || x.imageMessage?.caption || x.videoMessage?.caption || "";
}
export function duration(ms) {
  const s = Math.floor(ms / 1000);
  return [Math.floor(s / 86400) + "d", Math.floor(s % 86400 / 3600) + "h", Math.floor(s % 3600 / 60) + "m", s % 60 + "s"].join(" ");
}
const WATERMARK = "\n\n╭━━━〔 📸 *CYBERXCODE* 〕━━━╮\n│ @cyberix.code\n│ https://instagram.com/cyberix.code\n╰━━━━━━━━━━━━━━━━━━━━━━╯";
const ASSET_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../assets");
const AUTOREPLY_FILE = path.resolve(process.cwd(), "data", "autoreplies.json");
const BOT_SETTINGS_FILE = path.resolve(process.cwd(), "data", "botsettings.json");
export const cooldowns = new Map();

const fileQueues = new Map();
async function withFileQueue(file, task) {
  const previous = fileQueues.get(file) || Promise.resolve();
  let release;
  const current = new Promise(resolve => { release = resolve; });
  fileQueues.set(file, current);
  await previous;
  try {
    return await task();
  } finally {
    release();
    if (fileQueues.get(file) === current) fileQueues.delete(file);
  }
}
async function writeJsonAtomic(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = file + "." + process.pid + "." + Date.now() + ".tmp";
  try {
    await fs.writeFile(temp, JSON.stringify(value, null, 2) + "\n", { mode: 0o600 });
    await fs.rename(temp, file);
  } finally {
    await fs.rm(temp, { force: true }).catch(() => {});
  }
}
export async function loadBotSettings() {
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
export async function saveBotSettings(settings) {
  return withFileQueue(BOT_SETTINGS_FILE, () => writeJsonAtomic(BOT_SETTINGS_FILE, settings));
}

export async function loadAutoReplies() {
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
export async function saveAutoReplies(data) {
  return withFileQueue(AUTOREPLY_FILE, () => writeJsonAtomic(AUTOREPLY_FILE, data));
}

export const SENT_IMAGES_FILE = path.resolve(process.cwd(), "data", "sagi-sent-images.json");
const MAX_MEDIA_BYTES = 48 * 1024 * 1024;

async function rememberSagiImage(sent) {
  if (!sent?.key?.id || !sent?.key?.remoteJid) return;
  try {
    await withFileQueue(SENT_IMAGES_FILE, async () => {
      let records = [];
      try { records = JSON.parse(await fs.readFile(SENT_IMAGES_FILE, "utf8")); } catch (error) {
        if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
      }
      if (!Array.isArray(records)) records = [];
      records.push({ chat: sent.key.remoteJid, key: sent.key, at: Date.now() });
      await writeJsonAtomic(SENT_IMAGES_FILE, records.slice(-500));
    });
  } catch (error) {
    console.error("Could not track sent Sagi image:", error.message);
  }
}

export async function sendSagiCard(sock, chat, text, quoted) {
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

export async function downloadYouTube(query, kind) {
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

export function branded(text) { return String(text) + WATERMARK; }
