import {
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewProps,
} from "react-native";
import { neoColors, neoRadius, neoSpace } from "./tokens";

const box = {
  borderWidth: 1,
  borderColor: neoColors.neutral[300],
  borderRadius: neoRadius,
  padding: neoSpace.md,
} as const;

export function Button({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        backgroundColor: neoColors.neon[600],
        borderRadius: neoRadius,
        padding: neoSpace.md,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Text style={{ color: neoColors.white, textAlign: "center" }}>{label}</Text>
    </Pressable>
  );
}

export function Input({ label, ...props }: TextInputProps & { label: string }) {
  return <TextInput {...props} accessibilityLabel={label} style={box} />;
}

export function Select({
  options,
  value,
  onChange,
}: {
  options: ReadonlyArray<{ value: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View accessibilityRole="radiogroup">
      {options.map((option) => (
        <Pressable
          key={option.value}
          accessibilityRole="radio"
          accessibilityState={{ checked: option.value === value }}
          onPress={() => onChange(option.value)}
          style={box}
        >
          <Text>{option.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Card({ children, ...props }: ViewProps) {
  return (
    <View {...props} style={box}>
      {children}
    </View>
  );
}

export function Table({
  headers,
  rows,
}: {
  headers: readonly string[];
  rows: ReadonlyArray<{ id: string; cells: readonly string[] }>;
}) {
  const line = (cells: readonly string[]) =>
    cells.map((cell, index) => (
      <Text key={headers[index]} style={{ flex: 1 }}>
        {cell}
      </Text>
    ));
  return (
    <View>
      <View accessibilityRole="header" style={{ flexDirection: "row" }}>
        {line(headers)}
      </View>
      {rows.map((row) => (
        <View key={row.id} style={{ flexDirection: "row" }}>
          {line(row.cells)}
        </View>
      ))}
    </View>
  );
}
