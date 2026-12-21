import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Scene } from "./StationArt";
import { Image } from "expo-image";
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Rect,
  Path,
  Circle,
} from "react-native-svg";
import {
  ContinuumTitle,
  FlipArtwork,
  TileMosaic,
  Pressable,
  Text,
  useTheme,
  type TileLayoutItem,
  type TileEditorTile,
} from "@pane-ui/react-native";
import { Lumia, Glyph, ExampleArt, featured } from "./Artwork";

export const photos = [
  require("./start-assets/football.png"),
  require("./start-assets/wedding.png"),
  require("./start-assets/lumia-1020.png"),
];
export const album = require("./start-assets/lenka-everything-at-once.png");
export const contactPortraits = [
  require("./start-assets/contact-0.webp"),
  require("./start-assets/contact-1.webp"),
  require("./start-assets/contact-2.webp"),
  require("./start-assets/contact-3.webp"),
  require("./start-assets/contact-4.webp"),
  require("./start-assets/contact-5.webp"),
  require("./start-assets/contact-6.webp"),
  require("./start-assets/contact-7.webp"),
  require("./start-assets/contact-8.webp"),
];
const small = { columns: 1, rows: 1 },
  square = { columns: 2, rows: 2 },
  wide = { columns: 4, rows: 2 };
const sizes = {
  small: [small, square, wide],
  square: [square, small, wide],
  wide: [wide, square, small],
};
export interface Definition extends TileEditorTile {
  label: string;
  color: string;
  icon?: Parameters<typeof Glyph>[0]["name"];
  cover?: (typeof featured)[number][0];
}
const initial: Definition[] = [
  { id: "people", label: "people", color: "#104566", sizes: sizes.square },
  { id: "photos", label: "photos", color: "#235459", sizes: sizes.wide },
  {
    id: "motion",
    label: "Motion",
    color: "#007d89",
    sizes: sizes.small,
    icon: "motion",
  },
  { id: "music", label: "music", color: "#16191c", sizes: sizes.wide },
  {
    id: "theme",
    label: "Themes",
    color: "#bf4d12",
    sizes: sizes.small,
    icon: "palette",
  },
  {
    id: "buttons",
    label: "Buttons",
    color: "#0864b3",
    sizes: sizes.small,
    icon: "buttons",
  },
  {
    id: "accessibility",
    label: "Accessibility",
    color: "#58810e",
    sizes: sizes.small,
    icon: "accessibility",
  },
  {
    id: "docs",
    label: "docs",
    color: "#006cc4",
    sizes: sizes.wide,
    icon: "book",
  },
  {
    id: "components",
    label: "components",
    color: "#6542b8",
    sizes: sizes.square,
    icon: "components",
  },
  {
    id: "examples",
    label: "examples",
    color: "#c02c62",
    sizes: sizes.square,
    icon: "examples",
  },
  { id: "phone", label: "my first phone", color: "#00717f", sizes: sizes.wide },
];
export const catalog: Definition[] = [
  ...initial,
  {
    id: "launcher",
    label: "Launcher",
    color: "#0052df",
    icon: "examples",
    sizes: sizes.square,
  },
  {
    id: "dashboard",
    label: "My day",
    color: "#00665b",
    sizes: sizes.square,
    icon: "sun",
  },
  {
    id: "phone81",
    label: "Phone 8.1",
    color: "#3865f3",
    icon: "people",
    sizes: sizes.square,
  },
  {
    id: "messaging",
    label: "Messaging",
    color: "#3865f3",
    icon: "messaging",
    sizes: sizes.small,
  },
  { id: "airwaves", label: "Airwaves", color: "#0b6876", sizes: sizes.square },
  ...featured.map(([cover, label]) => ({
    id: "example-" + cover,
    label,
    color: "#102124",
    cover,
    sizes: sizes.square,
  })),
];
export const defaultLayout = initial.map(({ id, sizes }) => ({
  id,
  span: sizes[0],
}));
export const definitions = new Map(catalog.map((tile) => [tile.id, tile]));

export function Photo({
  source,
  position = "50%",
}: {
  source: number;
  position?: `${number}%`;
}) {
  return (
    <Image
      alt=""
      source={source}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      contentPosition={{ top: position, left: "50%" }}
    />
  );
}

export function People({ paused }: { paused: boolean }) {
  return (
    <TileMosaic>
      {contactPortraits.map((source, i) => (
        <FlipArtwork
          key={i}
          front={<Photo source={source} />}
          back={<Photo source={contactPortraits[(i + 4) % 9]} />}
          paused={paused}
          delay={i * 630}
          duration={11000 + (i % 3) * 1000}
        />
      ))}
    </TileMosaic>
  );
}

export function Shade({ music = false }: { music?: boolean }) {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <LinearGradient id="shade" x1="0%" x2="0%" y1="0%" y2="100%">
          <Stop
            offset={music ? "12%" : "56%"}
            stopColor="black"
            stopOpacity={0}
          />
          <Stop offset="100%" stopColor="black" stopOpacity={0.8} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#shade)" />
    </Svg>
  );
}

export function StartTile({
  item,
  width,
  height,
  paused,
  editing,
  selected,
  open,
  select,
}: {
  item: TileLayoutItem;
  width: number;
  height: number;
  paused: boolean;
  editing: boolean;
  selected: boolean;
  open: () => void;
  select: () => void;
}) {
  const { colors, accent } = useTheme();
  const { id, span } = item;
  const { icon, label, color, cover } = definitions.get(id)!;
  const tiny = span.columns === 1,
    full = span.columns === 4;
  const labelSize = height < 112 ? 12 : 14;
  const titleSize = Math.max(16, Math.min(24, width * 0.081));
  const media =
    ["people", "photos", "music", "airwaves"].includes(id) || !!cover;
  const [pressed, press] = useState(false);
  const hold = pressed || paused || editing;
  return (
    <Pressable
      accessibilityLabel={editing ? label : "Open " + label}
      accessibilityState={editing ? { selected } : undefined}
      onPress={editing ? select : open}
      onLongPress={select}
      onPressIn={() => press(true)}
      onPressOut={() => press(false)}
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        overflow: "hidden",
        backgroundColor:
          id === "docs" && accent !== "blue" ? colors.accent : color,
        opacity: editing && !selected ? 0.65 : 1,
      }}
    >
      <View pointerEvents="none" style={{ flex: 1 }}>
        {id === "people" && <People paused={hold} />}
        {id === "photos" && (
          <FlipArtwork
            paused={hold}
            motion="phone"
            duration={17000}
            delay={2000}
            front={<Photo source={photos[0]} position="66%" />}
            back={<Photo source={photos[1]} />}
          />
        )}
        {id === "music" && <Photo source={album} position="37%" />}
        {id === "airwaves" && <Scene station="forest" />}
        {cover && <ExampleArt id={cover} />}
        {media && <Shade music={id === "music"} />}
        {id === "music" && full && (
          <View
            style={{
              position: "absolute",
              bottom: labelSize + 14,
              left: 9,
              right: 8,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexShrink: 1 }}>
              <Text
                maxFontSizeMultiplier={1.15}
                numberOfLines={1}
                adjustsFontSizeToFit
                tone="onAccent"
                style={{ fontSize: Math.min(18, width * 0.061) }}
              >
                Everything at Once
              </Text>
              <Text
                maxFontSizeMultiplier={1.15}
                tone="onAccent"
                style={{ fontSize: 12 }}
              >
                Lenka
              </Text>
            </View>
            {width > 232 && (
              <Svg width={24} height={24} viewBox="0 0 36 36">
                <Circle
                  cx={18}
                  cy={18}
                  r={16.5}
                  fill="none"
                  stroke="white"
                  strokeWidth={2}
                />
                <Path d="M14 10v16l12-8Z" fill="white" />
              </Svg>
            )}
          </View>
        )}
        {(icon || id === "phone") && (
          <View
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              paddingBottom: tiny ? 0 : 12,
              gap: full ? width * 0.045 : 0,
            }}
          >
            {icon && (
              <Glyph
                name={icon}
                size={Math.min(width, height) * (tiny ? 0.46 : 0.36)}
              />
            )}
            {full && id === "docs" && (
              <Text
                maxFontSizeMultiplier={1.2}
                tone="onAccent"
                style={{
                  fontSize: titleSize,
                  fontWeight: "300",
                  letterSpacing: -0.7,
                }}
              >
                Get started
              </Text>
            )}
            {full && id === "phone" && (
              <View>
                <Text
                  maxFontSizeMultiplier={1.18}
                  tone="onAccent"
                  style={{
                    fontSize: titleSize,
                    fontWeight: "300",
                    letterSpacing: -0.7,
                  }}
                >
                  Lumia 520
                </Text>
                <Text
                  maxFontSizeMultiplier={1.2}
                  tone="onAccent"
                  style={{ fontSize: 11, marginTop: 3 }}
                >
                  Nokia · 2013
                </Text>
              </View>
            )}
            {id === "phone" && (
              <Lumia size={width * (full ? 0.25 : tiny ? 0.55 : 0.42)} />
            )}
          </View>
        )}
        {!tiny && (
          <ContinuumTitle
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.25}
            tone="onAccent"
            style={{
              position: "absolute",
              bottom: 6,
              left: 7,
              right: 4,
              fontSize: labelSize,
            }}
          >
            {label}
          </ContinuumTitle>
        )}
        {selected && editing && (
          <View
            style={[
              StyleSheet.absoluteFill,
              { borderWidth: 3, borderColor: "white" },
            ]}
          />
        )}
      </View>
    </Pressable>
  );
}
