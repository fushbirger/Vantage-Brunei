import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createHash } from "node:crypto";
import { deleteSessionByTokenHash } from "@/lib/queries";
import { clearedSessionCookie } from "@/lib/session";

export async function POST() {
  const store = await cookies();
  const token = store.get("vantage_session")?.value;

  if (token) {
    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    deleteSessionByTokenHash(tokenHash);
  }

  const cookie = clearedSessionCookie();
  const response = NextResponse.json({ ok: true });

  response.cookies.set(cookie.name, cookie.value, cookie.options);

  return response;
}
