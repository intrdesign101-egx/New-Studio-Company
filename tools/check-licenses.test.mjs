import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkLicenses } from "./check-licenses.mjs";

describe("check-licenses", () => {
  it("passes on allowlisted licenses", () => {
    const data = {
      MIT: [{ name: "pkg-a", license: "MIT" }],
      "Apache-2.0": [{ name: "pkg-b", license: "Apache-2.0" }],
    };
    assert.equal(checkLicenses(data), 2);
  });

  it("fails on GPL", () => {
    assert.throws(
      () => checkLicenses({ "GPL-3.0": [{ name: "gpl-pkg", license: "GPL-3.0" }] }),
      /BLOCKED.*gpl-pkg.*GPL-3.0/,
    );
  });

  it("fails on AGPL", () => {
    assert.throws(
      () => checkLicenses({ "AGPL-3.0": [{ name: "agpl-pkg", license: "AGPL-3.0" }] }),
      /BLOCKED.*agpl-pkg.*AGPL-3.0/,
    );
  });

  it("fails on SSPL", () => {
    assert.throws(
      () => checkLicenses({ "SSPL-1.0": [{ name: "sspl-pkg", license: "SSPL-1.0" }] }),
      /BLOCKED.*sspl-pkg.*SSPL-1.0/,
    );
  });

  it("fails on unknown license", () => {
    assert.throws(
      () => checkLicenses({ Unknown: [{ name: "unknown-pkg", license: "WTFPL" }] }),
      /BLOCKED.*unknown-pkg.*WTFPL/,
    );
  });

  it("fails on zero packages checked", () => {
    assert.throws(() => checkLicenses({}), /zero packages were checked/i);
  });

  it("collects all violations before failing", () => {
    const data = {
      "GPL-3.0": [{ name: "gpl-pkg", license: "GPL-3.0" }],
      "AGPL-3.0": [{ name: "agpl-pkg", license: "AGPL-3.0" }],
    };
    try {
      checkLicenses(data);
      assert.fail("should have thrown");
    } catch (e) {
      assert.equal(e.violations.length, 2);
    }
  });
});
