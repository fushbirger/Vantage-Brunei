import { NextResponse } from "next/server";
import { readJson } from "@/lib/api";
import { createAuthenticatedUser, getUserByUsername } from "@/lib/queries";
import { hashPassword } from "@/lib/password";
import { sessionCookie } from "@/lib/session";
import { normalizePhone } from "@/lib/wa";
import { text, validUsername } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await readJson(request);

  const name = text(body.name, 60);
  const username = text(body.username, 20).toLowerCase();
  const email = text(body.email, 254).toLowerCase();
  const password =
    typeof body.password === "string" ? body.password : "";
  const phone = text(body.phone, 30);
  const acceptedTerms = body.acceptTerms === true;

  if (name.length < 2) {
    return NextResponse.json(
      { error: "Please enter a display name." },
      { status: 400 },
    );
  }

  if (!validUsername(username)) {
    return NextResponse.json(
      { error: "Username must be 3–20 letters, numbers or underscores." },
      { status: 400 },
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { error: "Password must be between 8 and 128 characters." },
      { status: 400 },
    );
  }

  if (!acceptedTerms) {
    return NextResponse.json(
      { error: "You must accept the terms to create an account." },
      { status: 400 },
    );
  }

  if (getUserByUsername(username)) {
    return NextResponse.json(
      { error: "That username is already taken." },
      { status: 409 },
    );
  }

  if (phone && !normalizePhone(phone)) {
    return NextResponse.json(
      { error: "Please enter a valid phone number." },
      { status: 400 },
    );
  }

  try {
    const passwordHash = await hashPassword(password);

    const user = createAuthenticatedUser({
      username,
      name,
      email,
      passwordHash,
      phone: phone ? normalizePhone(phone) : null,
      termsAcceptedAt: Date.now(),
    });

    const cookie = sessionCookie(user.id);
    const response = NextResponse.json(
      { ok: true, user },
      { status: 201 },
    );

    response.cookies.set(cookie.name, cookie.value, cookie.options);
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    if (message.includes("UNIQUE")) {
      return NextResponse.json(
        { error: "That username or email is already in use." },
        { status: 409 },
      );
    }

    console.error(error);

    return NextResponse.json(
      { error: "Could not create the account." },
      { status: 500 },
    );
  }
}
