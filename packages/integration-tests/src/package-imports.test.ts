import { describe, expect, it } from "vitest";

import { Button, Input } from "@neo-studio/ui-web";
import * as contracts from "@neo-studio/contracts";
import * as serviceKit from "@neo-studio/service-kit";
import * as i18n from "@neo-studio/i18n";
import * as apiClient from "@neo-studio/api-client";

describe("package imports by name", () => {
  it("imports Button and Input from @neo-studio/ui-web", () => {
    expect(Button).toBeDefined();
    expect(Input).toBeDefined();
  });

  it("imports @neo-studio/contracts by name", () => {
    expect(contracts.problemJson).toBeDefined();
  });

  it("imports @neo-studio/service-kit by name", () => {
    expect(serviceKit.problemJson).toBeDefined();
  });

  it("imports @neo-studio/i18n by name", () => {
    expect(i18n.rtl).toBeDefined();
  });

  it("imports @neo-studio/api-client by name", () => {
    expect(apiClient.get).toBeDefined();
  });
});
