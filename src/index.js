import "dotenv/config";
import { collectCredentials, verifyLicense, closeCredentialPrompt } from "./license.js";
import { startWhatsApp } from "./whatsapp.js";
import { clearScreen, showBanner, paint, withSpinner } from "./ui.js";

async function main() {
  clearScreen();
  showBanner();

  let credentials;
  try {
    console.log(paint("brightMagenta", "  📱 LICENSE LOGIN"));
    console.log(paint("dim", "  Enter the phone number and serial provided with your license.\n"));
    credentials = await collectCredentials();
  } finally {
    closeCredentialPrompt();
  }

  let license;
  try {
    console.log("");
    license = await withSpinner("Verifying your license", () => verifyLicense(credentials));
    console.log(paint("green", "  🎉 LICENSE VERIFIED"));
    console.log(paint("white", "  Account : " + (license.user?.name || "Licensed user")));
    console.log(paint("white", "  Plan    : " + (license.user?.plan || "Active")));
    console.log("");
  } catch (error) {
    console.error(paint("red", "  ⚠️ LICENSE VERIFICATION FAILED"));
    console.error(paint("yellow", "  " + error.message));
    console.error(paint("red", "  🛑 WhatsApp login is blocked. Check your phone number, serial, and internet connection."));
    process.exit(1);
  }

  console.log(paint("brightCyan", "  🚀 Starting SAGA-SAGI WhatsApp..."));
  console.log(paint("dim", "  License approval is required before every new connection.\n"));
  const stop = await startWhatsApp({ credentials, verifyLicense });

  const interval = Math.max(60000, Number(process.env.LICENSE_CHECK_INTERVAL_MS) || 300000);
  let checking = false;
  const timer = setInterval(async () => {
    if (checking) return;
    checking = true;
    try {
      await verifyLicense(credentials);
    } catch (error) {
      console.error(paint("red", "\n🛑 License recheck failed. Shutting down: " + error.message));
      clearInterval(timer);
      stop();
      process.exit(1);
    } finally {
      checking = false;
    }
  }, interval);

  const shutdown = () => {
    clearInterval(timer);
    stop();
    process.exit(0);
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

main().catch(error => {
  console.error(paint("red", "\n🛑 STARTUP BLOCKED: " + error.message));
  console.error(paint("yellow", "  No WhatsApp connection was started."));
  process.exit(1);
});
