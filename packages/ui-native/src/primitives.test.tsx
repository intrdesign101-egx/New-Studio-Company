import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Select,
  Skeleton,
  Table,
  Toast,
} from "./index";

// React Native cannot load under Node; host components are replaced by tag names.
vi.mock("react-native", () => ({
  View: "View",
  Text: "Text",
  TextInput: "TextInput",
  Pressable: "Pressable",
  Modal: "Modal",
}));

describe("native primitives", () => {
  it("renders every primitive with its text", () => {
    const html = renderToString(
      <Card>
        <Input label="Email" />
        <Table headers={["H"]} rows={[{ id: "1", cells: ["cell"] }]} />
        <Modal open title="Title" onClose={() => {}}>
          body
        </Modal>
        <Toast message="saved" />
        <Toast message="failed" tone="error" />
        <EmptyState title="empty" />
        <ErrorState title="broken" retryLabel="retry" onRetry={() => {}} />
        <Skeleton />
      </Card>,
    );
    for (const text of ["cell", "Title", "saved", "failed", "empty", "broken", "retry"]) {
      expect(html).toContain(text);
    }
  });

  it("wires presses to callbacks", () => {
    const onPress = vi.fn();
    const button = Button({ label: "go", onPress }) as React.ReactElement<{ onPress: () => void }>;
    button.props.onPress();
    expect(onPress).toHaveBeenCalledOnce();

    const onChange = vi.fn();
    const select = Select({ options: [{ value: "a", label: "A" }], value: "", onChange });
    const group = select as React.ReactElement<{
      children: Array<React.ReactElement<{ onPress: () => void }>>;
    }>;
    group.props.children[0]?.props.onPress();
    expect(onChange).toHaveBeenCalledWith("a");
  });
});
