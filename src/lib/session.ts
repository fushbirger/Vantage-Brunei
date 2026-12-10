import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import {
  createSession,
  getUserForSessionTokenHash,
  type AuthUser,
} from "./queries";
import type { User } from "./types";

const COOKIE_NAME = "vantage_session";
const MAX_AGE = 60 * 60 * 24 * 30;

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function sessionCookie(userId: string) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + MAX_AGE * 1000;

  createSession({
    userId,
    tokenHash: hashToken(token),
    expiresAt,
  });

  return {
    name: COOKIE_NAME,
    value: token,
    options: {
      httpOnly: true,
      sameSite: "lax" as const,
      path: "/",
      maxAge: MAX_AGE,
      secure: process.env.NODE_ENV === "production",
    },
  };
}

export function clearedSessionCookie() {
  return {
    name: COOKIE_NAME,
    value: "",
    options: {
      httpOnly: true,
      sameSite: "lax" as const,
      path: "/",
      maxAge: 0,
      secure: process.env.NODE_ENV === "production",
    },
  };
}

export async function getSessionUserId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;

  if (!token) return null;

  const user = getUserForSessionTokenHash(hashToken(token));
  return user?.id ?? null;
}

export async function getCurrentUser(): Promise<User | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;

  if (!token) return null;

  return getUserForSessionTokenHash(hashToken(token));
}
