'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const commandsRoot = path.join(__dirname, '..', 'src', 'commands');
const { loadCommands, commands, aliases } = require('../src/core/loader');

test('every command module loads and every alias points to a command', () => {
  loadCommands();

  let expectedModules = 0;
  const names = new Map();
  const duplicates = [];
  for (const category of fs.readdirSync(commandsRoot, { withFileTypes: true })) {
    if (!category.isDirectory()) continue;
    for (const file of fs.readdirSync(path.join(commandsRoot, category.name))) {
      if (file.endsWith('.js')) {
        expectedModules += 1;
        const commandPath = path.join(commandsRoot, category.name, file);
        const command = require(commandPath);
        if (command && command.name) {
          if (names.has(command.name)) duplicates.push(command.name + ': ' + names.get(command.name) + ' and ' + commandPath);
          else names.set(command.name, commandPath);
        }
      }
    }
  }

  assert.equal(
    commands.size,
    expectedModules,
    'Every command file must load successfully. Duplicates: ' + duplicates.join('; ')
  );

  for (const [alias, commandName] of aliases.entries()) {
    assert.ok(commands.has(commandName), 'Alias "' + alias + '" points to a missing command.');
  }
});
