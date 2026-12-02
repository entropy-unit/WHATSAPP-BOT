import test from "node:test";
import assert from "node:assert/strict";
import { isOwnSelfChatMessage, getSelfChatPhoneNumber } from "../src/self-chat.js";

const ownPn = "919876543210@s.whatsapp.net";
const ownLid = "123456789012345@lid";

function message({ fromMe = true, remoteJid, remoteJidAlt } = {}) {
  return { key: { fromMe, remoteJid, remoteJidAlt } };
}

test("matches the account's own PN self-chat", () => {
  assert.equal(isOwnSelfChatMessage(message({ remoteJid: ownPn }), [ownPn]), true);
});

test("matches the account's own LID self-chat", () => {
  assert.equal(isOwnSelfChatMessage(message({ remoteJid: ownLid }), [ownLid]), true);
});

test("matches own PN through remoteJidAlt when remoteJid is LID", () => {
  assert.equal(isOwnSelfChatMessage(message({ remoteJid: ownLid, remoteJidAlt: ownPn }), [ownPn]), true);
});

test("does not treat incoming messages as self-chat", () => {
  assert.equal(isOwnSelfChatMessage(message({ fromMe: false, remoteJid: ownPn }), [ownPn]), false);
});

test("does not match outgoing messages to another person", () => {
  assert.equal(isOwnSelfChatMessage(message({ remoteJid: "919111111111@s.whatsapp.net" }), [ownPn, ownLid]), false);
});

test("does not infer a phone number from an LID", () => {
  assert.equal(getSelfChatPhoneNumber([ownLid]), "");
  assert.equal(getSelfChatPhoneNumber([ownLid, ownPn]), "919876543210");
});
