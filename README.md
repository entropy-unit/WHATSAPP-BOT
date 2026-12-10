<!--
  SAGA-SAGI WhatsApp Bot
  Maintained by cyberXCode
-->

<div align="center">

  <img src="assets/readme.jpg" alt="SAGA-SAGI WhatsApp Bot — README banner" width="100%" />

  <h1>🌸 SAGA-SAGI WhatsApp Bot</h1>
  <p><strong>AI-powered WhatsApp automation · Baileys · Node.js · Termux</strong></p>

  <p>
    <a href="https://github.com/entropy-unit/WHATSAPP-BOT"><img src="https://img.shields.io/badge/Project-SAGA--SAGI-7C3AED?style=for-the-badge" alt="SAGA-SAGI" /></a>
    <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-20%2B-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js 20+" /></a>
    <a href="https://github.com/WhiskeySockets/Baileys"><img src="https://img.shields.io/badge/WhatsApp-Baileys-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="Baileys" /></a>
    <a href="https://github.com/entropy-unit/WHATSAPP-BOT/stargazers"><img src="https://img.shields.io/github/stars/entropy-unit/WHATSAPP-BOT?style=for-the-badge&color=F59E0B" alt="GitHub stars" /></a>
  </p>

  <p><em>Preserving Our Roots · Empowering Our Future</em></p>
  <p><strong>Built with 💜 by cyberXCode</strong> · <a href="https://instagram.com/cyberix.code">@cyberix.code</a></p>

</div>

---


<div align="center">
  <br/>
  <img src="assets/johar.jpg" alt="Sagi — Johar greeting" width="180" height="180" style="border-radius: 50%; object-fit: cover; border: 5px solid #8B5CF6;" />
  <h2>🙏 Johar! Meet Sagi</h2>
  <p><strong>Your community-minded WhatsApp AI companion</strong></p>
  <p>🌿 Santali · বাংলা · हिन्दी · English · and more</p>
  <br/>
</div>

## 🧭 At a glance

<div align="center">
  <table>
    <tr>
      <td align="center">🤖<br/><strong>AI Assistant</strong><br/>Chat & prompts</td>
      <td align="center">📲<br/><strong>WhatsApp</strong><br/>Baileys connection</td>
      <td align="center">🔐<br/><strong>License</strong><br/>Remote validation</td>
    </tr>
    <tr>
      <td align="center">💎<br/><strong>Premium</strong><br/>Credits & features</td>
      <td align="center">🧰<br/><strong>Commands</strong><br/>Modular loader</td>
      <td align="center">📱<br/><strong>Termux</strong><br/>Android hosting</td>
    </tr>
  </table>
</div>

## 🏗️ System architecture

The diagram below shows the intended service boundaries. The WhatsApp client runs continuously on Termux/VPS; Vercel handles short HTTP requests and license/Premium services.

```mermaid
flowchart TB
    U["📱 WhatsApp user"] --> W["💬 WhatsApp network"]
    W --> B["🤖 SAGA-SAGI client<br/>Node.js + Baileys"]
    B --> C["🧩 Command loader<br/>AI · Groups · Tools · Premium"]
    B --> S["💾 Local session<br/>.auth/"]
    C -->|Normal AI request| AI["🧠 AI provider / AI API"]
    C -->|Signed Bearer token| V["☁️ Vercel API"]
    V --> L["🔐 Main license validation"]
    V --> P["💎 Premium entitlement & credits"]
    P --> R[("🗄️ Upstash Redis")]
    V --> D["✨ AI / Image providers"]
    L --> R
```

> The diagram describes the intended architecture, not proof that every endpoint or command is currently connected correctly.

## 🔄 Startup and authorization flow

```mermaid
flowchart TD
    A["▶️ Run npm start"] --> B["Enter license phone + serial"]
    B --> C["🌐 Verify main license"]
    C -->|Invalid| X["⛔ Stop startup"]
    C -->|Valid| D["🔏 Request signed launcher token"]
    D --> E{"Token received and valid?"}
    E -->|No| X
    E -->|Yes| F["Choose QR or pairing code"]
    F --> G["📲 Link WhatsApp device"]
    G --> H["🤖 Start command handler"]
    H --> I["💬 Handle messages"]
    I --> J["Premium command?"]
    J -->|Yes| K["Send Bearer token to Premium API"]
    J -->|No| I
    K --> L["Check entitlement + credits"]
    L --> M["Return authorized result"]
```

**Security rule:** never remove server-side token verification to make a client request pass. Fix the token issue at the launcher/client integration boundary.

## 🗂️ Repository map

```text
WHATSAPP-BOT/
├── 📁 assets/
│   ├── 🖼️ readme.jpg
│   ├── 🙏 johar.jpg
│   ├── 🤖 bot_image.jpg
│   ├── 💚 alive.jpg
│   ├── 🔌 connected.jpg
│   ├── 👋 goodbye.jpg
│   ├── 🏓 ping.jpg
│   ├── 💎 premium.jpg
│   ├── 🎉 welcome.jpg
│   └── 📄 README.md
├── 📁 src/
│   ├── 📁 commands/
│   │   ├── 🧠 ai/
│   │   ├── 💎 premium/
│   │   ├── 📌 general/
│   │   ├── 👥 group/
│   │   ├── ⚙️ automation/
│   │   ├── 🛡️ security/
│   │   ├── 🧰 tools/
│   │   ├── 🎮 fun/
│   │   └── 🎬 downloader/
│   ├── 📁 core/
│   │   ├── 🔌 connection.js
│   │   ├── 📨 handler.js
│   │   └── 🧩 loader.js
│   ├── 📁 services/
│   │   └── 🌐 premium-api.js
│   ├── 📁 utils/
│   └── 🚀 launcher.js
├── ⚙️ config.js
├── ▶️ index.js
├── 📦 package.json
├── 🔒 .env.example
└── 📘 README.md
```

*Folder names above summarize the repository layout; check the live tree for newly added modules.*

## 🧩 How the pieces work together

| Layer | Responsibility | Emoji |
|---|---|---|
| WhatsApp transport | Receives and sends WhatsApp messages | 📲 |
| Baileys connection | Maintains the linked-device socket | 🔌 |
| Command loader | Loads command modules | 🧩 |
| Command handler | Routes incoming messages | 📨 |
| Service clients | Calls remote APIs | 🌐 |
| Vercel backend | Validates licenses and Premium requests | ☁️ |
| Redis storage | Stores license and Premium records | 🗄️ |
| Local `.auth/` | Persists WhatsApp login credentials | 💾 |

## 🖼️ Project artwork

<div align="center">
  <img src="assets/bot_image.jpg" alt="SAGA-SAGI bot artwork" width="31%" />
  <img src="assets/premium.jpg" alt="SAGA-SAGI Premium artwork" width="31%" />
  <img src="assets/welcome.jpg" alt="SAGA-SAGI welcome artwork" width="31%" />
</div>

<p align="center"><sub>Artwork is loaded from this repository's <code>assets/</code> directory.</sub></p>

---

## ✨ About

**SAGA-SAGI** is a Node.js WhatsApp automation project built around the Baileys WhatsApp Web library. The project combines a terminal-based launcher, a persistent WhatsApp connection, dynamically loaded command modules, AI integrations, and a remote license/Premium API.

The bot is designed to run on **Android with Termux**, or on a VPS / another always-on Node.js host. The Vercel backend provides HTTP API services; it does not host the long-running WhatsApp socket.

> **Johar!** Sagi is built with a multilingual and community-first vision. The project aims to welcome Santali, Bengali, Hindi, English, and other languages.

## 🚀 Highlights

- **WhatsApp connection:** QR-code and pairing-code login flows through Baileys.
- **Persistent session:** WhatsApp credentials are stored locally in `.auth/`.
- **Command modules:** Commands are organized by category under `src/commands/`.
- **AI assistant:** Normal AI chat and separate Premium AI features are represented in the command modules.
- **Premium integration:** Premium status, chat, and image features connect to the SAGA-SAGI Vercel API.
- **Group utilities:** Group-management and moderation command modules.
- **Tools and media:** Utility, fun, media, and downloader command modules.
- **Terminal UI:** Branded launcher with license prompt and QR / pairing selection.

*The presence of a command module does not guarantee that every external provider or command is currently operational. Use `.help` in the running bot and check the relevant configuration.*

## 📱 Run on Android (Termux)

### 1. Install Termux packages

Install Termux from a trusted source, then run:

```bash
pkg update -y && pkg upgrade -y
pkg install nodejs-lts git -y
```

Check the installed versions:

```bash
node --version
npm --version
```

Node.js 20 or newer is recommended.

### 2. Clone the repository

```bash
git clone https://github.com/entropy-unit/WHATSAPP-BOT.git
cd WHATSAPP-BOT
```

### 3. Install dependencies

```bash
npm ci
```

### 4. Run checks and start SAGA-SAGI

```bash
npm run check
npm test
npm start
```

Enter your licensed phone number and serial when prompted. Then choose the QR Code or Pairing Code option and link the device from WhatsApp → **Linked devices**.

### 5. Keep Termux running

For a more stable long-running connection:

- Set Termux battery usage to **Unrestricted** in Android settings.
- Keep a reliable internet connection.
- Avoid force-stopping Termux while the bot is running.
- Use `Ctrl + C` in the terminal for a normal shutdown.

## 💬 Command overview

The command loader discovers modules inside `src/commands/`. The repository currently contains command modules in these categories:

| Category | Examples found in the source tree |
|---|---|
| General | `.menu`, `.help`, `.alive`, `.ping`, `.info`, `.uptime` |
| AI | `.ai`, `.imagine`, `.summarize`, `.translate`, `.whoami` |
| Premium | `.premium`, `.chatbot`, `.proimage` |
| Group | `.kick`, `.promote`, `.demote`, `.mute`, `.tagall`, `.warn` |
| Automation | `.autoread`, `.autoreply`, `.autostatus`, `.autotype` |
| Security | `.antidelete`, `.antilink`, `.antitag` |
| Tools | `.toolcalc` / `.tcalc`, `.weather`, `.qr`, `.sticker`, `.tts`, `.uuid` |
| Fun | `.calc`, `.calculate`, `.math`, `.joke`, `.meme`, `.quote`, `.8ball`, `.roll` |
| Downloader | `.song`, `.video` |

The examples above are based on files present in the repository. Some commands may require permissions, API access, additional setup, or further implementation. The live `.help` / `.menu` output is the best place to check what the loader makes available.

## 🔐 License and Premium architecture

The intended service split is:

1. The **Node.js client** collects the bot phone number and license serial.
2. The **Vercel backend** validates the main license.
3. The backend issues a short-lived signed launcher authorization token.
4. Premium API requests must include that token as a Bearer token.
5. The backend checks Premium entitlement and credits before processing paid features.

The signing private key, Redis credentials, AI provider keys, and admin secrets belong **only in Vercel environment variables**. Never commit them to this repository or put them in the WhatsApp client.

### 🔧 Integration repair status

The `repair/full-client-stability` branch contains a focused repair for the issues identified in the previous source audit:

- The launcher obtains its short-lived signed token from `/api/launcher-authorize` using the phone, serial, and device ID.
- Premium status, chatbot, and image commands share `src/services/premium-api.js` so Bearer authorization is consistently attached.
- The client reads the JWT expiry and refreshes the token before it expires; one explicit authorization rejection triggers one refresh-and-retry.
- Periodic validation checks the **Main License** through the launcher authorization endpoint. It does not confuse Premium entitlement with Main License validity.
- Temporary network failures do not force a WhatsApp disconnect. Invalid or expired licenses stop the process while retaining `.auth/`.
- CommonJS is used consistently by the client runtime; `config.js` and the Premium API service no longer mix module formats.
- The repair adds `npm run check` and `npm test` for syntax and Premium-auth regression checks.

These changes are on the repair branch / draft pull request and are **not yet merged into `main`**. QR/pairing, live WhatsApp messages, LID sender mapping on real devices, and live Vercel integration still require device testing in Termux. Do not disable backend token verification to work around an authorization error.
## ⚙️ Configuration

The tracked `.env.example` currently documents these optional client endpoint overrides:

| Variable | Purpose |
|---|---|
| `SAGI_LICENSE_API` | Optional launcher authorization endpoint override |
| `SAGI_PREMIUM_API` | Optional Premium API endpoint override |

The connection code also reads runtime settings such as `AUTH_DIR`, `LICENSE_API_URL`, `LICENSE_CHECK_INTERVAL_MS`, `RECONNECT_MAX_ATTEMPTS`, `RECONNECT_BASE_DELAY_MS`, `RECONNECT_MAX_DELAY_MS`, and `ALLOW_SELF`. Review the source before setting overrides; avoid defining conflicting endpoint variables.

Create a local `.env` only if you need overrides:

```bash
cp .env.example .env
nano .env
```

Do not add real credentials to `.env.example`.

### Backend-only secrets

Configure backend secrets in the Vercel project settings, not in this repository. Examples include:

- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`
- `OWNER_PHONE` and `OWNER_SERIAL`
- `LAUNCHER_ED25519_PRIVATE_KEY`
- `DEEPSEEK_API_KEY`
- `OPENAI_API_KEY`
- Admin and payment-related secrets used by the backend

Never share these values in screenshots, issues, logs, or chat.

## 🗂️ Project structure

```text
WHATSAPP-BOT/
├── assets/                  # README and bot image assets
├── src/
│   ├── commands/
│   │   ├── ai/              # AI-related commands
│   │   ├── premium/         # Premium commands
│   │   ├── general/         # General bot commands
│   │   ├── group/           # Group management
│   │   ├── automation/      # Automation commands
│   │   ├── security/        # Security and moderation
│   │   ├── tools/           # Utility commands
│   │   ├── fun/             # Fun commands
│   │   └── downloader/      # Media downloader modules
│   ├── core/
│   │   ├── connection.js    # Baileys socket and reconnect logic
│   │   ├── handler.js       # Incoming message handling
│   │   └── loader.js        # Dynamic command loader
│   ├── services/            # Remote API service clients
│   ├── utils/               # Shared helpers
│   └── launcher.js          # License prompt and startup flow
├── .env.example             # Safe configuration template
├── config.js                # Runtime configuration
├── index.js                 # Application entry point
├── package.json
└── README.md
```

## 🛡️ Session and security notes

- The WhatsApp session is stored in `.auth/` by default.
- **Do not delete `.auth/`** unless you intentionally want to unlink and pair the device again.
- Keep `.auth/`, `.env`, API keys, serials, and private keys out of Git.
- The bot uses Baileys, an unofficial WhatsApp Web client. Use responsibly and follow WhatsApp's terms and policies.
- A client running on a device you control can be modified by that device's operator. For independently verifiable sender identity, use the official WhatsApp Business Platform and signed webhook events.

## 🧰 Troubleshooting

| Symptom | What to check |
|---|---|
| Dependencies fail to install | Update Termux packages and use a supported Node.js version. |
| QR / pairing does not appear | Check internet access, restart with `npm start`, and review terminal output. |
| Bot disconnects in the background | Disable battery optimization for Termux and keep the device online. |
| License or launcher-token error | Confirm the deployed API route names and token exchange flow. Do not bypass token checks. |
| Premium request is rejected | Check Premium entitlement, remaining credits, token validity, and backend logs. |
| Session needs pairing again | Confirm that `.auth/` still exists and was not deleted or overwritten. |

When reporting a bug, include the command, sanitized error message, Node.js version, and relevant log excerpt. **Remove phone numbers, serials, tokens, and secrets first.**

## 🤝 Contributing

Issues and pull requests are welcome. Before proposing a change:

1. Explain the problem and expected behavior.
2. Keep secrets and personal WhatsApp session data out of commits.
3. Test the affected command and startup path on your own device.
4. Include safe reproduction steps.

## 📜 Disclaimer

This is an independent community project and is **not affiliated with, endorsed by, or an official product of WhatsApp or Meta**. WhatsApp is a trademark of its respective owner. The project author is not responsible for misuse, account restrictions, or service-provider outages.

---

<div align="center">

  **SAGA-SAGI** 🌸

  *Preserving Our Roots · Empowering Our Future*

  **Developed by cyberXCode**

  <a href="https://instagram.com/cyberix.code">Instagram</a> ·
  <a href="https://github.com/entropy-unit/WHATSAPP-BOT/issues">Report an issue</a> ·
  <a href="https://github.com/entropy-unit/WHATSAPP-BOT">GitHub repository</a>

</div>
