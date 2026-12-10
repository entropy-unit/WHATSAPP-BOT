// =====================================================
//  SAGI — Command Loader (circular-dep safe)
// =====================================================
const fs   = require('fs');
const path = require('path');

const COMMANDS_DIR = path.join(__dirname, '..', 'commands');
const commands   = new Map();
const aliases    = new Map();
const categories = new Map();

function loadCommands() {
  commands.clear(); aliases.clear(); categories.clear();

  let dirs = [];
  try {
    dirs = fs.readdirSync(COMMANDS_DIR).filter((d) => {
      try { return fs.statSync(path.join(COMMANDS_DIR, d)).isDirectory(); }
      catch { return false; }
    });
  } catch (e) {
    console.error('[loader] Cannot read commands dir:', e.message);
    return { commands, aliases, categories };
  }

  for (const dir of dirs) {
    let files = [];
    try {
      files = fs.readdirSync(path.join(COMMANDS_DIR, dir)).filter((f) => f.endsWith('.js'));
    } catch { continue; }

    for (const file of files) {
      try {
        const cmdPath = path.join(COMMANDS_DIR, dir, file);
        delete require.cache[require.resolve(cmdPath)];
        const cmd = require(cmdPath);
        if (!cmd || !cmd.name || typeof cmd.execute !== 'function') {
          console.warn(`[loader] Skipped ${dir}/${file}`);
          continue;
        }
        cmd.category = cmd.category || dir;
        cmd.file = file;
        commands.set(cmd.name, cmd);
        if (Array.isArray(cmd.aliases)) {
          for (const a of cmd.aliases) aliases.set(a, cmd.name);
        }
        if (!categories.has(cmd.category)) categories.set(cmd.category, []);
        categories.get(cmd.category).push(cmd);
      } catch (e) {
        console.error(`[loader] Failed ${dir}/${file}:`, e.message);
      }
    }
  }
  return { commands, aliases, categories };
}

function getCommand(name) {
  if (commands.has(name)) return commands.get(name);
  if (aliases.has(name)) return commands.get(aliases.get(name));
  return null;
}

// ⚠️ Export FIRST, then load — this fixes circular dep
module.exports = { loadCommands, getCommand, commands, aliases, categories };
loadCommands();
