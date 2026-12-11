
import { NextResponse } from "next/server";
import { readJson } from "@/lib/api";
import { createUser, getUserByUsername } from "@/lib/queries";
import { sessionCookie } from "@/lib/session";
import { normalizePhone } from "@/lib/wa";
import {
  imageDataUrl,
  isRail,
  optionalText,
  text,
  validUsername,
} from "@/lib/validation";

export async function POST(request: Request) {
  const body = await readJson(request);

  const name = text(body.name, 60);
  const username = text(body.username, 20).toLowerCase();
  const phone = text(body.phone, 30);

  const preferredRail = isRail(body.preferredRail)
    ? body.preferredRail
    : null;

  const tarusProxy = optionalText(body.tarusProxy, 80);
  const pocketLink = optionalText(body.pocketLink, 400);
  const tarusQrData = imageDataUrl(body.tarusQrData);
  const whatsappOptIn = body.whatsappOptIn !== false;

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

  if (!preferredRail) {
    return NextResponse.json(
      { error: "Please choose a preferred payment method." },
      { status: 400 },
    );
  }

  if (
    body.tarusQrData != null &&
    body.tarusQrData !== "" &&
    !tarusQrData
  ) {
    return NextResponse.json(
      { error: "Please upload a valid QR image." },
      { status: 400 },
    );
  }

  if (pocketLink && !/^https?:\/\//i.test(pocketLink)) {
    return NextResponse.json(
      { error: "Pocket link must start with http:// or https://" },
      { status: 400 },
    );
  }

  if (preferredRail === "tarus" && !tarusProxy) {
    return NextResponse.json(
      { error: "Please enter your Tarus proxy or phone identifier." },
      { status: 400 },
    );
  }

  if (preferredRail === "tarusqr" && !tarusQrData) {
    return NextResponse.json(
      { error: "Please upload your TarusQR image." },
      { status: 400 },
    );
  }

  if (
    preferredRail === "pocket" &&
    !pocketLink &&
    !tarusQrData
  ) {
    return NextResponse.json(
      { error: "Please provide your Pocket link or QR image." },
      { status: 400 },
    );
  }

  try {
    const user = createUser({
      username,
      name,
      phone: phone ? normalizePhone(phone) : null,
      paymentProfile: {
        preferredRail,
        tarusProxy,
        tarusQrData,
        pocketLink,
        whatsappOptIn,
      },
    });

    const cookie = sessionCookie(user.id);
    const response = NextResponse.json({ ok: true, user }, { status: 201 });

    response.cookies.set(cookie.name, cookie.value, cookie.options);

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    if (message.includes("UNIQUE")) {
      return NextResponse.json(
        { error: "That username is already taken." },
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
