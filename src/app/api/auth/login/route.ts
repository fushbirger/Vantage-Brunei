import { NextResponse } from "next/server";
import { readJson } from "@/lib/api";
import { getAuthUserByEmail } from "@/lib/queries";
import { verifyPassword } from "@/lib/password";
import { sessionCookie } from "@/lib/session";
import { text } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await readJson(request);
  const email = text(body.email, 254).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Enter your email and password." },
      { status: 400 },
    );
  }

  const user = getAuthUserByEmail(email);

  if (!user?.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 },
    );
  }

  const cookie = sessionCookie(user.id);
  const { passwordHash: _passwordHash, email: _email, ...safeUser } = user;
  const response = NextResponse.json({ ok: true, user: safeUser });
  response.cookies.set(cookie.name, cookie.value, cookie.options);
  return response;
}
