# WHATSAPP-BOT | SAGA-SAGI AI

<div align="center">
  <img src="assets/logo.svg" width="150" alt="SAGA-SAGI AI infinity logo" />
  <h1>SAGA-SAGI AI WhatsApp Bot</h1>
  <p><strong>Your smart, license-protected WhatsApp automation assistant.</strong></p>
  <p>
    <a href="https://sagi-whatsapp-bot.vercel.app"><img alt="Visit Website" src="https://img.shields.io/badge/🌐_VISIT_WEBSITE-4F46E5?style=for-the-badge"></a>
    <a href="https://instagram.com/cyberix.code"><img alt="Contact" src="https://img.shields.io/badge/💬_CONTACT-Instagram-E4405F?style=for-the-badge"></a>
    <a href="https://github.com/entropy-unit/WHATSAPP-BOT/fork"><img alt="Fork" src="https://img.shields.io/badge/🍴_FORK_REPOSITORY-181717?style=for-the-badge&logo=github"></a>
    <a href="https://github.com/entropy-unit/WHATSAPP-BOT/releases"><img alt="Download" src="https://img.shields.io/badge/⬇_DOWNLOAD_RELEASE-2563EB?style=for-the-badge"></a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Runtime-Node.js_20%2B-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 20+" />
    <img src="https://img.shields.io/badge/Platform-Cross--platform-6366F1?style=flat-square" alt="Cross platform" />
    <img src="https://img.shields.io/badge/License-Required-7C3AED?style=flat-square" alt="License required" />
    <img src="https://img.shields.io/badge/Status-Preparing_for_release-F59E0B?style=flat-square" alt="Preparing for release" />
  </p>
</div>

<div align="center">
  <img src="assets/banner.svg" width="100%" alt="SAGA-SAGI AI blue purple infinity banner" />
</div>

---

## 👋 Welcome

SAGA-SAGI AI is a WhatsApp bot project by **cyberXcode**. It is being designed to provide useful WhatsApp automation, a simple setup flow, and secure customer licensing.

> **Important:** This repository is public so customers can find the project and its release information. The production customer package will be published through **Releases** when it is ready. The bot is not ready to run from this README-only repository yet. Do not expect `npm install` or `npm start` to work until a release containing the application files is published.

## 🔐 Before the bot starts: mandatory verification

Every fresh startup follows this order. WhatsApp must not connect, and no QR or pairing code may be shown, until the server approves the device.

```mermaid
flowchart TD
    A["Launch SAGA-SAGI AI"] --> B["Enter registered phone number"]
    B --> C["Enter assigned serial number"]
    C --> D["Secure server-side license check"]
    D --> E{"License and device valid?"}
    E -->|No| F["Stop startup — no WhatsApp link"]
    E -->|Yes| G["Continue to bot login"]
    G --> H["Bot login successful"]
    H --> I["Choose QR code or pairing code"]
    I --> J["Link WhatsApp account"]
    J --> K["Bot starts"]
    K --> L["Recheck license before reconnect"]
```

| Step | What the customer does | What the bot does |
|---|---|---|
| 1. Device details | Enters registered phone number and serial number | Sends the details securely for verification |
| 2. License check | Waits for the result | Checks active, expiry, revocation and device status on the license server |
| 3. Bot login | Completes the bot's own login step | Opens the bot only after successful verification |
| 4. WhatsApp link | Scans QR or enters pairing code | Establishes the WhatsApp session |
| 5. Running | Uses the available commands | Rechecks authorization before reconnecting |

**Fail-closed security:** invalid, expired, revoked, or unverifiable licenses must stop startup. Network failure must never be treated as successful verification.

## ✨ Planned features

The following is the planned customer feature set. Features will be marked available in the release notes only after they are implemented and tested.

| Feature | What it is intended to do |
|---|---|
| 🔐 License protection | Phone + serial verification before bot login and WhatsApp linking |
| 📱 QR linking | Link WhatsApp by scanning a QR code after verification |
| 🔢 Pairing-code linking | Alternative WhatsApp linking method after verification |
| 🤖 Smart command system | Organized commands with help and menu responses |
| 💬 Auto replies | Configurable automatic replies |
| 👤 Customer account | View license/account status and plan details |
| 💳 Purchase information | Show how to buy or renew a license |
| 🛠️ Admin controls | Authorized owner/admin license management |
| 🔄 Reconnect protection | Recheck authorization before reconnecting |
| 📊 Status and diagnostics | Basic connection and runtime status |
| 🧩 Modular structure | Easier maintenance and adding new commands |
| 🌍 Portable deployment | Run on supported Node.js hosts, not tied to one hosting company |

### Command groups planned

| Group | Example commands | Purpose |
|---|---|---|
| Start & help | `.hi`, `.menu`, `.help`, `.ping` | Welcome, menu and status |
| License & account | `.verify`, `.license`, `.account`, `.expire` | Check customer license/account |
| Purchase & renewal | `.buy`, `.plans`, `.renew` | View purchase and renewal information |
| Support & info | `.support`, `.about`, `.features` | Help and project details |
| Fun & utilities | `.joke`, `.time`, `.date` | Optional utility commands |

Commands may change during development. See the release notes for the exact commands included in each version.

## 🧱 Project architecture

The project is intended to keep the WhatsApp runtime separate from the license service:

```mermaid
flowchart LR
    A["Customer device / host"] --> B["SAGA-SAGI Bot runtime"]
    B --> C["License verification API"]
    C --> D[("License database")]
    B --> E["WhatsApp connection"]
    F["Owner / Admin panel"] --> C
```

- **Bot runtime:** handles the WhatsApp connection and bot commands.
- **License API:** validates the registered phone number, serial number, expiry and revocation state.
- **License database:** stores license records on the server, not inside the customer ZIP.
- **Owner/admin tools:** manage licenses through authorized server-side controls.

The customer package must not contain owner passwords, database credentials, private API tokens, or reusable master keys. Obfuscation/encryption can raise the cost of copying, but no client-side package can be guaranteed impossible to reverse engineer. The important authorization decision stays server-side.

## 🌐 Where can it run?

The target is a portable Node.js application. It should run wherever a supported Node.js runtime and a persistent process are available.

| Environment | Target support | Notes |
|---|---:|---|
| Android + Termux | ✅ | Install Node.js in Termux; keep the process alive |
| Linux VPS / Ubuntu / Debian | ✅ | Recommended for always-on use |
| Windows | ✅ | Use a supported Node.js LTS release |
| macOS | ✅ | Use a supported Node.js LTS release |
| Docker | ✅ | Container image/configuration will be supplied with the release |
| Railway / Render / similar worker hosts | ✅ | Use a persistent worker/service, subject to provider rules |
| Pterodactyl / panel-based Node hosting | ✅ | Use a Node.js-capable persistent server |
| Vercel serverless functions | ⚠️ | Not suitable for the always-on WhatsApp socket; can host the separate license API |

**Hosting requirement:** WhatsApp uses a long-lived connection. Choose a host that allows persistent Node.js processes and outbound network connections. Free hosting plans may sleep, restart, or impose usage limits.

## 📲 How customers will install it

The steps below describe the intended process. The actual release archive, filenames and commands will be confirmed when the first runnable release is published.

### Android (Termux)

1. Install Termux from a trusted source.
2. Open Termux and update packages.
3. Install Node.js and unzip support.
4. Download the official customer ZIP from the project's **Releases** page.
5. Extract the ZIP and open the extracted project folder.
6. Install dependencies using the included package manifest.
7. Start the bot using the release's documented start command.
8. Enter your registered phone number and serial number.
9. After verification and bot login, choose QR or pairing code to link WhatsApp.

Example preparation commands (the release may provide a one-command installer):

```bash
pkg update && pkg upgrade -y
pkg install nodejs-lts unzip -y
node --version
npm --version
```

### Linux / VPS

1. Install a supported Node.js LTS version.
2. Download and extract the official release archive.
3. Install dependencies with `npm install`.
4. Start the app with the command specified in the release guide.
5. Complete phone + serial verification, bot login and WhatsApp linking.

### Windows / macOS

1. Install a supported Node.js LTS version.
2. Download and extract the official release archive.
3. Open a terminal in the project folder.
4. Install dependencies with `npm install`.
5. Follow the release guide to start and verify the bot.

> Never share your serial number, WhatsApp session files, QR code, pairing code, or private login details with anyone.

## 🛒 License purchase

**A valid SAGA-SAGI AI license is required before the bot can be used.**

1. Visit the official website.
2. Open the License / Purchase section.
3. Choose an available plan and complete the website's payment instructions.
4. Receive your registered phone number and serial number through the official process.
5. Enter both when starting the bot.
6. Once the server verifies the license, continue to bot login and WhatsApp linking.

<a href="https://sagi-whatsapp-bot.vercel.app"><img alt="Buy a license on the website" src="https://img.shields.io/badge/🛒_VISIT_WEBSITE_&_BUY_LICENSE-4F46E5?style=for-the-badge"></a>

Plan availability, price, validity and renewal terms are shown on the official website. Do not buy a license from unofficial sellers.

## 🧰 Customer support & project links

<div align="center">
  <a href="https://instagram.com/cyberix.code"><img alt="Instagram contact" src="https://img.shields.io/badge/CONTACT_ON_INSTAGRAM-E4405F?style=for-the-badge&logo=instagram&logoColor=white"></a>
  <a href="mailto:cyberix.code@gmail.com"><img alt="Email support" src="https://img.shields.io/badge/EMAIL_SUPPORT-EA4335?style=for-the-badge&logo=gmail&logoColor=white"></a>
  <a href="https://t.me/cyberixcode"><img alt="Telegram" src="https://img.shields.io/badge/TELEGRAM-229ED9?style=for-the-badge&logo=telegram&logoColor=white"></a>
  <a href="https://github.com/entropy-unit/WHATSAPP-BOT/fork"><img alt="Fork this repository" src="https://img.shields.io/badge/FORK_ON_GITHUB-181717?style=for-the-badge&logo=github&logoColor=white"></a>
  <a href="https://sagi-whatsapp-bot.vercel.app"><img alt="Official website" src="https://img.shields.io/badge/VISIT_OFFICIAL_WEBSITE-4F46E5?style=for-the-badge&logo=googlechrome&logoColor=white"></a>
</div>

- Website: https://sagi-whatsapp-bot.vercel.app
- Instagram: https://instagram.com/cyberix.code
- Telegram: https://t.me/cyberixcode
- Email: cyberix.code@gmail.com
- GitHub: https://github.com/entropy-unit/WHATSAPP-BOT
- Releases / customer downloads: https://github.com/entropy-unit/WHATSAPP-BOT/releases

## 📦 Download policy

- Download customer builds only from the official **Releases** page.
- The public repository is for project information and release access.
- Do not upload secrets, session credentials, owner serials, admin passwords, or production environment files to GitHub.
- A public GitHub repository exposes all committed source files. A ZIP in a public repository cannot hide its contents merely by calling it encrypted. Customer distribution must therefore use a carefully designed release package, with sensitive authorization and proprietary logic kept on the server.
- Forking this repository does not grant a license or bypass server verification.

## 🗺️ Development roadmap

| Phase | Work |
|---|---|
| 1 | README, branding and project structure |
| 2 | Secure phone + serial verification |
| 3 | Bot login gate and WhatsApp QR/pairing flow |
| 4 | Commands, account and admin features |
| 5 | Cross-platform setup guides and packaging |
| 6 | Security tests, release ZIP and documentation |

## ⚖️ Responsible use

Use this software only with a WhatsApp account you own or are authorized to operate. Follow WhatsApp's terms and applicable laws. Avoid spam, bulk unsolicited messaging, harassment, or other abusive automation. The project is not affiliated with or endorsed by WhatsApp or Meta.

---

<div align="center">
  <img src="assets/logo.svg" width="74" alt="SAGA-SAGI infinity logo" />
  <p><strong>Built with 💙💜 by cyberXcode</strong></p>
  <p><sub>SAGA-SAGI AI · WHATSAPP-BOT</sub></p>
  <a href="https://github.com/entropy-unit/WHATSAPP-BOT">⭐ Star</a> ·
  <a href="https://github.com/entropy-unit/WHATSAPP-BOT/fork">🍴 Fork</a> ·
  <a href="https://sagi-whatsapp-bot.vercel.app">🌐 Website</a> ·
  <a href="https://instagram.com/cyberix.code">💬 Contact</a>
</div>
