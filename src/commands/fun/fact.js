const facts = [
  'Honey never spoils. Archaeologists have eaten 3,000-year-old honey.',
  'Octopuses have three hearts.',
  'Bananas are berries, but strawberries are not.',
  'A day on Venus is longer than a year on Venus.',
  'Sharks are older than trees.',
  'The Eiffel Tower can be 15 cm taller in summer.',
];
module.exports = {
  name: 'fact',
  aliases: ['facts'],
  category: 'fun',
  description: 'Random fun fact',
  async execute(sock, msg) {
    const f = facts[Math.floor(Math.random() * facts.length)];
    await sock.sendMessage(msg.key.remoteJid, { text: `🧠 *Did you know?*\n\n${f}` }, { quoted: msg });
  },
};
