import fs from "node:fs/promises";
import path from "node:path";
import { execFileAsync, startedAt, owners, getText, duration, loadBotSettings, saveBotSettings, loadAutoReplies, saveAutoReplies, SENT_IMAGES_FILE, sendSagiCard, downloadYouTube, branded } from "./commands/shared.js";
import { askSagi } from "./commands/ai.js";
import { menu } from "./commands/menu.js";
import { premiumApi } from "./commands/premium.js";
import { isOwnSelfChatMessage, getSelfChatPhoneNumber } from "./self-chat.js";

export async function handleMessage(sock, message, credentials, verifiedSelfChat = false) {
  if (!message.message) return;
  const chat = message.key.remoteJid;
  const isSelfChat = Boolean(verifiedSelfChat || isOwnSelfChatMessage(message, [sock.user?.id, sock.user?.lid]));
  // Never process the account's outgoing messages in other chats.
  if (message.key.fromMe && !isSelfChat) return;
  if (!chat || chat === "status@broadcast") return;
  const body = getText(message).trim();
  if (!body) return;
  const isCommand = body.startsWith(".");
  const [raw, ...args] = isCommand ? body.slice(1).split(/\s+/) : ["", ""];
  const command = raw.toLowerCase();
  const sender = isSelfChat ? (sock.user?.id || sock.user?.lid || chat) : (message.key.participant || chat);
  const senderNumber = isSelfChat
    ? getSelfChatPhoneNumber([sock.user?.id, sock.user?.lid, message.key.remoteJidAlt, chat])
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
