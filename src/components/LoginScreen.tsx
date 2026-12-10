
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LockKeyhole, ShieldCheck, Sparkles, UsersRound } from "lucide-react";
import { Logo } from "@/components/Logo";

export function LoginScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint =
        mode === "signin" ? "/api/auth/login" : "/api/auth/register";

      const body =
        mode === "signin"
          ? { email, password }
          : { name, username, email, password, phone, acceptTerms };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Authentication failed.");
      }

      router.push("/groups");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-6xl items-center gap-10 px-5 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-10">
      <section>
        <Logo />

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
          Your account is protected by password-based authentication.
        </p>
      </section>

      <section className="border border-line bg-white p-5 sm:p-7">
        <div className="mb-5 flex border border-line">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError("");
            }}
            className={`flex-1 border-r border-line px-4 py-2 text-sm font-semibold transition ${
              mode === "signin" ? "bg-black text-white" : "bg-white text-black"
            }`}
          >
            Sign in
          </button>

          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className={`flex-1 px-4 py-2 text-sm font-semibold transition ${
              mode === "register" ? "bg-black text-white" : "bg-white text-black"
            }`}
          >
            Create account
          </button>
        </div>

        {error && (
          <p className="mb-4 border border-red-600/40 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-600">
            {error}
          </p>
        )}

        <form onSubmit={submit} className="space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="field-label" htmlFor="name">
                  Display name
                </label>
                <input
                  id="name"
                  className="field"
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
                  minLength={3}
                  maxLength={20}
                  value={username}
                  onChange={(event) =>
                    setUsername(event.target.value.toLowerCase())
                  }
                  required
                />
              </div>

              <div>
                <label className="field-label" htmlFor="phone">
                  Phone for tarus / WhatsApp (optional)
                </label>
                <input
                  id="phone"
                  className="field"
                  inputMode="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                />
              </div>
            </>
          )}

          <div>
            <label className="field-label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              className="field"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div>
            <label className="field-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="field"
              autoComplete={
                mode === "signin" ? "current-password" : "new-password"
              }
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          {mode === "register" && (
            <label className="flex items-start gap-2 text-sm text-muted">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(event) => setAcceptTerms(event.target.checked)}
                required
                className="mt-1"
              />
              I accept the terms and conditions.
            </label>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn w-full"
          >
            {loading
              ? "Please wait…"
              : mode === "signin"
                ? "Sign in"
                : "Create account"}
            {!loading && <ArrowRight className="ml-2 inline h-4 w-4" />}
          </button>
        </form>
      </section>
    </main>
  );
}

    </main>
  );
}
