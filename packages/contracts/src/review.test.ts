import { describe, expect, it } from "vitest";
import { CursorPaginationInputSchema, MoneySchema, parseMoney, roundMoney } from "./index.js";

describe("money bounds", () => {
  it("rejects non-finite amounts", () => {
    expect(() => roundMoney("NaN")).toThrow();
    expect(() => roundMoney("Infinity")).toThrow();
  });
  it("rejects amounts that overflow numeric(19,4)", () => {
    const tooBig = "9".repeat(16);
    expect(() => parseMoney(tooBig)).toThrow();
    expect(() => roundMoney(tooBig)).toThrow();
    expect(MoneySchema.safeParse(tooBig).success).toBe(false);
    expect(parseMoney("9".repeat(15))).toBe(`${"9".repeat(15)}.00`);
  });
});

describe("pagination from a query string", () => {
  it("accepts a numeric string limit", () => {
    expect(CursorPaginationInputSchema.parse({ limit: "10" }).limit).toBe(10);
  });
});
