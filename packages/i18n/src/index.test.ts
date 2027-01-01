import { describe, expect, it } from "vitest";

import { rtl, cnRtl } from "./index.js";

describe("RTL helpers", () => {
  it("rtl maps start to ms logical property", () => {
    expect(rtl("start")).toBe("ms");
  });

  it("rtl maps end to me logical property", () => {
    expect(rtl("end")).toBe("me");
  });

  it("rtl maps margin-start to ms", () => {
    expect(rtl("margin-start")).toBe("ms");
  });

  it("rtl maps margin-end to me", () => {
    expect(rtl("margin-end")).toBe("me");
  });

  it("rtl throws on invalid input", () => {
    expect(() => rtl("invalid")).toThrow("Invalid rtl dir: invalid");
  });

  it("cnRtl joins classes into a single string", () => {
    expect(cnRtl("class1", "class2", "class3")).toBe("class1 class2 class3");
  });

  it("cnRtl filters falsy values", () => {
    expect(cnRtl("class1", null, undefined, "class3")).toBe("class1 class3");
  });

  it("cnRtl with rtl dir produces logical classes", () => {
    expect(cnRtl("start", "end")).toBe("start end");
  });
});
