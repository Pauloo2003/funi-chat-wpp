import dotenv from "dotenv";

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 3000),
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  baileysAuthDir: process.env.BAILEYS_AUTH_DIR || "./storage/baileys_auth",
  mediaStorageDir: process.env.MEDIA_STORAGE_DIR || "./storage/media",
  defaultDelayMinMs: Number(process.env.DEFAULT_DELAY_MIN_MS || 700),
  defaultDelayMaxMs: Number(process.env.DEFAULT_DELAY_MAX_MS || 1800)
};
