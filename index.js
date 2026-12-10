require('dotenv').config({ override: true });
const launcher = require('./src/launcher');

process.on('uncaughtException', (e) => console.error('[uncaught]', e.message));
process.on('unhandledRejection', (e) => console.error('[unhandled]', e?.message || e));

launcher().catch((e) => {
  console.error('Fatal:', e.message);
  process.exit(1);
});
