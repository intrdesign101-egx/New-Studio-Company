import { describe, expect, it, vi } from "vitest";

import { logicalMargin, logicalPadding, logicalSpace, neoColors, rtl, cnRtl } from "./index.js";

// React Native cannot load under Node.
vi.mock("react-native", () => ({}));

describe("ui-native design tokens", () => {
  it("neoColors exposes neutral and neon palettes", () => {
    expect(neoColors.neutral[500]).toBe("#64748b");
    expect(neoColors.neutral[900]).toBe("#020617");
    expect(neoColors.neon[500]).toBe("#06b6d4");
    expect(neoColors.neon[600]).toBe("#0891b2");
  });

  it("neoColors neutral palette has all ten steps", () => {
    const neutralKeys = Object.keys(neoColors.neutral);
    expect(neutralKeys.length).toBe(10);
    for (const key of neutralKeys) {
      expect(key in neoColors.neutral).toBe(true);
    }
  });
});

describe("logicalMargin", () => {
  it("maps start to marginStart", () => {
    expect(logicalMargin("start", 8)).toEqual({ marginStart: 8 });
  });

  it("maps end to marginEnd", () => {
    expect(logicalMargin("end", 16)).toEqual({ marginEnd: 16 });
  });

  it("never emits marginLeft or marginRight", () => {
    const start = logicalMargin("start", 4);
    const end = logicalMargin("end", 4);
    expect("marginLeft" in start).toBe(false);
    expect("marginRight" in start).toBe(false);
    expect("marginLeft" in end).toBe(false);
    expect("marginRight" in end).toBe(false);
  });
});

describe("logicalPadding", () => {
  it("maps start to paddingStart", () => {
    expect(logicalPadding("start", 8)).toEqual({ paddingStart: 8 });
  });

  it("maps end to paddingEnd", () => {
    expect(logicalPadding("end", 16)).toEqual({ paddingEnd: 16 });
  });

  it("never emits paddingLeft or paddingRight", () => {
    const start = logicalPadding("start", 4);
    const end = logicalPadding("end", 4);
    expect("paddingLeft" in start).toBe(false);
    expect("paddingRight" in start).toBe(false);
    expect("paddingLeft" in end).toBe(false);
    expect("paddingRight" in end).toBe(false);
  });
});

describe("logicalSpace", () => {
  it("combines margin and padding in one style", () => {
    expect(logicalSpace("start", { margin: 8, padding: 16 })).toEqual({
      marginStart: 8,
      paddingStart: 16,
    });
  });

  it("accepts margin only", () => {
    expect(logicalSpace("end", { margin: 4 })).toEqual({ marginEnd: 4 });
  });

  it("accepts padding only", () => {
    expect(logicalSpace("start", { padding: 4 })).toEqual({ paddingStart: 4 });
  });

  it("returns empty style when nothing given", () => {
    expect(logicalSpace("start", {})).toEqual({});
  });
});

describe("RTL re-exports from i18n", () => {
  it("rtl returns logical classes", () => {
    expect(rtl("start")).toBe("ms");
    expect(rtl("end")).toBe("me");
  });

  it("cnRtl joins classes and filters falsy values", () => {
    expect(cnRtl("class1", "class2", "class3")).toBe("class1 class2 class3");
    expect(cnRtl("class1", null, undefined, "class3")).toBe("class1 class3");
  });
});
