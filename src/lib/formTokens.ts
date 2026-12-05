import { randomBytes } from "node:crypto";

// Unguessable token for the per-shop web quote form (/quote/<token>).
// The token is the only access control on that page, so it must be long
// and random. Never log it.
export function createFormToken(): string {
  return randomBytes(24).toString("base64url");
}

// "" when APP_URL is unset: the [[ ... ]] block in the template then drops
// the form line entirely (a relative URL would be useless inside Telegram).
export function quoteFormUrl(token: string): string {
  const appUrl = process.env.APP_URL?.replace(/\/$/, "");
  return appUrl ? `${appUrl}/quote/${token}` : "";
}
