import "dotenv/config";
import { collectCredentials, verifyLicense, closeCredentialPrompt } from "./license.js";
import { startWhatsApp } from "./whatsapp.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  console.log("\\n🌀 SAGA-SAGI AI — License Protected WhatsApp Bot\\n");
  console.log("Step 1/2: License verification. WhatsApp will NOT start before approval.\\n");

  let credentials;
  try {
    credentials = await collectCredentials();
  } finally {
    closeCredentialPrompt();
  }

  const license = await verifyLicense(credentials);
  console.log(`✅ License verified: ${license.user?.name || "Licensed user"} | ${license.user?.plan || "Active"}`);
  console.log("Step 2/2: Starting WhatsApp linking...");

  const stop = await startWhatsApp({ credentials, verifyLicense });
  const interval = Math.max(60000, Number(process.env.LICENSE_CHECK_INTERVAL_MS) || 300000);
  const timer = setInterval(async () => {
    try {
      await verifyLicense(credentials);
    } catch (error) {
      console.error("🛑 License recheck failed. Shutting down WhatsApp:", error.message);
      clearInterval(timer);
      stop();
      process.exit(1);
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

main().catch((error) => {
  console.error("\\n🛑 STARTUP BLOCKED:", error.message);
  console.error("No WhatsApp socket was started. Check your license and internet/API availability.");
  process.exit(1);
});
