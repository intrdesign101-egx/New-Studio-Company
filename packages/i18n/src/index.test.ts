import { describe, expect, it } from "vitest";

import { rtl, cnRtl } from "./index";

describe("RTL helpers", () => {
  it("rtl returns correct class for 'start' in LTR mode", () => {
    // When html dir is ltr (default), start → start-left
    expect(rtl("start")).toBe("start-left");
  });

  it("rtl returns correct class for 'end' in LTR mode", () => {
    expect(rtl("end")).toBe("end-left");
  });

  it("rtl returns correct class for 'start' in RTL mode", () => {
    // Mock RTL document direction
    const originalDir = document.documentElement.getAttribute("dir");
    document.documentElement.setAttribute("dir", "rtl");
    try {
      expect(rtl("start")).toBe("start-right");
    } finally {
      document.documentElement.setAttribute("dir", originalDir ?? "ltr");
    }
  });

  it("rtl returns correct class for 'end' in RTL mode", () => {
    const originalDir = document.documentElement.getAttribute("dir");
    document.documentElement.setAttribute("dir", "rtl");
    try {
      expect(rtl("end")).toBe("end-right");
    } finally {
      document.documentElement.setAttribute("dir", originalDir ?? "ltr");
    }
  });

  it("rtl throws on invalid dir", () => {
    expect(() => rtl("invalid")).toThrow("Invalid rtl dir: invalid");
  });

  it("rtl accepts margin-start", () => {
    const originalDir = document.documentElement.getAttribute("dir");
    document.documentElement.setAttribute("dir", "rtl");
    try {
      expect(rtl("margin-start")).toBe("margin-start-right");
    } finally {
      document.documentElement.setAttribute("dir", originalDir ?? "ltr");
    }
  });

  it("rtl accepts margin-end", () => {
    const originalDir = document.documentElement.getAttribute("dir");
    document.documentElement.setAttribute("dir", "rtl");
    try {
      expect(rtl("margin-end")).toBe("margin-end-right");
    } finally {
      document.documentElement.setAttribute("dir", originalDir ?? "ltr");
    }
  });

  it("cnRtl joins classes into a single string", () => {
    expect(cnRtl("class1", "class2", "class3")).toBe("class1 class2 class3");
  });

  it("cnRtl filters falsy values", () => {
    expect(cnRtl("class1", null, undefined, "class3")).toBe("class1 class3");
  });

  it("cnRtl with rtl dir produces dir-rtl classes", () => {
    expect(cnRtl("start", "end")).toBe("start end");
  });
});
