import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });
dotenv.config();

const getEnv = (key: string, fallback?: string): string => {
  const value = process.env[key] ?? fallback;
  if (!value) {
    throw new Error(`Environment variable ${key} is required.`);
  }
  return value;
};

const nodeEnv = getEnv("NODE_ENV", "development");
const corsOrigins = getEnv(
  "CORS_ORIGIN",
  nodeEnv === "production" ? undefined : "http://localhost:3000"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (corsOrigins.length === 0) {
  throw new Error("CORS_ORIGIN must contain at least one allowed origin.");
}

if (nodeEnv === "production") {
  if (corsOrigins.includes("*")) {
    throw new Error("CORS_ORIGIN must be an explicit HTTPS origin in production.");
  }

  for (const origin of corsOrigins) {
    let parsedOrigin: URL;
    try {
      parsedOrigin = new URL(origin);
    } catch {
      throw new Error("CORS_ORIGIN must contain valid origins separated by commas.");
    }

    if (parsedOrigin.protocol !== "https:" || parsedOrigin.origin !== origin) {
      throw new Error("CORS_ORIGIN must contain HTTPS origins without paths in production.");
    }
  }
}

const uploadsDirectory = process.env.UPLOADS_DIR?.trim()
  ? path.resolve(process.env.UPLOADS_DIR.trim())
  : path.resolve(__dirname, "../../uploads");
const port = Number(getEnv("PORT", "4000"));

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

export const config = {
  port,
  corsOrigins,
  nodeEnv,
  mongoUri: process.env.MONGODB_URI?.trim() || undefined,
  jwtSecret: getEnv("JWT_SECRET"),
  aiBaseUrl: process.env.AI_BASE_URL?.trim() || undefined,
  aiApiKey: process.env.AI_API_KEY?.trim() || undefined,
  uploadsDirectory,
};
