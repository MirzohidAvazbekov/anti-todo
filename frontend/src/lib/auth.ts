// =============================================================================
// Telegram Authentication
// =============================================================================
// Verifies Telegram Mini App initData using HMAC-SHA256 signature validation.
// In development mode, bypasses auth and returns a dev user for convenience.

import crypto from "crypto";

export type TelegramUser = {
  id: number;
  username: string | null;
  firstName: string | null;
  languageCode: string | null;
};

/**
 * Verifies the Telegram initData signature and extracts the user.
 * Implements the official Telegram WebApp data validation algorithm:
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 *
 * Security flow:
 * 1. Parse the initData query string
 * 2. Verify HMAC-SHA256 signature against the bot token
 * 3. Check freshness (TTL) to prevent replay attacks
 * 4. Extract and return the user object
 */
export async function verifyTelegramAuth(
  authHeader: string | null
): Promise<TelegramUser> {
  // --- Dev bypass mode ---
  // When TELEGRAM_AUTH_BYPASS is enabled, skip all validation and return
  // a synthetic dev user. This allows local development without Telegram.
  if (process.env.TELEGRAM_AUTH_BYPASS === "true") {
    return {
      id: parseInt(process.env.DEV_TELEGRAM_USER_ID || "1", 10),
      username: "dev",
      firstName: "Development",
      languageCode: "en",
    };
  }

  // --- Production validation ---
  if (!authHeader) {
    throw new Error("Missing Authorization header");
  }

  const [scheme, token] = authHeader.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) {
    throw new Error("Authorization header must be Bearer initData");
  }

  const initData = token.trim();
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  const authDate = params.get("auth_date");
  const userJson = params.get("user");

  if (!hash || !authDate || !userJson) {
    throw new Error("Missing required initData fields (hash, auth_date, user)");
  }

  // Build data-check-string (sorted alphabetically, excluding hash)
  const dataCheckString = Array.from(params.entries())
    .filter(([key]) => key !== "hash")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  // Compute HMAC: secret_key = HMAC-SHA256("WebAppData", bot_token)
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    throw new Error("TELEGRAM_BOT_TOKEN is not configured");
  }

  const secretKey = crypto
    .createHmac("sha256", "WebAppData")
    .update(botToken)
    .digest();

  const calculatedHash = crypto
    .createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  // Constant-time comparison to prevent timing attacks
  if (!crypto.timingSafeEqual(Buffer.from(calculatedHash), Buffer.from(hash))) {
    throw new Error("Invalid Telegram authentication signature");
  }

  // Validate freshness — prevent replay attacks
  const ttlSeconds = parseInt(
    process.env.TELEGRAM_INIT_DATA_TTL_SECONDS || "86400",
    10
  );
  const ageSeconds = Math.floor(Date.now() / 1000) - parseInt(authDate, 10);
  if (ageSeconds < 0) {
    throw new Error("auth_date is in the future");
  }
  if (ageSeconds > ttlSeconds) {
    throw new Error("initData expired");
  }

  // Parse user
  try {
    const rawUser = JSON.parse(userJson);
    if (typeof rawUser.id !== "number") {
      throw new Error("user.id is missing or invalid");
    }
    return {
      id: rawUser.id,
      username: rawUser.username ?? null,
      firstName: rawUser.first_name ?? null,
      languageCode: rawUser.language_code ?? null,
    };
  } catch {
    throw new Error("Invalid user data in initData");
  }
}

/**
 * Gets the current user from the request context.
 * Uses cookies/headers depending on the auth strategy.
 * For Server Actions, we use a cookie-based approach since
 * Server Actions don't have direct access to request headers.
 */
export async function getCurrentUser(): Promise<TelegramUser> {
  // In development with auth bypass, always return the dev user
  if (process.env.TELEGRAM_AUTH_BYPASS === "true") {
    return {
      id: parseInt(process.env.DEV_TELEGRAM_USER_ID || "1", 10),
      username: "dev",
      firstName: "Development",
      languageCode: "en",
    };
  }

  // In production, we'd read from cookies set by middleware
  // For now, use the bypass mechanism
  throw new Error("Production auth not yet configured");
}
