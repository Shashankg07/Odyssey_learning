import dotenv from "dotenv";

dotenv.config();

const INSECURE_JWT_SECRETS = new Set([
  "dev-only-secret-change-me",
  "change-this-in-production",
  "replace-with-a-long-random-secret"
]);

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 5000),
  clientUrl: process.env.CLIENT_URL ?? "http://localhost:5173",
  mongoUri: process.env.MONGODB_URI ?? "mongodb://localhost:27017/odyssey_learn",
  jwtSecret: process.env.JWT_SECRET ?? "dev-only-secret-change-me",
  openAiApiKey: process.env.OPENAI_API_KEY,
  openAiModel: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
  trustProxy: process.env.TRUST_PROXY === "1" || process.env.TRUST_PROXY === "true"
};

export const isProduction = env.nodeEnv === "production";

/**
 * Fail fast on unsafe defaults so production deployments cannot start misconfigured.
 */
export function assertProductionConfig() {
  if (!isProduction) {
    return;
  }

  const secret = env.jwtSecret?.trim() ?? "";
  if (secret.length < 32) {
    throw new Error(
      "JWT_SECRET must be set to a random string of at least 32 characters in production."
    );
  }
  if (INSECURE_JWT_SECRETS.has(secret)) {
    throw new Error("JWT_SECRET must not use a development or example placeholder in production.");
  }
}
