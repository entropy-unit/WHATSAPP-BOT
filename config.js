'use strict';

const config = {
  prefix: process.env.BOT_PREFIX || process.env.CMD_PREFIX || '.',
  ownerNumbers: (process.env.BOT_OWNER_NUMBERS || '').split(',').map((value) => value.trim()).filter(Boolean),
  timezone: process.env.TIME_ZONE || 'Asia/Kolkata',
  logLevel: process.env.LOG_LEVEL || 'info'
};

module.exports = { config };
