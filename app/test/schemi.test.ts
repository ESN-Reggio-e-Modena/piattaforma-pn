import { describe, expect, it } from "vitest";
import { testo } from "../src/schemi";
describe("schemi", () => { it("testo vuole it ed en", () => { expect(testo.safeParse({ it: "a" }).success).toBe(false); }); });
