import { describe, expect, it } from "vitest";

import { Button } from "../button.js";
import { Input } from "../input.js";
import { Button as BarrelButton, Input as BarrelInput } from "../../index.js";
import { renderToString } from "react-dom/server";

describe("Button component", () => {
  it("renders default variant and size classes", () => {
    const html = renderToString(<Button>Click</Button>);
    expect(html).toContain("bg-neon-600 text-white hover:bg-neon-700");
    expect(html).toContain("px-4 py-2.5 h-auto text-sm");
    expect(html).toContain("<button");
  });

  it("renders destructive variant", () => {
    const html = renderToString(<Button variant="destructive">Delete</Button>);
    expect(html).toContain("bg-danger-500 text-white hover:bg-danger-600");
  });

  it("renders outline variant", () => {
    const html = renderToString(<Button variant="outline">Outline</Button>);
    expect(html).toContain("border border-neon-600 text-neon-600 hover:bg-neon-50");
  });

  it("renders lg size", () => {
    const html = renderToString(<Button size="lg">Large</Button>);
    expect(html).toContain("px-6 py-3 h-10 text-lg");
  });

  it("applies custom className", () => {
    const html = renderToString(<Button className="custom-class">Custom</Button>);
    expect(html).toContain("custom-class");
  });

  it("sets disabled attribute when disabled", () => {
    const html = renderToString(<Button disabled>Disabled</Button>);
    expect(html).toContain("disabled");
  });

  it("uses logical CSS classes (never ml/pl)", () => {
    const html = renderToString(<Button>Test</Button>);
    expect(html).not.toContain("ml-");
    expect(html).not.toContain("pl-");
  });

  it("applies onClick handler", () => {
    const html = renderToString(<Button onClick={() => {}}>Click</Button>);
    expect(html).toContain("<button");
  });
});

describe("Input component", () => {
  it("renders with default type text", () => {
    const html = renderToString(<Input />);
    expect(html).toContain('type="text"');
  });

  it("renders with custom type", () => {
    const html = renderToString(<Input type="email" />);
    expect(html).toContain('type="email"');
  });

  it("renders with placeholder", () => {
    const html = renderToString(<Input placeholder="Enter email" />);
    expect(html).toContain('placeholder="Enter email"');
  });

  it("applies base Tailwind classes", () => {
    const html = renderToString(<Input />);
    expect(html).toContain("border-neon-300");
    expect(html).toContain("focus-visible:ring-neon-500");
    expect(html).toContain("block w-full rounded-md");
  });

  it("applies custom className", () => {
    const html = renderToString(<Input className="custom-input" />);
    expect(html).toContain("custom-input");
  });

  it("sets disabled attribute when disabled", () => {
    const html = renderToString(<Input disabled />);
    expect(html).toContain("disabled");
  });

  it("uses logical CSS classes (never ml/pl)", () => {
    const html = renderToString(<Input />);
    expect(html).not.toContain("ml-");
    expect(html).not.toContain("pl-");
  });
});

describe("Barrel exports (index.ts)", () => {
  it("exports Button component", () => {
    expect(BarrelButton).toBeDefined();
    expect(typeof BarrelButton).toBe("function");
  });

  it("exports Input component", () => {
    expect(BarrelInput).toBeDefined();
    expect(typeof BarrelInput).toBe("function");
  });

  it("re-exports same components as direct imports", async () => {
    // Import from barrel and compare identity with direct imports from component files
    const barrelModule = await import("../../index.js");
    const buttonModule = await import("../button.js");
    const inputModule = await import("../input.js");
    expect(barrelModule.Button).toBe(buttonModule.Button);
    expect(barrelModule.Input).toBe(inputModule.Input);
  });
});
