import { Modal as NativeModal, Text, View } from "react-native";
import { Button } from "./controls";
import { neoColors, neoRadius, neoSpace } from "./tokens";

const centered = { alignItems: "center", padding: neoSpace.lg } as const;

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <NativeModal visible={open} onRequestClose={onClose} animationType="slide">
      <View accessibilityViewIsModal style={{ padding: neoSpace.lg }}>
        <Text accessibilityRole="header">{title}</Text>
        {children}
      </View>
    </NativeModal>
  );
}

export function Toast({ message, tone = "info" }: { message: string; tone?: "info" | "error" }) {
  return (
    <View
      accessibilityRole={tone === "error" ? "alert" : "summary"}
      accessibilityLiveRegion="polite"
      style={{
        backgroundColor: tone === "error" ? neoColors.danger[600] : neoColors.neutral[800],
        borderRadius: neoRadius,
        padding: neoSpace.md,
      }}
    >
      <Text style={{ color: neoColors.white }}>{message}</Text>
    </View>
  );
}

export function EmptyState({ title }: { title: string }) {
  return (
    <View style={centered}>
      <Text>{title}</Text>
    </View>
  );
}

export function ErrorState({
  title,
  retryLabel,
  onRetry,
}: {
  title: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <View accessibilityRole="alert" style={centered}>
      <Text style={{ color: neoColors.danger[600] }}>{title}</Text>
      <Button label={retryLabel} onPress={onRetry} />
    </View>
  );
}

export function Skeleton({ height = neoSpace.lg }: { height?: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ height, backgroundColor: neoColors.neutral[200], borderRadius: neoRadius }}
    />
  );
}
