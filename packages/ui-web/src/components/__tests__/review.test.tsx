import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { Button } from "../button.js";
import { Input } from "../input.js";

describe("form primitives", () => {
  it("Input forwards form attributes", () => {
    const html = renderToString(<Input name="email" id="e" defaultValue="a@b.c" required />);
    expect(html).toContain('name="email"');
    expect(html).toContain('value="a@b.c"');
    expect(html).toContain("required");
  });
  it("Button does not submit forms unless asked", () => {
    expect(renderToString(<Button>x</Button>)).toContain('type="button"');
    expect(renderToString(<Button type="submit">x</Button>)).toContain('type="submit"');
  });
});
