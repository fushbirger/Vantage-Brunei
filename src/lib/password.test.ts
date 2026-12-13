
import { describe, it, expect, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { hashPassword, verifyPassword } from "./password";

describe("Password utilities", () => {
  it("creates a valid password hash", async () => {
    const hash = await hashPassword("TestPassword123!");
    const parts = hash.split("$");

    expect(parts).toHaveLength(6);
    expect(parts[0]).toBe("scrypt");
  });

  it("accepts the correct password", async () => {
    const hash = await hashPassword("TestPassword123!");

    expect(
      await verifyPassword("TestPassword123!", hash)
    ).toBe(true);
  });

  it("rejects an incorrect password", async () => {
    const hash = await hashPassword("TestPassword123!");

    expect(
      await verifyPassword("WrongPassword123!", hash)
    ).toBe(false);
  });

  it("generates different hashes for identical passwords", async () => {
    const hash1 = await hashPassword("TestPassword123!");
    const hash2 = await hashPassword("TestPassword123!");

    expect(hash1).not.toBe(hash2);
  });

  it("rejects malformed hashes", async () => {
    const invalidHashes = [
      "",
      "invalid",
      "scrypt",
      "scrypt$16384$8$1",
      "bcrypt$16384$8$1$salt$key",
    ];

    for (const hash of invalidHashes) {
      expect(
        await verifyPassword("TestPassword123!", hash)
      ).toBe(false);
    }
  });

  it("rejects hashes with incorrect parameters", async () => {
    const hash = await hashPassword("TestPassword123!");
    const parts = hash.split("$");

    parts[1] = "32768";

    expect(
      await verifyPassword(
        "TestPassword123!",
        parts.join("$")
      )
    ).toBe(false);
  });

  it("rejects hashes with invalid salt lengths", async () => {
    const hash = await hashPassword("TestPassword123!");
    const parts = hash.split("$");

    parts[4] = Buffer.from("short").toString("base64url");

    expect(
      await verifyPassword(
        "TestPassword123!",
        parts.join("$")
      )
    ).toBe(false);
  });
});
