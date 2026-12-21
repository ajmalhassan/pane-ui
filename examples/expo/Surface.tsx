import { isRunningInExpoGo } from "expo";
import { useEffect, useState } from "react";
import {
  Alert,
  Linking,
  View,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Rect,
  Path,
} from "react-native-svg";
import { Text, Pressable, useTheme, type Accent } from "@pane-ui/react-native";
import { mark, github, Waves, featured, ExampleArt } from "./Artwork";

const palettes = {
  blue: ["#051d38", "#1d9fea"],
  violet: ["#211342", "#8d59fa"],
  green: ["#042d2f", "#09af8d"],
  orange: ["#33170c", "#f77632"],
  magenta: ["#381131", "#f546a3"],
};
export const site = "https://pane.ajmalhassan.com";
export function visit(url: string) {
  Linking.openURL(url).catch(() => Alert.alert("Unable to open link", url));
}
export function Wallpaper() {
  const { accent } = useTheme();
  const [sky, tint] = palettes[accent];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="sky" x1="0%" y1="0%" x2="28%" y2="90%">
            <Stop offset="0%" stopColor={sky} />
            <Stop offset="100%" stopColor="#080e1a" />
          </LinearGradient>
          <RadialGradient id="tint" cx="82%" cy="21%" rx="86%" ry="82%">
            <Stop offset="0%" stopColor={tint} stopOpacity={0.2} />
            <Stop offset="100%" stopColor={tint} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#sky)" />
        <Rect width="100%" height="100%" fill="url(#tint)" />
      </Svg>
      <Waves tint={tint} />
    </View>
  );
}

export function Brand({ home, docs }: { home: () => void; docs: () => void }) {
  const { colors } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  return (
    <View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          paddingEnd: isRunningInExpoGo() ? 48 : 0,
        }}
      >
        <Pressable
          onPress={home}
          accessibilityLabel="Pane UI"
          style={{
            flexDirection: "row",
            gap: 6,
            alignItems: "center",
            marginEnd: "auto",
          }}
        >
          <Svg width={24} height={24} viewBox="0 0 25 25">
            <Path d={mark} fillRule="evenodd" fill={colors.accentText} />
          </Svg>
          <Text
            style={{ fontWeight: "500", fontSize: 21, letterSpacing: -0.9 }}
          >
            Pane UI
          </Text>
        </Pressable>
        <Pressable
          onPress={docs}
          accessibilityLabel="Docs"
          style={{ justifyContent: "center" }}
        >
          <Text style={{ fontSize: 14 }}>Docs ↗</Text>
        </Pressable>
        <Pressable
          onPress={() => visit("https://github.com/ajmalhassan/pane-ui")}
          accessibilityRole="link"
          accessibilityLabel="GitHub"
          style={{ flexDirection: "row", alignItems: "center", gap: 5 }}
        >
          {width / fontScale > 370 && (
            <Svg width={20} height={20} viewBox="0 0 24 24">
              <Path d={github} fill="white" />
            </Svg>
          )}
          <Text style={{ fontSize: 14 }}>GitHub ↗</Text>
        </Pressable>
      </View>
      <Text
        style={{
          fontSize: Math.min(15, Math.max(12, width * 0.035)),
          color: "#c0ccdb",
        }}
      >
        React components inspired by Windows Phone
      </Text>
    </View>
  );
}

export function Greeting() {
  const { width, fontScale } = useWindowDimensions();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function tick() {
      const date = new Date();
      setNow(date);
      timer = setTimeout(tick, 60000 - (date.getTime() % 60000));
    }
    tick();
    return () => clearTimeout(timer);
  }, []);
  return (
    <View
      style={{
        marginTop: 18,
        marginBottom: 18,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-end",
        flexWrap: "wrap",
      }}
    >
      <Text
        accessibilityRole="header"
        style={{
          fontSize: Math.min(76, Math.max(56, width * 0.15)),
          fontWeight: "300",
          letterSpacing: -2.8,
        }}
      >
        Hi
      </Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          marginBottom: 4,
        }}
      >
        <Text
          style={{
            fontWeight: "300",
            fontSize: Math.min(44, Math.max(32, width * 0.08)),
            letterSpacing: -1.6,
            fontVariant: ["tabular-nums"],
          }}
        >
          {now.toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </Text>
        {width / fontScale > 370 && (
          <Text style={{ fontSize: 12, lineHeight: 15, color: "#e1eaf6" }}>
            {now.toLocaleDateString("en-GB", { weekday: "long" }) +
              "\n" +
              now.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
              })}
          </Text>
        )}
      </View>
    </View>
  );
}

export const paths = {
  edit: "m4 15 12-12 5 5-12 12-6 1zM13 6l5 5",
  pin: "M12 2v20M2 12h20",
  pause: "M8 4v16M16 4v16",
  resume: "M6 3v18l14-9z",
  earlier: "M3 12h18M11 4l-8 8 8 8",
  later: "M3 12h18M13 4l8 8-8 8",
  reset: "M3 3v7h7M3 10a9 9 0 1 1 1 8",
  redo: "M21 10H11q-8 0-8 9M14 3l7 7-7 7",
  undo: "M3 10h10q8 0 8 9M10 3l-7 7 7 7",
  done: "m2 12 7 7L22 5",
  color: "",
  unpin: "M2 12h20",
  resize: "M4 12V4h8M12 20h8v-8M4 4l16 16",
};
export function Command({
  icon,
  label,
  action,
  disabled = false,
}: {
  icon: keyof typeof paths;
  label: string;
  action: () => void;
  disabled?: boolean;
}) {
  const { accent } = useTheme();
  return (
    <Pressable
      accessibilityLabel={label}
      disabled={disabled}
      onPress={action}
      style={{
        flex: 1,
        alignItems: "center",
        minHeight: 58,
        justifyContent: "center",
        gap: 6,
      }}
    >
      <View
        style={{
          width: 27,
          height: 27,
          borderRadius: 14,
          borderWidth: 1.25,
          borderColor: "#e2eaf4",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon === "color" ? (
          <View
            style={{
              width: 16,
              height: 16,
              borderRadius: 8,
              backgroundColor: palettes[accent][1],
            }}
          />
        ) : (
          <Svg width={16} height={16} viewBox="0 0 24 24">
            <Path
              d={paths[icon]}
              stroke="white"
              strokeWidth={icon === "pause" ? 3 : 1.8}
              fill={icon === "resume" ? "white" : "none"}
            />
          </Svg>
        )}
      </View>
      <Text style={{ fontSize: 13, color: "#e2eaf4", textAlign: "center" }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Palette({ choose }: { choose: (color: Accent) => void }) {
  const { accent } = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        gap: 10,
        flexWrap: "wrap",
        paddingVertical: 12,
      }}
    >
      {(Object.keys(palettes) as Accent[]).map((color) => (
        <Pressable
          key={color}
          accessibilityLabel={color}
          accessibilityState={{ selected: color === accent }}
          onPress={() => choose(color)}
          style={{
            backgroundColor: palettes[color][1],
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {accent === color && (
            <Text style={{ color: "#081528", fontSize: 23 }}>✓</Text>
          )}
        </Pressable>
      ))}
    </View>
  );
}

export function Featured({
  open,
  pin,
  layout,
}: {
  open: (id: string) => void;
  pin: (id: string) => void;
  layout: readonly { id: string }[];
}) {
  const { colors } = useTheme();
  return (
    <View style={{ marginTop: 36, gap: 18 }}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <Text
          variant="title"
          accessibilityRole="header"
          style={{ fontSize: 38 }}
        >
          examples
        </Text>
        <Pressable
          onPress={() => open("examples")}
          style={{ justifyContent: "center" }}
        >
          <Text tone="accentText">View more →</Text>
        </Pressable>
      </View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          flexWrap: "wrap",
          rowGap: 22,
        }}
      >
        {featured.map(([key, title, kind]) => {
          const id = "example-" + key;
          const pinned = layout.some((t) => t.id === id);
          return (
            <View key={key} style={{ width: "48%" }}>
              <Pressable onPress={() => open(id)} accessibilityLabel={title}>
                <View style={{ aspectRatio: 360 / 208 }}>
                  <ExampleArt id={key} />
                </View>
                <Text
                  style={{ fontSize: 13, marginTop: 8, color: colors.muted }}
                >
                  {kind}
                </Text>
                <Text style={{ paddingEnd: 40 }}>{title}</Text>
              </Pressable>
              <Pressable
                accessibilityLabel={(pinned ? "Find " : "Pin ") + title}
                style={{
                  position: "absolute",
                  end: 0,
                  bottom: 0,
                  justifyContent: "center",
                  alignItems: "flex-end",
                }}
                onPress={() => pin(id)}
              >
                <Text tone="accentText" style={{ fontSize: 25 }}>
                  {pinned ? "✓" : "+"}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}
