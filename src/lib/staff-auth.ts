import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { StaffRole } from "./types";

const APP_SECRET =
  process.env.APP_SECRET || "kala-seduh-dapur-local-hmac-secret-2026";
const PIN_SALT = "kala-seduh-pin-salt-v1";
export const STAFF_COOKIE_NAME = "kala_staff_session";

export interface StaffSession {
  userId: string;
  name: string;
  role: StaffRole;
  exp: number;
}

export function hashPin(pin: string): string {
  return crypto.scryptSync(pin, PIN_SALT, 32).toString("hex");
}

export function verifyPin(pin: string, expectedHash: string): boolean {
  const computed = Buffer.from(hashPin(pin));
  const stored = Buffer.from(expectedHash);
  if (computed.length !== stored.length) return false;
  return crypto.timingSafeEqual(computed, stored);
}

export function signStaffSession(session: Omit<StaffSession, "exp">): string {
  const payload: StaffSession = {
    ...session,
    exp: Date.now() + 1000 * 60 * 60 * 12,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", APP_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyStaffSessionToken(token: string | undefined): StaffSession | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  const expectedSig = crypto
    .createHmac("sha256", APP_SECRET)
    .update(encoded)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as StaffSession;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getStaffSession(): Promise<StaffSession | null> {
  const jar = await cookies();
  const token = jar.get(STAFF_COOKIE_NAME)?.value;
  return verifyStaffSessionToken(token);
}

export async function requireStaffRole(
  allowed: StaffRole[]
): Promise<StaffSession | null> {
  const session = await getStaffSession();
  if (!session) return null;
  // Admin can inspect and act across every operational station.
  if (session.role === "ADMIN" || allowed.includes(session.role)) {
    return session;
  }
  return null;
}
