export const config = {
  prefix: process.env.BOT_PREFIX || ".",
  ownerNumbers: (process.env.BOT_OWNER_NUMBERS || "").split(",").map((v) => v.trim()).filter(Boolean),
  timezone: process.env.TIME_ZONE || "Asia/Kolkata",
  logLevel: process.env.LOG_LEVEL || "info",
};
