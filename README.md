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
- Interactive login choice: QR Code or Pairing Code (shown only when no saved WhatsApp session exists)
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
Edit `.env` for the license API and other settings. During first WhatsApp linking, choose QR Code or Pairing Code in the terminal:
| Variable | Purpose |
|---|---|
| `LICENSE_API_URL` | License verification endpoint |
| `LICENSE_CHECK_INTERVAL_MS` | Recheck interval; minimum 60 seconds |
| `USE_PAIRING_CODE` | `true` for pairing code, otherwise QR |
| `BOT_OWNER_NUMBERS` | Comma-separated owner phone numbers for owner-level group commands |
| `TIME_ZONE` | Time zone used by date/time commands |
| `LOG_LEVEL` | Pino logging level |

Default license API: `https://sagi-whatsapp-bot.vercel.app/api/verify`.

### Owner bypass (server-side only)
The verification API supports an Owner credential pair configured only in the Vercel project's server-side environment variables: `OWNER_PHONE` (digits only, with country code) and `OWNER_SERIAL`. The API checks this pair before looking up customer licenses. Do **not** add either value to this repository, `.env.example`, a Docker image, or a public client build. After setting or rotating these variables, redeploy the license API. The Owner still must enter the matching phone and serial at bot startup; all other users remain subject to normal license checks.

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
