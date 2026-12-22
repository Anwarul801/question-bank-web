import { createHmac } from "node:crypto";
import { API_URL } from "./api";

/**
 * Server only. The Laravel API (ContentQuota middleware) checks
 * X-App-Sign = hex HMAC-SHA256("time|path", APP_SIGN_KEY) on the question endpoints.
 * The key stays on the server: never put it in a NEXT_PUBLIC_ variable.
 */
export function signHeaders(apiPath: string): Record<string, string> {
  const key = process.env.APP_SIGN_KEY;
  if (!key) return {};
  const time = String(Math.floor(Date.now() / 1000));
  const sign = createHmac("sha256", key).update(`${time}|${apiPath.replace(/^\/|\/$/g, "")}`).digest("hex");
  return { "X-App-Time": time, "X-App-Sign": sign };
}

/**
 * Server only. Proves to Laravel that the call comes from this website (App\\Support\\Visitor): WEBSITE_KEY, same in both .env files.
 * `visitorIp` given: the call is passed on for that visitor, whose own limits count. Not given: this server builds a public page.
 */
export function websiteHeaders(visitorIp?: string): Record<string, string> {
  const key = process.env.WEBSITE_KEY;
  if (!key) return {};
  return { "X-Web-Key": key, ...(visitorIp !== undefined ? { "X-Visitor-Ip": visitorIp || "unknown" } : {}) };
}

/** "questions" → "api/v1/questions" (the path Laravel sees). */
export function laravelPath(rel: string) {
  const base = new URL(API_URL).pathname.replace(/^\/|\/$/g, "");
  return `${base}/${rel.replace(/^\//, "")}`;
}
