import crypto from "node:crypto";

const APP_SECRET =
  process.env.APP_SECRET || "kala-seduh-dapur-local-hmac-secret-2026";

export function generateTableToken(
  tableCode: string,
  tokenSecret: string,
  tokenVersion: number
): string {
  const payload = `${tableCode}:v${tokenVersion}`;
  const sig = crypto
    .createHmac("sha256", `${APP_SECRET}:${tokenSecret}`)
    .update(payload)
    .digest("base64url")
    .slice(0, 18);
  return `v${tokenVersion}.${sig}`;
}

export function verifyTableToken(
  table: { code: string; tokenSecret: string; tokenVersion: number },
  providedToken: string | null | undefined
): boolean {
  if (!providedToken) return false;
  const expected = generateTableToken(
    table.code,
    table.tokenSecret,
    table.tokenVersion
  );
  const a = Buffer.from(providedToken);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function buildTableMenuPath(
  tableCode: string,
  tokenSecret: string,
  tokenVersion: number
): string {
  const token = generateTableToken(tableCode, tokenSecret, tokenVersion);
  return `/m/${encodeURIComponent(tableCode)}?t=${encodeURIComponent(token)}`;
}
