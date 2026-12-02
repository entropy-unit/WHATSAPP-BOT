import { loadAutoReplies, saveAutoReplies } from "./shared.js";

export async function handleAutoReply(ctx) {
  const { isCommand, command, args, body, reply, isOwner } = ctx;
  if (isCommand && !["autoreply", "setreply", "delreply", "listreply"].includes(command)) return false;
    if (!isCommand) {
      const settings = await loadAutoReplies();
      if (!settings.enabled) return;
      const matched = settings.replies.find(item => item.trigger.trim().toLocaleLowerCase() === body.toLocaleLowerCase());
      if (matched) return reply(matched.response);
      return true;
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
  return false;
}
