const fs = require('fs');
const path = require('path');
const DB_PATH = path.join(__dirname, '..', '..', 'data', 'db.json');

function read() {
  try {
    if (!fs.existsSync(DB_PATH)) return {};
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch { return {}; }
}
function write(d) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(d, null, 2));
}
function get(key, def) { const d = read(); return d[key] === undefined ? def : d[key]; }
function set(key, val) { const d = read(); d[key] = val; write(d); }
function update(key, fn) { const d = read(); d[key] = fn(d[key]); write(d); }

// ✅ Ensure clean state
const current = read();
if (current.bot_mode === undefined) current.bot_mode = 'public';
if (current.custom_prefix === undefined) current.custom_prefix = '.';
write(current);

module.exports = { read, write, get, set, update };
