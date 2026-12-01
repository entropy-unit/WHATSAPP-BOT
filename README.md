# 🌀 SAGA-SAGI AI — WhatsApp Bot

![SAGA-SAGI banner](assets/banner.svg)

A license-protected WhatsApp automation bot by **cyberXcode**.

## 🔐 License-first security
- Requires registered phone number + serial before WhatsApp startup.
- Invalid, expired, revoked, or unreachable verification blocks startup.
- Rechecks license periodically and before reconnecting.
- WhatsApp socket is not created until the first successful verification.

**Source protection:** This repository is public, so committed client code is visible. Obfuscation/encryption cannot guarantee secrecy. Never commit private keys, API secrets, owner credentials, or proprietary server logic. Keep license decisions and secrets on the server.

## Features in v0.2
- QR linking or pairing-code linking
- Persistent local WhatsApp session in `.auth/`
- Basic commands: `.hi`, `.hello`, `.menu`, `.help`, `.ping`, `.time`, `.date`, `.about`, `.owner`, `.support`, `.status`, `.uptime`
- Group tools: `.groupinfo`, `.tagall`, `.kick`, `.add`, `.promote`, `.demote`, `.open`, `.close`
- Automatic reconnect with license verification
- GitHub Actions Node.js syntax checks

## Requirements
- Node.js 20+
- Internet connection
- Valid SAGA-SAGI license
- WhatsApp account

## Install — Android Termux
```bash
pkg update -y
pkg install nodejs-lts git -y
git clone https://github.com/entropy-unit/WHATSAPP-BOT.git
cd WHATSAPP-BOT
npm install
cp .env.example .env
npm run check
npm start
```

## Install — Linux / VPS
```bash
git clone https://github.com/entropy-unit/WHATSAPP-BOT.git
cd WHATSAPP-BOT
npm install
cp .env.example .env
npm run check
npm start
```

Windows PowerShell: use `Copy-Item .env.example .env` instead of `cp`.

## Configuration
Edit `.env`:
| Variable | Purpose |
|---|---|
| `LICENSE_API_URL` | License verification endpoint |
| `LICENSE_CHECK_INTERVAL_MS` | Recheck interval; minimum 60 seconds |
| `USE_PAIRING_CODE` | `true` for pairing code, otherwise QR |
| `BOT_OWNER_NUMBERS` | Comma-separated owner phone numbers for owner-level group commands |
| `TIME_ZONE` | Time zone used by date/time commands |
| `LOG_LEVEL` | Pino logging level |

Default license API: `https://sagi-whatsapp-bot.vercel.app/api/verify`.

## Project structure
```
WHATSAPP-BOT/
├── assets/
├── src/
│   ├── index.js
│   ├── license.js
│   ├── whatsapp.js
│   └── commands.js
├── .github/workflows/ci.yml
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Hosting
Use a persistent Node.js host, Linux VPS, Docker, Windows/macOS machine, or Android Termux. Vercel Functions are not suitable for an always-on WhatsApp socket; Vercel can host the license API.

## Website and support
- Website: https://sagi-whatsapp-bot.vercel.app
- Instagram: https://instagram.com/cyberix.code
- Telegram: https://t.me/cyberixcode
- Email: cyberix.code@gmail.com

## Security and limitations
- The license API must enforce expiry, revocation, and phone/serial matching server-side.
- Client fails closed if verification cannot be completed.
- WhatsApp session credentials are stored locally in `.auth/`; never share this folder.
- This is the first runnable foundation. AI responses, media generation, sticker conversion, payments, and the complete historical command catalog are not implemented yet.
- Use automation responsibly and follow applicable platform terms.
