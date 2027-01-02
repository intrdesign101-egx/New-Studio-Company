import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  Card,
  EmptyState,
  ErrorState,
  Modal,
  Select,
  Skeleton,
  Table,
  Toast,
} from "../../index.js";

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});
afterAll(() => vi.unstubAllGlobals());

describe("primitives", () => {
  it("renders select options and table cells", () => {
    expect(renderToString(<Select options={[{ value: "a", label: "Alpha" }]} />)).toContain(
      "Alpha",
    );
    const html = renderToString(
      <Table
        caption="People"
        columns={[{ key: "n", header: "Name", cell: (row: { n: string }) => row.n }]}
        rows={[{ n: "Mona" }]}
        rowKey={(row) => row.n}
      />,
    );
    expect(html).toContain("People");
    expect(html).toContain("Mona");
  });

  it("announces errors and hides skeletons from screen readers", () => {
    expect(renderToString(<Toast message="x" tone="error" />)).toContain('role="alert"');
    expect(renderToString(<Toast message="x" />)).toContain('role="status"');
    expect(renderToString(<Skeleton />)).toContain('aria-hidden="true"');
    expect(renderToString(<Card>c</Card>)).toContain("rounded-neo");
    expect(renderToString(<EmptyState title="None" description="yet" />)).toContain("yet");
    expect(
      renderToString(<ErrorState title="Bad" retryLabel="Retry" onRetry={() => {}} />),
    ).toContain("Retry");
  });

  it("opens and closes the dialog with the open prop", () => {
    const showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    });
    const close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    });
    Object.assign(HTMLDialogElement.prototype, { showModal, close });
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const render = (open: boolean) =>
      act(() =>
        root.render(
          <Modal open={open} title="T" onClose={() => {}}>
            body
          </Modal>,
        ),
      );
    render(true);
    render(false);
    expect(showModal).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
  });
});
