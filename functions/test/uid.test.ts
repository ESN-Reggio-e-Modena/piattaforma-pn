import { describe, expect, it } from "vitest";
import { normalizzaEmail, uidDa } from "../src/lib/uid.js";

describe("uidDa", () => {
  it("dà lo stesso uid a email scritte in modo diverso", () => {
    expect(uidDa(" Mario.Rossi@Example.com ")).toBe(uidDa("mario.rossi@example.com"));
  });
  it("è un SHA-256 esadecimale di 64 caratteri", () => {
    expect(uidDa("a@example.com")).toMatch(/^[0-9a-f]{64}$/);
  });
  it("normalizza spazi e maiuscole", () => {
    expect(normalizzaEmail("  A@Example.COM ")).toBe("a@example.com");
  });
});
