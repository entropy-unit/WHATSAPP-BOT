// =====================================================
//  SAGI — THE ADVANCE WHATSAPP BOT
//  Premium Build by cyberXcode (@cyberix.code)
// =====================================================
require('dotenv').config({ override: true });

const axios          = require('axios');
const chalk          = require('chalk');
const ora            = require('ora');
const figlet         = require('figlet');
const boxen          = require('boxen');
const gradient       = require('gradient-string');
const chalkAnimation = require('chalk-animation');
const readline       = require('readline');
const os             = require('os');
const crypto         = require('crypto');

const BOT_NAME    = 'SAGI';
const BOT_TAGLINE = 'the advance whatsapp bot';
const AUTHOR      = 'cyberXcode';
const INSTAGRAM   = 'cyberix.code';
const VERSION     = '1.0.0';
const API_BASE    = 'https://sagi-whatsapp-bot.vercel.app';
const LICENSE_URL = process.env.SAGI_LICENSE_API || `${API_BASE}/api/launcher-authorize`;

const RGB_PALETTES = [
  ['#ff00cc', '#3333ff', '#00ffff', '#ff00cc'],
  ['#ff0000', '#ffff00', '#00ff00', '#0000ff'],
  ['#ff7f00', '#ffff00', '#00ff7f', '#007fff'],
  ['#ff1493', '#7fff00', '#00bfff', '#ff4500'],
  ['#9400d3', '#00fa9a', '#ffd700', '#ff69b4'],
];

const ANIMATIONS = ['rainbow', 'pulse', 'glitch', 'karaoke', 'neon'];
const EMOJIS     = ['🚀⚡🔥', '💎✨🌟', '🧠⚙️💫', '👾🎯⚡', '🌈🛰️💥'];
const TAGLINES   = [
  'THE ADVANCE WHATSAPP BOT',
  'POWERED BY CYBERXCODE',
  'PREMIUM · SECURE · BLAZING FAST',
  'NEXT-GEN WHATSAPP AUTOMATION',
  'BUILT FOR THE BOLD',
];

const pick  = (a) => a[Math.floor(Math.random() * a.length)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getDeviceId() {
  const cpu = (os.cpus()[0] && os.cpus()[0].model) || 'cpu';
  const raw = os.hostname() + '|' + os.platform() + '|' + os.arch() + '|' + cpu;
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 32);
}

function normalizePhone(input) {
  const digits = String(input || '').replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

function isValidSerial(input) {
  const s = String(input || '').trim();
  if (!/^[A-Za-z0-9._:-]{4,80}$/.test(s)) return null;
  return s;
}

function maskPhone(p) {
  if (p.length < 6) return '****';
  return p.slice(0, 3) + '****' + p.slice(-3);
}

function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (ans) => { rl.close(); resolve(ans.trim()); });
  });
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl._writeToOutput = function _writeToOutput(stringToWrite) {
      if (rl.stdoutMuted) {
        if (stringToWrite === '\r\n' || stringToWrite === '\n' || stringToWrite === '\r') {
          rl.output.write(stringToWrite);
        } else {
          rl.output.clearLine();
          rl.output.cursorTo(0);
          rl.output.write(question + Array(rl.line.length + 1).join('*'));
        }
      } else {
        rl.output.write(stringToWrite);
      }
    };
    rl.question(question, (ans) => { rl.close(); resolve(ans.trim()); });
    rl.stdoutMuted = true;
  });
}

async function showBanner() {
  console.clear();
  const palette = pick(RGB_PALETTES);
  const sagiBig = figlet.textSync('SAGI', { font: 'Big' });
  console.log(gradient(palette).multiline(sagiBig));

  console.log(
    chalk.gray('  ─────────────────────────────────────\n') +
    chalk.white.bold('    ' + BOT_TAGLINE.toUpperCase() + '\n') +
    chalk.gray('  ─────────────────────────────────────\n')
  );

  const animName = pick(ANIMATIONS);
  const emoji    = pick(EMOJIS);
  const tagline  = pick(TAGLINES);

  let anim = null;
  try {
    anim = chalkAnimation[animName]('   ' + emoji + '  ' + tagline + '  ' + emoji + '\n');
    await sleep(1600);
    if (anim && typeof anim.stop === 'function') anim.stop();
  } catch (e) {
    console.log(chalk.cyanBright('   ' + emoji + '  ' + tagline + '  ' + emoji));
  }
  console.log();

  const watermark =
    chalk.bold.cyanBright('💎 PREMIUM BOT  ·  OFFICIAL BUILD\n') +
    chalk.gray('──────────────────────────────────\n') +
    chalk.white('Author     : ') + chalk.greenBright.bold(AUTHOR) + '\n' +
    chalk.white('Instagram  : ') + chalk.magentaBright('@' + INSTAGRAM) + '\n' +
    chalk.white('Version    : ') + chalk.yellowBright(VERSION) + '\n' +
    chalk.white('Build      : ') + chalk.gray(new Date().toISOString().slice(0, 10));

  console.log(boxen(watermark, {
    padding: 1, margin: { top: 0, bottom: 1, left: 2, right: 2 },
    borderStyle: 'round', borderColor: 'cyan',
    title: '🛡️  VERIFIED BUILD', titleAlignment: 'center',
  }));
}

function shutdown(reason) {
  console.log(boxen(
    chalk.red.bold('⛔  BOT TERMINATED\n\n') +
    chalk.white('Reason: ') + chalk.yellowBright(reason || 'Unknown') + '\n\n' +
    chalk.gray('Get access at:\n') +
    chalk.cyanBright.underline(API_BASE) + '\n' +
    chalk.gray('Support: ') + chalk.magentaBright('@' + INSTAGRAM),
    { padding: 1, margin: { top: 1, left: 2, right: 2 },
      borderStyle: 'round', borderColor: 'red',
      title: '⚠️  SYSTEM HALTED', titleAlignment: 'center' }
  ));
  process.exit(1);
}


async function verifyAccess() {
  const deviceId = getDeviceId();

  console.log(boxen(
    chalk.cyanBright.bold('🔐  SECURE ACCESS REQUIRED\n\n') +
    chalk.white('  Enter your ') + chalk.yellowBright('Phone Number') + ' and ' +
                chalk.yellowBright('Serial Number') + '.\n' +
    chalk.gray('  The server will verify your access.'),
    { padding: 1, margin: { left: 2, right: 2 }, borderStyle: 'round', borderColor: 'yellow' }
  ));
  console.log();

  const phoneInput  = await ask(chalk.yellowBright('  📞 Phone number (e.g., 8801xxxxxxxxx): '));
  if (phoneInput) {
    process.stdout.write(chalk.cyan('  📞 Dialing +'));
    for (let i = 0; i < phoneInput.length; i++) {
      process.stdout.write(chalk.greenBright.bold(phoneInput[i]));
      await new Promise(r => setTimeout(r, 50));
    }
    process.stdout.write(chalk.cyan(' ...\n'));
    await new Promise(r => setTimeout(r, 600));
  }

  const serialInput = await askHidden(chalk.yellowBright('  🔑 Serial number: '));
  const phone  = normalizePhone(phoneInput);
  const serial = isValidSerial(serialInput);

  if (!phone)  return shutdown('Invalid phone number format');
  if (!serial) return shutdown('Invalid serial format');

  for (let attempt = 1; attempt <= 10; attempt++) {
    const spinner = ora({ text: chalk.cyan(`🌐 Verifying... (Attempt ${attempt}/10)`), spinner: 'dots12' }).start();
    try {
      const { data } = await axios.post(LICENSE_URL, {
        phone, serial, deviceId
      }, {
        timeout: 15000,
        validateStatus: () => true,
        headers: { accept: 'application/json', 'content-type': 'application/json' }
      });

      if (data && data.success === true && typeof data.token === 'string' && data.token.split('.').length === 3) {
        spinner.succeed(chalk.greenBright('✔ Credentials verified and launcher authorized'));
        const plan = data.user?.owner ? 'Owner' : (data.user?.plan || 'Standard');
        const expires = data.expiresAt ? new Date(data.expiresAt).toLocaleString() : 'Lifetime';
        const info =
          chalk.greenBright.bold('✓ ACCESS GRANTED\n') +
          chalk.gray('─────────────────────────────\n') +
          chalk.white('Plan    : ') + chalk.yellowBright(plan) + '\n' +
          chalk.white('Expires : ') + chalk.cyanBright(expires) + '\n' +
          chalk.white('Token   : ') + chalk.greenBright('Signed · short-lived') + '\n';
        console.log(boxen(info, { padding: 1, margin: { left: 2, right: 2 }, borderStyle: 'double', borderColor: 'green', title: '🔓 LICENSE STATUS', titleAlignment: 'center' }));
        return { phone, serial, deviceId, token: data.token, owner: Boolean(data.user?.owner), plan: data.user?.plan || plan };
      } else {
        const message = data?.message || 'Authorization failed';
        spinner.fail(chalk.red(`✖ Access denied: ${message}`));
        if (data && Number(data.status || 0) >= 400 && Number(data.status || 0) < 500 && Number(data.status || 0) !== 429) {
          return shutdown(message);
        }
      }
    } catch (err) {
      spinner.fail(chalk.red(`✖ Server error: ${err.message}`));
    }
    
    if (attempt < 10) {
      console.log(chalk.yellow(`⏳ Retrying in 3 seconds...`));
      await sleep(3000);
    } else {
      return shutdown('Failed to verify after 10 attempts. Server might be down.');
    }
  }
}

async function runBootSteps() {
  console.log(chalk.gray('\n  Starting system...\n'));
  const steps = ['Initializing core', 'Loading commands', 'Mounting plugins', 'Preparing sockets'];
  for (const step of steps) {
    const s = ora({ text: chalk.gray(step + '...'), spinner: 'dots' }).start();
    await sleep(300 + Math.random() * 400);
    s.succeed(chalk.greenBright(step + '  ✓'));
  }
  console.log();
}

async function chooseAuthMethod() {
  console.log(boxen(
    chalk.cyanBright.bold('📱  CONNECT YOUR WHATSAPP\n\n') +
    chalk.white('  [') + chalk.yellowBright('1') + chalk.white(']  QR Code') + '\n' +
    chalk.white('  [') + chalk.yellowBright('2') + chalk.white(']  Pairing Code'),
    { padding: 1, margin: { left: 2, right: 2 }, borderStyle: 'round', borderColor: 'cyan' }
  ));
  const ans = await ask(chalk.yellowBright('  ➤ Choose [1/2]: '));
  return ans === '2' ? 'pairing' : 'qr';
}

async function main() {
  try {
    await showBanner();
    const auth = await verifyAccess();
    await runBootSteps();
    const method = await chooseAuthMethod();

    const startConnection = require('./core/connection');
    await startConnection(method, auth);
  } catch (err) {
    console.error(chalk.red('\n✖ Launcher crashed:'), err.message);
    process.exit(1);
  }
}

module.exports = main;
if (require.main === module) main();
