# SAGA-SAGI WhatsApp Bot

WhatsApp runtime for SAGA-SAGI AI. Vercel hosts the license and Premium API; this repository runs as a persistent Node.js process on Termux, a VPS, or another always-on host.

## Requirements
- Node.js 20 or newer
- npm
- A valid SAGA-SAGI bot phone number and main license serial
- Internet access

## Run on Android / Termux
```bash
pkg update -y
pkg install nodejs-lts git -y
git clone https://github.com/entropy-unit/WHATSAPP-BOT.git
cd WHATSAPP-BOT
npm install
npm run check
npm start
```

Enter the licensed bot phone number and serial. Choose QR Code or Pairing Code and link WhatsApp from Settings → Linked devices.

The WhatsApp authentication files are stored in `.auth/`. Do not delete this folder when restarting or when a license expires. It is ignored by Git and must never be uploaded publicly.

## Commands
- `.help` — command list
- `.ai <question>` — Normal AI for users without a Premium record; DeepSeek for Premium users and Owner
- `.imagine <prompt>` — Premium image generation
- `.premium` — status for the actual WhatsApp sender

Normal AI is free. Premium chat and image generation consume one credit per successful request. Owner requests are unlimited when the Owner bot license and Owner WhatsApp sender both match.

## Backend environment variables
Configure these only in the Vercel backend project, never in this WhatsApp client repository:
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`
- `OWNER_PHONE`
- `OWNER_SERIAL`
- `LAUNCHER_ED25519_PRIVATE_KEY`
- `DEEPSEEK_API_KEY`
- `OPENAI_API_KEY`
- `ADMIN_TOKEN_SECRET` and existing admin/payment settings

Optional client endpoint overrides can be placed in a local `.env` file: `SAGI_LICENSE_API`, `SAGI_PREMIUM_API`, `BOT_PREFIX`.

Do not paste API keys or license serials into chat, source code, screenshots, or GitHub.

## Hosting note
The WhatsApp socket is long-running. Vercel is used for the API only; run this bot process in Termux or on an always-on VPS. Termux may stop background processes due to Android battery management, so disable battery optimization for Termux if you want it to stay connected.

## Important security boundary
The API requires a short-lived server-signed launcher token and rechecks the main bot license. The sender number is extracted from the incoming Baileys message and sent with the request. Baileys is an unofficial WhatsApp Web client: a person who controls or modifies the bot host can alter the sender value. For sender identity that the server independently verifies, use the official WhatsApp Business Cloud API and its signed webhook events.
