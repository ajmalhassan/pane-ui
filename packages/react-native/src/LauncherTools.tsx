import { StyleSheet, Keyboard } from "react-native";
import { Text } from "./Typography.js";
import { Pressable } from "./Controls.js";
export const tool = (
  name: string,
  act: () => void,
  disabled = false,
  activeColor?: string,
) => (
  <Pressable
    key={name}
    accessibilityLabel={name}
    onPress={act}
    disabled={disabled}
    style={
      activeColor
        ? [styles.tool, { backgroundColor: activeColor }]
        : styles.tool
    }
    accessibilityState={activeColor ? { selected: true } : undefined}
  >
    <Text tone={activeColor ? "onAccent" : "foreground"}>{name}</Text>
  </Pressable>
);
export function menuButton(name: string, action: () => void, key = name) {
  return (
    <Pressable
      key={key}
      accessibilityLabel={name}
      onPress={() => {
        Keyboard.dismiss();
        action();
      }}
      style={styles.row}
    >
      <Text variant="title">{name}</Text>
    </Pressable>
  );
}
export const styles = StyleSheet.create({
  corner: {
    position: "absolute",
    end: -8,
    width: 36,
    height: 36,
    minWidth: 36,
    minHeight: 36,
    borderRadius: 18,
    borderWidth: 2,
  },
  tile: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  tool: { flex: 1, alignItems: "center", justifyContent: "center" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: 4,
  },
  label: { position: "absolute", bottom: 6, left: 9, right: 9 },
  letter: {
    width: 48,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 10,
  },
  grid: { alignSelf: "center", flexDirection: "row", flexWrap: "wrap", gap: 5 },
  editor: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 12 },
});
