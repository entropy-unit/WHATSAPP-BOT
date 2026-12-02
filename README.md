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
- Johar-first welcome in the terminal and an automatic welcome message sent only to the bot's own WhatsApp chat. Roman Santali is the intended default; users may write in Bangla, Hindi, English, or other languages. This is a language/branding preference, not yet an automatic AI translation engine.
- Instagram watermark (`@cyberix.code`) appended to bot command replies
- Basic commands: `.hi`, `.hello`, `.menu`, `.help`, `.alive`, `.ping`, `.time`, `.date`, `.about`, `.owner`, `.support`, `.status`, `.uptime`, `.jid` and `.ai` (Sagi's self-introduction and identity card; this is not yet a generative AI chat engine)\n- Owner-managed custom auto-replies: `.setreply`, `.delreply`, `.listreply`, `.autoreply on/off` (saved in local `data/autoreplies.json`)\n- Fun commands: `.coin`, `.roll`, `.choose`\n- Group tools: `.groupinfo`, `.admins`, `.hidetag`, `.invite`, `.revoke`, `.setname`, `.setdesc`, `.tagall`, `.kick`, `.add`, `.promote`, `.demote`, `.open`, `.close`\n- YouTube media commands: `.video <YouTube URL>`, `.play <search text or YouTube URL>`, `.song <search text or YouTube URL>` (requires `yt-dlp` and `ffmpeg`; downloads are limited to 48 MB and temporary files are removed after sending)\n- Owner-only `.clearimage` requests deletion of tracked Sagi image messages sent by the bot; WhatsApp time limits apply, and only images sent after this feature is installed are tracked\n- Owner-only GitHub updater: `.update` (requires a Git clone with `origin` configured)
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
pkg install nodejs-lts git python python-pip ffmpeg -y
git clone https://github.com/entropy-unit/WHATSAPP-BOT.git
cd WHATSAPP-BOT
npm install
pip install -U "yt-dlp[default]"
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
| `BOT_OWNER_NUMBERS` | Required comma-separated owner phone numbers (digits with country code); controls owner-only commands including YouTube downloads |
| `TIME_ZONE` | Time zone used by date/time commands |
| `LOG_LEVEL` | Pino logging level |

Default license API: `https://sagi-whatsapp-bot.vercel.app/api/verify`.

### Owner bypass (server-side only)
The verification API supports an Owner credential pair configured only in the Vercel project's server-side environment variables: `OWNER_PHONE` (digits only, with country code) and `OWNER_SERIAL`. The API checks this pair before looking up customer licenses. Do **not** add either value to this repository, `.env.example`, a Docker image, or a public client build. After setting or rotating these variables, redeploy the license API. The Owner still must enter the matching phone and serial at bot startup; all other users remain subject to normal license checks.

## 🛠️ Troubleshooting: WhatsApp session rejected (Disconnect code 401)

If the terminal shows **`Disconnect code: 401`**, **`Connection Failure`**, or **`WhatsApp rejected the saved login session`**, the saved login in `.auth/` is no longer accepted by WhatsApp. This is a local linked-device session problem; it does **not** mean your WhatsApp account or chats have been deleted.

### What the user/client should do

1. Let the bot stop. When this bot detects a 401 logged-out response, it automatically renames `.auth/` to a timestamped `.auth-backup-...` folder. It does not permanently delete that old folder.
2. In Termux, open the bot folder and start it again:
   ```bash
   cd ~/WHATSAPP-BOT
   npm start
   ```
   On Linux/macOS, run the same commands from the directory where the bot was installed.
3. Since the old session is no longer valid, choose a fresh login method:
   - **[1] QR Code:** On the phone that owns the WhatsApp account, open WhatsApp → **Linked devices** → **Link a device**, then scan the QR shown in the terminal.
   - **[2] Pairing Code:** Open WhatsApp → **Linked devices** → **Link with phone number**, then enter the code shown in the terminal.
4. Keep the terminal open until the terminal says **WHATSAPP CONNECTED**.

### If it still does not connect

- Confirm the phone has internet and WhatsApp is working normally.
- Update the bot code and dependencies, then retry:
  ```bash
  cd ~/WHATSAPP-BOT
  git pull origin main
  npm install
  npm start
  ```
- If the terminal reports that the old session could not be backed up, do not delete it blindly. Close the bot and rename `.auth` manually:
  ```bash
  cd ~/WHATSAPP-BOT
  if [ -d ".auth" ]; then mv ".auth" ".auth-backup-$(date +%Y%m%d-%H%M%S)"; fi
  npm start
  ```
- If the same 401 happens immediately after a fresh QR/pairing login, check that you linked the intended WhatsApp account and that the account has not removed the linked device. Try linking once more. Do not repeatedly scan an old QR or reuse an old pairing code.

**Important:** A fresh QR/pairing login is required after a 401 logged-out session. The backup folder is only a safety copy and cannot be used to restore a session WhatsApp has rejected. Never share `.auth/` or any `.auth-backup-*/` folder; they contain private login credentials.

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
