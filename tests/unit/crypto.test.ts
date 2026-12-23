import { describe, expect, it, beforeAll } from "vitest";
import { encryptPii, decryptPii, hashIp } from "@/lib/security/crypto";

describe("AES-256-GCM PII Encryption & IP Hashing", () => {
  beforeAll(() => {
    process.env.PII_ENCRYPTION_KEY =
      "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";
    process.env.CRON_SECRET = "test-salt-secret";
  });

  it("encrypts and decrypts sensitive strings round-trip with unique IVs", () => {
    const phone = "+91 98765 43210";
    const c1 = encryptPii(phone);
    const c2 = encryptPii(phone);

    expect(c1).toBeTruthy();
    expect(c1).toMatch(/^v1:/);
    expect(c1).not.toBe(c2); // Unique random 12-byte IV each time
    expect(c1).not.toContain("98765");
    expect(decryptPii(c1)).toBe(phone);
    expect(decryptPii(c2)).toBe(phone);
  });

  it("returns null for empty/null input and rejects tampered ciphertext", () => {
    expect(encryptPii("   ")).toBeNull();
    expect(encryptPii(null)).toBeNull();
    expect(decryptPii(null)).toBeNull();

    const enc = encryptPii("Aadhaar-1234")!;
    const tampered = enc.slice(0, -4) + "AAAA";
    expect(() => decryptPii(tampered)).toThrow();
  });

  it("hashes IP addresses deterministically without storing raw IP", () => {
    const h1 = hashIp("192.168.1.42");
    const h2 = hashIp("192.168.1.42");
    expect(h1).toHaveLength(32);
    expect(h1).toBe(h2);
    expect(h1).not.toContain("192.168");
  });
});
