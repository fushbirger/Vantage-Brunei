"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  UsersRound,
  CreditCard,
  QrCode,
  Smartphone,
  Trash2,
  Upload,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { imageFileToDataUrl } from "@/lib/files";
import type { PreferredRail } from "@/lib/types";
export function LoginScreen( ){
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState("");
   const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");

  const [preferredRail, setPreferredRail] = useState<PreferredRail>("tarus");
  const [tarusProxy, setTarusProxy] = useState("");
  const whatsappOptIn = body.whatsappOptIn === true;
  const [tarusQrData, setTarusQrData] = useState<string | null>(null);
 const [whatsappOptIn, setWhatsappOptIn] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);
   async function uploadQr(file: File) {
    setUploadingQr(true);
    setError("");

    try {
      const image = await imageFileToDataUrl(file, 900, 0.8);
      setTarusQrData(image);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not read the QR image.",
      );
    } finally {
      setUploadingQr(false);
    }
  }
  async function register(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading("register");
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
  name,
  username,
  phone,
  preferredRail,
  tarusProxy,
  tarusQrData,
  pocketLink,
  whatsappOptIn,
}),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not create account.");
      router.push("/groups");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not create account.",
      );
      setLoading(null);
    }
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-6xl items-center gap-10 px-5 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-10">
      <section>
        <div>
          <Logo />
        </div>
        <p className="mt-10 inline-flex items-center gap-2 border border-line bg-white px-3 py-1.5 text-xs font-medium text-black">
          Made for Brunei
        </p>
        <h1 className="mt-5 max-w-xl text-2xl font-semibold leading-tight text-black">
          Split the bill.
          <br />
          Keep the friendship.
        </h1>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
          Vantage tracks group spending, nets out who owes whom, and routes you
          to tarus or Pocket. Your money never leaves your account.
        </p>

        <div className="mt-8 grid max-w-lg gap-3 sm:grid-cols-3">
          {[
            { icon: UsersRound, title: "Group ledger", text: "Trips, dinners, gifts" },
            { icon: Sparkles, title: "Pairwise maths", text: "One net figure per pair" },
            { icon: ShieldCheck, title: "Non-custodial", text: "No wallet, no float" },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="border border-line bg-white p-3.5">
              <Icon className="h-4 w-4 text-green-700" />
              <p className="mt-2 text-sm font-semibold">{title}</p>
              <p className="text-xs text-muted">{text}</p>
            </div>
          ))}
        </div>

        <p className="mt-8 flex items-center gap-2 text-xs font-semibold text-muted">
          <LockKeyhole className="h-3.5 w-3.5" />
          Demo workspace — sessions are simulated, no real funds are moved.
        </p>
      </section>

      <section className="border border-line bg-white p-5 sm:p-7">
     

        {error && (
          <p className="mb-4 rounded-none border border-red-600/40 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-600">
            {error}
          </p>
        )}

                     <form onSubmit={register} className="space-y-4">
          <div>
            <label className="field-label" htmlFor="name">
              Display name
            </label>
            <input
              id="name"
              className="field"
              placeholder="e.g. Aisyah Rahman"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </div>

          <div>
            <label className="field-label" htmlFor="username">
              Username
            </label>
            <input
              id="username"
              className="field"
              placeholder="3–20 letters, numbers, underscores"
              value={username}
              onChange={(event) => setUsername(event.target.value.toLowerCase())}
              required
            />
          </div>

          <div>
            <label className="field-label" htmlFor="phone">
              Phone number
            </label>
            <input
              id="phone"
              className="field"
              placeholder="+673 8xx xxxx"
              inputMode="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
            <p className="mt-1 text-xs text-muted">
              Used for contact and WhatsApp activity updates.
            </p>
          </div>

          <div className="border-t border-line pt-4">
            <h2 className="text-base font-semibold">Payment pairing</h2>
            <p className="mt-1 text-xs text-muted">
              Choose how people can pay you. You can change these details later.
            </p>
          </div>

          <div>
            <span className="field-label">Preferred payment method</span>
            <div className="grid grid-cols-3 gap-2">
              {[
                {
                  value: "tarus" as const,
                  label: "Tarus",
                  icon: Smartphone,
                },
                {
                  value: "tarusqr" as const,
                  label: "TarusQR",
                  icon: QrCode,
                },
                {
                  value: "pocket" as const,
                  label: "Pocket",
                  icon: CreditCard,
                },
              ].map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPreferredRail(value)}
                  aria-pressed={preferredRail === value}
                  className={`border p-3 text-left ${
                    preferredRail === value
                      ? "border-green-600 bg-green-50"
                      : "border-line bg-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="mt-2 block text-sm font-semibold">
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="tarus-proxy">
              Tarus proxy / phone identifier
            </label>
            <input
              id="tarus-proxy"
              className="field"
              placeholder="+673 8xx xxxx or your proxy ID"
              value={tarusProxy}
              onChange={(event) => setTarusProxy(event.target.value)}
            />
          </div>

          <div>
            <label className="field-label" htmlFor="pocket-link">
              Pocket payment link
            </label>
            <input
              id="pocket-link"
              className="field"
              inputMode="url"
              placeholder="https://..."
              value={pocketLink}
              onChange={(event) => setPocketLink(event.target.value)}
            />
          </div>

          <div>
            <span className="field-label">
              Static QR image (TarusQR or Pocket)
            </span>
            <p className="mb-2 text-xs text-muted">
              Upload an existing payment QR image. Vantage does not generate
              payment QR codes.
            </p>

            {tarusQrData ? (
              <div className="flex items-center gap-3 border border-line bg-white p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tarusQrData}
                  alt="Payment QR preview"
                  className="h-20 w-20 bg-white object-contain"
                />
                <div className="flex-1">
                  <p className="text-sm font-semibold">QR image added</p>
                  <p className="text-xs text-muted">
                    This image will be saved to your payment profile.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTarusQrData(null)}
                  aria-label="Remove QR image"
                  className="grid h-8 w-8 place-items-center text-muted hover:bg-neutral-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-line px-4 py-4 text-sm font-semibold text-muted hover:border-green-400">
                <Upload className="h-4 w-4" />
                {uploadingQr ? "Processing image…" : "Upload QR image"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="sr-only"
                  disabled={uploadingQr}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void uploadQr(file);
                    event.target.value = "";
                  }}
                />
              </label>
            )}
          </div>

          <label className="flex items-start gap-2.5 border border-line bg-white p-3">
            <input
              type="checkbox"
              checked={whatsappOptIn}
              onChange={(event) => setWhatsappOptIn(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-green-700"
            />
            <span>
              <span className="block text-sm font-semibold">
                WhatsApp activity updates
              </span>
              <span className="block text-xs text-muted">
                Receive updates about expenses, payments and reminders.
              </span>
            </span>
          </label>

          <button
            type="submit"
            disabled={loading !== null || uploadingQr}
            className="btn w-full"
          >
            {loading === "register" ? "Creating…" : "Create account"}
          </button>
        </form>
      </section>
    </main>
  );
}
