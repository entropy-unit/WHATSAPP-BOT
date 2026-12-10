const fs = require('fs');
const p = 'api/premium.js';
let c = fs.readFileSync(p, 'utf8');

const imageAction = `
  if (action === "image") {
    if (req.method !== "POST") return res.status(405).json({ success: false, message: "Method not allowed" });
    let reserved = false;
    let phone = "";
    try {
      phone = String(req.body?.phone || "");
      const prompt = String(req.body?.prompt || "").trim();
      if (!prompt) return res.status(400).json({ success: false, message: "Prompt required" });

      const main = await verifyMainLicense(phone, req.body?.serial);
      if (!main.ok) return res.status(main.status).json({ success: false, message: main.message });

      if (!main.owner) {
        const reservation = await reservePremiumCredit(main.phone);
        if (!reservation.ok) return res.status(reservation.status).json({ success: false, message: reservation.message, credits: reservation.credits });
        reserved = true;
      }

      const apiKey = process.env.NANO_BANANA_API_KEY;
      if (!apiKey) throw new Error("Nano Banana API key is not configured on the server");

      const response = await fetch("https://api.nanobanana.ai/v1/images/generations", {
        method: "POST",
        headers: { Authorization: \`Bearer \${apiKey}\`, "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt, n: 1, size: "1024x1024" }),
        signal: AbortSignal.timeout(60000)
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error((payload?.error?.message || \`Nano Banana returned HTTP \${response.status}\`).slice(0, 300));

      const imageUrl = payload?.data?.[0]?.url;
      if (!imageUrl) throw new Error("No image returned from Nano Banana");

      return res.json({ success: true, imageUrl, credits: main.owner ? null : (await getPremium(main.phone))?.credits });

    } catch (error) {
      if (reserved && phone) {
        await refundPremiumCredit(phone);
      }
      console.error("Image generation error:", error.message);
      return res.status(500).json({ success: false, message: error.message.slice(0, 300) });
    }
  }
`;

c = c.replace(
  /return res\.status\(400\)\.json\(\{ success: false, message: "Unknown action" \}\);/,
  imageAction + '\n  return res.status(400).json({ success: false, message: "Unknown action" });'
);

fs.writeFileSync(p, c);
console.log('✅ api/premium.js patched with image action');
