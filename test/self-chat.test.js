import test from "node:test";
import assert from "node:assert/strict";
import { isOwnSelfChatMessage, getSelfChatPhoneNumber } from "../src/self-chat.js";

const pn = "919876543210@s.whatsapp.net";
const lid = "123456789012345@lid";

test("matches own PN self-chat", () => {
  assert.equal(isOwnSelfChatMessage({ key: { fromMe: true, remoteJid: pn } }, [pn]), true);
});

test("matches own LID self-chat", () => {
  assert.equal(isOwnSelfChatMessage({ key: { fromMe: true, remoteJid: lid } }, [lid]), true);
});

test("matches LID chat through alternate own PN", () => {
  const message = { key: { fromMe: true, remoteJid: lid, remoteJidAlt: pn } };
  assert.equal(isOwnSelfChatMessage(message, [pn, lid]), true);
  assert.equal(getSelfChatPhoneNumber(message, [pn, lid]), "919876543210");
});

test("normalizes device-qualified JIDs", () => {
  assert.equal(isOwnSelfChatMessage({ key: { fromMe: true, remoteJid: "919876543210:4@s.whatsapp.net" } }, [pn]), true);
});

test("rejects bot messages sent to another person", () => {
  assert.equal(isOwnSelfChatMessage({ key: { fromMe: true, remoteJid: "918888888888@s.whatsapp.net" } }, [pn, lid]), false);
});

test("does not classify incoming messages as self-chat", () => {
  assert.equal(isOwnSelfChatMessage({ key: { fromMe: false, remoteJid: pn } }, [pn]), false);
});
