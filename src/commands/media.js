import fs from "node:fs/promises";
import path from "node:path";
import { downloadYouTube, branded } from "./shared.js";

export async function handleMedia(ctx) {
  const { command, isOwner, body, chat, reply, sock, message } = ctx;
  if (!["video", "play", "song"].includes(command)) return false;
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
      return true;
    }
    return true;
  }
  return false;
}
