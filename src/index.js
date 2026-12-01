import "dotenv/config";
import { collectCredentials, verifyLicense, closeCredentialPrompt } from "./license.js";
import { startWhatsApp } from "./whatsapp.js";

async function main() {
  console.log("\n🌀 SAGA-SAGI AI — License Protected WhatsApp Bot\n");
  console.log("License verification is mandatory. WhatsApp will not start before approval.\n");
  let credentials;
  try { credentials = await collectCredentials(); }
  finally { closeCredentialPrompt(); }

  const license = await verifyLicense(credentials);
  console.log("✅ License verified: " + (license.user?.name || "Licensed user") + " | " + (license.user?.plan || "Active"));
  console.log("Starting WhatsApp linking...");
  const stop = await startWhatsApp({ credentials, verifyLicense });

  const interval = Math.max(60000, Number(process.env.LICENSE_CHECK_INTERVAL_MS) || 300000);
  let checking = false;
  const timer = setInterval(async () => {
    if (checking) return;
    checking = true;
    try { await verifyLicense(credentials); }
    catch (error) {
      console.error("🛑 License recheck failed. Shutting down:", error.message);
      clearInterval(timer);
      stop();
      process.exit(1);
    } finally { checking = false; }
  }, interval);

  const shutdown = () => { clearInterval(timer); stop(); process.exit(0); };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

main().catch(error => {
  console.error("\n🛑 STARTUP BLOCKED:", error.message);
  console.error("No WhatsApp socket was started.");
  process.exit(1);
});
