import { useDeferredValue } from "react";
import { TextInput, View } from "react-native";
import { PhonePart, Pressable, Text, useTheme } from "@pane-ui/react-native";
import { catalog } from "./StartTiles";
import { Glyph } from "./Artwork";

const ordered = [...catalog].sort((a, b) =>
  a.label.localeCompare(b.label, "en"),
);
const icons: Record<string, Parameters<typeof Glyph>[0]["name"]> = {
  people: "people",
  photos: "photo",
  music: "music",
  airwaves: "music",
  examples: "examples",
  components: "components",
  docs: "book",
  phone: "mail",
};

export function AllApps({
  open,
  home,
  query,
  setQuery,
}: {
  open: (id: string) => void;
  home: () => void;
  query: string;
  setQuery: (query: string) => void;
}) {
  const { colors } = useTheme();
  const filter = useDeferredValue(query.trim().toLowerCase());
  const matches = ordered.filter((item) =>
    item.label.toLowerCase().includes(filter),
  );
  return (
    <View style={{ gap: 12, paddingVertical: 12 }}>
      <PhonePart
        part="heading"
        style={{ flexDirection: "row", alignItems: "center", gap: 14 }}
      >
        <Pressable
          accessibilityLabel="Back to Start"
          onPress={home}
          style={{
            width: 46,
            height: 46,
            borderRadius: 23,
            borderWidth: 2,
            borderColor: colors.foreground,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 26 }}>←</Text>
        </Pressable>
        <TextInput
          accessibilityLabel="Search applications"
          placeholder="search apps"
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          autoCapitalize="none"
          style={{
            flex: 1,
            fontSize: 20,
            paddingHorizontal: 8,
            minHeight: 46,
            color: colors.foreground,
            borderBottomColor: colors.muted,
            borderBottomWidth: 1,
          }}
        />
      </PhonePart>
      {matches.map((item) => (
        <PhonePart key={item.id} itemId={item.id}>
          <Pressable
            accessibilityLabel={item.label}
            onPress={() => open(item.id)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 14,
              minHeight: 48,
            }}
          >
            <View
              style={{
                width: 48,
                height: 48,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: item.color,
              }}
            >
              <Glyph name={item.icon ?? icons[item.id] ?? "code"} size={30} />
            </View>
            <Text style={{ fontSize: 25, fontWeight: "300", flexShrink: 1 }}>
              {item.label}
            </Text>
          </Pressable>
        </PhonePart>
      ))}
      {!matches.length && <Text>No applications found.</Text>}
    </View>
  );
}
