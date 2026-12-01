# 🌀 SAGA-SAGI AI — WhatsApp Bot

![SAGA-SAGI banner](assets/banner.svg)

A license-protected WhatsApp automation starter by **cyberXcode**.

## 🔐 Mandatory startup security
1. Enter registered phone number and license serial.
2. The client calls the SAGA-SAGI license API.
3. Invalid, expired, revoked, or unreachable verification blocks startup.
4. Only after successful verification does WhatsApp linking begin.
5. License is checked periodically and before reconnecting.

**Security note:** This public repository contains client source. Obfuscation/encryption cannot guarantee source secrecy. Never commit private keys, API secrets, owner credentials, or proprietary server logic. Keep license decisions server-side.

## Requirements
- Node.js 20+
- Internet connection
- Valid SAGA-SAGI license
- WhatsApp account

## Install
```bash
git clone https://github.com/entropy-unit/WHATSAPP-BOT.git
cd WHATSAPP-BOT
npm install
cp .env.example .env
npm run check
npm start
```

### Android Termux
```bash
pkg update -y
pkg install nodejs-lts git -y
git clone https://github.com/entropy-unit/WHATSAPP-BOT.git
cd WHATSAPP-BOT
npm install
cp .env.example .env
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

Default API: `https://sagi-whatsapp-bot.vercel.app/api/verify`.

## Project structure
```
WHATSAPP-BOT/
├── assets/ (logo and banner)
├── src/
│   ├── index.js
│   ├── license.js
│   └── whatsapp.js
├── .env.example
├── .gitignore
└── package.json
```

## Hosting
Use a persistent Node.js host, Linux VPS, Docker, Windows/macOS machine, or Android Termux. Vercel Functions are not suitable for an always-on WhatsApp socket; Vercel can host the license API.

## Website and support
- Website: https://sagi-whatsapp-bot.vercel.app
- Instagram: https://instagram.com/cyberix.code
- Telegram: https://t.me/cyberixcode
- Email: cyberix.code@gmail.com

## Additional notes
- The API must enforce expiry, revocation, and phone/serial matching server-side.
- Client fails closed if verification cannot be completed.
- WhatsApp session credentials are stored in `.auth/`; protect this folder.
- This is the initial runnable foundation. Feature commands and advanced modules come next.
- Use automation responsibly and follow applicable platform terms.
