import test from "node:test";
import assert from "node:assert/strict";
import { handleUtility } from "../src/commands/utility.js";
import { handleMedia } from "../src/commands/media.js";
import { handleAutoReply } from "../src/commands/auto-reply.js";

function context(overrides = {}) {
  const sent = [];
  return {
    command: "",
    isCommand: true,
    isOwner: false,
    args: [],
    body: "",
    chat: "test@s.whatsapp.net",
    senderNumber: "919000000000",
    reply: async value => { sent.push(value); return value; },
    sock: { sendMessage: async () => ({ key: { id: "test" } }) },
    message: { key: { remoteJid: "test@s.whatsapp.net" } },
    sent,
    ...overrides
  };
}

test("utility handler responds to ping", async () => {
  const ctx = context({ command: "ping" });
  assert.equal(await handleUtility(ctx), "Pong! 🟢 SAGA-SAGI is responding.");
});

test("utility handler ignores unrelated commands", async () => {
  const ctx = context({ command: "unknown" });
  assert.equal(await handleUtility(ctx), false);
});

test("media handler blocks non-owner download requests", async () => {
  const ctx = context({ command: "video", body: ".video https://youtu.be/example" });
  assert.equal(await handleMedia(ctx), true);
  assert.match(ctx.sent[0], /Only the bot owner/);
});

test("media handler shows usage when owner omits query", async () => {
  const ctx = context({ command: "song", isOwner: true, body: ".song" });
  assert.equal(await handleMedia(ctx), true);
  assert.match(ctx.sent[0], /Usage:/);
});

test("auto-reply management remains owner-only", async () => {
  const ctx = context({ command: "autoreply", args: ["on"] });
  assert.match(await handleAutoReply(ctx), /Only the bot owner/);
});
